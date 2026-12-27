/* Rifa' le partite registrate da strumenti/amiga/traccia.js e confronta ogni mossa.  prova_motore partita.tra ... */
#include <exec/memory.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <stdio.h>
#include <string.h>
#include "motore.h"
static const UWORD *t; static UWORD av; static LONG n, errori, stati, passi;
static void segna(WORD c, WORD a) { av = (UWORD)((ULONG)av * 31 + (UWORD)(c * 257) + (UWORD)a); }
void ui_suono(WORD so, WORD ch, BOOL ciclo, WORD fr) { segna(1, so); segna(2, ch); } void ui_fermaSuoni(BOOL tutti) { segna(3, tutti ? 1 : 0); } void ui_ambiente(WORD so) { segna(4, so); }
void ui_musica(WORD m) { segna(5, m); } void ui_fermaMusica(void) { segna(6, 0); } void ui_cambioStanza(void) { segna(7, 0); } void ui_oggetto(WORD o, BOOL preso) { segna(preso ? 8 : 9, o); } void ui_piena(void) { segna(10, 0); }
void ui_punti(WORD p) { segna(11, p); } void ui_fine(WORD chi) { segna(12, chi); } void ui_finita(WORD car) { segna(13, car); } void ui_muto(Zona *z) { segna(14, z->d->n); } void ui_cieca(void) { segna(15, 0); }
void ui_tornello(void) { segna(16, 0); } void ui_autostop(void) { segna(17, 0); } void ui_radio(BOOL m) { segna(18, m ? 1 : 0); } void ui_chiuso(void) { segna(19, 0); } void ui_segno(WORD tipo, WORD a, WORD b, WORD c, WORD d) {}
static void diverso(const char *che, LONG mio, LONG giusto) { if (++errori <= 12) printf("  DIVERSO %s: C %ld, JS %ld (stanza %d, passo %ld, parola %ld)\n", che, (long)mio, (long)giusto, (int)M.nome, (long)passi, (long)n); }
#define LEGGI() ((WORD)t[n++])
#define VEDI(che, v) { LONG mio = (UWORD)(v), g = (UWORD)LEGGI(); if (mio != g) diverso(che, mio, g); }
static LONG lungo(void) { LONG v = ((LONG)t[n] << 16) | t[n + 1]; n += 2; return v; }
static UWORD impronta(const ULONG *s) { UWORD h = 0; ULONG i; for (i = 0; i < QUANTI_F; i++) if (s[i >> 5] >> (i & 31) & 1) h += (UWORD)((i + 1) * (i + 7) * 13); return h; }
static void vicino(const char *che, Zona *z, Fix v) { LONG g = lungo(), d = v - g; if (d < 0) d = -d; if (d > 2500 && errori < 12) printf("   zona %d stanza %d ip %d\n", (int)z->d->n, (int)z->stanza, (int)z->ip); if (d > 2500) diverso(che, v, g); }
static void stato(void)
{
  WORD c = LEGGI(), i; stati++; if (c != 20 && c != 21) { diverso("registrazione", c, 20); return; }
  VEDI("stanza", M.nome) VEDI("x", TONDO(M.pg.x)) VEDI("y", TONDO(M.pg.y)) VEDI("posa", TONDO(M.pg.fr)) VEDI("finestra", M.md.tipo)
  VEDI("segnali", (M.bloccato ? 1 : 0) | (M.finita ? 2 : 0) | (mPronto() ? 4 : 0) | (M.evento ? 8 : 0) | (M.attesa ? 16 : 0) | (M.cammina ? 32 : 0) | (M.pausa.tipo ? 64 : 0) | (M.buio ? 128 : 0))
  VEDI("borsa", M.ninv) VEDI("punti", M.punti) VEDI("avvisi", av) if (c == 20) return;
  VEDI("segni di tutti", impronta(M.gl)) VEDI("segni della stanza", M.nome < 0 ? 0 : impronta(M.loc[M.nome])) { UWORD h = 0; for (i = 0; i < M.ninv; i++) h += (UWORD)((M.inv[i] + 3) * (i + 1) * 7); VEDI("oggetti", h) }
  VEDI("risposte", M.md.tipo == MD_DIALOGO && M.md.fase == FASE_RISPOSTE ? M.md.quante : 0) VEDI("timbri", M.nt) c = LEGGI(); if (c != M.nz) { diverso("zone", M.nz, c); errori += 1000; return; }
  for (i = 0; i < c; i++) { Zona *z = &M.zone[i]; WORD k; VEDI("nome zona", z->d->n) if ((UWORD)t[n] != z->f && errori < 12) printf("   zona %d stanza %d\n", (int)z->d->n, (int)z->stanza); VEDI("segnali zona", z->f) if (z->d->anim) { vicino("zona x", z, z->x); vicino("zona y", z, z->y); vicino("zona z", z, z->z); vicino("zona posa", z, z->fr); } else { for (k = 0; k < 4; k++) VEDI("posto zona", z->r[k]) n += 4; } }
  c = LEGGI(); if (c != M.nc) { diverso("zone comuni", M.nc, c); errori += 1000; return; } for (i = 0; i < c; i++) VEDI("segnali comune", M.com[i].f)
}
static UBYTE foto[60000];
static LONG adesso(void) { struct DateStamp d; DateStamp(&d); return d.ds_Minute * 3000 + d.ds_Tick; }
int main(int argc, char **argv)
{
  int a, male = 0; if (!datiCarica("dati/gioco.dat") || !mPrepara()) { printf("dati non trovati\n"); return 20; } printf("memoria del motore %ld byte\n", (long)sizeof(Motore));
  for (a = 1; a < argc; a++) {
    LONG l, t0 = adesso(), salvati = 0, clic = 0; BOOL salva = FALSE; UBYTE *f; WORD c, x, y; if (!strcmp(argv[a], "salva")) continue; if (a > 1 && !strcmp(argv[a - 1], "salva")) salva = TRUE; f = leggiFile(argv[a], &l); if (!f) { printf("manca %s\n", argv[a]); male = 10; continue; }
    t = (UWORD *)f; n = errori = stati = passi = 0; av = 0; memset(&M, 0, sizeof M);
    while (errori < 12 && (c = LEGGI())) switch (c) {
      case 1: mNuova(LEGGI()); stato(); break;
      case 2: mPasso(); passi++; stato(); break;
      case 3: mAvanti(); stato(); break;
      case 4: mScegli(LEGGI()); stato(); break;
      case 5: { WORD z = LEGGI(); x = LEGGI(); y = LEGGI(); if (salva) { UWORD v = av; LONG q = mSalva(foto, sizeof foto); if (q) { mAzzera(); if (!mCarica(foto, q)) diverso("salvataggio", 0, 1); salvati++; } av = v; } mFai(z < 1000 ? &M.zone[z] : &M.com[z - 1000], x, y); stato(); break; }
      case 6: { WORD o = LEGGI(); x = LEGGI(); y = LEGGI(); mUsa(o, x, y); stato(); break; }
      case 7: mEsaminaOggetto(LEGGI()); stato(); break;
      case 8: x = LEGGI(); y = LEGGI(); mUnisci(x, y); stato(); break;
      case 9: x = LEGGI(); y = LEGGI(); mVai(x, y); stato(); break;
      case 10: { Azione p; WORD na, nt = -1; BOOL si; clic++; x = LEGGI(); y = LEGGI(); na = mNaturale(x, y, &p, NULL); VEDI("clic: tipo", p.z ? p.t : 0) VEDI("clic: zona", p.z ? p.z->d->n : -1) VEDI("clic: altre", na) { Azione q; si = mIndica(x, y, &nt, &q); } VEDI("clic: nome", si) VEDI("scala x", p.z && p.t == T_SCALE_ ? p.mx : 0) VEDI("scala y", p.z && p.t == T_SCALE_ ? p.my : 0) break; }
      default: diverso("mossa sconosciuta", c, 0); errori = 9999;
    }
    printf("%s %s: %ld passi, %ld confronti, %ld clic, %ld salvataggi, %ld decimi di secondo%s\n", errori ? "NO " : "OK ", argv[a], (long)passi, (long)stati, (long)clic, (long)salvati, (long)(adesso() - t0) / 5, M.errore ? " ERRORE" : ""); fflush(stdout); if (errori) male = 10; FreeMem(f, l);
  }
  mLibera(); datiLibera(); return male;
}
