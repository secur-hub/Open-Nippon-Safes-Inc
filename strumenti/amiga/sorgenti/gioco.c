/* Nippon Safes Inc., versione Amiga modificata e non ufficiale. Programma principale: scena, borsa, dialoghi, menu, salvataggi. La logica sta in motore.c */
#include <exec/memory.h>
#include <devices/timer.h>
#include <dos/dos.h>
#include <graphics/modeid.h>
#include <graphics/gfxbase.h>
#include <intuition/intuition.h>
#include <libraries/locale.h>
#include <workbench/startup.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <proto/graphics.h>
#include <proto/intuition.h>
#include <proto/locale.h>
#include <proto/icon.h>
#include <workbench/workbench.h>
#include <proto/timer.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "motore.h"
#include "schermo.h"
#include "audio.h"
long __stack = 40000; static const char versione[] = "$VER: NipponSafes 40.1 (28.12.2026) versione modificata, non ufficiale";
#define T(n) TESTO(T_##n)
#define BATTITO 33
typedef struct { ULONG magia, modo; WORD alta, lingua, musica, voci, finiti, prologo; WORD spazio[8]; } Scelte;
static Scelte S = { 0x4e535033, 0, -1, -1, 1, 1, 0, 0 }; static BOOL esci, cambiaSchermo; static struct timerequest tr; struct Device *TimerBase; struct GfxBase *GfxBase; struct IntuitionBase *IntuitionBase; struct Library *AslBase; struct LocaleBase *LocaleBase; struct Library *IconBase; static ULONG eclock;
static WORD mx, my, tasto; static BOOL sin, des, dentro = TRUE; static WORD mano = -1, primoOgg; static BOOL barraDaRifare = TRUE, stanzaNuova, mostrata; static WORD fineChi, finito; static char avvisoT[120]; static ULONG avvisoFino; static char etichetta[160], etichettaVista[160];
static ULONG ms(void) { struct EClockVal v; ReadEClock(&v); return (ULONG)((((v.ev_hi & 0x3ff) << 22) | (v.ev_lo >> 10)) * 1024 / (eclock / 1000)) + (v.ev_lo & 1023) / (eclock / 1000); }

/* aspetta il prossimo quadro col timer invece che con WaitTOF(): cosi' gli altri processi (i suoni) lavorano intanto */
static struct MsgPort *portaTimer; static ULONG fotogrammi;
static void pausa(void)                     /* al massimo 60 fotogrammi al secondo; se il computer e' lento cede solo un attimo agli altri programmi */
{
  static ULONG ultima; ULONG passati = ms() - ultima, resto = passati < 15 ? 16 - passati : 2; fotogrammi++; if (!portaTimer) { WaitTOF(); return; } tr.tr_node.io_Command = TR_ADDREQUEST; tr.tr_time.tv_secs = 0; tr.tr_time.tv_micro = resto * 1000; DoIO((struct IORequest *)&tr); ultima = ms();
}

/* ---------- eventi */
static void eventi(void)
{
  struct IntuiMessage *m; sin = des = FALSE; tasto = 0;
  while ((m = (struct IntuiMessage *)GetMsg(finestra->UserPort))) {
    ULONG c = m->Class; UWORD k = m->Code; WORD x = m->MouseX, y = m->MouseY; ReplyMsg((struct Message *)m);
    if (c == IDCMP_MOUSEBUTTONS) { mx = x; my = y; if (k == SELECTDOWN) sin = TRUE; if (k == MENUDOWN) des = TRUE; } else if (c == IDCMP_RAWKEY && !(k & 0x80)) tasto = k + 1; else if (c == IDCMP_CLOSEWINDOW) esci = TRUE; else if (c == IDCMP_INACTIVEWINDOW) dentro = FALSE; else if (c == IDCMP_ACTIVEWINDOW) dentro = TRUE;
  }
  if (!sin && !des) { mx = finestra->MouseX; my = finestra->MouseY; }
}
extern WORD origineX, origineY;
#define MX (mx - origineX)
#define MY (my - origineY)
static BOOL tocco(void) { return sin || des || tasto == 0x41 || tasto == 0x45 || tasto == 0x44; }       /* clic, spazio, invio */
static void quadro(void) { sMostra(); pausa(); }
static void avviso(const char *s) { strncpy(avvisoT, s, 119); avvisoFino = ms() + 2600; barraDaRifare = TRUE; }
static void sfuma(BOOL accendi) { WORD i; for (i = 1; i <= 6; i++) { pausa(); sLuce(accendi ? i * 256 / 6 : 256 - i * 256 / 6); } }

/* ---------- figure in movimento: medie delle ultime posizioni, cosi' il passo e' continuo anche fra una battuta e l'altra del motore */
typedef struct { Fix x[4], y[4]; LONG strada; WORD mosso; BOOL c; } Scia; static Scia scie[ZONEMAX + 1];
static void ricorda(Zona *z, Scia *s)
{
  WORD i; BOOL v = mVisibile(z); LONG dx, dy; if (!v || !s->c || labs(s->x[0] - z->x) > FIX(14) || labs(s->y[0] - z->y) > FIX(14)) { for (i = 0; i < 4; i++) { s->x[i] = z->x; s->y[i] = z->y; } s->strada = 0; } else { for (i = 3; i > 0; i--) { s->x[i] = s->x[i - 1]; s->y[i] = s->y[i - 1]; } s->x[0] = z->x; s->y[0] = z->y; }
  s->c = v; dx = labs(s->x[0] - s->x[3]) >> 12; dy = labs(s->y[0] - s->y[3]) >> 12; s->mosso = (dx > dy ? dx + (dy * 3 >> 3) : dy + (dx * 3 >> 3)) / 3; s->strada += s->mosso;      /* in sedicesimi */
}
static void ricordaTutte(void) { WORD i; for (i = 0; i < M.nz; i++) if (M.zone[i].d->anim) ricorda(&M.zone[i], scie + i); ricorda(&M.pg, scie + ZONEMAX); }
static void posto(Scia *s, BOOL io, WORD t, Fix *x, Fix *y)      /* t da 0 a 256 */
{
  WORD i, n = io ? 1 : 3; LONG X = 0, Y = 0; for (i = 0; i < n; i++) { X += (s->x[i] >> 8) * t + (s->x[i + 1] >> 8) * (256 - t); Y += (s->y[i] >> 8) * t + (s->y[i + 1] >> 8) * (256 - t); } *x = X / n; *y = Y / n;
}
static WORD posa(Zona *z, Scia *s, WORD foglio)      /* quale disegno: i passi dipendono dalla strada fatta, cosi' i piedi non scivolano */
{
  WORD f = TONDO(z->fr), i; const WORD *p;
  if (z == &M.pg) {
    if (!M.cammina) return f; for (i = 0, p = camminate + 1; i < camminate[0]; i++, p += 42) if (p[0] == foglio) { const WORD *e = p + 1, *l; WORD v, n; if (f == e[0] || f == e[1] || f == e[2] || f == e[3]) return f; v = f < e[1] ? 0 : f < e[2] ? 1 : f < e[3] ? 2 : 3; l = p + 5 + v * 8; n = p[37 + v]; return l[(v < 2 ? 2 + s->strada * n / p[41] : s->strada / 144) % n]; } return f; }
  if (s->mosso < 5) return f; for (i = 0, p = passate + 1; i < passate[0]; i++, p += 20) if (p[0] == foglio) { WORD g = f / p[1]; if (g >= p[2]) g = p[2] - 1; return p[4 + g * 4 + (s->strada * 4 / p[3]) % 4]; } return f;
}

/* ---------- scena */
static UBYTE *disegno; static WORD fogliVisti, timbriVisti, tagliata; static LONG timbriFirma; static WORD segniCoda[64][5], nSegni;
void ui_segno(WORD tipo, WORD a, WORD b, WORD c, WORD d) { if (tipo < 0) { nSegni = 0; return; } if (nSegni < 64) { WORD *s = segniCoda[nSegni++]; s[0] = tipo; s[1] = a; s[2] = b; s[3] = c; s[4] = d; } }
static WORD foglioDi(Zona *z) { WORD f = z->d ? perZona[z->d - D.zone] : -1; return f >= 0 ? f : z->chiave >= 0 ? perImmagine[z->chiave] : -1; }
static WORD foglioPg(void) { return M.pg.chiave >= 0 ? perImmagine[M.pg.chiave] : -1; }
static UBYTE copre(WORD z) { WORD l = mLivello(z); return l < 3 && (M.S->livelli >> l & 1) ? 1 << l : 0; }
static void svela(WORD *s)                  /* la matita scopre il disegno */
{
  WORD x0 = s[1] * K, y0 = s[2] * K, x1 = s[3] * K, y1 = s[4] * K, r = 5 * K / 2, n, i, a, b; if (!disegno) return; if (s[0]) { for (b = y0; b < y1; b++) for (a = x0; a < x1; a++) if (a >= 0 && a < SW && b >= 0 && b < SCH) { LONG p = (LONG)b * SW + a; if (disegno[p]) fondo[p] = disegno[p]; } return; }
  n = abs(x1 - x0) > abs(y1 - y0) ? abs(x1 - x0) : abs(y1 - y0); if (n < 1) n = 1; for (i = 0; i <= n; i += K) { WORD cx = x0 + (LONG)(x1 - x0) * i / n, cy = y0 + (LONG)(y1 - y0) * i / n; for (b = -r; b <= r; b++) for (a = -r; a <= r; a++) if (a * a + b * b <= r * r && cx + a >= 0 && cx + a < SW && cy + b >= 0 && cy + b < SCH) { LONG p = (LONG)(cy + b) * SW + cx + a; if (disegno[p]) fondo[p] = disegno[p]; } }
}
static void sfondo(void)                    /* cio' che cambia di rado: oggetti stampati, foglio bianco, matita */
{
  LONG f = 0; WORD i; BOOL tutto = FALSE; for (i = 0; i < M.nt; i++) f = f * 31 + M.timbri[i].img * 7 + M.timbri[i].x * 3 + M.timbri[i].y * 5 + M.timbri[i].fr;
  if (M.tagliata && !tagliata) { WORD y; tagliata = TRUE; for (y = 45 * K; y < 90 * K; y++) memset(velo + (LONG)y * SW + 90 * K, 0, 200 * K); }
  if (M.foglio != fogliVisti) { fogliVisti = M.foglio; if (M.foglio >= 0) { WORD x0 = M.foglio * K, x1 = (M.foglio + 215) * K, y; if (x1 < SW) { gStanza(M.nome); timbriFirma = -1; } if (x1 > SW) x1 = SW; for (y = 47 * K; y < 200 * K; y++) if (x0 < x1) memset(fondo + (LONG)y * SW + x0, CO_CARTA, x1 - x0); tutto = TRUE; } }
  if (f != timbriFirma) { timbriFirma = f; timbriVisti = M.nt; gTaglia(0, 0, SW, SCH); for (i = 0; i < M.nt; i++) { Timbro *t = &M.timbri[i]; WORD g = perImmagine[t->img]; if (t->maschera && M.S->bg == B_TITLEDESK) { if (!disegno) disegno = AllocMem((LONG)SW * SCH, MEMF_ANY); if (disegno) { memset(disegno, 0, (LONG)SW * SCH); gFigura(g, t->fr, t->x * K, t->y * K, 0, disegno, FALSE); } } else gFigura(g, t->fr, t->x * K, t->y * K, 0, fondo, FALSE); } tutto = TRUE; }
  if (nSegni) { for (i = 0; i < nSegni; i++) svela(segniCoda[i]); nSegni = 0; tutto = TRUE; } if (tutto) sRimetti(TRUE);
}
static void entra(void)                     /* stanza nuova: colori, sfondo e figure */
{
  WORD i; static WORD prima = -1; if (!M.S || M.S->sfondo < 0) return; if (prima != -2) sfuma(FALSE); prima = 0; gStanza(M.nome); if (disegno) { FreeMem(disegno, (LONG)SW * SCH); disegno = NULL; } fogliVisti = -1; timbriFirma = 0; tagliata = FALSE; nSegni = 0; memset(scie, 0, sizeof scie);
  gPrepara(foglioPg()); for (i = 0; i < M.nz; i++) if (M.zone[i].stanza == M.nome) { WORD t = M.zone[i].d->t; if (M.zone[i].d->anim || t == T_DOOR || t == T_GET) gPrepara(foglioDi(&M.zone[i])); } mostrata = FALSE; barraDaRifare = TRUE;
}
/* chi passa per strada nasce fermo nell'angolo in alto a sinistra, e solo dopo qualche istante il suo copione lo mette sulla via: fino ad allora non si disegna */
static BOOL nascosta(Zona *z) { WORD i, j; if (!z->x && !z->y && z->d->n != Z_BALZO) return TRUE; for (i = 0; i < nNascondi; i++) if (nascondi[i * 2] == z->d->n) for (j = 0; j < M.nz; j++) if (M.zone[j].d->anim && M.zone[j].d->n == nascondi[i * 2 + 1] && mVisibile(&M.zone[j])) return TRUE; return FALSE; }
static BOOL coperto(WORD i)                 /* un oggetto dietro una tenda o una porta chiusa disegnata dopo */
{
  WORD j; const WORD *a = M.zone[i].r; for (j = i + 1; j < M.nz; j++) { Zona *p = &M.zone[j]; if (p->d->t == T_DOOR && (p->f & (FR_CLOSED | FR_REMOVE)) == FR_CLOSED && !p->d->anim && p->stanza == M.nome && p->r[0] != NO && p->chiave >= 0) { const WORD *b = p->r; LONG w = (a[2] < b[2] ? a[2] : b[2]) - (a[0] > b[0] ? a[0] : b[0]), h = (a[3] < b[3] ? a[3] : b[3]) - (a[1] > b[1] ? a[1] : b[1]); if (w > 0 && h > 0 && w * h * 10 > 7L * (a[2] - a[0]) * (a[3] - a[1])) return TRUE; } } return FALSE;
}
#define PX(v) ((WORD)(((v) * K + 32768) >> 16))
static void figura(Zona *z, Scia *s, WORD t)
{
  BOOL io = z == &M.pg; WORD f = io ? foglioPg() : foglioDi(z), fr, r[4]; Fix x, y; UBYTE c; if (f < 0) return; posto(s, io, t, &x, &y); if (INT(x) > 330 || INT(x) + z->w < -10) return; fr = posa(z, s, f); c = z->f & FR_NOMASKED ? 0 : copre(INT(z->y) + z->h);
  if (io) { if (gMisura(f, fr, r)) gOmbra(PX(x) + (z->w * K >> 1) + K, PX(y) + z->h * K - K, 13 * K * z->w / 48 + (z->w < 40 ? 1 : 0), z->w < 40 ? K : 2 * K + K / 2, c); } else if (z->f & FR_CHARACTER) gOmbra(PX(x) + (z->w * K >> 1), PX(y) + z->h * K - K, 11 * K, 2 * K, c); else if (conOmbra[f] && gMisura(f, fr, r)) gOmbra(PX(x) + r[0] + r[2] / 2, PX(y) + r[1] + r[3] - K, r[2] * 5 / 8, r[2] / 8 + 1, c);
  gFigura(f, fr, PX(x), PX(y), c, tela, TRUE);
}
static LONG fondoZ(Zona *z) { if (M.S->bg == B_METRO) { if (z->d->n == Z_BARRA) return FIX(159); if (z == &M.pg && z->z > FIX(100)) return z->y + FIX(z->h); } return z->z; }
static void scena(WORD t)
{
  static Zona *fila[ZONEMAX + 1]; static Scia *sc[ZONEMAX + 1]; WORD i, j, n = 0, giro; sfondo(); if (M.buio || M.pausa.tipo == PS_FARO) sRimetti(TRUE); else sRimetti(!mostrata); gTaglia(0, 0, SW, SCH);
  for (giro = 0; giro < 2; giro++) for (i = 0; i < M.nz; i++) { Zona *z = &M.zone[i]; WORD f, fr; if (z->d->anim || z->d->t != (giro ? T_GET : T_DOOR) || z->stanza != M.nome || (z->f & FR_REMOVE) || z->r[0] == NO || (f = foglioDi(z)) < 0) continue; fr = giro ? 0 : z->f & FR_CLOSED ? 0 : 1; if ((z->chiave >= 0 && fr >= z->quanti) || (giro && coperto(i))) continue; if (conOmbra[f]) { WORD r[4]; if (gMisura(f, fr, r)) gOmbra(z->r[0] * K + r[0] + r[2] / 2, z->r[1] * K + r[1] + r[3] - K, r[2] * 5 / 8, r[2] / 8 + 1, 0); } gFigura(f, fr, z->r[0] * K, z->r[1] * K, 0, tela, TRUE); }
  for (i = 0; i <= M.nz; i++) { Zona *z = i < M.nz ? &M.zone[i] : &M.pg; Scia *s = i < M.nz ? scie + i : scie + ZONEMAX; LONG v; if (i < M.nz && (!z->d->anim || z->chiave < 0 || z->stanza != M.nome)) continue; if (!mVisibile(z) || (i < M.nz && nascosta(z))) continue; v = fondoZ(z); for (j = n++; j > 0 && fondoZ(fila[j - 1]) > v; j--) { fila[j] = fila[j - 1]; sc[j] = sc[j - 1]; } fila[j] = z; sc[j] = s; }
  for (i = 0; i < n; i++) figura(fila[i], sc[i], t);
  if (M.buio) { if (M.faroAcceso) { Zona *z = mCerca(Z_POLICE); WORD w = z && z->w ? z->w : 48, h = z && z->h ? z->h : 64; gBuio(0, 0, SW, SCH, (M.faro[0] + w / 2) * K, (M.faro[1] + h / 2) * K, w * K / 2, h * K / 2); } else gBuio(0, 0, SW, SCH, 0, 0, 0, 0); }
  if (M.esito >= 0) { sCopre(0, 34 * K, SW, 80 * K); tRiquadro(TESTO(M.esito), 10 * K, 38 * K, SW - 20 * K, TX_BORDO, TRUE, TRUE); }
  if (M.pausa.tipo == PS_DISSOLVE) sLuce((LONG)M.pausa.n * 256 / M.pausa.durata); else if (M.pausa.tipo == PS_SCOSSA) sLuce(200 - (M.pausa.n % 12) * 8);
  if (mano >= 0 && MY < SCH && MY >= 0) gIcona(mano, MX - 12 * K, MY - 12 * K, 0);
}

/* ---------- barra: nome della cosa sotto il puntatore e borsa */
#define CASELLE 10
#define CX0 (14 * K)
#define CW (26 * K)
#define NEI_TITOLI (M.nome == R_IT_INTRO || M.nome == R_IT_FINALE || (M.nome >= R_IT_TITLE1 && M.nome <= R_IT_TITLEDESK && M.S->bg >= 0))
static void barra(void)
{
  if (NEI_TITOLI) { barraDaRifare = FALSE; gRett(0, SCH, SW, SH, CO_NERO); return; }
  WORD i, y = SCH; const char *s = ms() < avvisoFino ? avvisoT : etichetta; barraDaRifare = FALSE; strcpy(etichettaVista, etichetta); gRett(0, y, SW, SH, CO_BARRA); gRett(0, y, SW, y + K, CO_BARRA3); gTaglia(0, 0, SW, SH);
  tScrivi(s, 200, (SW - tLarga(s, 200)) / 2, y + 2 * K, s == avvisoT ? TX_GIALLO : TX_CHIARO); y += 13 * K; if (primoOgg > M.ninv - CASELLE) primoOgg = M.ninv - CASELLE; if (primoOgg < 0) primoOgg = 0;
  for (i = 0; i < CASELLE; i++) { WORD x = CX0 + i * CW, o = primoOgg + i < M.ninv ? M.inv[primoOgg + i] : -1; gRett(x, y, x + CW - K, y + 26 * K, o >= 0 && o == mano ? CO_GIALLO : CO_BARRA2); if (o >= 0) gIcona(o, x + K / 2, y + K, 0); }
  if (primoOgg > 0) tScrivi("<", 1, 3 * K, y + 9 * K, TX_GIALLO); if (primoOgg + CASELLE < M.ninv) tScrivi(">", 1, CX0 + CASELLE * CW + 2 * K, y + 9 * K, TX_GIALLO);
  gRett(SW - 34 * K, y, SW - 2 * K, y + 26 * K, CO_BARRA3); tScrivi(T(MENU), 10, SW - 18 * K - tLarga(T(MENU), 10) / 2, y + 9 * K, TX_CHIARO);
}
static WORD casella(void) { WORD i = (MX - CX0) / CW; if (MY < SCH + 13 * K || MX < CX0 || i >= CASELLE) return -1; i += primoOgg; return i < M.ninv ? i : -1; }
static void nomina(void)                    /* che cosa succede con un clic qui */
{
  WORD i, t; Azione a; char q[160]; q[0] = 0;
  if (MY >= SCH) { i = casella(); if (i >= 0) { const char *n = TESTO(D.nomeO[M.inv[i]]); if (mano >= 0 && mano != M.inv[i]) sprintf(q, "%s%s%s%s", T(USA), TESTO(D.nomeO[mano]), T(CON), n); else strcpy(q, n); } }
  else if (MY >= 0 && MX >= 0 && MX < SW && !M.bloccato && M.S && M.S->sfondo >= 0) {
    if (mIndica(MX / K, MY / K, &t, &a)) { if (mano >= 0) { BOOL chi = a.z ? a.z->d->t == T_SPEAK : FALSE; sprintf(q, "%s%s%s%s", chi ? T(DAI) : T(USA), TESTO(D.nomeO[mano]), chi ? T(A) : T(CON), TESTO(a.z && a.z->d->l >= 0 ? a.z->d->l : t)); } else if (a.z) { WORD *f = D.frasi[a.z->d - D.zone]; strcpy(q, TESTO(f[a.z->d->t == T_DOOR ? !(a.z->f & (FR_CLOSED | FR_LOCKED)) : a.z->d->t == T_GET ? !(a.z->f & FR_FIXED) : 0])); } else strcpy(q, TESTO(t)); }
    else { mNaturale(MX / K, MY / K, &a, NULL); if (mano >= 0) sprintf(q, "%s%s%s...", T(USA), TESTO(D.nomeO[mano]), T(CON)); else if (a.z && (a.t == T_DOOR || a.t == T_COMMAND)) { WORD *f = D.frasi[a.z->d - D.zone]; strcpy(q, TESTO(f[!(a.z->f & (FR_CLOSED | FR_LOCKED))])); } } }
  strcpy(etichetta, q); if (strcmp(etichetta, etichettaVista) || (avvisoFino && ms() >= avvisoFino)) { if (avvisoFino && ms() >= avvisoFino) avvisoFino = 0; barraDaRifare = TRUE; }
}

/* ---------- finestre */
static WORD scegli(const char *titolo, const char **voci, WORD n, WORD cx, WORD cy)      /* elenco di scelte; -1 = niente */
{
  BOOL premuto = FALSE; WORD w = titolo ? 200 * K : 40 * K, h = 8 * K, i, x, y, qui = -2, prima = -3, ht = 0, alto = tAlta + 5 * K; if (titolo) { ht = tRiquadro(titolo, 0, 0, w - 16 * K, TX_CARTA, TRUE, FALSE) + 4 * K; h += ht; } for (i = 0; i < n; i++) { WORD l = tLarga(voci[i], 200) + 22 * K; if (l > w) w = l; } h += n * alto; x = cx - w / 2; y = cy - h / 2; if (x < 4 * K) x = 4 * K; if (x + w > SW - 4 * K) x = SW - 4 * K - w; if (y < 4 * K) y = 4 * K; if (y + h > SH - 4 * K) y = SH - 4 * K - h;
  for (;;) {
    qui = MX > x + 4 * K && MX < x + w - 4 * K && MY >= y + 4 * K + ht && MY < y + 4 * K + ht + n * alto ? (MY - y - 4 * K - ht) / alto : -1;
    if (qui != prima) { prima = qui; gCarta(x, y, x + w, y + h, 0, 0, 0); if (titolo) tRiquadro(titolo, x + 8 * K, y + 6 * K, w - 16 * K, TX_CARTA, TRUE, TRUE); for (i = 0; i < n; i++) { WORD Y = y + 4 * K + ht + i * alto; if (i == qui) gRett(x + 4 * K, Y, x + w - 4 * K, Y + alto - K, CO_GIALLO2); tScrivi(voci[i], 200, x + 10 * K, Y + 2 * K, i == qui ? TX_ROSSO : TX_CARTA); } }
    if (premuto) return qui; quadro(); eventi(); premuto = sin; if (des || esci || tasto == 0x46) return -1; if (tasto >= 2 && tasto <= n + 1) return tasto - 2;
  }
}
static WORD domanda(const char *t, const char *a, const char *b) { const char *v[2]; v[0] = a; v[1] = b; return scegli(t, v, 2, SW / 2, SCH / 2); }
static void aspetta(void) { ULONG da = ms(); for (;;) { quadro(); eventi(); if (tocco() && ms() - da > 150) return; if (esci) return; } }
static WORD mioVolto(void) { static const WORD V[4] = { G_DINO_TALK, G_DONNA_TALK, G_DOUGH_TALK, G_DRKI_TALK }; WORD k; if (M.car < 0) return -1; k = mTrova(M.car == DONNA && M.tras ? G_DONNATRAS_TALK : V[M.car], 0); return k < 0 ? -1 : perImmagine[k]; }
static BOOL volto(WORD f, WORD umore, BOOL destra, WORD y)      /* ritratto nell'angolo; y = fondo */
{
  WORD n = f < 0 ? 0 : gQuante(f), r[4], fr = umore & 15; if (!n) return FALSE; if (fr >= n) fr = n - 1; if (!gMisura(f, fr, r)) return FALSE; gFigura(f, fr, (destra ? SW - 3 * K - r[2] : 3 * K) - r[0], y - r[3] - r[1], 0, tela, TRUE); return TRUE;
}
static void voce(WORD v) { if (v >= 0) aVoce(v); }
static void riquadro(const char *s, WORD x, WORD y, WORD w, WORD punta, WORD py) { WORD h = tRiquadro(s, 0, 0, w - 14 * K, TX_CARTA, FALSE, FALSE) + 10 * K; gCarta(x, y, x + w, y + h, punta, 0, py < 0 ? y + h / 2 - 4 * K : py); tRiquadro(s, x + 7 * K, y + 6 * K, w - 14 * K, TX_CARTA, FALSE, TRUE); }
static void dialogo(void)
{
  Modale *m = &M.md; const Nodo *q = NULL; WORD i, qui = -2, prima = -3, lui = m->zona->d->img == -2 ? mioVolto() : perVolto[m->zona->d - D.zone]; BOOL detta = FALSE, premuto = FALSE;
  while (m->tipo == MD_DIALOGO && !esci) {
    if (m->q != q) {                        /* battuta nuova: domanda e risposte insieme */
      const Risposta *r; q = m->q; detta = m->fase == FASE_DOMANDA; if (detta) { WORD k = 0; r = D.risposte + q->r; voce(q->voce); if (q->rn && r->t >= 0) for (i = 0; i < q->rn && i < 5; i++) if (r[i].cond < 0) k++; if (k) { mAvanti(); } }
      prima = -3; }
    if (m->fase == FASE_RISPOSTE) {
      WORD w = 214 * K, h = 8 * K, a[6], x = 4 * K, y, mio = mioVolto(); for (i = 0; i < m->quante; i++) { a[i] = h; h += tRiquadro(TESTO(m->risposte[i]->t), 0, 0, w - 24 * K, TX_CARTA, FALSE, FALSE) + 3 * K; } a[i] = h; h += 4 * K; y = SH - 4 * K - h; qui = -1; for (i = 0; i < m->quante; i++) if (MX > x && MX < x + w && MY >= y + a[i] && MY < y + a[i + 1]) qui = i; if (m->quante == 1) qui = 0;
      if (qui != prima) { prima = qui; sRimetti(TRUE); scena(256); gRett(0, SCH, SW, SH, CO_BARRA); if (detta) { BOOL c = volto(lui, q->m, FALSE, 97 * K); riquadro(TESTO(q->t), c ? 108 * K : 20 * K, 6 * K, c ? 206 * K : 280 * K, c ? 1 : 0, 40 * K); }
        volto(mio, m->risposte[qui < 0 ? 0 : qui]->m, TRUE, SH - 2 * K);
        gCarta(x, y, x + w, y + h, 2, 0, y + h / 2 - 4 * K); for (i = 0; i < m->quante; i++) { char c[4]; if (m->quante > 1) { sprintf(c, "%d", i + 1); tScrivi(c, 2, x + 7 * K, y + a[i], i == qui ? TX_ROSSO : TX_GRIGIO); } tRiquadro(TESTO(m->risposte[i]->t), x + (m->quante > 1 ? 17 : 8) * K, y + a[i], w - 24 * K, i == qui && m->quante > 1 ? TX_ROSSO : TX_CARTA, FALSE, TRUE); } }
      if (!premuto) { quadro(); eventi(); premuto = sin; if (sin) continue; } i = -1; if (premuto || (m->quante == 1 && tocco())) i = qui; premuto = FALSE; if (tasto >= 2 && tasto <= m->quante + 1) i = tasto - 2; if (i >= 0) { WORD v = m->risposte[i]->voce; aZitto(); rEffetto(EF_TOCCO, 128); if (v >= 0 && aVoce(v)) { ULONG t = ms(); while (aParla() && !esci) { quadro(); eventi(); if (tocco() && ms() - t > 200) break; } aZitto(); } mScegli(i); q = NULL; }
    } else {
      if (prima == -3) { BOOL c; prima = 0; sRimetti(TRUE); scena(256); gRett(0, SCH, SW, SH, CO_BARRA); c = volto(lui, q->m, FALSE, 97 * K); riquadro(TESTO(q->t), c ? 108 * K : 20 * K, 6 * K, c ? 206 * K : 280 * K, c ? 1 : 0, 40 * K); }
      quadro(); eventi(); if (tocco()) { aZitto(); mAvanti(); if (m->fase == FASE_RISPOSTE && m->q == q) { detta = TRUE; prima = -3; } else q = NULL; } }
  }
}
static const WORD TITOLI[7][2] = { {T_TIT1A,T_TIT1B}, {T_TIT2A,T_TIT2B}, {T_TIT3A,T_TIT3B}, {T_TIT4A,T_TIT4B}, {T_TIT5A,T_TIT5B}, {T_TIT6A,T_TIT6B}, {T_CLICCA,-1} };
static void titoli(void)
{
  WORD i, j, n = M.md.titoli ? 1 : 7; static const WORD F[2][4] = { {T_COMPLIMENTI,T_FATTA1,T_FATTA2,T_FATTA3}, {T_COMPLIMENTI,T_FATTE1,T_FATTA3,T_FATTE2} };
  for (i = 0; i < n && !esci; i++) { ULONG da; gRett(0, 0, SW, SH, CO_NERO); if (M.md.titoli) for (j = 0; j < 4; j++) tRiquadro(TESTO(F[M.md.titoli - 1][j]), 0, (70 + j * 20) * K, SW, j ? TX_CHIARO : TX_GIALLO, TRUE, TRUE); else for (j = 0; j < 2; j++) if (TITOLI[i][j] >= 0) tRiquadro(TESTO(TITOLI[i][j]), 0, (95 + j * 18) * K, SW, j ? TX_CHIARO : TX_GIALLO, TRUE, TRUE);
    sLuce(256); da = ms(); for (;;) { quadro(); eventi(); if (tocco() || esci || (i < n - 1 && ms() - da > 4000)) break; } if (tocco()) break; }
}
static void modale(void)
{
  WORD t = M.md.tipo; avvisoFino = 0; etichetta[0] = 0;
  switch (t) {
    case MD_COMMENTO: gBuio(0, 0, SW, SCH, 0, 0, 0, 0); sTocca(0, 0, SW, SCH); gRett(0, SCH, SW, SH, CO_BARRA); { WORD h = tRiquadro(TESTO(M.md.testo), 0, 0, 246 * K, TX_CARTA, FALSE, FALSE) + 10 * K; riquadro(TESTO(M.md.testo), 30 * K, (SH - h) / 2, 260 * K, 0, -1); } voce(M.md.voce); aspetta(); aZitto(); mAvanti(); break;
    case MD_ESAME: { WORD f = M.md.img >= 0 ? perImmagine[M.md.img] : -1, r[4]; const char *s = M.md.testo >= 0 ? TESTO(M.md.testo) : TESTO(M.md.zona->d->l); gRett(0, SCH, SW, SH, CO_BARRA);
      if (f >= 0 && gMisura(f, 0, r)) { WORD h = *s ? tRiquadro(s, 0, 0, 246 * K, TX_CARTA, FALSE, FALSE) + 10 * K : 0, y = (SH - r[3] - 12 * K - h) / 2; if (y < 2 * K) y = 2 * K; gCarta((SW - r[2]) / 2 - 6 * K, y, (SW + r[2]) / 2 + 6 * K, y + r[3] + 12 * K, 0, 0, 0); gFigura(f, 0, (SW - r[2]) / 2 - r[0], y + 6 * K - r[1], 0, tela, FALSE); if (h) riquadro(s, 30 * K, y + r[3] + 13 * K, 260 * K, 0, -1); }
      else { WORD h = tRiquadro(s, 0, 0, 192 * K, TX_CARTA, FALSE, FALSE) + 10 * K, y = SH - 60 * K - h / 2; if (y + h > SH - 4 * K) y = SH - 4 * K - h; volto(mioVolto(), 0, FALSE, SH - 2 * K); riquadro(s, 108 * K, y, 206 * K, 1, -1); } voce(M.md.voce); aspetta(); aZitto(); mAvanti(); break; }
    case MD_DIALOGO: dialogo(); break;
    case MD_SLIDE: { WORD v = M.md.img >= 0 ? perVignetta[M.md.img] : -1, h; const char *s = TESTO(M.md.testo); sfuma(FALSE); gRett(0, 0, SW, SH, CO_NERO); if (v >= 0) gVignetta(v); sTocca(0, 0, SW, SH); h = tRiquadro(s, 0, 0, SW - 16 * K, TX_CHIARO, TRUE, FALSE); if (*s) { WORD y = h > SH - SCH - 4 * K ? SH - h - 2 * K : SCH + (SH - SCH - h) / 2; if (y < SCH) gRett(0, y - 3 * K, SW, SH, CO_NERO); tRiquadro(s, 8 * K, y, SW - 16 * K, TX_CHIARO, TRUE, TRUE); } sLuce(0); sMostra(); sfuma(TRUE); rVignetta(); voce(M.md.voce); aspetta(); aZitto(); sfuma(FALSE); mAvanti(); sColori(colori, 0); if (!stanzaNuova) { sRimetti(TRUE); mostrata = FALSE; } break; }
    case MD_TITOLI: titoli(); mAvanti(); break;
  }
  sRimetti(TRUE); barraDaRifare = TRUE;
}

/* ---------- salvataggi: "salvataggi/auto.X" e "salvataggi/posto.N" */
static UBYTE foto[34000];
static BOOL scrivi(const char *nome) { char p[60]; BPTR f, l; LONG n = mSalva(foto, sizeof foto); BOOL ok = FALSE; if (!n) return FALSE; if ((l = Lock("PROGDIR:salvataggi", ACCESS_READ))) UnLock(l); else if ((l = CreateDir("PROGDIR:salvataggi"))) UnLock(l); sprintf(p, "PROGDIR:salvataggi/%s", nome); if ((f = Open(p, MODE_NEWFILE))) { WORD t[4]; t[0] = 0x4e53; t[1] = mDelPrologo() ? 4 : M.car; t[2] = M.nome; t[3] = 0; ok = Write(f, t, 8) == 8 && Write(f, foto, n) == n; Close(f); if (!ok) DeleteFile(p); } return ok; }
static BOOL testa(const char *nome, WORD *t) { char p[60]; BPTR f; BOOL ok = FALSE; sprintf(p, "PROGDIR:salvataggi/%s", nome); if ((f = Open(p, MODE_OLDFILE))) { ok = Read(f, t, 8) == 8 && t[0] == 0x4e53 && t[2] >= 0 && t[2] < QUANTI_R; Close(f); } return ok; }
static BOOL carica(const char *nome) { char p[60]; LONG n; UBYTE *b; BOOL ok; sprintf(p, "PROGDIR:salvataggi/%s", nome); if (!(b = leggiFile(p, &n))) return FALSE; ok = n > 8 && mCarica(b + 8, n - 8); FreeMem(b, n); return ok; }
static const char *AUTOM[5] = { "auto.dino", "auto.donna", "auto.dough", "auto.drki", "auto.prologo" }, *CHI[4] = { "Dino", "Donna", "Doug", "Dr. Ki" };
static void nomePosto(const char *file, const char *sopra, char *u) { WORD t[4]; if (testa(file, t)) sprintf(u, "%s: %s, %s", sopra, t[1] == 4 ? T(PROLOGO) : CHI[t[1] & 3], TESTO(D.luoghi[t[2]])); else sprintf(u, "%s: %s", sopra, T(VUOTO)); }
static BOOL finestraPosti(BOOL salva)       /* quattro posti a scelta, e gli automatici per riprendere */
{
  static char s[9][100]; static const char *v[10]; static char file[9][24]; WORD i, n = 0, q; WORD t[4]; for (i = 0; i < 4; i++, n++) { char c[24], d[4]; sprintf(file[n], "posto.%d", i + 1); sprintf(d, "%d", i + 1); sprintf(c, T(POSTO), d); nomePosto(file[n], c, s[n]); } if (!salva) for (i = 0; i < 5; i++) if (testa(AUTOM[i], t)) { strcpy(file[n], AUTOM[i]); nomePosto(file[n], T(AUTO), s[n]); n++; } for (i = 0; i < n; i++) v[i] = s[i]; v[n] = T(ANNULLA);
  q = scegli(salva ? T(DOVESALVA) : T(DOVECARICA), v, n + 1, SW / 2, SH / 2); if (q < 0 || q >= n) return FALSE; if (salva) { if (scrivi(file[q])) avviso(T(SALVATA)); else avviso(mPronto() ? T(DISCO) : T(NONSALVA)); return TRUE; } return carica(file[q]);
}
static void scelteLeggi(void) { LONG n; UBYTE *b = leggiFile("PROGDIR:nippon.prefs", &n); if (b) { if (n == sizeof S && *(ULONG *)b == S.magia) memcpy(&S, b, n); FreeMem(b, n); } }
static void scelteScrivi(void) { BPTR f = Open("PROGDIR:nippon.prefs", MODE_NEWFILE); if (f) { Write(f, &S, sizeof S); Close(f); } }

/* ---------- avvisi del motore */
static ULONG salvaFra; void ui_suono(WORD so, WORD ch, BOOL ciclo, WORD fr) { rSuono(so, ch, ciclo); } void ui_fermaSuoni(BOOL tutti) { rFermaSuoni(tutti); } void ui_ambiente(WORD so) {} void ui_musica(WORD m) { rMusica(m); } void ui_fermaMusica(void) { rMusica(-1); }
void ui_cambioStanza(void) { stanzaNuova = TRUE; salvaFra = ms() + 1500; } void ui_oggetto(WORD o, BOOL preso) { WORD i; rOggetto(o, preso); if (!preso && mano == o) mano = -1; if (preso) for (i = 0; i < M.ninv; i++) if (M.inv[i] == o && i >= primoOgg + CASELLE) primoOgg = i - CASELLE + 1; barraDaRifare = TRUE; }
void ui_piena(void) { rEffetto(EF_NIENTE, 150); avviso(T(PIENA)); } void ui_punti(WORD p) {} void ui_fine(WORD chi) { finito = TRUE; fineChi = chi; } void ui_finita(WORD car) { S.finiti |= 1 << car; scelteScrivi(); } void ui_muto(Zona *z) { rEffetto(EF_NIENTE, 150); avviso(T(MUTO)); } void ui_cieca(void) { avviso(T(CIECA)); } void ui_tornello(void) { rEffetto(EF_NIENTE, 150); avviso(T(TORNELLO)); } void ui_autostop(void) { avviso(T(AUTOSTOP)); } void ui_radio(BOOL m) { if (m) { rEffetto(EF_NIENTE, 150); avviso(T(RADIO)); } else rRadio(); } void ui_chiuso(void) { rEffetto(EF_NIENTE, 150); avviso(T(CHIUSO)); }

/* ---------- partita */
static BOOL menuGioco(void)                 /* restituisce TRUE se si torna al menu iniziale */
{
  static char mu[40], vo[40]; const char *v[7]; WORD q; for (;;) { sprintf(mu, T(MUSICA), S.musica ? T(SI) : T(NO)); sprintf(vo, T(VOCI), S.voci ? T(SI) : T(NO)); v[0] = T(RIPRENDI); v[1] = T(SALVA); v[2] = T(CARICA); v[3] = mu; v[4] = vo; v[5] = T(MENU); v[6] = T(ESCI); q = scegli(NULL, v, 7, SW / 2, SCH / 2);
    if (q == 3) S.musica = !S.musica; else if (q == 4) S.voci = !S.voci; else break; aVolumi(S.musica, S.voci); scelteScrivi(); } sRimetti(TRUE); mostrata = FALSE; barraDaRifare = TRUE; scena(256); barra();
  if (q == 1) finestraPosti(TRUE); if (q == 2) finestraPosti(FALSE); if (q == 6) esci = TRUE; sRimetti(TRUE); mostrata = FALSE; barraDaRifare = TRUE; return q == 5;
}
static void clic(BOOL destro)
{
  static ULONG ultimo; Azione p, altre[6]; WORD x = MX / K, y = MY / K, n, i; Azione A[6];
  if (MX < 0 || MX >= SW || MY < 0) return;
  if (MY >= SCH) {
    if (MX >= SW - 34 * K) return; if (MX < CX0 && primoOgg > 0) { primoOgg -= 5; barraDaRifare = TRUE; return; } if (MX >= CX0 + CASELLE * CW && primoOgg + CASELLE < M.ninv) { primoOgg += 5; barraDaRifare = TRUE; return; }
    i = casella(); if (i < 0 || !mPronto()) { mano = -1; barraDaRifare = TRUE; return; } if (destro) { mano = -1; if (!mEsaminaOggetto(M.inv[i])) avviso(TESTO(D.nomeO[M.inv[i]])); } else if (mano >= 0 && mano != M.inv[i]) { WORD o = mano; mano = -1; if (mUnisci(o, M.inv[i]) < 0) ui_muto(NULL); } else if (mano == M.inv[i]) mano = -1; else { mano = M.inv[i]; rEffetto(EF_TOCCO, 128); } barraDaRifare = TRUE; return; }
  if (!mPronto()) return; if (mano >= 0) { WORD o = mano; mano = -1; barraDaRifare = TRUE; if (!destro && !mUsa(o, x, y)) ui_muto(NULL); return; }
  if (destro) { n = mAzioni(x, y, A); for (i = 0; i < n; i++) if (A[i].t == T_EXAMINE) { mFai(A[i].z, x, y); return; } return; }
  n = mNaturale(x, y, &p, altre); if (n && p.z) { const char *v[6]; static char s[6][100]; WORD q; for (i = 0; i <= n && i < 6; i++) { Azione *a = i ? altre + i - 1 : &p; WORD *f = D.frasi[a->z->d - D.zone]; strcpy(s[i], TESTO(f[a->t == T_DOOR ? !(a->z->f & (FR_CLOSED | FR_LOCKED)) : a->t == T_GET ? !(a->z->f & FR_FIXED) : 0])); if (!s[i][0]) strcpy(s[i], a->z->d->l >= 0 ? TESTO(a->z->d->l) : T(USA)); v[i] = s[i]; } q = scegli(NULL, v, n + 1, MX, MY); sRimetti(TRUE); barraDaRifare = TRUE; if (q < 0) return; if (q) p = altre[q - 1]; }
  if (!p.z) mVai(x, y); else if (p.t == T_SCALE_) mVai(p.mx, p.my); else { WORD w = p.z == &M.pg ? 0 : rPrima(p.z); ULONG da = ms(); if (w) while (ms() - da < (ULONG)w) pausa(); mFai(p.z, x, y); } ultimo = ms();
}
static void passi(void)                     /* un suono a ogni appoggio del piede, dalla strada fatta */
{
  static LONG fatti = -1; Scia *s = scie + ZONEMAX; WORD f = foglioPg(), i; const WORD *p; LONG n; static UBYTE conta; if (!M.cammina || f < 0 || !mVisibile(&M.pg)) { fatti = -1; } else for (i = 0, p = camminate + 1; i < camminate[0]; i++, p += 42) if (p[0] == f) { n = (s->strada * 4 / p[41] + 1) / 2; if (fatti < 0) fatti = n; else if (n != fatti) { fatti = n; rPasso(M.car == DONNA && !M.tras); } break; }
  if (!(++conta & 3)) return;
}
static void gioca(void)                     /* la partita gia' cominciata in M, fino alla fine o al ritorno al menu */
{
  ULONG prima = ms(), resto = 0, giu = 0; BOOL svelto = FALSE; finito = FALSE; mano = -1; primoOgg = 0; barraDaRifare = TRUE; etichetta[0] = 0; avvisoFino = 0; aVolumi(S.musica, S.voci);
  while (!esci && !finito) {
    ULONG ora = ms(), dt = ora - prima; prima = ora; if (dt > 150) dt = 150; if (stanzaNuova) { stanzaNuova = FALSE; rStanza(); entra(); prima = ms(); resto = 0; ricordaTutte(); }
    if (M.md.tipo) { if (mostrata || M.S->sfondo < 0 || M.md.tipo == MD_SLIDE) ; else { scena(256); barra(); sMostra(); sColori(colori, 0); sfuma(TRUE); mostrata = TRUE; } if (mostrata && M.S->sfondo >= 0 && M.md.tipo != MD_SLIDE) { sRimetti(TRUE); scena(256); } modale(); prima = ms(); resto = BATTITO; continue; }
    eventi(); if (tasto == 0x46 || (sin && MY >= SCH + 13 * K && MX >= SW - 34 * K)) { if (M.nome >= 0 && NEI_TITOLI) { if (domanda(T(SALTA), T(SALTASI), T(SALTANO)) == 0) mSalta(); sRimetti(TRUE); } else if (menuGioco()) break; prima = ms(); continue; }
    if (sin || des) { if (mSaltabile()) { if (domanda(T(SALTA), T(SALTASI), T(SALTANO)) == 0) mSalta(); sRimetti(TRUE); prima = ms(); } else if (M.cammina) { if (ora - giu < 600) svelto = TRUE; } else { svelto = FALSE; clic(des); } giu = ora; }
    if (!M.cammina && !M.evento) svelto = FALSE; resto += svelto ? dt * 5 / 2 : dt;
    while (resto >= BATTITO && !stanzaNuova && !M.md.tipo && !finito) { resto -= BATTITO; mPasso(); if (!stanzaNuova) { ricordaTutte(); rGuarda(); passi(); } }
    if (stanzaNuova || M.S->sfondo < 0) { if (M.S->sfondo < 0) pausa(); continue; }
    if (salvaFra && ora > salvaFra && mPronto() && M.car >= 0) { salvaFra = 0; scrivi(AUTOM[mDelPrologo() ? 4 : M.car]); }
    nomina(); scena((WORD)(resto * 256 / BATTITO)); if (barraDaRifare) barra(); sMostra(); if (!mostrata) { mostrata = TRUE; sColori(colori, 0); sfuma(TRUE); prima = ms(); } pausa();
  }
  aZitto(); rFermaSuoni(TRUE); rMusica(-1); mano = -1; sfuma(FALSE);
}

/* ---------- menu iniziale */
static const char *LINGUE[4] = { "it", "en", "fr", "de" };
static void lingua(WORD l) { char p[40]; if (l < 0) { struct Library *LocaleBase0 = OpenLibrary("locale.library", 38); l = 1; if (LocaleBase0) { struct Locale *c; WORD i; LocaleBase = (void *)LocaleBase0; if ((c = OpenLocale(NULL))) { for (i = 0; i < 10 && c->loc_PrefLanguages[i]; i++) { const char *n = c->loc_PrefLanguages[i]; if (!strncmp(n, "italiano", 8)) { l = 0; break; } if (!strncmp(n, "english", 7)) { l = 1; break; } if (!strncmp(n, "fran", 4)) { l = 2; break; } if (!strncmp(n, "deutsch", 7)) { l = 3; break; } } CloseLocale(c); } CloseLibrary(LocaleBase0); } } S.lingua = l; sprintf(p, "PROGDIR:dati/testi.%s", LINGUE[l]); if (!testiCarica(p)) { sprintf(p, "PROGDIR:dati/testi.it"); testiCarica(p); } aLingua(l); }
static BOOL menu(void)
{
  static const WORD VX[4] = { 163, 211, 259, 307 }; static const WORD PG[3] = { DOUGH, DONNA, DINO }; static const WORD METE[3] = { META_ESTCARCERE_DOUGH, META_ESTCARCERE_DONNA, META_UFFICIO_DINO }; static const WORD FR[3] = { T_DOUG, T_DONNA, T_DINO }; WORD i, qui, prima = -9; BOOL premuto = FALSE; rMusica(M_MUSIC); fineChi = 0;
rifai: gRett(0, 0, SW, SH, CO_NERO); sLuce(0); gVignetta(-1); sLuce(0); sTocca(0, 0, SW, SH); prima = -9;
  for (;;) {
    const char *v[7]; WORD q[7], n = 0; WORD t[4]; static char s[80]; WORD ult = -1; for (i = 0; i < 5; i++) if (testa(AUTOM[i], t)) ult = i; if (S.finiti == 7) { v[n] = T(FINALE); q[n++] = 1; } v[n] = T(CARICA); q[n++] = 2; v[n] = T(PROLOGO); q[n++] = 3; v[n] = T(LINGUA); q[n++] = 4; v[n] = T(SCHERMO); q[n++] = 5; v[n] = T(ESCI); q[n++] = 6;
    qui = -1; for (i = 0; i < 3; i++) if (MX > VX[i] * K && MX < VX[i + 1] * K - K && MY > 55 * K && MY < 150 * K) qui = 10 + i; for (i = 0; i < n; i++) if (MX > 8 * K && MX < 120 * K && MY >= (60 + i * 15) * K && MY < (60 + i * 15 + 14) * K) qui = i;
    if (qui != prima) { const char *p = qui >= 10 ? TESTO(FR[qui - 10]) : S.prologo ? T(SCEGLI) : T(AIUTO1); for (i = 0; i < n; i++) { WORD y = (60 + i * 15) * K; gRett(8 * K, y, 120 * K, y + 13 * K, i == qui ? CO_GIALLO : CO_BARRA2); tScrivi(v[i], 100, 14 * K, y + 3 * K, i == qui ? TX_CARTA : TX_CHIARO); } gRett(0, 180 * K, SW, SH, CO_NERO); tRiquadro(p, 6 * K, 186 * K, SW - 12 * K, qui >= 10 ? TX_GIALLO : TX_CHIARO, TRUE, TRUE); if (qui < 10) tRiquadro(T(AIUTO2), 6 * K, 197 * K, SW - 12 * K, TX_GRIGIO, TRUE, TRUE); tRiquadro(T(MODIFICATA), 4 * K, SH - (tLarga(T(MODIFICATA), 200) > SW - 8 * K ? 2 : 1) * (tAlta + K) - 2 * K, SW - 8 * K, TX_CHIARO, TRUE, TRUE); sMostra(); if (prima == -9) sfuma(TRUE); prima = qui; }
    if (!premuto) { quadro(); eventi(); premuto = sin; if (esci || tasto == 0x46) return FALSE; continue; } premuto = FALSE; if (qui < 0) continue; rEffetto(EF_TOCCO, 128);
    if (qui >= 10) { i = qui - 10; if (testa(AUTOM[PG[i]], t)) { const char *r[3]; WORD k; r[0] = T(CONTINUA); r[1] = T(DACAPO); r[2] = T(ANNULLA); sprintf(s, "%s: %s", CHI[PG[i]], TESTO(D.luoghi[t[2]])); k = scegli(s, r, 3, SW / 2, SH / 2); if (k == 0 && carica(AUTOM[PG[i]])) return TRUE; if (k != 1) goto rifai; } sfuma(FALSE); mNuova(METE[i]); return TRUE; }
    switch (q[qui]) { case 1: sfuma(FALSE); mNuova(META_ESTGROTTA_DRKI); return TRUE; case 2: if (finestraPosti(FALSE)) return TRUE; goto rifai; case 3: S.prologo = 1; scelteScrivi(); sfuma(FALSE); mNuova(META_FOGNE_DOUGH); return TRUE; case 4: lingua((S.lingua + 1) & 3); scelteScrivi(); prima = -8; break; case 5: { const char *r[4]; WORD k; r[0] = "320x240"; r[1] = "640x480"; r[2] = "ASL..."; r[3] = T(ANNULLA); k = scegli(T(SCHERMO), r, 4, SW / 2, SH / 2); if (k == 0 || k == 1) { S.alta = k; S.modo = 0; cambiaSchermo = TRUE; } else if (k == 2) { ULONG m = sScegli(S.modo ? S.modo : GetVPModeID(&schermo->ViewPort)); if (m) { S.modo = m; cambiaSchermo = TRUE; } } if (cambiaSchermo) { scelteScrivi(); return FALSE; } goto rifai; } case 6: return FALSE; }
  }
}
#ifdef PROVE
void rivedi(const char *file, const char *nome); void provaTesti(void);
#endif
static void errore(const char *s) { static struct EasyStruct e = { sizeof(struct EasyStruct), 0, "Nippon Safes", NULL, "OK" }; e.es_TextFormat = (STRPTR)s; if (IntuitionBase) EasyRequestArgs(NULL, &e, NULL, NULL); }
static void daIcona(void)                   /* prima volta: LINGUA=it|en|fr|de, SCHERMO=ALTA|BASSA, MODO=0x... scritti nell'icona (li mette l'installer) */
{
  struct DiskObject *d; char *t; WORD l; if (!(IconBase = OpenLibrary("icon.library", 37))) return;
  if ((d = GetDiskObject("PROGDIR:NipponSafes"))) { char **tt = (char **)d->do_ToolTypes; if (S.lingua < 0 && (t = FindToolType((STRPTR *)tt, "LINGUA"))) for (l = 0; l < 4; l++) if (!strcmp(t, LINGUE[l])) S.lingua = l; if (S.alta < 0 && (t = FindToolType((STRPTR *)tt, "SCHERMO"))) S.alta = *t == 'A'; if (!S.modo && (t = FindToolType((STRPTR *)tt, "MODO"))) S.modo = strtoul(t, NULL, 0); FreeDiskObject(d); } CloseLibrary(IconBase);
}
static BOOL apri(void)                      /* schermo e disegni nella misura scelta; se la grande non si puo', la piccola */
{
  WORD alta = S.alta; ULONG libera = AvailMem(MEMF_ANY); if (alta < 0) { ULONG id = BestModeID(BIDTAG_NominalWidth, 640, BIDTAG_NominalHeight, 480, BIDTAG_Depth, 8, TAG_DONE); struct DimensionInfo di; alta = FindName(&SysBase->LibList, "cybergraphics.library") && id != INVALID_ID && libera > 7000000; } S.alta = alta;
  { WORD giro; for (giro = 0; giro < 2; giro++, alta = !alta) { gMemoria = alta ? 5000000 : 1500000; if ((LONG)libera / 2 < gMemoria) gMemoria = libera / 2; if (sMemoria(alta ? 2 : 1) && gApri(alta ? "PROGDIR:dati/alta.dat" : "PROGDIR:dati/bassa.dat") && sApri(S.modo)) { S.alta = alta; return TRUE; } sChiudi(); gChiudi(); sLibera(); S.modo = 0; } } return FALSE;      /* l'altra misura, se di questa mancano i disegni, la memoria o lo schermo */
}
#ifdef PROVE
static ULONG memoriaPrima;
#endif
int main(int argc, char **argv)
{
  int male = 0, i; if (!(GfxBase = (struct GfxBase *)OpenLibrary("graphics.library", 39))) return 20; if (!(IntuitionBase = (struct IntuitionBase *)OpenLibrary("intuition.library", 39))) { CloseLibrary((struct Library *)GfxBase); return 20; }
  if (OpenDevice("timer.device", UNIT_VBLANK, (struct IORequest *)&tr, 0)) return 20; TimerBase = tr.tr_node.io_Device; if ((portaTimer = CreateMsgPort())) tr.tr_node.io_Message.mn_ReplyPort = portaTimer; { struct EClockVal v; eclock = ReadEClock(&v); }
#ifdef PROVE
  memoriaPrima = AvailMem(MEMF_ANY);
#endif
  scelteLeggi(); daIcona(); if (!(GfxBase->ChipRevBits0 & GFXF_AA_LISA) && !FindName(&SysBase->LibList, "cybergraphics.library")) SetChipRev(SETCHIPREV_BEST);      /* partendo dal disco senza SetPatch i chip AGA sono ancora spenti */
  for (i = 1; i < argc; i++) { if (!strcmp(argv[i], "ALTA")) S.alta = 1; if (!strcmp(argv[i], "BASSA")) S.alta = 0; if (!strncmp(argv[i], "LINGUA=", 7)) { WORD l; for (l = 0; l < 4; l++) if (!strcmp(argv[i] + 7, LINGUE[l])) S.lingua = l; } }
  if (!datiCarica("PROGDIR:dati/gioco.dat") || !mPrepara()) { errore("dati/gioco.dat?"); male = 20; } else { mAzzera(); M.finiti = S.finiti; aApri("PROGDIR:dati", 0); lingua(S.lingua); aVolumi(S.musica, S.voci);
    do { cambiaSchermo = FALSE; if (!apri()) { errore("AGA / RTG 256: 320x240, 2 MB"); male = 20; break; } sColori(colori, 0);
      for (i = 1; i < argc; i++) if (!strncmp(argv[i], "PROVA=", 6)) { WORD n = atoi(argv[i] + 6); mNuova(n); gioca(); } else if (!strncmp(argv[i], "RIPRENDI=", 9) && carica(argv[i] + 9)) gioca();      /* per le prove */
#ifdef PROVE
      for (i = 1; i < argc; i++) { if (!strncmp(argv[i], "FINO=", 5)) rivediFino = atol(argv[i] + 5); if (!strncmp(argv[i], "RIVEDI=", 7)) rivedi(argv[i] + 7, argv[i] + 7); if (!strcmp(argv[i], "TESTI")) provaTesti(); }
#endif
      while (!esci && menu()) { M.finiti |= S.finiti; gioca(); } if (disegno) { FreeMem(disegno, (LONG)SW * SCH); disegno = NULL; } sChiudi(); gChiudi(); sLibera(); } while (cambiaSchermo && !esci); aChiudi(); }
  mLibera(); datiLibera();
#ifdef PROVE
  Delay(10); printf("fotogrammi %ld, memoria persa: %ld byte\n", (long)fotogrammi, (long)(memoriaPrima - AvailMem(MEMF_ANY)));
#endif
  CloseDevice((struct IORequest *)&tr); if (portaTimer) DeleteMsgPort(portaTimer); CloseLibrary((struct Library *)IntuitionBase); CloseLibrary((struct Library *)GfxBase); return versione[0] ? male : 1;
}
