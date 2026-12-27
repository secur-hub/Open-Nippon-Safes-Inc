/* Nippon Safes, versione Amiga modificata - logica di gioco.
   Traduzione in C di gioco/motore.js: stesse funzioni, stessi nomi, stesse decisioni. I commenti sulle scelte stanno la'.
   La prova strumenti/amiga/prova_motore.py gioca le storie intere con tutti e due e confronta ogni mossa. */
#include <exec/memory.h>
#include <proto/exec.h>
#include <string.h>
#include "motore.h"
Motore M;
static UBYTE *mappa, *isole, *da8; static UWORD *coda; static BOOL conMappa;      /* pavimento (8000), pezzi di pavimento (64000), ricerca della strada */
#define ASS(v) ((v) < 0 ? -(v) : (v))
#define SEGNOG 0x8000
#define PIEDE_X (INT(M.pg.x) + (M.pg.w >> 1))
#define PIEDE_Y (INT(M.pg.y) + M.pg.h)
static const ZonaD PGD = { Z_YOURSELF, 1, T_YOU, FR_ACTIVE | FR_NONAME | FR_CHARACTER, 0, {NO,0,0,0}, -1, -1, -1, -1, -1, -1, NO, 0, NO, 0, -1, -1, -1, -1, -1, 0, 0, 0, -1, 0, -1, -1, -1, {0,0,0}, -1, -1 };
#define BG (M.S ? M.S->bg : -1)
#define LABO1 (M.nome == R_DINOIT_LABO1)
#define PARCO17 (M.nome == R_DINOIT_PARCO17 || M.nome == R_DOUGHIT_PARCO17 || M.nome == R_IT_PARCO17)
#define TITOLO(n) ((n) == R_IT_INTRO || (n) == R_IT_TITLE1 || (n) == R_IT_TITLE2 || (n) == R_IT_TITLE3 || (n) == R_IT_TITLE4 || (n) == R_IT_TITLEDESK)
#define BGPARCO(b) ((b) == B_PARCO1 || (b) == B_PARCO2 || (b) == B_PARCO3 || (b) == B_PARCO4)

static void esegui(WORD c, WORD n, Zona *zona); static void suona(Zona *z); static void camminaVerso(WORD tx, WORD ty); static void chiama(WORD n, Zona *zona); static void avviaZona(Zona *z);
static void vaiStanza(WORD k, WORD pg);

/* ---------- segni */
#define HA(v, f) ((v)[(f) >> 5] >> ((f) & 31) & 1)
#define METTI(v, f) ((v)[(f) >> 5] |= 1UL << ((f) & 31))
#define TOGLI(v, f) ((v)[(f) >> 5] &= ~(1UL << ((f) & 31)))
#define L (M.loc[M.nome])
BOOL mSegno(BOOL g, WORD f) { return g ? HA(M.gl, f) : M.nome < 0 ? FALSE : HA(L, f); }
static BOOL vale(WORD i)
{
  const WORD *p; const ULONG *s; WORD n; if (i < 0) return TRUE; p = D.parole + i; s = p[0] ? M.gl : L; n = p[1]; p += 2;
  for (; n > 0; n--, p++) if (HA(s, *p & 0x7fff) != ((*p & SEGNOG) ? 1 : 0)) return FALSE; return TRUE;
}

/* ---------- partenza */
BOOL mPrepara(void) { mappa = AllocMem(8000, MEMF_ANY | MEMF_CLEAR); isole = AllocMem(64000, MEMF_ANY); da8 = AllocMem(64000, MEMF_ANY); coda = AllocMem(128000, MEMF_ANY); return mappa && isole && da8 && coda; }
void mLibera(void) { if (mappa) FreeMem(mappa, 8000); if (isole) FreeMem(isole, 64000); if (da8) FreeMem(da8, 64000); if (coda) FreeMem(coda, 128000); }
void mAzzera(void)
{
  WORD f = M.finiti; UBYTE g = M.giroDovuto; memset(&M, 0, sizeof M); M.finiti = f; M.giroDovuto = g;
  M.car = -1; M.nome = -1; M.prima = -1; M.cambio = -1; M.musicaScelta = M.musicaOra = M.finto = -1; M.foglio = M.esito = -1; M.andava = -1; M.base = -1;
  M.pg.d = &PGD; M.pg.stanza = -1; M.pg.f = PGD.f; M.pg.w = 48; M.pg.h = 64; M.pg.img = M.pg.chiave = -1; M.pg.r[0] = NO;
}
void mNuova(WORD meta) { mAzzera(); mCambiaStanza(meta); }
BOOL mDelPrologo(void) { return M.prima == R_DOUGHIT_FOGNE || (M.nome >= 0 && TITOLO(M.nome)); }

/* ---------- immagini */
WORD mTrova(WORD img, WORD disk) { return img < 0 ? -1 : D.trova[img][disk < 0 ? 0 : disk]; }
static WORD nomePg(void) { return M.finto >= 0 ? M.finto : D.uomini[M.car * 4 + (M.mini ? 2 : 0) + (M.tras ? 1 : 0)]; }
static void misuraPg(void) { WORD n = nomePg(), k = mTrova(n, 0); if (k >= 0) { M.pg.w = D.immagini[k].w; M.pg.h = D.immagini[k].h; M.pg.quanti = D.immagini[k].n; } M.pg.img = n; M.pg.chiave = k; }
static void viva(Zona *o, const ZonaD *z, WORD stanza)
{
  memset(o, 0, sizeof *o); o->d = z; o->stanza = stanza; o->f = z->f; memcpy(o->r, z->r, 8); o->img = z->img; o->chiave = -1;
  if (z->anim) { o->x = FIX(z->p[0]); o->y = FIX(z->p[1]); o->z = FIX(z->p[2]); }
}
static void misura(Zona *z)
{
  WORD k = mTrova(z->img, M.S->disk), i; z->chiave = k; if (k >= 0) { z->w = D.immagini[k].w; z->h = D.immagini[k].h; z->quanti = D.immagini[k].n; } else z->w = z->h = z->quanti = 0;
  if (z->d->anim && z->d->prog >= 0) { const Programma *p = D.prog + z->d->prog; for (i = 0; i < p->vn; i++) z->var[i] = FIX(D.vars[p->v + i].v); z->ip = 0; z->giri = 0; z->giro = 0; }
}
static void impostaPg(WORD i)
{
  const Pg *p = D.pg + i; if (p->tras) M.tras = 1;
  if (p->car < 0) { M.finto = mTrova(p->img, M.S ? M.S->disk : 0) >= 0 ? p->img : -1; misuraPg(); return; }
  M.finto = -1; M.mini = p->mini;
  if (p->car != M.car) {
    static const WORD COM[4] = { R_DINOIT_COMMON, R_DONNAIT_COMMON, R_DOUGHIT_COMMON, R_DRKIIT_COMMON }; const StanzaD *S; WORD n;
    M.car = p->car; S = D.stanze + COM[M.car]; M.nc = S->zn; for (n = 0; n < M.nc; n++) viva(&M.com[n], D.zone + S->z + n, COM[M.car]);
  }
  misuraPg();
}

/* ---------- pavimento */
BOOL mLibero(WORD x, WORD y) { LONG n = (LONG)y * 320 + x; return conMappa && n >= 0 && n < 64000 && (mappa[n >> 3] >> (7 - (n & 7)) & 1); }
static void faiIsole(void)              /* pezzi di pavimento separati: si numerano le strisce orizzontali e si uniscono quelle che si toccano */
{
  static UBYTE su[256]; WORD x, y, n = 0, i; UBYTE *r = isole, *a; if (M.isolePronte) return; M.isolePronte = TRUE; memset(isole, 0, 64000); if (!conMappa) return;
  for (y = 0; y < 200; y++, r += 320) for (x = 0; x < 320;) {
    WORD x0, u, m = 0; if (!mLibero(x, y)) { x++; continue; } x0 = x; while (x < 320 && mLibero(x, y)) x++;
    if (y) { a = r - 320; for (u = x0 ? x0 - 1 : 0; u <= x && u < 320; u++) if (a[u]) { WORD q = a[u]; while (su[q] != q) q = su[q]; if (!m) m = q; else if (q != m) { if (q < m) { su[m] = q; m = q; } else su[q] = m; } } }
    if (!m) { if (n < 255) n++; m = n; su[m] = m; } memset(r + x0, m, x - x0);
  }
  for (i = 1; i <= n; i++) { WORD q = i; while (su[q] != q) q = su[q]; su[i] = q; } su[0] = 0; { LONG k; for (k = 0; k < 64000; k++) isole[k] = su[isole[k]]; }
}

/* ---------- stanze */
void mCambiaStanza(WORD meta)
{
  const Meta *m = D.mete + meta; M.cambio = -1;
  if (m->slide >= 0) {
    if (m->asfalto) METTI(M.gl, F_ASFALTO);
    memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_SLIDE; M.md.img = mTrova(m->slide, 0); M.md.testo = M.S ? M.S->slide : -1; M.md.voce = M.S ? M.S->vslide : -1; M.md.poi = POI_META; M.md.meta = m->poi; return;
  }
  if (m->pg >= 0) impostaPg(m->pg); vaiStanza(m->r[M.car < 0 ? 4 : M.car], -1);
}
static void vaiStanza(WORD k, WORD pg)
{
  const StanzaD *S; WORD i, n; BOOL gia, con; WORD in[3]; if (pg >= 0) impostaPg(pg); if (k < 0) { M.errore = 1; return; }
  for (i = n = 0; i < M.nz; i++) { Zona *z = &M.zone[i]; if (!z->d->anim && z->r[0] != NO && (z->r[1] == -1 || z->r[0] == -2) && z->stanza != k) { if (i != n) M.zone[n] = *z; n++; } }
  S = D.stanze + k; M.nome = k; M.S = S; M.ns = 0; M.cammina = FALSE; M.evento = M.attesa = NULL; M.cambio = -1; M.trappola = M.portaFatta = NULL;
  M.sarc = 0; M.nt = 0; M.buio = 0; M.faroAcceso = 0; M.foglio = -1; M.tratto = 0; M.esito = -1; M.tagliata = 0; M.pausa.tipo = 0; ui_segno(-1, 0, 0, 0, 0);
  for (i = 0; i < S->zn; i++) viva(&M.zone[n + i], D.zone + S->z + i, k); M.nz = n + S->zn;
  for (i = 0; i < M.nz; i++) misura(&M.zone[i]); for (i = 0; i < M.nc; i++) misura(&M.com[i]);
  gia = M.vista[k]; if (!gia) { WORD *p = D.parole + S->f0; M.vista[k] = 1; if (M.prima < 0) M.prima = k; memset(M.loc[k], 0, sizeof M.loc[k]); for (i = 1; i <= p[0]; i++) METTI(M.loc[k], p[i]); } else METTI(M.loc[k], F_VISITED);
  M.isolePronte = FALSE; if ((conMappa = S->mappa >= 0)) apriLZ4(D.mappe + ((ULONG *)D.mappe)[S->mappa], mappa, 8000);
  con = M.conInizio; memcpy(in, M.inizio, 6); M.conInizio = FALSE; if (!con && S->sx != NO) { con = TRUE; in[0] = S->sx; in[1] = S->sy; in[2] = S->sf; }
  if (con) { M.pg.x = FIX(in[0]); M.pg.y = FIX(in[1]); M.pg.fr = FIX(in[2] < 0 ? 0 : in[2]); }
  if (S->musica >= 0) M.musicaScelta = S->musica;
  misuraPg(); M.pg.z = M.pg.y + FIX(M.pg.h);
  if (con && in[2] < 0) { static const WORD V[2][4] = { {0,7,14,17}, {0,9,18,21} }; const WORD *v = V[M.pg.quanti == 24]; WORD x = in[0] + (M.pg.w >> 1); M.pg.fr = FIX(x >= 215 ? v[1] : x > 105 && BGPARCO(S->bg) && M.andava >= 0 ? v[M.andava] : 0); }
  M.andava = -1; M.ncicli = 0; ui_fermaSuoni(TRUE); ui_cambioStanza();
  if (k == R_DOUGHIT_PACINKO && !mHa(O_PALLINA) && !mHa(O_PALLINE) && !mHa(O_VASOPALLE) && !(HA(L, F_GOTSIGARI) && HA(M.gl, F_CONTAPALLE))) TOGLI(L, F_GOTPALLINA);
  if (k == R_DOUGHIT_ENDTGZ && mHa(O_BIGLIETTOSUMO)) METTI(M.gl, F_MONASTERO);
  if (k == R_DONNAIT_CASADOUGH && HA(M.gl, F_FINITO)) TOGLI(M.gl, F_MANDATO);
  esegui(S->c, S->cn, NULL);
  if (k == R_DONNAIT_RESINT && HA(L, F_FINE)) mCerca(Z_KATANA)->f |= FR_REMOVE;
  if (k == R_DONNAIT_RESEST && HA(L, F_ASSUNTA) && !M.vista[R_DONNAIT_RESINT]) mCerca(Z_RESIDENZA)->f &= ~FR_CLOSED;
  if (S->bg == B_TITLEDESK) M.buio = 0;
  if (S->suono >= 0) ui_ambiente(S->suono);
  if (S->com >= 0 && !gia) { memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_COMMENTO; M.md.testo = S->com; M.md.voce = S->vcom; M.md.img = -1; M.md.poi = POI_AC; } else esegui(S->ac, S->acn, NULL);
}

/* ---------- comandi */
Zona *mCerca(WORD n)
{
  WORD i; if (n == Z_YOURSELF) return &M.pg;
  for (i = 0; i < M.nz; i++) if (M.zone[i].d->n == n && !M.zone[i].d->anim && M.zone[i].stanza == M.nome) return &M.zone[i];
  for (i = M.nz - 1; i >= 0; i--) if (M.zone[i].d->n == n) return &M.zone[i];
  for (i = M.nc - 1; i >= 0; i--) if (M.com[i].d->n == n) return &M.com[i];
  return NULL;
}
static BOOL segni(const Comando *c)      /* SET, CLEAR, TOGGLE */
{
  const WORD *p = D.parole + c->a; WORD n = c->b;
  for (; n > 0; n--, p++) { WORD f = *p & 0x7fff; ULONG *s = (*p & SEGNOG) ? M.gl : L; if (c->c == CM_SET) METTI(s, f); else if (c->c == CM_CLEAR) TOGLI(s, f); else s[f >> 5] ^= 1UL << (f & 31); } return TRUE;
}
static void ronzio(void) { Zona *z; M.ncicli = 0; ui_fermaSuoni(FALSE); if ((z = mCerca(Z_LABO1SND))) suona(z); }
static BOOL prendi(Zona *z); static void togli(WORD o); static void metti(WORD o);
static void esegui(WORD c0, WORD n, Zona *zona)
{
  for (n--; n >= 0; n--) {
    const Comando *c = D.comandi + c0 + n; Zona *z; if (!vale(c->cond)) continue; M.fatti++;
    if (c->c <= CM_TOGGLE) { segni(c); continue; }
    z = c->c == CM_LOCATION || c->c == CM_CALL || c->c == CM_DROP || c->c == CM_MOVE || c->c == CM_QUIT ? NULL : mCerca(c->a);
    switch (c->c) {
      case CM_START: if (z) z->f |= FR_ACTING; break;
      case CM_STOP: if (z) { if (z->d->n == Z_SPOSTA && (z->f & FR_ACTING) && LABO1) ronzio(); z->f &= ~FR_ACTING; } break;
      case CM_SPEAK: if (z && z->d->t == T_HEAR) suona(z); else if (z && c->a != Z_PWD) M.attesa = z; break;
      case CM_GET: if (z && z->d->t == T_HEAR) { if (M.nome != R_DOUGHIT_PACINKOEXA && z->d->n != Z_FRAN) suona(z); } else if (z) { z->f &= ~FR_FIXED; if (prendi(z)) esegui(z->d->c, z->d->cn, z); } break;
      case CM_LOCATION: M.cambio = c->a; break;
      case CM_OPEN: if (z) z->f &= ~FR_CLOSED; break;
      case CM_CLOSE: if (z) z->f |= FR_CLOSED; break;
      case CM_ON: if (z) { z->f &= ~FR_REMOVE; z->f |= FR_ACTIVE; } break;
      case CM_OFF: if (z) z->f |= FR_REMOVE; break;
      case CM_CALL: chiama(c->a, zona); break;
      case CM_DROP: if (c->a == O_VASO && zona && zona->d->n == Z_VASOBARA2) { togli(O_VASOPALLE); prendi(mCerca(Z_PALLINE)); } else togli(c->a); break;
      case CM_MOVE: camminaVerso(c->a, c->b); break;
      case CM_QUIT: M.finita = 1; ui_fine(-1); break;
    }
  }
}

static void trasla(WORD n, WORD d, WORD su)
{
  static const WORD E[5][2] = { {Z_SARC1,Z_SARC1EXA}, {Z_SARC2,Z_SARC2EXA}, {Z_SARC3,Z_SARC3EXA}, {Z_SARC4,Z_SARC4EXA}, {Z_SARC5,Z_SARC5EXA} }; WORD i, j;
  for (i = 0; i < 5; i++) if (E[i][0] == n) for (j = 0; j < 2; j++) { Zona *z = mCerca(E[i][j]); z->r[0] += d; z->r[2] += d; z->r[1] -= su; z->r[3] -= su; }
}
static void spostaSarcofago(Zona *zona)
{
  static const WORD A[5][2] = { {Z_SARC1,Z_SARC1ANI}, {Z_SARC2,Z_SARC2ANI}, {Z_SARC3,Z_SARC3ANI}, {Z_SARC4,Z_SARC4ANI}, {Z_SARC5,Z_SARC5ANI} }, X[5] = { 35, 68, 101, 134, 167 }; WORD i, j; Zona *P = mCerca(Z_SPOSTA);
  if (!M.sarc) { M.sarc = 1; M.sarcLibero = 200; M.sarcMossa = 0; }
  if (!M.sarcMossa) {
    WORD x = zona->r[0], d = M.sarcLibero - x, su = d / 20; Zona *a = NULL; for (i = 0; i < 5; i++) if (A[i][0] == zona->d->n) a = mCerca(A[i][1]);
    M.sarcMossa = 1; M.sarcN = zona->d->n; M.sarcD = d; M.sarcSu = su; P->z = FIX(M.sarcLibero); P->fr = FIX(zona->r[1] - su); P->x = FIX(ASS(d) >> 1); P->y = FIX(d > 0 ? 2 : -2); M.sarcLibero = x;
    if (a) { a->x = FIX(x); a->y = FIX(zona->r[1]); if (a->d->prog >= 0) { const Programma *p = D.prog + a->d->prog; for (j = 0; j < p->vn; j++) if (D.vars[p->v + j].n == V_DELTAY) a->var[j] = 0; } } return;
  }
  M.sarcMossa = 0; trasla(M.sarcN, M.sarcD, M.sarcSu);
  for (i = 0; i < 5; i++) if (mCerca(A[i][0])->r[0] != X[i]) return; mCerca(Z_FINITO)->f |= FR_ACTIVE | FR_ACTING; METTI(L, F_FINITO);
}
static void titoli(WORD quali, WORD poi) { memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_TITOLI; M.md.titoli = quali; M.md.poi = poi; M.md.img = M.md.testo = M.md.voce = -1; }
static void chiama(WORD n, Zona *zona)
{
  static WORD puntaX, puntaY; Zona *h;
  switch (n) {
    case C_SCORE: M.punti += 5; ui_punti(M.punti); break;
    case C_OFFMOUSE: M.bloccato = 1; break;
    case C_ONMOUSE: h = mCerca(Z_FINITO); M.bloccato = BG == B_MUSEUM && h && (h->f & FR_ACTING); break;
    case C_MOVESARC: spostaSarcofago(zona); break;
    case C_STARTMUSIC: M.musicaOra = M.musicaScelta; ui_musica(M.musicaScelta); break;
    case C_CLOSEMUSIC: M.musicaOra = -1; ui_fermaMusica(); break;
    case C_OFFSOUND: M.ncicli = 0; ui_fermaSuoni(FALSE); break;
    case C_TRASFORMATA: M.tras = !M.tras; misuraPg(); break;
    case C_CONTAFOGLIE: if (++M.foglie >= 6) METTI(M.gl, F_SFOGLIATO); break;
    case C_ZEROFOGLIE: M.foglie = 0; break;
    case C_RIDUX: M.mini = 1; misuraPg(); break;
    case C_FINITO: {
      ULONG s[SEGNIL]; BOOL tutte; M.finiti |= 1 << M.car; ui_finita(M.car); tutte = (M.finiti & 7) == 7; memcpy(s, L, sizeof s);
      M.ninv = 0; memset(M.gl, 0, sizeof M.gl); memset(M.loc, 0, sizeof M.loc); memset(M.vista, 0, sizeof M.vista); memcpy(L, s, sizeof s); M.vista[M.nome] = 1; M.prima = M.nome; M.foglie = 0; M.tras = 0;
      titoli(tutte ? 2 : 1, tutte ? POI_FINALE : POI_FINITA); break; }
    case C_PROJECTOR: M.buio = 1; if (M.faroAcceso) { M.faro[0] = 110; M.faro[1] = 25; } else { M.faroAcceso = 1; M.faro[0] = 20; M.faro[1] = 50; M.pausa.tipo = PS_FARO; M.pausa.n = 0; M.pausa.durata = 210; } break;
    case C_HBON: M.buio = 1; break;
    case C_HBOFF: M.buio = 0; break;
    case C_FADE: M.pausa.tipo = PS_DISSOLVE; M.pausa.n = 0; M.pausa.durata = 19; break;
    case C_FRANKENSTAIN: M.pausa.tipo = PS_SCOSSA; M.pausa.n = 0; M.pausa.durata = 36; break;
    case C_STARTINTRO: M.bloccato = 1; break;
    case C_ENDINTRO: ui_fermaMusica(); M.bloccato = 0; titoli(0, POI_INTRO); break;
    case C_ENDCOMMENT: if (M.S->fine >= 0) { memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_COMMENTO; M.md.testo = M.S->fine; M.md.voce = M.S->vfine; M.md.img = -1; } break;
    case C_MOVESHEET: if (M.foglio < 0) M.foglio = 319; if (M.foglio > 66) M.foglio -= 16; break;
    case C_SKETCH: if (M.tratto >= TRATTI) break; if (!M.tratto) { puntaX = 100; puntaY = 50; } ui_segno(0, puntaX, puntaY, TRATTO[M.tratto][0], TRATTO[M.tratto][1]); puntaX = TRATTO[M.tratto][0]; puntaY = TRATTO[M.tratto][1]; M.tratto++; if ((h = mCerca(Z_RIGHTHAND))) { h->x = FIX(puntaX); h->y = FIX(puntaY - 20); } break;
    case C_SHADE: if ((h = mCerca(Z_RIGHTHAND))) ui_segno(1, INT(h->x) - 36, INT(h->y) - 36, INT(h->x), INT(h->y) - 13); break;
    case C_SETMASK: M.tagliata = 1; break;
    case C_TESTRESULT: M.esito = M.S->slide; break;
  }
}

/* ---------- borsa */
static WORD quanti(WORD o) { WORD i, n = 0; for (i = 0; i < M.ninv; i++) if (M.inv[i] == o) n++; return n; }
BOOL mHa(WORD o) { return quanti(o) > 0; }
static void metti(WORD o) { if (M.ninv < BORSA) M.inv[M.ninv++] = o; ui_oggetto(o, TRUE); }
static void togli(WORD o) { WORD i; for (i = 0; i < M.ninv; i++) if (M.inv[i] == o) { for (M.ninv--; i < M.ninv; i++) M.inv[i] = M.inv[i + 1]; ui_oggetto(o, FALSE); return; } }
static WORD basta(WORD o)               /* quanti doppioni bastano */
{
  static const WORD UNO[] = { O_DISK1, O_DISK2, O_DISK3, O_DISK4, O_NIPPON, O_MAX, O_XXX, O_CPL, O_PESCI, O_COLLA }; WORD i;
  for (i = 0; i < 10; i++) if (UNO[i] == o) return 1; return o == O_PALLINA ? 4 : o == O_PALLINE ? 3 : 99;
}
static BOOL respinge(Zona *z) { return z->d->n == Z_ENTRATA && M.nome == R_DRKIIT_HOTSUSHI && !HA(L, F_CRAVATTA); }
static void porta(Zona *z) { if (respinge(z)) { z->f |= FR_CLOSED; return; } if (!(z->f & FR_LOCKED)) z->f ^= FR_CLOSED; }
static BOOL prendi(Zona *z)
{
  WORD o = z->d->ic, i; if (z->d->t != T_GET) { if (z->d->t == T_DOOR) porta(z); return TRUE; } if (z->f & FR_FIXED) return TRUE;
  if (o >= 0 && quanti(o) >= basta(o)) { z->f |= FR_REMOVE; return TRUE; }
  if (M.ninv >= POSTI) { WORD d = -1; for (i = 0; i < M.ninv && d < 0; i++) { WORD b = basta(M.inv[i]); if (b < 99 && quanti(M.inv[i]) > b) d = M.inv[i]; } if (d < 0) { ui_piena(); return FALSE; } togli(d); }
  if (o >= 0) metti(o); z->f |= FR_REMOVE; return TRUE;
}
static BOOL contenitore(Zona *z) { return z->d->t == T_DOOR && !z->d->anim && z->d->loc < 0 && !(z->f & FR_LOCKED) && (z->d->at & 1); }
static void allinea(Zona *z)
{
  const Comando *C = D.comandi + z->d->c, *t = NULL; WORD i, j, k, n = z->d->cn; for (i = 0; i < n && !t; i++) if (C[i].c == CM_TOGGLE) t = C + i; if (!t) return;
  for (j = 0; j < t->b; j++) { WORD f = D.parole[t->a + j]; if (f & SEGNOG) continue;
    for (i = 0; i < n; i++) if (C[i].c == CM_ON && C[i].cond >= 0 && !D.parole[C[i].cond]) { const WORD *p = D.parole + C[i].cond; BOOL si = FALSE; for (k = 0; k < p[1]; k++) if ((p[2 + k] & 0x7fff) == f) { si = TRUE; if (p[2 + k] & SEGNOG) TOGLI(L, f); else METTI(L, f); break; } if (si) break; } }
}
static BOOL cieca(Zona *z) { return z && z->d->loc >= 0 && D.mete[z->d->loc].asfalto && HA(M.gl, F_ASFALTO); }
/* giro delle zone cliccabili nell'ordine giusto: dall'ultima della stanza alla prima comune */
static Zona *zonaN(WORD i) { if (i < M.nz) return &M.zone[M.nz - 1 - i]; i -= M.nz; return i < M.nc ? &M.com[M.nc - 1 - i] : NULL; }
#define PER_ZONE(z, i) for (i = 0; (z = zonaN(i)); i++) if (!z->d->anim)
WORD mUnisci(WORD a, WORD b)
{
  Zona *z; WORD i; if (!mPronto() || (a == b && quanti(a) < 2)) return -1;
  PER_ZONE(z, i) if (!(z->f & FR_REMOVE) && z->d->t == T_MERGE && ((z->d->o1 == a && z->d->o2 == b) || (z->d->o1 == b && z->d->o2 == a))) { togli(z->d->o1); togli(z->d->o2); metti(z->d->o3); esegui(z->d->c, z->d->cn, z); return z->d->o3; }
  return -1;
}

/* ---------- che cosa c'e' in un punto. tipo < 0 e o < 0 = niente in mano; tipo = quel verbo; o = quell'oggetto */
BOOL mVisibile(const Zona *z) { return (z->f & (FR_ACTIVE | FR_REMOVE)) == FR_ACTIVE; }
static BOOL adatta(const Zona *z, WORD tipo, WORD o) { return o >= 0 ? z->d->o == o : tipo >= 0 ? z->d->t == tipo && z->d->o < 0 : z->d->o < 0; }
Zona *mColpisci(WORD tipo, WORD o, WORD x, WORD y)
{
  static const WORD LARGHE[4][6] = { {B_CAVEAU,Z_ANTI,70,43,95,62}, {B_CAVEAU,Z_ANTI2,141,43,166,62}, {B_CAVEAU,Z_ANTI3,213,43,238,62}, {B_LABO1,Z_NOCOLPO,-2,-2,100,200} };
  Zona *z, *v = NULL; WORD i, j; Fix X = FIX(x), Y = FIX(y); const Zona *p = &M.pg; BOOL suPg = X > p->x && X < p->x + FIX(p->w) && Y > p->y && Y < p->y + FIX(p->h);
  PER_ZONE(z, i) {
    const WORD *r = z->r; if ((z->f & FR_REMOVE) || r[0] == NO || z->d->t == T_MERGE || !adatta(z, tipo, o)) continue;
    if (o >= 0) for (j = 0; j < 4; j++) if (LARGHE[j][0] == BG && LARGHE[j][1] == z->d->n) r = LARGHE[j] + 2;
    if ((x > r[0] && x < r[2] && y > r[1] && y < r[3]) || (r[0] == -1 && suPg)) return z;
  }
  for (i = 0, z = M.zone; i < M.nz; i++, z++) if (z->d->anim && X > z->x && X < z->x + FIX(z->w) && Y > z->y && Y < z->y + FIX(z->h) && (!v || z->z < v->z) && mVisibile(z) && adatta(z, tipo, o)) v = z;
  return v;
}
BOOL mPronto(void) { return !M.md.tipo && !M.pausa.tipo && !M.bloccato && !M.cammina && !M.evento && !M.attesa && M.cambio < 0 && !M.finita && M.S && !mInScena(); }
BOOL mInScena(void)
{
  WORD i; Zona *z; for (i = 0, z = M.zone; i < M.nz; i++, z++) if (z->d->anim && (z->f & FR_ACTING)) {
    WORD n = z->d->n; if ((LABO1 && n == Z_DELAY) || (M.nome == R_DOUGHIT_BASEMON && n == Z_PIATTA) || (M.nome == R_DONNAIT_RESEST && (n == Z_TUFFO || n == Z_SEGRETARIO || n == Z_SGOCCIOLA))) return TRUE;
    if (BG == B_METRO && (n == Z_METRO || n == Z_METROR || n == Z_METROL || n == Z_METRO2)) return TRUE;
    if (!(z->f & FR_LOOPING) && z->d->prog >= 0 && D.prog[z->d->prog].scenetta) return TRUE;
  } return FALSE;
}
static BOOL stretta(Zona *z) { return BG == B_PLAZA3 && z->d->n == Z_PIAZZA && z->d->loc >= 0; }
static BOOL inerte(Zona *z)
{
  if (z->d->n == Z_ESTERNO && M.nome == R_DINOIT_MUSEO && !HA(L, F_FINITO)) return TRUE; if (!(z->f & FR_CLOSED) && contenitore(z)) return TRUE;
  return z->d->cn < 0 && ((z->d->t == T_DOOR && (z->f & FR_LOCKED) && z->d->loc < 0) || (z->d->t == T_GET && (z->f & FR_FIXED) && ((z->f & FR_NONAME) || z->d->l < 0)) || z->d->t == T_COMMAND);
}
WORD mAzioni(WORD x, WORD y, Azione *a)
{
  static const WORD T[3] = { T_SPEAK, T_GET, T_DOOR }; WORD n = 0, i; Zona *s = mColpisci(-1, -1, x, y), *z;
  for (i = 0; i < 3; i++) if ((z = mColpisci(T[i], -1, x, y)) && !inerte(z) && !stretta(z)) { a[n].t = T[i]; a[n++].z = z; }
  if (s && s->d->t == T_COMMAND && !inerte(s)) { a[n].t = T_COMMAND; a[n++].z = s; }
  if ((z = mColpisci(T_EXAMINE, -1, x, y))) { a[n].t = T_EXAMINE; a[n++].z = z; } return n;
}
static const WORD *area(Zona *z)
{
  static const WORD S[4][6] = { {B_MUSEUM,Z_SALITA,2,116,36,200}, {B_MUSEUM,Z_DISCESA,0,12,36,92}, {B_MARKET,Z_SALITA,84,152,132,178}, {B_MARKET,Z_DISCESA,186,108,230,142} }; WORD i;
  if (z->d->t == T_TRAP) for (i = 0; i < 4; i++) if (S[i][0] == BG && S[i][1] == z->d->n) return S[i] + 2; return z->r;
}
static BOOL scale(WORD x, WORD y, Azione *q)
{
  Zona *z; WORD i, a, b; if (!mVisibile(&M.pg)) return FALSE;
  PER_ZONE(z, i) {
    const WORD *r; WORD fx, fy, qui, k; LONG d = 1000000000; BOOL m = FALSE; if (z->d->t != T_TRAP || (z->f & (FR_REMOVE | FR_NONAME)) || z->d->l < 0) continue; r = area(z); if (!(x > r[0] - 3 && x < r[2] + 3 && y > r[1] - 3 && y < r[3] + 3)) continue;
    faiIsole(); fx = PIEDE_X; fy = PIEDE_Y; qui = fx >= 0 && fx < 320 && fy >= 0 && fy < 200 ? isole[(LONG)fy * 320 + fx] : 0;
    for (b = z->r[1] + 1 > 1 ? z->r[1] + 1 : 1; b < 200 && b < z->r[3]; b++) for (a = z->r[0] + 1 > 1 ? z->r[0] + 1 : 1; a < 320 && a < z->r[2]; a++) { LONG e; k = isole[(LONG)b * 320 + a]; if (!k || (qui && k != qui)) continue; e = (LONG)(a - fx) * (a - fx) + (LONG)(b - fy) * (b - fy); if (e < d) { d = e; m = TRUE; q->mx = a; q->my = b; } }
    if (m) { q->t = T_SCALE_; q->z = z; return TRUE; }
  } return FALSE;
}
static BOOL coperta(Zona *s, Zona *z)
{
  WORD r[4]; if (z == s || s->d->anim || s->r[0] == NO) return FALSE; if (z->d->anim) { r[0] = INT(z->x); r[1] = INT(z->y); r[2] = r[0] + z->w; r[3] = r[1] + z->h; } else memcpy(r, z->r, 8);
  return r[0] >= s->r[0] && r[1] >= s->r[1] && r[2] <= s->r[2] && r[3] <= s->r[3];
}
/* azione del clic semplice; restituisce quante altre azioni si possono scegliere solo da un menu. prima->z = NULL: niente */
WORD mNaturale(WORD x, WORD y, Azione *prima, Azione *altre)
{
  static const WORD USCITE[2][6] = { {B_RESEST,Z_VIA2,252,173,320,200}, {B_PLAZA3,Z_PIAZZA,134,185,180,201} };
  Azione A[6], F[6]; WORD n = mAzioni(x, y, A), nf = 0, i, na = 0; BOOL vedi = n && A[n - 1].t == T_EXAMINE; Zona *s = mColpisci(-1, -1, x, y); prima->z = NULL;
  for (i = 0; i < n; i++) if (A[i].t != T_EXAMINE && !(vedi && A[i].t == T_GET && (A[i].z->f & FR_FIXED) && A[i].z->d->ic < 0 && A[i].z->d->cn < 0 && !(A[i].z->d->at & 2))) F[nf++] = A[i];
  for (i = 0; i < nf && !prima->z; i++) if (F[i].z->d->n == Z_RADIO && F[i].t == T_GET) *prima = F[i];
  for (i = 0; i < nf && !prima->z; i++) if (F[i].z == s) *prima = F[i];
  if (!prima->z && nf) *prima = F[0]; if (!prima->z && !scale(x, y, prima) && n) *prima = A[0];
  if (!nf) for (i = 0; i < 2; i++) { const WORD *r = USCITE[i] + 2; if (USCITE[i][0] == BG && x > r[0] && x < r[2] && y > r[1] && y < r[3]) { Zona *z = mCerca(USCITE[i][1]); if (z && !(z->f & FR_REMOVE)) { prima->t = z->d->t; prima->z = z; return 0; } } }
  if (prima->z) for (i = 0; i < nf; i++) if ((F[i].z != prima->z || F[i].t != prima->t) && coperta(prima->z, F[i].z)) { if (altre) altre[na] = F[i]; na++; } return na;
}
BOOL mIndica(WORD x, WORD y, WORD *testo, Azione *a)
{
  Zona *z; WORD i; mNaturale(x, y, a, NULL); if (a->z && !(a->z->f & FR_NONAME) && a->z->d->l >= 0) { *testo = a->z->d->l; return TRUE; } a->z = NULL; if (BG == B_PLAZA3 && mColpisci(-1, -1, x, y) == mCerca(Z_PIAZZA)) return FALSE;
  PER_ZONE(z, i) if (!(z->f & (FR_REMOVE | FR_NONAME)) && z->d->l >= 0 && z->r[0] != NO && z->d->o < 0 && z->d->t != T_MERGE && z->d->t != T_TRAP && x > z->r[0] && x < z->r[2] && y > z->r[1] && y < z->r[3]) { *testo = z->d->l; return TRUE; }
  z = mColpisci(-1, -1, x, y); if (z && !(z->f & FR_NONAME) && z->d->l >= 0) { *testo = z->d->l; return TRUE; } return FALSE;
}

/* ---------- mosse */
static BOOL suolo(WORD fx, WORD fy, WORD isola, WORD *q)
{
  WORD g, i, j; faiIsole();
  for (g = 0; g < 24; g++) for (j = -g; j <= g; j++) for (i = -g; i <= g; i += ASS(j) == g ? 1 : g ? 2 * g : 1) { WORD u = fx + i, v = fy + j, k; if (u >= 0 && u < 320 && v >= 0 && v < 200 && (k = isole[(LONG)v * 320 + u]) && (!isola || k == isola)) { q[0] = u; q[1] = v; q[2] = k; return TRUE; } }
  return FALSE;
}
static void tornello(WORD x, WORD y) { WORD a[3], b[3]; if (BG != B_METRO || !mVisibile(&M.pg)) return; if (y < 128) y = 128; if (y > 199) y = 199; if (suolo(PIEDE_X, PIEDE_Y, 0, a) && suolo(x, y, 0, b) && a[2] != b[2]) ui_tornello(); }
static BOOL puntoDentro(Zona *z, WORD x, WORD y, WORD *m)
{
  const WORD *r = z->r; WORD q[3], qui = 0, a, b; LONG d = 1000000000; BOOL si = FALSE; if (suolo(PIEDE_X, PIEDE_Y, 0, q)) qui = q[2]; faiIsole();
  for (b = r[1] + 1 > 0 ? r[1] + 1 : 0; b < 200 && b < r[3]; b++) for (a = r[0] + 1 > 0 ? r[0] + 1 : 0; a < 320 && a < r[2]; a++) if (mLibero(a, b)) { LONG e = (LONG)(a - x) * (a - x) + (LONG)(b - y) * (b - y) + (qui && isole[(LONG)b * 320 + a] != qui ? 1000000 : 0); if (e < d) { d = e; m[0] = a; m[1] = b; si = TRUE; } }
  return si;
}
#define ACCESO(n) ((q = mCerca(n)) && (q->f & FR_ACTING))
static BOOL inutile(Zona *z)
{
  WORD n = z->d->n; Zona *q;
  if (n == Z_ROBOINT && M.nome == R_DINOIT_LABO1) return HA(L, F_COLPITO) && !ACCESO(Z_SPOSTA);
  if (n == Z_KATANA && M.nome == R_DONNAIT_RESINT) return HA(L, F_FINE) || (mCerca(Z_CASSAOPEN)->f & FR_REMOVE);
  if (n == Z_PUTEXPLO && M.nome == R_DOUGHIT_FOGNECELLE) return !HA(L, F_BUCATO);
  if (n == Z_USA2 && M.nome == R_DOUGHIT_FOGNECELLE) return HA(L, F_ESPLOSO) || ACCESO(Z_EXPLO);
  if (n == Z_VINCI && M.nome == R_DOUGHIT_PACINKOEXA) return HA(L, F_VINCI);
  if (n == Z_CAVEAU && M.nome == R_DONNAIT_MUSEO) return PIEDE_Y > 105; return FALSE;
}
BOOL mFai(Zona *z, WORD x, WORD y)
{
  static const WORD ACC[3][4] = { {B_HOTSUSHI,Z_CHAN,56,150}, {B_HOTSUSHI,Z_BOTTEGA,56,150}, {B_CAVEAU,Z_CUBO,262,150} }; WORD i, q[2]; if (!mPronto()) return FALSE;
  if (z->d->n == Z_TOP && PARCO17) { Zona *d = mCerca(Z_RISTO); if (!d) d = mCerca(Z_MANGIATA); if (d && (d->d->cn >= 0 || !(d->f & FR_CLOSED))) { z = d; x = 162; y = 138; } }
  if (cieca(z)) { ui_cieca(); return FALSE; } if (inutile(z)) { ui_muto(z); return FALSE; }
  if (z->d->n == Z_ROBOINT && LABO1 && (mCerca(Z_SPOSTA)->f & FR_ACTING)) return FALSE;
  if (z->d->n == Z_BUYKINZA && M.nome == R_DONNAIT_VIA1 && HA(L, F_DATO50)) z = mCerca(Z_BUYKINZA2);
  if (z->d->t == T_DOOR && z->d->o < 0 && !z->d->anim && z->r[0] != NO && (!(z->f & FR_CLOSED) || (z->f & FR_LOCKED)) && (!(z->f & FR_NOWALK) || (!(z->f & FR_CLOSED) && z->d->loc >= 0)) && puntoDentro(z, x, y, q) && mVisibile(&M.pg)) {
    M.portaFatta = NULL; tornello(q[0], q[1]); camminaVerso(q[0], q[1]); if (z->f & FR_LOCKED) M.evento = z; return TRUE; }
  if (!(z->f & FR_NOWALK) && mVisibile(&M.pg)) { if (z->d->mx != NO && z->d->my) { x = z->d->mx; y = z->d->my; } else for (i = 0; i < 3; i++) if (ACC[i][0] == BG && ACC[i][1] == z->d->n) { x = ACC[i][2]; y = ACC[i][3]; } camminaVerso(x, y); }
  M.portaFatta = NULL; M.evento = z; return TRUE;
}
static BOOL autostop(WORD o, WORD x, WORD y) { const Zona *p = &M.pg; Fix X = FIX(x), Y = FIX(y); if (o != O_TIOKO || M.nome != R_DONNAIT_TGZ4 || !(y > 118 || (X > p->x && X < p->x + FIX(p->w) && Y > p->y && Y < p->y + FIX(p->h)))) return FALSE; M.aspettaAuto = 1; ui_autostop(); return TRUE; }
BOOL mUsa(WORD o, WORD x, WORD y) { Zona *z; if (!mPronto() || !mHa(o)) return FALSE; z = mColpisci(-1, o, x, y); if (!z) return autostop(o, x, y); return mFai(z, x, y); }
#define MEZZO_X (INT(M.pg.x) + (M.pg.w >> 1))
#define MEZZO_Y (INT(M.pg.y) + (M.pg.h >> 1))
BOOL mUsaSuDiSe(WORD o) { return mUsa(o, MEZZO_X, MEZZO_Y); }
BOOL mEsaminaOggetto(WORD o) { Zona *z; WORD i; if (mPronto()) PER_ZONE(z, i) if (!(z->f & FR_REMOVE) && z->r[0] == -1 && z->d->o == o) return mFai(z, MEZZO_X, MEZZO_Y); return FALSE; }
static void calpestabile(WORD *tx, WORD *ty)
{
  WORD x, y, d = 32767, mx = *tx, my = *ty, X = *tx, Y = *ty; if (mLibero(X, Y)) return;
#define VIC(n) { WORD k = (n); if (k < d) { d = k; mx = x; my = y; } break; }
  y = Y; for (x = X + 1; x < 320; x++) if (mLibero(x, y)) VIC(x - X) for (x = X - 1; x > 0; x--) if (mLibero(x, y)) VIC(X - x)
  x = X; for (y = Y - 1; y > 0; y--) if (mLibero(x, y)) VIC(Y - y) for (y = Y + 1; y < 200; y++) if (mLibero(x, y)) VIC(y - Y)
  *tx = mx; *ty = my;
}
void mVai(WORD x, WORD y)
{
  Zona *u; if (!mPronto()) return; u = mCerca(Z_PIAZZA);
  if (u && stretta(u) && !(u->f & FR_REMOVE)) { WORD a = x, b = y; calpestabile(&a, &b); if (a > u->r[0] && a < u->r[2] && b > u->r[1]) { y = b > 193 ? b : 193; x = x < 170 ? u->r[0] - 6 : u->r[2] + 12; } } tornello(x, y); camminaVerso(x, y);
}

/* ---------- suoni della stanza */
static void suona(Zona *z)
{
  WORD n = z->d->so, c = z->d->soch, i; if (M.rimanda) { if (M.nrim < 16) M.rimandati[M.nrim++] = z; return; }
  for (i = 0; i < M.ncicli; i++) if (M.cicli[i].ch == c) break;
  if (z->f & FR_LOOPING) { if (i < CICLIMAX) { M.cicli[i].ch = c; M.cicli[i].so = n; M.cicli[i].fr = z->d->fr; if (i == M.ncicli) M.ncicli++; } }
  else if (i < M.ncicli) { for (M.ncicli--; i < M.ncicli; i++) M.cicli[i] = M.cicli[i + 1]; } ui_suono(n, c, (z->f & FR_LOOPING) != 0, z->d->fr);
}
static void poi(WORD quale, Zona *z, WORD meta)
{
  switch (quale) {
    case POI_ZONA: esegui(z->d->c, z->d->cn, z); break;
    case POI_AC: esegui(M.S->ac, M.S->acn, NULL); break;
    case POI_META: mCambiaStanza(meta); break;
    case POI_FINITA: M.finita = 1; ui_fine(M.car); break;
    case POI_FINALE: M.cambio = META_ESTGROTTA_DRKI; break;
    case POI_INTRO: M.finita = 1; ui_fine(-2); break;
  }
}
static void mostraDomanda(void);
static void chiudiDialogo(void) { Modale m = M.md; M.md.tipo = 0; if (m.c) esegui(m.c - D.comandi, m.cn, m.zona); poi(POI_ZONA, m.zona, -1); }
static const Nodo *seguente(WORD i) { return i >= 0 ? D.nodi + M.md.zona->d->dg + i : NULL; }
static void mostraRisposte(void)
{
  Modale *m = &M.md; WORD n = m->q->rn > 5 ? 5 : m->q->rn, i; const Risposta *r = D.risposte + m->q->r; if (!n) { chiudiDialogo(); return; } if (r->t < 0) { m->q = seguente(r->nx); mostraDomanda(); return; }
  for (m->quante = i = 0; i < n; i++) if (vale(r[i].cond)) m->risposte[m->quante++] = r + i; if (!m->quante) { chiudiDialogo(); return; } m->fase = FASE_RISPOSTE;
}
static void mostraDomanda(void) { Modale *m = &M.md; if (!m->q) { chiudiDialogo(); return; } if (m->q->t >= 0) { m->fase = FASE_DOMANDA; m->quante = 0; } else mostraRisposte(); }
void mScegli(WORD n) { Modale *m = &M.md; const Risposta *a; if (m->tipo != MD_DIALOGO || m->fase != FASE_RISPOSTE || n < 0 || n >= m->quante) return; a = m->risposte[n]; m->c = a->cn >= 0 ? D.comandi + a->c : NULL; m->cn = a->cn; m->q = seguente(a->nx); m->scelta = a; mostraDomanda(); }
void mAvanti(void) { Modale m = M.md; if (!m.tipo) return; if (m.tipo == MD_DIALOGO) { if (m.fase == FASE_DOMANDA) mostraRisposte(); return; } M.md.tipo = 0; poi(m.poi, m.zona, m.meta); }

static void avviaZona(Zona *z)
{
  BOOL fermo = FALSE; WORD t = z->d->t; M.fatti = 0;
  if (t == T_GET && z->d->n == Z_RADIO && (z->f & FR_FIXED)) ui_radio(HA(L, F_GOTMAGNETE)); if (PARCO17 && (z->d->n == Z_TOP || (z->d->n == Z_RISTO && (z->f & FR_CLOSED)))) ui_chiuso();
  switch (t) {
    case T_EXAMINE: memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_ESAME; M.md.zona = z; M.md.img = z->d->img >= 0 ? mTrova(z->d->img, M.S->disk) : -1; M.md.testo = z->d->d; M.md.voce = z->d->voce; M.md.poi = POI_ZONA; return;
    case T_SPEAK: memset(&M.md, 0, sizeof M.md); M.md.tipo = MD_DIALOGO; M.md.zona = z; M.md.img = M.md.testo = M.md.voce = -1; if (z->d->dgn <= 0) { chiudiDialogo(); return; } M.md.q = D.nodi + z->d->dg; mostraDomanda(); return;
    case T_DOOR: if ((z->f & FR_LOCKED) && M.portaFatta == z) { M.portaFatta = NULL; return; } if ((z->f & FR_CLOSED) && contenitore(z)) allinea(z); porta(z); break;
    case T_GET: fermo = (z->f & FR_FIXED) && z->d->n != Z_RADIO; if (!prendi(z)) return; break;
    case T_HEAR: suona(z); break;
  }
  esegui(z->d->c, z->d->cn, z);
  if (!M.fatti && z->d->o < 0 && (t == T_DOOR ? (z->f & FR_LOCKED) && (z->f & FR_CLOSED) : t == T_GET ? fermo : t == T_COMMAND) && !(PARCO17 && (z->d->n == Z_TOP || z->d->n == Z_RISTO))) ui_muto(z);
}

/* ---------- cammino */
static LONG provaDiretto(WORD tx, WORD ty, WORD *q)      /* 1 = arriva, 0 = in mezzo c'e' altro terreno, altrimenti -distanza (al quadrato) e q = dove si ferma */
{
  WORD x = PIEDE_X, y = PIEDE_Y, a, b;
  for (;;) { if (x == tx && y == ty) return 1; a = x; b = y; if (x < tx && mLibero(x + 1, y)) x++; if (x > tx && mLibero(x - 1, y)) x--; if (y < ty && mLibero(x, y + 1)) y++; if (y > ty && mLibero(x, y - 1)) y--; if (x == a && y == b) break; }
  q[0] = x; q[1] = y;
  while (x != tx || y != ty) { a = x; b = y; if (x < tx && !mLibero(x + 1, y)) x++; if (x > tx && !mLibero(x - 1, y)) x--; if (y < ty && !mLibero(x, y + 1)) y++; if (y > ty && !mLibero(x, y - 1)) y--; if (x == a && y == b) return 0; }
  return -((LONG)(tx - q[0]) * (tx - q[0]) + (LONG)(ty - q[1]) * (ty - q[1])) - 2;
}
static BOOL vaDritto(UWORD A, UWORD B)
{
  WORD x = A % 320, y = A / 320, bx = B % 320, by = B / 320;
  while (x != bx || y != by) { WORD dx = bx - x, dy = by - y, u, v; if (dx > 2) dx = 2; if (dx < -2) dx = -2; if (dy > 2) dy = 2; if (dy < -2) dy = -2; u = x + dx; v = y + dy; if (!mLibero(u, y) || !mLibero(u, v)) return FALSE; x = u; y = v; } return TRUE;
}
static WORD giro(WORD fx, WORD fy, WORD tx, WORD ty)      /* strada piu' corta attorno agli ostacoli, poi raddrizzata; risultato in M.strada (ai piedi). -1 = non c'e' */
{
  static const WORD DX[8] = { 1, -1, 0, 0, 1, 1, -1, -1 }, DY[8] = { 0, 0, 1, -1, 1, -1, 1, -1 }; static const WORD DW[8] = { 1, -1, 320, -320, 321, -319, 319, -321 };
  UWORD A = (UWORD)((ULONG)fy * 320 + fx), B = (UWORD)((ULONG)ty * 320 + tx); LONG i, n = 1, k, np, nr = 0; UWORD *P;
  memset(da8, 0, 64000); coda[0] = A; da8[A] = 9;
  for (i = 0; i < n && !da8[B]; i++) { UWORD q = coda[i]; WORD x = q % 320, y = q / 320, d; for (d = 0; d < 8; d++) { WORD u = x + DX[d], v = y + DY[d]; UWORD w; if (u < 0 || u > 319 || v < 0 || v > 199) continue; w = q + DW[d]; if (da8[w] || !isole[w]) continue; da8[w] = d + 1; coda[n++] = w; } }
  if (!da8[B]) return -1;
  for (np = 1, k = B; k != A; np++) k = (UWORD)(k - DW[da8[k] - 1]); P = coda; for (i = np - 1, k = B; ; i--) { P[i] = k; if (k == A) break; k = (UWORD)(k - DW[da8[k] - 1]); }
  for (i = 0; i < np - 1;) { LONG j = np - 1; while (j > i + 1 && !vaDritto(P[i], P[j])) { LONG s = (j - i) >> 4; j -= s > 1 ? s : 1; } if (nr < STRADAMAX) { M.strada[nr][0] = P[j] % 320; M.strada[nr][1] = P[j] / 320; nr++; } i = j; }
  return nr;
}
static LONG dist(const WORD *a, const WORD *b) { return (LONG)(a[0] - b[0]) * (a[0] - b[0]) + (LONG)(a[1] - b[1]) * (a[1] - b[1]); }
static WORD salita(const WORD *meta, WORD (*s)[2], LONG *resto)      /* da un punto segnato all'altro, sempre piu' vicino alla meta */
{
  WORD c[2], n = 0, i, mw = M.pg.w >> 1; c[0] = INT(M.pg.x); c[1] = INT(M.pg.y); *resto = dist(meta, c);
  for (;;) { WORD b[2]; BOOL si = FALSE; LONG vic = *resto; for (i = 0; i < M.S->nodin; i++) { WORD p[2]; LONG a, v; p[0] = D.strade[M.S->nodi + i][0] - mw; p[1] = D.strade[M.S->nodi + i][1] - M.pg.h; a = dist(p, meta); v = dist(p, c); if (a < *resto && v < vic) { vic = v; b[0] = p[0]; b[1] = p[1]; si = TRUE; } }
    if (!si || n >= 40) return n; s[n][0] = c[0] = b[0]; s[n][1] = c[1] = b[1]; n++; *resto = dist(meta, b); }
}
static void camminaVerso(WORD tx, WORD ty)
{
  static WORD s[42][2], s2[42][2]; WORD T[2], q[2], mw = M.pg.w >> 1, i, n, fx, fy; LONG e; if (!mVisibile(&M.pg)) return; calpestabile(&tx, &ty); T[0] = tx - mw; T[1] = ty - M.pg.h; e = provaDiretto(tx, ty, q); M.ns = 0;
#define AGG(a, b) { M.strada[M.ns][0] = (a); M.strada[M.ns][1] = (b); M.ns++; }
  if (e == 1) AGG(T[0], T[1])
  else { LONG resto, r2; n = salita(T, s, &resto); if (e != 0 && resto > -e - 2) AGG(q[0] - mw, q[1] - M.pg.h) else { WORD n2 = n ? salita(s[0], s2, &r2) : 0; for (i = 0; i < n2; i++) AGG(s2[i][0], s2[i][1]) for (i = 0; i < n; i++) AGG(s[i][0], s[i][1]) AGG(T[0], T[1]) } }
  fx = PIEDE_X; fy = PIEDE_Y; M.rientro = FALSE;
  if (e != 1 && tx >= 0 && tx < 320 && ty >= 0 && ty < 200) {
    WORD S[3], k; faiIsole(); k = isole[(LONG)ty * 320 + tx];
    if (suolo(fx, fy, mLibero(fx, fy) ? 0 : k, S) && S[2] == k) {
      WORD nv; static WORD vecchia[84][2]; WORD nvec = M.ns < 84 ? M.ns : 84; memcpy(vecchia, M.strada, nvec * 4);
      nv = giro(S[0], S[1], tx, ty); if (nv < 0) nv = 0; for (i = 0; i < nv; i++) { M.strada[i][0] -= mw; M.strada[i][1] -= M.pg.h; }
      M.rientro = S[0] != fx || S[1] != fy;
      if (M.rientro) { if (nv > STRADAMAX - 1) nv = STRADAMAX - 1; for (i = nv; i > 0; i--) { M.strada[i][0] = M.strada[i - 1][0]; M.strada[i][1] = M.strada[i - 1][1]; } M.strada[0][0] = S[0] - mw; M.strada[0][1] = S[1] - M.pg.h; M.ns = nv + 1; if (!nv) AGG(T[0], T[1]) }
      else if (nv) M.ns = nv; else { memcpy(M.strada, vecchia, nvec * 4); M.ns = nvec; }
    }
  }
  M.si = 0; M.cammina = TRUE; M.passo = 0;
}
static WORD direzione(WORD dx, WORD dy) { static const WORD V[2][4] = { {0,7,14,17}, {0,9,18,21} }; const WORD *v = V[M.pg.quanti == 24]; return ASS(dx) > ASS(dy) ? (dx >= 0 ? v[0] : v[1]) : dy > 0 ? v[2] : v[3]; }
static void arrivo(void)
{
  WORD x = PIEDE_X, y = PIEDE_Y; Zona *d, *t; M.cammina = FALSE; M.pg.z = M.pg.y + FIX(M.pg.h); M.base = -1; d = mColpisci(T_DOOR, -1, x, y);
  if (d && !cieca(d)) { M.portaFatta = d; if (!(d->f & FR_CLOSED)) { if (d->d->loc >= 0) { WORD n = d->d->n; if (d->d->spx != NO) { M.inizio[0] = d->d->spx; M.inizio[1] = d->d->spy; M.inizio[2] = d->d->spf; M.conInizio = TRUE; } M.andava = n == Z_RIGHTEXIT ? 0 : n == Z_LEFTEXIT ? 1 : n == Z_CENTEREXIT ? 2 : n == Z_TOPEXIT ? 3 : -1; M.cambio = d->d->loc; M.trappola = NULL; } } else esegui(d->d->c, d->d->cn, d); }
  t = mColpisci(T_TRAP, -1, x, y);
  if (t) { METTI(L, F__ENTER); esegui(t->d->c, t->d->cn, t); TOGLI(L, F__ENTER); M.trappola = t; } else if (M.trappola) { METTI(L, F__EXIT); esegui(M.trappola->d->c, M.trappola->d->cn, M.trappola); TOGLI(L, F__EXIT); M.trappola = NULL; }
}
static void muovi(void)
{
  WORD px, py, tx, ty, dx, dy, mw, x, y, n, v; BOOL lato, fuori; if (!M.cammina) return; px = x = INT(M.pg.x); py = y = INT(M.pg.y);
  while (M.ns - M.si > 1 && M.strada[M.si][0] == px && M.strada[M.si][1] == py) M.si++; tx = M.strada[M.si][0]; ty = M.strada[M.si][1];
  if (px == tx && py == ty) { if (M.base >= 0) M.pg.fr = FIX(M.base); arrivo(); return; }
  dx = tx - px; dy = ty - py; mw = M.pg.w >> 1; M.base = direzione(dx, dy); M.passo++; lato = ASS(dx) > ASS(dy); n = lato ? (M.pg.quanti == 24 ? (M.passo % 16) >> 1 : (M.passo % 12) >> 1) : (M.passo % 8) >> 2; fuori = M.rientro && !mLibero(px + mw, py + M.pg.h);
#define VA(a, b) (fuori || mLibero(a, b))
  if (x < tx && x < 320 && (v = x + 2 < tx ? x + 2 : tx, VA(v + mw, y + M.pg.h))) x = v; else if (x > tx && x > -20 && (v = x - 2 > tx ? x - 2 : tx, VA(v + mw, y + M.pg.h))) x = v;
  if (y < ty && y < 200 - M.pg.h && (v = y + 2 < ty ? y + 2 : ty, VA(x + mw, v + M.pg.h))) y = v; else if (y > ty && y > -20 && (v = y - 2 > ty ? y - 2 : ty, VA(x + mw, v + M.pg.h))) y = v;
  if (x == px && y == py) { M.pg.fr = FIX(M.base); arrivo(); return; } M.pg.x = FIX(x); M.pg.y = FIX(y); M.pg.fr = FIX(M.base + n + 1); M.pg.z = FIX(y + M.pg.h);
}

/* ---------- programmi delle animazioni */
static Fix *campo(const Oper *o, Zona *a)
{
  Zona *z; if (o->t == 1) return &a->var[o->z]; if (o->t != 2) return NULL; z = o->z >= 0 ? mCerca(o->z) : a; if (!z) return NULL; switch (o->f) { case 1: return &z->x; case 2: return &z->y; case 3: return &z->z; default: return &z->fr; }
}
static Fix leggi(const Oper *o, Zona *a) { Fix *p; if (!o->t) return o->v; p = campo(o, a); return p ? *p : 0; }
static void timbra(Zona *z, WORD x, WORD y, BOOL maschera)
{
  WORD i; Timbro *t; for (i = 0; i < M.nt; i++) if (M.timbri[i].img == z->chiave && M.timbri[i].x == x && M.timbri[i].y == y) { for (M.nt--; i < M.nt; i++) M.timbri[i] = M.timbri[i + 1]; break; }
  if (M.nt >= TIMBRIMAX) return; t = &M.timbri[M.nt++]; t->img = z->chiave; t->fr = TONDO(z->fr); t->x = x; t->y = y; t->z = TONDO(z->z); t->maschera = maschera;
}
static void programmi(void)
{
  WORD i; for (i = M.nz - 1; i >= 0; i--) {
    Zona *a = &M.zone[i], *z; const Programma *P; WORD guardia; if (!a->d->anim || a->d->prog < 0 || !(a->f & FR_ACTING)) continue; P = D.prog + a->d->prog;
    for (guardia = 0; guardia < 5000; guardia++) {
      const Passo *o; if (a->ip >= P->on) { a->ip = 0; break; } o = D.passi + P->o + a->ip;
      if (o->c == OP_SHOW || !(a->f & FR_ACTING)) { a->ip++; break; } if (o->c == OP_WAIT) { if (M.cammina) break; a->ip++; continue; }
      if (o->c == OP_ENDSCRIPT) { a->ip = 0; if (!(a->f & FR_LOOPING)) { a->f &= ~FR_ACTING; esegui(a->d->c, a->d->cn, a); } break; }
      z = o->c == OP_ON || o->c == OP_OFF || o->c == OP_START || o->c == OP_SOUND || o->c == OP_PUT ? mCerca(o->z) : NULL;
      switch (o->c) {
        case OP_ON: if (z) { z->f |= FR_ACTIVE; z->f &= ~FR_REMOVE; } break;
        case OP_OFF: if (z) z->f |= FR_REMOVE; break;
        case OP_START: if (z) { z->f |= FR_ACTING | FR_ACTIVE; z->f &= ~FR_REMOVE; } break;
        case OP_SOUND: if (z && z->d->t == T_HEAR) suona(z); else if (z) M.attesa = z; break;
        case OP_LOOP: a->giri = INT(leggi(&o->a, a)); a->giro = a->ip; break;
        case OP_ENDLOOP: if (--a->giri != 0) a->ip = a->giro; break;
        case OP_ARROT: { Fix *p = campo(&o->a, a); if (p) { Fix t = (*p + 32768) & 0xffff0000; if (ASS(*p - t) < 1500) *p = t; } break; }
        case OP_CALL: chiama(o->z, a); break;
        case OP_MOVE: camminaVerso(INT(leggi(&o->a, a)), INT(leggi(&o->b, a))); break;
        case OP_PUT: if (z) timbra(z, INT(leggi(&o->a, a)), INT(leggi(&o->b, a)), o->mod); break;
        case OP_INC: case OP_DEC: case OP_METTI: {
          Fix v = leggi(&o->b, a), *p; if (o->mod) { WORD q = INT(v); if (!q || M.tick % ASS(q)) break; v = q > 0 ? FIX(1) : -FIX(1); }
          if (!(p = campo(&o->a, a))) break; if (o->c == OP_METTI) { *p = v; break; } *p += o->c == OP_INC ? v : -v;
          if (o->a.t == 1) { const Var *l = D.vars + P->v + o->a.z; if (l->min != NO) { if (*p >= FIX(l->max)) *p = FIX(l->min); if (*p < FIX(l->min)) *p = FIX(l->max - 1); } } break; }
      }
      a->ip++;
    }
    if (a->f & FR_CHARACTER) a->z = a->y + FIX(a->h); if (M.finita) return;
  }
  M.tick++;
}
BOOL mSaltabile(void) { return M.nome >= 0 && !M.finita && !M.md.tipo && TITOLO(M.nome); }
BOOL mSalta(void) { if (!mSaltabile()) return FALSE; ui_fermaSuoni(TRUE); ui_fermaMusica(); M.bloccato = 0; M.finita = 1; ui_fine(-2); return TRUE; }
WORD mLivello(WORD z) { WORD i; if (!M.S || M.S->soglie[0] < 0) return 3; if (M.tagliata && z < 500) return 0; for (i = 0; i < 3; i++) if (M.S->soglie[i + 1] > z) return i; return 3; }

void mPasso(void)
{
  WORD i; Zona *z; if (M.md.tipo || M.finita || !M.S) return;
  if (M.pausa.tipo) {
    WORD n = ++M.pausa.n, t = M.pausa.tipo; if (t == PS_FARO) { M.faro[0] = n < 150 ? n + 20 : 320 - n; M.faro[1] = n < 100 ? 50 - (n >> 1) : n < 150 ? (n - 100) >> 1 : 24; }
    if (t == PS_SCOSSA && n == 1 && LABO1) { M.ncicli = 0; ui_fermaSuoni(FALSE); if ((z = mCerca(Z_FRAN))) suona(z); } if (n >= M.pausa.durata) { M.pausa.tipo = 0; if (t == PS_SCOSSA && LABO1) ronzio(); } return;
  }
  if (M.evento && !M.cammina && !M.bloccato) { z = M.evento; M.evento = NULL; if (M.cambio < 0) avviaZona(z); if (M.md.tipo) return; }
  if (M.attesa && !M.giroDovuto) { z = M.attesa; M.attesa = NULL; avviaZona(z); if (M.md.tipo) { M.giroDovuto = 1; return; } }
  if (M.cambio >= 0 && !M.attesa) { mCambiaStanza(M.cambio); return; }
  M.giroDovuto = 0; programmi(); muovi();
  if (M.aspettaAuto) { z = mCerca(Z_AUTOB); if (M.nome != R_DONNAIT_TGZ4 || !z || !mHa(O_TIOKO)) M.aspettaAuto = 0; else if (z->x > FIX(-30) && z->x < FIX(120) && mPronto()) { M.aspettaAuto = 0; mFai(z, INT(z->x) + (z->w >> 1), INT(z->y) + (z->h >> 1)); } }
  for (i = 0; i < M.nz; i++) if (M.zone[i].d->anim && (M.zone[i].f & FR_REMOVE)) M.zone[i].f &= ~FR_ACTIVE;
}

/* ---------- salvataggi: una fotografia della partita, con i numeri al posto degli indirizzi. Vale solo con lo stesso gioco.dat (la firma lo controlla) */
#include <stddef.h>
#define FINO offsetof(Motore, zone)
#define DOPO offsetof(Motore, nz)
#define FIRMA (D.nZone * 65536UL + sizeof(Motore) + D.nStanze * 7)
static WORD numero(const Zona *z) { return !z ? -1 : z == &M.pg ? 2000 : z >= M.com && z < M.com + COMMAX ? (WORD)(1000 + (z - M.com)) : (WORD)(z - M.zone); }
static Zona *zonaDi(WORD i) { return i < 0 ? NULL : i == 2000 ? &M.pg : i >= 1000 ? &M.com[i - 1000] : &M.zone[i]; }
LONG mSalva(UBYTE *a, LONG max)
{
  LONG q = 16 + FINO + (LONG)M.nz * sizeof(Zona) + sizeof(Motore) - DOPO; UBYTE *p = a; WORD i; Motore *N;
  if (M.nome < 0 || !mPronto() || M.finto >= 0 || TITOLO(M.nome) || q > max) return 0;
  ((ULONG *)p)[0] = 0x4e535331; ((ULONG *)p)[1] = FIRMA; ((WORD *)p)[4] = numero(M.trappola); ((WORD *)p)[5] = numero(M.portaFatta); ((WORD *)p)[6] = M.nz; ((WORD *)p)[7] = 0; p += 16;
  memcpy(p, &M, FINO); p += FINO; for (i = 0; i < M.nz; i++) { Zona *z = (Zona *)p; *z = M.zone[i]; z->d = (const ZonaD *)(z->d - D.zone); p += sizeof(Zona); }
  memcpy(p, (UBYTE *)&M + DOPO, sizeof(Motore) - DOPO); N = (Motore *)(p - DOPO); for (i = 0; i < M.nc; i++) N->com[i].d = (const ZonaD *)(M.com[i].d - D.zone); return q;
}
BOOL mCarica(const UBYTE *da, LONG quanti)
{
  const UBYTE *p = da; WORD i, nz, tr, po, f = M.finiti; if (quanti < 16 || ((ULONG *)p)[0] != 0x4e535331 || ((ULONG *)p)[1] != FIRMA) return FALSE; tr = ((WORD *)p)[4]; po = ((WORD *)p)[5]; nz = ((WORD *)p)[6]; p += 16;
  if (nz < 0 || nz > ZONEMAX || quanti != (LONG)(16 + FINO + (LONG)nz * sizeof(Zona) + sizeof(Motore) - DOPO)) return FALSE;
  memcpy(&M, p, FINO); p += FINO; memcpy(M.zone, p, (LONG)nz * sizeof(Zona)); p += (LONG)nz * sizeof(Zona); memcpy((UBYTE *)&M + DOPO, p, sizeof(Motore) - DOPO);
  for (i = 0; i < M.nz; i++) M.zone[i].d = D.zone + (LONG)M.zone[i].d; for (i = 0; i < M.nc; i++) M.com[i].d = D.zone + (LONG)M.com[i].d; M.pg.d = &PGD; M.S = D.stanze + M.nome;
  M.trappola = zonaDi(tr); M.portaFatta = zonaDi(po); M.evento = M.attesa = NULL; memset(&M.md, 0, sizeof M.md); M.finiti |= f; M.isolePronte = FALSE; if ((conMappa = M.S->mappa >= 0)) apriLZ4(D.mappe + ((ULONG *)D.mappe)[M.S->mappa], mappa, 8000);
  ui_fermaSuoni(TRUE); ui_cambioStanza(); if (M.musicaOra >= 0) ui_musica(M.musicaOra); else ui_fermaMusica(); if (M.S->suono >= 0) ui_ambiente(M.S->suono); for (i = 0; i < M.ncicli; i++) ui_suono(M.cicli[i].so, M.cicli[i].ch, TRUE, M.cicli[i].fr); return TRUE;
}
