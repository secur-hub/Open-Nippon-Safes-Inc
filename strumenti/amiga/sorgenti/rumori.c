/* Quale suono quando: le regole vengono da gioco/rumori.js e gioco/audio/luoghi.js (tabelle fatte da suoni.js) */
#include "audio.h"
enum { R_GRUPPI, R_SUONI, R_MUSICHE, R_STANZE, R_LUOGHI, R_REGOLE_, R_ANTE, R_VARCHI, R_PRIMA_, R_VIGNETTE, R_INVECE, R_OGGETTI_, R_FISSI, R_PASSANTI };
enum { FI_TOCCO, FI_NIENTE, FI_PRESO, FI_CARTA, FI_MONETA, FI_METRO, FI_DISEGNO, FI_TONFO, FI_TRASCINA, FI_VENTO, FI_APRE, FI_CHIUDE, FI_TRENO, FI_RADIO };
#define T(t, i, w) (aRegole[t] + (LONG)(i) * (w))
#define FISSO(n) (*T(R_FISSI, n, 1))
typedef struct { UBYTE vede, chiusa, agisce; WORD fr; } Prima; static Prima prima[ZONEMAX]; static struct { WORD g, vol, fra; } coda[12]; static WORD nCoda, stanza = -1, varco = -1, foglio, luogo = -1, borsa[BORSA], nBorsa; static LONG binario, attesaEv[3]; static BOOL radio;
static void gruppo(WORD g, WORD vol, WORD canale) { const WORD *q; static WORD ultimo; WORD i; if (!aRegole[R_GRUPPI] || g < 0) return; q = T(R_GRUPPI, g, 2); i = aCaso(q[1]); if (q[1] > 1 && i == ultimo) i = (i + 1) % q[1]; ultimo = i; aBreve(canale, q[0] + i, vol, FALSE); }
static void prepara(WORD g, WORD max) { const WORD *q; WORD i; if (g < 0) return; q = T(R_GRUPPI, g, 2); for (i = 0; i < q[1] && i < max; i++) aPrepara(q[0] + i); }
static void ferma(WORD g) { const WORD *q = T(R_GRUPPI, g, 2); WORD i; for (i = CA_EFFETTI; i < CANALI; i++) if (aSuona(q[0], q[1])) aFerma(i, 60); }
static void dopo(WORD g, WORD vol, WORD fra) { if (fra <= 0) gruppo(g, vol, -1); else if (nCoda < 12) { coda[nCoda].g = g; coda[nCoda].vol = vol; coda[nCoda++].fra = fra; } }
void rEffetto(WORD q, WORD vol) { if (aRegole[0]) gruppo(FISSO(q), vol, -1); }
void rOggetto(WORD o, BOOL preso) { const WORD *q; if (!aRegole[0]) return; q = T(R_OGGETTI_, o, 2); if (preso) rEffetto(q[0] == 2 ? EF_MONETA : q[0] ? EF_CARTA : EF_PRESO, 150); else if (q[1]) rEffetto(q[0] == 2 ? EF_MONETA : EF_CARTA, 100); }
void rSuono(WORD so, WORD ch, BOOL ciclo)
{
  const WORD *q; LONG i; if (!aRegole[0]) return; for (i = 0; i < aRegoleN[R_INVECE]; i++) { q = T(R_INVECE, i, 5); if (q[0] == M.nome && q[1] == so) { if (q[3] == 1) { Zona *a = mCerca(Z_PORTAL), *b = mCerca(Z_PORTAR); BOOL apre = a && b && b->x - a->x < FIX(40); gruppo(FISSO(apre ? FI_APRE : FI_CHIUDE), 180, -1); if (!apre) dopo(FISSO(FI_TRENO), 154, 17); } else if (q[2] >= 0) { Zona *z; dopo(q[2], 180, q[4] == 1 ? 9 : q[4] == 2 ? (z = mCerca(Z_CADEBUDDA)) && (z->f & FR_ACTING) ? 14 : 4 : 0); } return; } }
  q = T(R_SUONI, so, 2); if (q[0] < 0) return; ch = CA_EFFETTI + (ch & 3); { const WORD *g = T(R_GRUPPI, q[0], 2); aBreve(ch, g[0] + aCaso(g[1]), q[1], ciclo); }
}
void rFermaSuoni(BOOL tutti) { WORD i; for (i = 0; i < 4; i++) aFerma(CA_EFFETTI + i, 128); if (tutti) { aFerma(CA_AMBIENTE, 24); luogo = -1; if (radio) { radio = FALSE; aFerma(CA_MUSICA, 60); } } }
void rMusica(WORD m) { radio = FALSE; if (!aRegole[0] || m < 0) { aFerma(CA_MUSICA, 24); return; } aLungo(CA_MUSICA, *T(R_MUSICHE, m, 1), 256); }
void rRadio(void) { if (!aRegole[0]) return; rEffetto(EF_TOCCO, 128); if (radio) { radio = FALSE; aFerma(CA_MUSICA, 60); } else { radio = TRUE; aLungo(CA_MUSICA, FISSO(FI_RADIO), 256); } }
static BOOL vede(const Zona *z) { return z->d->anim ? mVisibile(z) : !(z->f & FR_REMOVE); }
static BOOL vedeN(WORD n) { Zona *z = mCerca(n); return z && vede(z); }
static void foto(void) { WORD i; for (i = 0; i < M.nz; i++) { Zona *z = &M.zone[i]; prima[i].vede = vede(z); prima[i].chiusa = (z->f & FR_CLOSED) != 0; prima[i].agisce = (z->f & FR_ACTING) != 0; prima[i].fr = TONDO(z->fr); } nBorsa = M.ninv; for (i = 0; i < M.ninv; i++) borsa[i] = M.inv[i]; }
void rStanza(void)                          /* entrando: ambiente del posto, e i suoni che serviranno */
{
  const WORD *q; LONG i; WORD l; if (!aRegole[0] || M.nome < 0) return; q = T(R_STANZE, M.nome, 3); l = q[0]; if (l != luogo) { luogo = l; if (l < 0) aFerma(CA_AMBIENTE, 24); else { const WORD *u = T(R_LUOGHI, l, 19); aLungo(CA_AMBIENTE, u[0], 256); for (i = 0; i < 3; i++) attesaEv[i] = u[1 + i * 6 + 1] * 3L * (20 + aCaso(60)) / 100; } } if (l >= 0) { const WORD *u = T(R_LUOGHI, l, 19); for (i = 0; i < 3; i++) if (u[1 + i * 6] >= 0) prepara(u[1 + i * 6], 3); }
  prepara(M.car == DONNA && !M.tras ? q[2] : q[1], 16); for (i = 0; i < aRegoleN[R_REGOLE_]; i++) { const WORD *r = T(R_REGOLE_, i, 7); if (r[0] == M.nome) prepara(r[3], 3); } for (i = 0; i < 5; i++) prepara(FISSO(i), 1);
  if (varco >= 0) gruppo(varco, 77, -1); varco = -1; stanza = M.nome; nCoda = 0; foglio = 0; binario = 0; foto(); for (i = 0; i < M.nz; i++) prima[i].agisce = FALSE;
}
void rGuarda(void)                          /* dopo ogni battuta del motore: che cosa e' cambiato? */
{
  static UBYTE visto[256]; LONG i, k; WORD j, nuovi = 0, persi = 0, perso = -1; BOOL detto = FALSE; if (!aRegole[0] || M.nome < 0) return; if (stanza != M.nome) rStanza();
  if (M.md.tipo == MD_COMMENTO) return; if (!M.md.tipo && !M.pausa.tipo) for (j = 0; j < nCoda; ) if (--coda[j].fra <= 0) { gruppo(coda[j].g, coda[j].vol, -1); coda[j] = coda[--nCoda]; } else j++;
  for (k = 0; k < aRegoleN[R_REGOLE_] && k < 256; k++) visto[k] = 0;
  for (i = 0; i < M.nz; i++) {
    Zona *z = &M.zone[i]; Prima *p = prima + i; UBYTE v = vede(z), c = (z->f & FR_CLOSED) != 0, a = (z->f & FR_ACTING) != 0; WORD f = TONDO(z->fr), n = z->d->n; BOOL fatto = FALSE; if (v == p->vede && c == p->chiusa && !(a && !p->agisce) && f == p->fr) continue;
    for (k = 0; k < aRegoleN[R_REGOLE_] && k < 256; k++) { const WORD *r = T(R_REGOLE_, k, 7); WORD e = r[2]; if (r[1] != n || r[0] != M.nome || visto[k]) continue; if (e == 1 ? !(v && !p->vede) : e == 2 ? !(!v && p->vede) : e == 3 ? !(a && !p->agisce) : e == 4 ? !(!c && p->chiusa) : e == 5 ? !(c && !p->chiusa) : e >= 10 ? !(f == e - 10 && (f != p->fr || (v && !p->vede))) : TRUE) continue; visto[k] = 1; fatto = detto = TRUE; if (r[6] == 1 ? (M.pg.f & FR_ACTIVE) && mVisibile(&M.pg) : r[6] == 2 ? vedeN(Z_PUGNO) || !vedeN(Z_TAXI) : r[6] == 3 ? !vedeN(Z_FINITO) : FALSE) continue; dopo(r[3], r[4], r[5]); }
    if (!fatto && z->d->t == T_DOOR && c != p->chiusa) for (k = 0; k < aRegoleN[R_ANTE]; k++) if (T(R_ANTE, k, 2)[0] == z->d->img) gruppo(T(R_ANTE, k, 2)[1], 128, -1);
    if (n == Z_SPOSTA && !v && p->vede) { ferma(FISSO(FI_TRASCINA)); gruppo(FISSO(FI_TONFO), 140, -1); } if (n == Z_PARA3 && v && !p->vede) ferma(FISSO(FI_VENTO));
  }
  for (j = 0; j < M.ninv; j++) { for (i = 0; i < nBorsa && borsa[i] != M.inv[j]; i++) ; if (i == nBorsa) nuovi++; } for (i = 0; i < nBorsa; i++) if (!mHa(borsa[i])) { persi++; perso = borsa[i]; }
  if (nuovi) for (k = 0; k < aRegoleN[R_REGOLE_]; k++) { const WORD *r = T(R_REGOLE_, k, 7); Zona *z; if (r[0] == M.nome && r[2] == 6 && (z = mCerca(r[1])) && (z->d->ic >= 0 || z->d->o >= 0)) { dopo(r[3], r[4], r[5]); break; } }
  if (persi == 1 && !nuovi && !detto && !T(R_OGGETTI_, perso, 2)[1]) rEffetto(T(R_OGGETTI_, perso, 2)[0] == 1 ? EF_CARTA : EF_TOCCO, 100);
  if (M.S->bg == B_METRO) { Zona *z = mCerca(Z_METRO); if (z && z->d->anim) { if (z->x < FIX(368) && binario >= FIX(368) && mVisibile(z)) gruppo(FISSO(FI_METRO), 180, -1); binario = z->x; } }
  if (M.S->bg == B_TITLEDESK && M.tratto != foglio) { const WORD *q = T(R_GRUPPI, FISSO(FI_DISEGNO), 2); foglio = M.tratto; if (!aSuona(q[0], q[1])) gruppo(FISSO(FI_DISEGNO), 115, -1); }
  if (M.cambio >= 0) for (i = 0; i < M.nz; i++) { Zona *z = &M.zone[i]; if (z->d->t == T_DOOR && z->d->loc == M.cambio && !(z->f & FR_CLOSED)) for (k = 0; k < aRegoleN[R_VARCHI]; k++) if (T(R_VARCHI, k, 2)[0] == z->d->img) varco = T(R_VARCHI, k, 2)[1]; }
  foto();
  if (luogo >= 0 && !M.md.tipo) for (i = 0; i < 3; i++) { const WORD *u = T(R_LUOGHI, luogo, 19) + 1 + i * 6; if (u[0] < 0 || --attesaEv[i] > 0) continue; gruppo(u[0], u[3] + aCaso(u[4] - u[3] + 1), -1); attesaEv[i] = aCaso(100) < u[5] ? 5 + aCaso(16) : 3L * (u[1] + aCaso(u[2] - u[1] + 1)); }      /* decimi di secondo in battute */
}
void rPasso(BOOL donna) { const WORD *q; if (!aRegole[0] || M.nome < 0) return; q = T(R_STANZE, M.nome, 3); gruppo(donna ? q[2] : q[1], 95 + aCaso(40), -1); }
WORD rPrima(const Zona *z) { LONG i; if (aRegole[0] && z && !(z->f & FR_REMOVE)) for (i = 0; i < aRegoleN[R_PRIMA_]; i++) { const WORD *q = T(R_PRIMA_, i, 4); if (q[0] == z->d->n) { gruppo(q[1], q[2], -1); return q[3]; } } return 0; }
void rVignetta(void) { LONG i; if (!aRegole[0] || M.md.img < 0) return; for (i = 0; i < aRegoleN[R_VIGNETTE]; i++) { const WORD *q = T(R_VIGNETTE, i, 3); if (mTrova(q[0], 0) == M.md.img) gruppo(q[1], q[2], -1); } }
