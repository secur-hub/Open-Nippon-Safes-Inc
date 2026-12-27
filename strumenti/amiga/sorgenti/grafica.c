/* Archivio dei disegni, figure, ombre e scritte. Il formato lo scrive strumenti/amiga/grafica.py */
#include <exec/memory.h>
#include <dos/dos.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <string.h>
#include "motore.h"
#include "schermo.h"
typedef struct { ULONG posto, stretto, lungo; } Pezzo; typedef struct { UBYTE *b; ULONG uso; } Tenuto;
enum { P_FOGLI, P_SFONDI, P_COLORI, P_MASCHERE, P_VIGNETTE, P_VARIE, P_TIPI };
static BPTR arch; static Pezzo *indice; static ULONG nPezzi; static WORD primo[P_TIPI + 1], quanti[P_TIPI]; static UBYTE *varie[11]; static Tenuto *tenuti; static ULONG orologio, occupata; LONG gMemoria = 1500000; static UBYTE *stretto; static ULONG strettoLungo;
WORD *perZona, *perImmagine, *perVignetta, *stanzaMaschera, *camminate, *passate, *conOmbra, *perVolto, nNascondi; const WORD *nascondi; const UBYTE *colori, *tabBuio, *tabOmbra; static UBYTE *info; static WORD sfondoOra = -1, mascheraOra = -1, nFogli; static const UWORD *idFogli; static const UBYTE *tabelle; static const UBYTE *perFoglio[700]; static WORD tx0, ty0, tx1, ty1;
static UBYTE ugualiTab[256];
static BOOL leggi(ULONG n, UBYTE *a)
{
  Pezzo *p = indice + n; if (p->stretto > strettoLungo) { if (stretto) FreeMem(stretto, strettoLungo); strettoLungo = (p->stretto + 16383) & ~8191; if (!(stretto = AllocMem(strettoLungo, MEMF_ANY))) { strettoLungo = 0; return FALSE; } }
  Seek(arch, p->posto, OFFSET_BEGINNING); if (Read(arch, stretto, p->stretto) != p->stretto) return FALSE; apriLZ4(stretto, a, p->lungo); return TRUE;
}
static UBYTE *nuovo(ULONG n) { UBYTE *b = AllocMem(indice[n].lungo + 4, MEMF_ANY); if (b && !leggi(n, b)) { FreeMem(b, indice[n].lungo + 4); b = NULL; } return b; }
BOOL gApri(const char *nome)
{
  UBYTE t[32]; WORD i; ULONG q; if (!(arch = Open((STRPTR)nome, MODE_OLDFILE))) return FALSE; if (Read(arch, t, 20) != 20 || memcmp(t, "NSG1", 4) || ((WORD *)t)[2] != K) return FALSE;
  for (i = q = 0; i < P_TIPI; i++) { quanti[i] = ((WORD *)t)[4 + i]; primo[i] = q; q += quanti[i]; } nPezzi = q; if (!(indice = AllocMem(q * sizeof(Pezzo), MEMF_ANY)) || !(tenuti = AllocMem(quanti[0] * sizeof(Tenuto), MEMF_ANY | MEMF_CLEAR))) return FALSE;
  if (Read(arch, indice, q * sizeof(Pezzo)) != q * sizeof(Pezzo)) return FALSE; for (i = 0; i < quanti[P_VARIE]; i++) if (!(varie[i] = nuovo(primo[P_VARIE] + i))) return FALSE; for (i = 0; i < 256; i++) ugualiTab[i] = i;
  perZona = (WORD *)varie[1]; perImmagine = (WORD *)varie[2]; perVignetta = (WORD *)varie[3]; stanzaMaschera = (WORD *)varie[4]; camminate = (WORD *)varie[5]; passate = (WORD *)varie[6]; conOmbra = (WORD *)varie[7]; perVolto = (WORD *)varie[10]; tAlta = *(WORD *)varie[9]; colori = varie[8]; gTaglia(0, 0, SW, SH); return TRUE;
}
void gChiudi(void)
{
  WORD i; if (tenuti) { for (i = 0; i < quanti[0]; i++) if (tenuti[i].b) FreeMem(tenuti[i].b, indice[i].lungo + 4); FreeMem(tenuti, quanti[0] * sizeof(Tenuto)); } for (i = 0; i < 11; i++) if (varie[i]) FreeMem(varie[i], indice[primo[P_VARIE] + i].lungo + 4);
  if (info) FreeMem(info, indice[primo[P_COLORI] + sfondoOra].lungo + 4); if (indice) FreeMem(indice, nPezzi * sizeof(Pezzo)); if (stretto) FreeMem(stretto, strettoLungo); if (arch) Close(arch); arch = 0; indice = NULL; tenuti = NULL; info = NULL; stretto = NULL;
}
static BOOL sfratta(void)                   /* lascia andare la figura usata da piu' tempo */
{
  WORD i, q = -1; ULONG v = 0xffffffff; for (i = 0; i < quanti[0]; i++) if (tenuti[i].b && tenuti[i].uso < v && tenuti[i].uso < orologio) { v = tenuti[i].uso; q = i; } if (q < 0) return FALSE;
  FreeMem(tenuti[q].b, indice[q].lungo + 4); occupata -= indice[q].lungo; tenuti[q].b = NULL; return TRUE;
}
UBYTE *gFoglio(WORD n)
{
  Tenuto *t; if (n < 0 || n >= quanti[0]) return NULL; t = tenuti + n; t->uso = orologio; if (t->b) return t->b; while (occupata + indice[n].lungo > gMemoria && sfratta()) ; while (!(t->b = nuovo(n))) if (!sfratta()) return NULL; occupata += indice[n].lungo; return t->b;
}
void gPrepara(WORD n) { gFoglio(n); }
WORD gQuante(WORD n) { UBYTE *b = gFoglio(n); return b ? *(WORD *)b : 0; }
static const WORD *cella(WORD n, WORD fr) { UBYTE *b = gFoglio(n); ULONG o; if (!b || fr < 0 || fr >= *(WORD *)b) return NULL; o = ((ULONG *)(b + 4))[fr]; return o ? (WORD *)(b + o) : NULL; }
BOOL gMisura(WORD n, WORD fr, WORD *r) { const WORD *c = cella(n, fr); if (!c) return FALSE; r[0] = c[0]; r[1] = c[1]; r[2] = c[2]; r[3] = c[3]; return TRUE; }
BOOL gStanza(WORD stanza)
{
  const StanzaD *S = D.stanze + stanza; WORD i, m; ULONG k; orologio++; if (S->sfondo < 0) return FALSE;
  if (S->sfondo != sfondoOra) {
    if (info) FreeMem(info, indice[primo[P_COLORI] + sfondoOra].lungo + 4); while (!(info = nuovo(primo[P_COLORI] + S->sfondo))) if (!sfratta()) return FALSE; sfondoOra = S->sfondo;
    colori = info; tabBuio = info + 768; tabOmbra = info + 1024; nFogli = ((WORD *)(info + 1280))[0]; nNascondi = ((WORD *)(info + 1280))[1]; nascondi = (WORD *)(info + 1284); idFogli = (UWORD *)(info + 1284 + nNascondi * 4); tabelle = (UBYTE *)(idFogli + nFogli);
    for (i = 0; i < 700; i++) perFoglio[i] = NULL; for (i = 0; i < nFogli; i++) perFoglio[idFogli[i]] = tabelle + (LONG)i * 256;
  }
  if (!leggi(primo[P_SFONDI] + sfondoOra, fondo)) return FALSE; m = stanzaMaschera[stanza]; if (m != mascheraOra) { mascheraOra = m; if (m >= 0) leggi(primo[P_MASCHERE] + m, velo); else for (k = 0; k < (ULONG)SW * SCH; k += 4) *(ULONG *)(velo + k) = 0; } return TRUE;
}
void gVignetta(WORD n) { static UBYTE rgb[768]; UBYTE *b; if (n < 0) n = quanti[P_VIGNETTE] - 1; b = nuovo(primo[P_VIGNETTE] + n); if (!b) return; memcpy(rgb, b, 768); memcpy(tela, b + 768, (LONG)SW * SCH); FreeMem(b, indice[primo[P_VIGNETTE] + n].lungo + 4); sColori(rgb, 256); }
void gTaglia(WORD x0, WORD y0, WORD x1, WORD y1) { tx0 = x0; ty0 = y0; tx1 = x1; ty1 = y1; }
static void figura(const WORD *c, const UBYTE *tab, WORD x, WORD y, UBYTE liv, UBYTE *dove, BOOL segna)
{
  const UBYTE *s = (const UBYTE *)(c + 4); WORD w = c[2], h = c[3], j; x += c[0]; y += c[1]; if (x >= tx1 || y >= ty1 || x + w <= tx0 || y + h <= ty0) return; if (segna) sCopre(x > tx0 ? x : tx0, y > ty0 ? y : ty0, x + w < tx1 ? x + w : tx1, y + h < ty1 ? y + h : ty1);
  for (j = 0; j < h; j++, y++) {
    LONG riga = (LONG)y * SW; WORD px = x; BOOL si = y >= ty0; if (y >= ty1) return;
    for (;;) {
      UWORD salta = s[0], n = s[1]; s += 2; if (!n) { if (!salta) break; px += salta; continue; } px += salta;
      if (si && px < tx1 && px + n > tx0) {
        WORD a = px < tx0 ? tx0 - px : 0, b = px + n > tx1 ? tx1 - px : n; const UBYTE *q = s + a; UBYTE *d = dove + riga + px + a; b -= a;
        if (liv) { const UBYTE *v = velo + riga + px + a; do { if (!(*v++ & liv)) *d = tab[*q]; q++; d++; } while (--b); } else do *d++ = tab[*q++]; while (--b);
      } s += n; px += n;
    }
  }
}
void gFigura(WORD n, WORD fr, WORD x, WORD y, UBYTE liv, UBYTE *dove, BOOL segna) { const WORD *c = cella(n, fr); const UBYTE *t; if (!c) return; t = perFoglio[n]; if (t) figura(c, t, x, y, liv, dove, segna); }
void gIcona(WORD o, WORD x, WORD y, WORD doppia) { ULONG q = ((ULONG *)(varie[0] + 4))[o]; if (q) figura((WORD *)(varie[0] + q), ugualiTab, x, y, 0, tela, TRUE); }
void gOmbra(WORD cx, WORD cy, WORD rx, WORD ry, UBYTE liv)      /* ombra ovale sotto i piedi: piena al centro, a puntini sul bordo */
{
  WORD j, i; if (rx < 1 || ry < 1) return; sCopre(cx - rx, cy - ry, cx + rx + 1, cy + ry + 1);
  for (j = -ry; j <= ry; j++) { WORD y = cy + j; LONG R = (LONG)rx * rx * 64, Q; if (y < ty0 || y >= ty1) continue; Q = (LONG)j * j * 64 / ry * rx / ry * rx; for (i = -rx; i <= rx; i++) { WORD x = cx + i; LONG e = (LONG)i * i * 64 + Q, p; if (e > R || x < tx0 || x >= tx1) continue; if (e > R / 2 && ((x ^ y) & 1)) continue; p = (LONG)y * SW + x; if (liv && (velo[p] & liv)) continue; tela[p] = tabOmbra[tela[p]]; } }
}
void gBuio(WORD x0, WORD y0, WORD x1, WORD y1, WORD cx, WORD cy, WORD rx, WORD ry)      /* colori dimezzati, tranne nell'ovale del riflettore (rx 0 = nessuno) */
{
  WORD x, y; for (y = y0; y < y1; y++) { UBYTE *p = tela + (LONG)y * SW + x0; WORD a = 32000, b = -32000; if (rx && y > cy - ry && y < cy + ry) { LONG d = y - cy, r = (LONG)ry * ry - d * d, q = 0; while ((q + 1) * (q + 1) * ry / rx * ry / rx <= r) q++; a = cx - q; b = cx + q; } for (x = x0; x < x1; x++, p++) if (x < a || x > b) *p = tabBuio[*p]; }
}
void gRett(WORD x0, WORD y0, WORD x1, WORD y1, UBYTE c) { WORD y; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > SW) x1 = SW; if (y1 > SH) y1 = SH; if (x0 >= x1) return; for (y = y0; y < y1; y++) memset(tela + (LONG)y * SW + x0, c, x1 - x0); sTocca(x0, y0, x1, y1); }
void gCarta(WORD x0, WORD y0, WORD x1, WORD y1, WORD punta, WORD px, WORD py)      /* fumetto con gli angoli tondi; punta = lato da cui parte la codina (0 niente, 1 sinistra, 2 destra) */
{
  static const UBYTE T1[4] = { 3, 2, 1, 1 }, T2[8] = { 6, 4, 3, 2, 2, 1, 1, 1 }; const UBYTE *T = K == 1 ? T1 : T2; WORD n = K == 1 ? 4 : 8, y, b = K, i;
  for (y = y0; y < y1; y++) { WORD d = y - y0 < n ? T[y - y0] : y1 - 1 - y < n ? T[y1 - 1 - y] : 0; gRett(x0 + d, y, x1 - d, y + 1, CO_INK); if (y - y0 >= b && y1 - 1 - y >= b) { WORD e = d > b ? d + 1 : b; if (y - y0 - b < n - 1 && y - y0 - b >= 0 && T[y - y0 - b] > d - b) e = b + T[y - y0 - b] - 1; if (y1 - 1 - y - b < n - 1 && T[y1 - 1 - y - b] > d - b) e = b + T[y1 - 1 - y - b] - 1; gRett(x0 + e, y, x1 - e, y + 1, CO_CARTA); } }
  if (punta) for (i = 0; i < 8 * K; i++) { WORD q = 8 * K - i; if (punta == 1) { gRett(x0 - q + b, py + i / 2, x0 + b, py + i / 2 + 1, CO_INK); if (q > 2 * b) gRett(x0 - q + 3 * b, py + i / 2, x0 + b, py + i / 2 + 1, CO_CARTA); } else { gRett(x1 - b, py + i / 2, x1 + q - b, py + i / 2 + 1, CO_INK); if (q > 2 * b) gRett(x1 - b, py + i / 2, x1 + q - 3 * b, py + i / 2 + 1, CO_CARTA); } }
}
/* ---------- scritte */
WORD tAlta; typedef struct { UWORD o; UBYTE w, passo; BYTE scarto; UBYTE z; } Glifo;
#define GLIFO(c) ((const Glifo *)(varie[9] + 4) + (UBYTE)(c))
WORD tLarga(const char *s, WORD n) { WORD w = 0; for (; n > 0 && *s; n--, s++) { const Glifo *g = GLIFO(*s); w += g->passo + g->scarto; } return w; }
void tScrivi(const char *s, WORD n, WORD x, WORD y, WORD stile)
{
  static const UBYTE RAMPE[7][7] = { {0,6,5,4,3,2,CO_INK}, {0,CO_BARRA3,CO_VIOLA,3,3,2,CO_CARTA}, {0,CO_BARRA3,CO_VIOLA,CO_SABBIA,CO_GIALLO2,CO_GIALLO,CO_GIALLO}, {0,2,3,CO_ROSSO,CO_ROSSO,CO_ROSSO,CO_ROSSO}, {0,2,2,3,3,4,4}, {0,0,0,3,3,2,CO_CARTA}, {0,0,0,CO_SABBIA,CO_GIALLO2,CO_GIALLO,CO_GIALLO} };
  const UBYTE *r = RAMPE[stile]; WORD x0 = x, i, j, k; UBYTE inv[7]; if (stile == TX_CARTA) { inv[0] = 0; for (i = 1; i < 6; i++) inv[i] = 1 + i; inv[6] = CO_INK; r = inv; }
  if (stile >= TX_BORDO) for (k = 0; k < 2; k++) { const char *q = s; WORD m = n, X = x; for (; m > 0 && *q; m--, q++) { const Glifo *g = GLIFO(*q); const UBYTE *p = varie[9] + g->o; if (!k) { WORD a, b; X += g->scarto; for (j = 0; j < tAlta; j++) for (i = 0; i < g->w; i++) if (*p++ > 2) for (b = -K; b <= K; b++) for (a = -K; a <= K; a++) { WORD u = X + i + a, v = y + j + b; if (u >= 0 && u < SW && v >= 0 && v < SH) tela[(LONG)v * SW + u] = CO_INK; } X += g->passo; } } }
  for (; n > 0 && *s; n--, s++) { const Glifo *g = GLIFO(*s); const UBYTE *p = varie[9] + g->o; x += g->scarto; for (j = 0; j < tAlta; j++) for (i = 0; i < g->w; i++) { UBYTE v = *p++; if (v && r[v] && x + i >= 0 && x + i < SW && y + j >= 0 && y + j < SH) tela[(LONG)(y + j) * SW + x + i] = r[v]; } x += g->passo; }
  sTocca(x0 - K, y - K, x + K * 4, y + tAlta + K);
}
WORD tRiquadro(const char *s, WORD x, WORD y, WORD w, WORD stile, BOOL centro, BOOL scrivi)      /* va a capo da solo; restituisce l'altezza */
{
  WORD y0 = y; while (*s) { WORD n = 0, buono = 0, l = 0; while (s[n] && s[n] != '\n') { const Glifo *g = GLIFO(s[n]); l += g->passo + g->scarto; if (l > w && buono) break; n++; if (s[n] == ' ' || !s[n] || s[n] == '\n') buono = n; else if (s[n - 1] == '-' && n > 1) buono = n; } if (!buono) buono = n; if (scrivi) tScrivi(s, buono, centro ? x + (w - tLarga(s, buono)) / 2 : x, y, stile); s += buono; while (*s == ' ') s++; if (*s == '\n') s++; y += tAlta + K; } return y - y0;
}
