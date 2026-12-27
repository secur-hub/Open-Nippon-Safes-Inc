/* Mescolatore: un canale solo a 13855 Hz, 14 bit se ci sono quattro canali liberi, altrimenti 8.
   Due processi: "mescola" (alta priorita', non tocca il disco) prepara i pezzi per audio.device; "legge" tiene pieni gli anelli e carica gli effetti. */
#include <exec/memory.h>
#include <dos/dostags.h>
#include <devices/audio.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <clib/alib_protos.h>
#include <stdio.h>
#include <string.h>
#include "audio.h"
#define PEZZO 768                       /* campioni per volta: 55 millesimi */
#define ANELLO 16384
#define PERIODO 256
typedef struct { ULONG off, n; WORD p0, i0; UWORD segni, vuoto; } Suono;      /* segni: 1 gira, 2 dal disco, 4 uno per punteggio, 8 uno per protagonista */
typedef struct { volatile UBYTE stato; UBYTE ciclo, voce; WORD suono; const UBYTE *mem; UBYTE *anello; volatile ULONG scritti, usati; ULONG off, lungo, pos; WORD p0, i0; LONG p; UWORD k; WORD vol, meta, passo; UWORD serie; WORD poi, poiVol; } Canale;
enum { ST_LIBERO, ST_ASPETTA, ST_SUONA };
WORD *aRegole[14]; LONG aRegoleN[14];
static Canale ca[CANALI]; static Suono *suoni, *voci; static LONG nSuoni, nVoci, nVociFile; static UBYTE **memo, *daPrendere, *tabelle, *memVoci; static ULONG *usato, orologio, inMemoria, tetto; static WORD differenza[89 * 16]; static UWORD seguente[89 * 16]; static BOOL ce, conMusica = TRUE, conVoci = TRUE;
static struct Task *padre; static struct Process *mescola, *legge; static volatile BOOL fine, pronto, male; static volatile WORD chiestaLingua = -1; static char dove[60]; static ULONG seme = 12345;
static const char *COD[4] = { "it", "en", "fr", "de" };
WORD aCaso(WORD n) { seme = seme * 1103515245UL + 12345; return n > 0 ? (WORD)((seme >> 16) % (ULONG)n) : 0; }

static void tavole(void)
{
  static const WORD SALTO[8] = { -1, -1, -1, -1, 2, 4, 6, 8 }; static const WORD P[89] = { 7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767 };
  WORD i, q; for (i = 0; i < 89; i++) for (q = 0; q < 16; q++) { LONG d = (LONG)(2 * (q & 7) + 1) * P[i] >> 3; WORD s = i + SALTO[q & 7]; if (d > 32767) d = 32767; differenza[i * 16 + q] = q & 8 ? -d : d; seguente[i * 16 + q] = (s < 0 ? 0 : s > 88 ? 88 : s) * 16; }
}
static LONG somma[PEZZO];
static void aggiungi(Canale *c, const UBYTE *b, LONG n, LONG *o)      /* n byte = 2n campioni */
{
  LONG p = c->p; ULONG k = c->k, i; const WORD *D = differenza; const UWORD *S = seguente; UBYTE q; WORD v = c->vol;
  if (v == 256) while (n-- > 0) { q = *b++; i = k + (q >> 4); p += D[i]; k = S[i]; *o++ += p; i = k + (q & 15); p += D[i]; k = S[i]; *o++ += p; }
  else while (n-- > 0) { q = *b++; i = k + (q >> 4); p += D[i]; k = S[i]; *o++ += p * v >> 8; i = k + (q & 15); p += D[i]; k = S[i]; *o++ += p * v >> 8; }
  c->p = p; c->k = k;
}
static void canale(Canale *c, BOOL piano)
{
  LONG n = PEZZO / 2, meta; LONG *o = somma; if (c->stato != ST_SUONA) return; meta = piano ? c->meta / 2 : c->meta; if (c->vol != meta) { WORD d = meta - c->vol; if (d > c->passo) d = c->passo; if (d < -c->passo) d = -c->passo; c->vol += d; } if (!c->vol && !c->meta) { c->stato = ST_LIBERO; return; }
  while (n > 0) {
    LONG q = c->lungo - c->pos; const UBYTE *b; if (!q) { if (!c->ciclo) { c->stato = ST_LIBERO; return; } c->pos = 0; c->p = c->p0; c->k = c->i0 * 16; continue; } if (q > n) q = n;
    if (c->mem) b = c->mem + c->pos; else { LONG a = c->usati & (ANELLO - 1), ci = c->scritti - c->usati; if (q > ci) q = ci; if (q > ANELLO - a) q = ANELLO - a; if (q <= 0) return; b = c->anello + a; }      /* il disco non ha fatto in tempo: silenzio, poi si riprende da li' */
    aggiungi(c, b, q, o); o += q * 2; n -= q; c->pos += q; if (!c->mem) c->usati += q;
  }
}
static void parti(struct IOAudio *a) { a->ioa_Request.io_Message.mn_Node.ln_Type = NT_MESSAGE; BeginIO((struct IORequest *)a); }
static void mescolaProc(void)
{
  struct MsgPort *po = CreateMsgPort(); struct IOAudio *io[2][4]; BYTE *alto[2] = { NULL, NULL }, *basso[2] = { NULL, NULL }; static UBYTE quali[] = { 15, 3, 5, 10, 12, 1, 2, 4, 8 }; WORD i, j, nc = 0, giro = 0, quanti = 0; UBYTE unita[4]; BOOL ok = FALSE, sedici = FALSE; ULONG masch = 0; struct IOAudio *capo = NULL, *com = NULL;
  memset(io, 0, sizeof io); if (po) { capo = (struct IOAudio *)CreateIORequest(po, sizeof(struct IOAudio)); com = (struct IOAudio *)CreateIORequest(po, sizeof(struct IOAudio)); for (i = 0; i < 2; i++) { for (j = 0; j < 4; j++) io[i][j] = (struct IOAudio *)CreateIORequest(po, sizeof(struct IOAudio)); alto[i] = AllocMem(PEZZO, MEMF_CHIP | MEMF_CLEAR); basso[i] = AllocMem(PEZZO, MEMF_CHIP | MEMF_CLEAR); } }
  if (capo && com && io[1][3] && alto[1] && basso[1] && basso[0]) { capo->ioa_Request.io_Message.mn_Node.ln_Pri = 100; capo->ioa_Data = quali; capo->ioa_Length = sizeof quali; if (!OpenDevice(AUDIONAME, 0, (struct IORequest *)capo, 0)) { ok = TRUE; masch = (ULONG)capo->ioa_Request.io_Unit; if (masch == 15) { sedici = TRUE; unita[0] = 1; unita[1] = 2; unita[2] = 8; unita[3] = 4; nc = 4; } else for (i = 0; i < 4; i++) if (masch & 1 << i) unita[nc++] = 1 << i; } }
  if (ok) for (i = 0; i < 2; i++) for (j = 0; j < nc; j++) { struct IOAudio *a = io[i][j]; *a = *capo; a->ioa_Request.io_Message.mn_ReplyPort = po; a->ioa_Request.io_Command = CMD_WRITE; a->ioa_Request.io_Flags = ADIOF_PERVOL; a->ioa_Request.io_Unit = (struct Unit *)(ULONG)unita[j]; a->ioa_Data = (UBYTE *)(j < 2 ? alto[i] : basso[i]); a->ioa_Length = PEZZO; a->ioa_Period = PERIODO; a->ioa_Volume = j < 2 ? 64 : 1; a->ioa_Cycles = 1; }
  male = !ok; pronto = TRUE; Signal(padre, SIGF_SINGLE);
  if (ok) {
    *com = *capo; com->ioa_Request.io_Message.mn_ReplyPort = po; com->ioa_Request.io_Command = CMD_STOP; com->ioa_Request.io_Unit = (struct Unit *)masch; com->ioa_Request.io_Flags = 0; DoIO((struct IORequest *)com);
    for (i = 0; i < 2; i++) for (j = 0; j < nc; j++) { parti(io[i][j]); quanti++; } com->ioa_Request.io_Command = CMD_START; com->ioa_Request.io_Flags = 0; DoIO((struct IORequest *)com);
    while (!fine) {
      BOOL piano; BYTE *a, *b; LONG *s; WORD n; for (j = 0; j < nc; j++) { WaitIO((struct IORequest *)io[giro][j]); quanti--; } if (fine) break;
      memset(somma, 0, sizeof somma); piano = ca[CA_VOCE].stato == ST_SUONA; for (i = 0; i < CANALI; i++) canale(ca + i, piano && i < CA_VOCE); if (legge) Signal((struct Task *)legge, SIGBREAKF_CTRL_F);
      a = alto[giro]; b = basso[giro]; s = somma; n = PEZZO; if (sedici) while (n--) { LONG v = *s++; if (v > 32767) v = 32767; else if (v < -32768) v = -32768; *a++ = v >> 8; *b++ = (v & 255) >> 2; } else while (n--) { LONG v = *s++ + 128; if (v > 32767) v = 32767; else if (v < -32768) v = -32768; *a++ = v >> 8; }
      for (j = 0; j < nc; j++) { parti(io[giro][j]); quanti++; } giro ^= 1; }
    com->ioa_Request.io_Command = CMD_FLUSH; com->ioa_Request.io_Flags = 0; DoIO((struct IORequest *)com); for (i = 0; i < 2; i++) for (j = 0; j < nc; j++) if (quanti > 0) { WaitIO((struct IORequest *)io[(giro + i) & 1][j]); quanti--; } CloseDevice((struct IORequest *)capo); }
  for (i = 0; i < 2; i++) { for (j = 0; j < 4; j++) if (io[i][j]) DeleteIORequest((struct IORequest *)io[i][j]); if (alto[i]) FreeMem(alto[i], PEZZO); if (basso[i]) FreeMem(basso[i], PEZZO); } if (com) DeleteIORequest((struct IORequest *)com); if (capo) DeleteIORequest((struct IORequest *)capo); if (po) DeleteMsgPort(po);
  Forbid(); mescola = NULL; Signal(padre, SIGF_SINGLE);
}
static BOOL parte(BPTR f, ULONG off, UBYTE *b, ULONG n) { return Seek(f, off, OFFSET_BEGINNING) >= 0 && Read(f, b, n) == (LONG)n; }
static void scarta(ULONG serve)             /* fa posto agli effetti nuovi lasciando i meno usati */
{
  while (inMemoria + serve > tetto) { LONG i, v = -1; WORD j; UBYTE *b; for (i = 0; i < nSuoni; i++) if (memo[i] && (v < 0 || usato[i] < usato[v])) { for (j = CA_EFFETTI; j < CANALI; j++) if (ca[j].stato && ca[j].suono == i) break; if (j == CANALI) v = i; } if (v < 0) return; b = memo[v]; memo[v] = NULL; FreeMem(b, suoni[v].n / 2 + 1); inMemoria -= suoni[v].n / 2; }
}
static BOOL prendi(BPTR f, WORD i) { ULONG n = suoni[i].n / 2; UBYTE *b; if (memo[i]) return TRUE; if (!n) return FALSE; scarta(n); if (!(b = AllocMem(n + 1, MEMF_ANY))) return FALSE; if (!parte(f, suoni[i].off, b, n)) { FreeMem(b, n + 1); return FALSE; } inMemoria += n; usato[i] = ++orologio; memo[i] = b; return TRUE; }
static BPTR apriVoci(WORD l)
{
  char n[80]; BPTR f; ULONG t[5]; sprintf(n, "%s/voci.%s", dove, COD[l]); if (memVoci) { FreeMem(memVoci, nVociFile * sizeof(Suono)); memVoci = NULL; } voci = NULL; nVoci = 0; if (!(f = Open(n, MODE_OLDFILE))) return 0;
  if (Read(f, t, 20) == 20 && t[0] == 0x4e535631 && (memVoci = AllocMem(t[2] * sizeof(Suono), MEMF_ANY))) { nVociFile = t[2]; if (Read(f, memVoci, t[2] * sizeof(Suono)) == (LONG)(t[2] * sizeof(Suono))) { voci = (Suono *)memVoci; nVoci = t[2]; return f; } } Close(f); return 0;
}
static void leggeProc(void)
{
  BPTR f, v = 0; char n[80]; WORD i; LONG giro = 0; sprintf(n, "%s/suoni.dat", dove); f = Open(n, MODE_OLDFILE); male = !f; pronto = TRUE; Signal(padre, SIGF_SINGLE);
  while (f && !fine) {
    BOOL fatto = FALSE; static const WORD ORDINE[CANALI] = { CA_VOCE, 3, 4, 5, 6, 7, 8, 9, 10, CA_MUSICA, CA_AMBIENTE };
    if (chiestaLingua >= 0) { if (v) Close(v); v = apriVoci(chiestaLingua); chiestaLingua = -1; Signal(padre, SIGF_SINGLE); }
    for (i = 0; i < CANALI; i++) {
      Canale *c = ca + ORDINE[i]; UWORD serie; if (ORDINE[i] < CA_EFFETTI && !c->stato && c->poi >= 0) { Forbid(); if (!c->stato && c->poi >= 0) { WORD s = c->poi; Suono *q = c->voce ? voci + s : suoni + s; c->poi = -1; c->suono = s; c->mem = NULL; c->scritti = c->usati = c->pos = 0; c->off = q->off; c->lungo = q->n / 2; c->p0 = q->p0; c->i0 = q->i0; c->p = q->p0; c->k = q->i0 * 16; c->ciclo = q->segni & 1; c->meta = c->poiVol; c->vol = ORDINE[i] == CA_VOCE ? c->poiVol : 0; c->passo = 24; c->serie++; c->stato = c->lungo ? ST_ASPETTA : ST_LIBERO; } Permit(); }
      if (!c->stato) continue; serie = c->serie;
      if (ORDINE[i] >= CA_EFFETTI) { if (c->stato == ST_ASPETTA) { WORD s = c->suono; BOOL ok = prendi(f, s); Forbid(); if (c->serie == serie) { if (ok && memo[s]) { c->mem = memo[s]; c->stato = ST_SUONA; } else c->stato = ST_LIBERO; } Permit(); fatto = TRUE; } continue; }
      { ULONG da = c->scritti, w = c->scritti, spazio = ANELLO - (c->scritti - c->usati), q = 4096, p; if (c->ciclo) p = w % c->lungo; else { p = w; if (p >= c->lungo) { if (c->stato == ST_ASPETTA) c->stato = ST_SUONA; continue; } } if (spazio < q) continue; if (q > c->lungo - p) q = c->lungo - p; if (q > ANELLO - (da & (ANELLO - 1))) q = ANELLO - (da & (ANELLO - 1));
        if (!parte(c->voce ? v : f, c->off + p, c->anello + (da & (ANELLO - 1)), q)) { c->stato = ST_LIBERO; continue; } Forbid(); if (c->serie == serie) { c->scritti = w + q; if (c->stato == ST_ASPETTA) c->stato = ST_SUONA; } Permit(); fatto = TRUE; if (i) break; }
    }
    if (!fatto) { LONG k; for (k = 0; k < nSuoni; k++) { if (++giro >= nSuoni) giro = 0; if (daPrendere[giro]) { daPrendere[giro] = 0; if (!memo[giro]) { prendi(f, giro); fatto = TRUE; break; } } } } if (!fatto) Wait(SIGBREAKF_CTRL_F);
  }
  if (v) Close(v); if (f) Close(f); Forbid(); legge = NULL; Signal(padre, SIGF_SINGLE);
}
static struct Process *avvia(void (*che)(void), const char *nome, LONG pri) { struct Process *p; SetSignal(0, SIGF_SINGLE); pronto = FALSE; p = CreateNewProcTags(NP_Entry, (ULONG)che, NP_Name, (ULONG)nome, NP_Priority, pri, NP_StackSize, 8000, TAG_DONE); if (p) while (!pronto) Wait(SIGF_SINGLE); return p; }
BOOL aApri(const char *cartella, WORD lingua)
{
  char n[80]; BPTR f; ULONG t[5]; WORD i; UBYTE *r; ULONG lungo; padre = FindTask(NULL); strcpy(dove, cartella); sprintf(n, "%s/suoni.dat", cartella); memset(ca, 0, sizeof ca); for (i = 0; i < CANALI; i++) ca[i].poi = -1; ca[CA_VOCE].voce = 1; if (!(f = Open(n, MODE_OLDFILE))) return FALSE;
  if (Read(f, t, 20) == 20 && t[0] == 0x4e534131) { nSuoni = t[2]; lungo = nSuoni * (sizeof(Suono) + sizeof(UBYTE *) + 4 + 1) + t[4]; if ((tabelle = AllocVec(lungo, MEMF_CLEAR))) { suoni = (Suono *)tabelle; memo = (UBYTE **)(suoni + nSuoni); usato = (ULONG *)(memo + nSuoni); r = (UBYTE *)(usato + nSuoni); daPrendere = r + t[4]; if (Read(f, suoni, nSuoni * sizeof(Suono)) == (LONG)(nSuoni * sizeof(Suono)) && Read(f, r, t[4]) == (LONG)t[4]) { ULONG *h = (ULONG *)r; for (i = 0; i < 14 && i < (WORD)h[0]; i++) { aRegoleN[i] = h[1 + i * 2]; aRegole[i] = (WORD *)(r + h[2 + i * 2]); } ce = TRUE; } } } Close(f); if (!ce) return FALSE;
  tavole(); tetto = AvailMem(MEMF_ANY) > 4000000 ? 700000 : 350000; for (i = 0; i < CA_EFFETTI; i++) if (!(ca[i].anello = AllocMem(ANELLO, MEMF_ANY))) ce = FALSE; fine = male = FALSE;
  if (ce && !(legge = avvia(leggeProc, "Nippon Safes disco", 1))) ce = FALSE; if (male) ce = FALSE; if (ce && !(mescola = avvia(mescolaProc, "Nippon Safes suoni", 15))) ce = FALSE; if (male) ce = FALSE; if (!ce) { aChiudi(); return FALSE; } return TRUE;
}
void aChiudi(void)
{
  WORD i; LONG k; if (!tabelle) return; ce = FALSE; fine = TRUE; if (legge) Signal((struct Task *)legge, SIGBREAKF_CTRL_F); while (legge || mescola) Wait(SIGF_SINGLE); for (i = 0; i < CA_EFFETTI; i++) if (ca[i].anello) FreeMem(ca[i].anello, ANELLO); for (k = 0; k < nSuoni; k++) if (memo[k]) FreeMem(memo[k], suoni[k].n / 2 + 1); if (memVoci) FreeMem(memVoci, nVociFile * sizeof(Suono)); FreeVec(tabelle); tabelle = memVoci = NULL; inMemoria = 0;
}
void aLingua(WORD l) { if (!ce) return; aZitto(); while (aParla()) Delay(1); SetSignal(0, SIGF_SINGLE); chiestaLingua = l; Signal((struct Task *)legge, SIGBREAKF_CTRL_F); while (chiestaLingua >= 0) Wait(SIGF_SINGLE); }
void aVolumi(BOOL m, BOOL v) { conMusica = m; conVoci = v; if (!m) { aFerma(CA_MUSICA, 24); } if (!v) aZitto(); }
void aLungo(WORD c, WORD s, WORD vol) { Canale *q = ca + c; if (!ce || s < 0 || (c == CA_MUSICA && !conMusica)) { aFerma(c, 24); return; } Forbid(); if (q->stato && q->suono == s && q->meta && q->ciclo) { q->meta = vol; q->poi = -1; } else { if (q->stato == ST_ASPETTA) q->stato = ST_LIBERO; q->meta = 0; if (c == CA_VOCE) q->stato = ST_LIBERO; q->poiVol = vol; q->poi = s; } Permit(); Signal((struct Task *)legge, SIGBREAKF_CTRL_F); }
void aBreve(WORD c, WORD s, WORD vol, BOOL ciclo)
{
  Canale *q; WORD i; Suono *u; if (!ce || s < 0 || s >= nSuoni || !suoni[s].n) return; u = suoni + s; if (c < 0) { for (c = i = CA_EFFETTI + 4; i < CANALI; i++) { if (!ca[i].stato) { c = i; break; } if (ca[i].pos * 1L > ca[c].pos) c = i; } } q = ca + c;
  Forbid(); q->stato = ST_LIBERO; q->serie++; q->suono = s; q->mem = memo[s]; q->pos = 0; q->lungo = u->n / 2; q->p0 = u->p0; q->i0 = u->i0; q->p = u->p0; q->k = u->i0 * 16; q->ciclo = ciclo; q->vol = q->meta = vol > 256 ? 256 : vol; q->passo = 60; usato[s] = ++orologio; q->stato = q->mem ? ST_SUONA : ST_ASPETTA; Permit(); if (q->stato == ST_ASPETTA) Signal((struct Task *)legge, SIGBREAKF_CTRL_F);
}
void aFerma(WORD c, WORD passo) { Canale *q = ca + c; Forbid(); q->poi = -1; if (q->stato == ST_ASPETTA) { q->stato = ST_LIBERO; q->serie++; } q->meta = 0; q->passo = passo; Permit(); }
BOOL aSuona(WORD primo, WORD quanti) { WORD i; for (i = CA_EFFETTI; i < CANALI; i++) if (ca[i].stato && ca[i].suono >= primo && ca[i].suono < primo + quanti) return TRUE; return FALSE; }
void aPrepara(WORD s) { if (ce && s >= 0 && !memo[s]) daPrendere[s] = 1; }
BOOL aVoce(WORD v) { Suono *q; if (!ce || !conVoci || !voci || v < 0 || v >= nVoci) return FALSE; q = voci + v; if (q->segni & 4) { WORD k = M.punti / 5; v = q->off + (k < 0 ? 0 : k > 21 ? 21 : k); } else if (q->segni & 8) v = q->off + (M.car == DINO ? 0 : M.car == DONNA ? 1 : 2); if (!voci[v].n) return FALSE; aLungo(CA_VOCE, v, 256); return TRUE; }
void aZitto(void) { aFerma(CA_VOCE, 128); }
BOOL aParla(void) { return ce && (ca[CA_VOCE].stato || ca[CA_VOCE].poi >= 0); }
void aStato(void) { WORD i; for (i = 0; i < CANALI; i++) if (ca[i].stato || ca[i].poi >= 0) printf("canale %d stato %d suono %d vol %d/%d pos %ld/%ld scritti %ld usati %ld p %ld k %d poi %d\n", i, ca[i].stato, ca[i].suono, ca[i].vol, ca[i].meta, (long)ca[i].pos, (long)ca[i].lungo, (long)ca[i].scritti, (long)ca[i].usati, (long)ca[i].p, ca[i].k, ca[i].poi); { LONG k, m = 0; for (k = 0; k < PEZZO; k++) { LONG v = somma[k] < 0 ? -somma[k] : somma[k]; if (v > m) m = v; } printf("somma max %ld, ce %d, mescola %lx\n", (long)m, ce, (long)mescola); } fflush(stdout); }
