/* Schermo, figure e scritte. Coordinate in punti dello schermo: K punti per ogni unita' del gioco (1 = 320x240, 2 = 640x480). */
#ifndef SCHERMO_H
#define SCHERMO_H
#include <exec/types.h>
#include <graphics/rastport.h>
#include <intuition/intuition.h>
extern WORD K, SW, SH, SCH;                 /* scala, larghezza, altezza, altezza della scena */
extern UBYTE *tela, *fondo, *velo;          /* tutto lo schermo; sfondo della stanza; un byte per punto: quali livelli coprono qui */
extern struct Screen *schermo; extern struct Window *finestra; extern BOOL pianiVeri;
BOOL sApri(ULONG modo); void sChiudi(void); BOOL sMemoria(WORD scala); void sLibera(void);
void sColori(const UBYTE *rgb, WORD luce); void sLuce(WORD luce);     /* luce 256 = normale */
void sTocca(WORD x0, WORD y0, WORD x1, WORD y1); void sCopre(WORD x0, WORD y0, WORD x1, WORD y1); void sRimetti(BOOL tutto); void sMostra(void);
ULONG sScegli(ULONG adesso);
/* figure */
BOOL gApri(const char *nome); void gChiudi(void); BOOL gStanza(WORD stanza); void gVignetta(WORD n); void gPrepara(WORD foglio);
UBYTE *gFoglio(WORD n); WORD gQuante(WORD n); BOOL gMisura(WORD n, WORD fr, WORD *r); void gTaglia(WORD x0, WORD y0, WORD x1, WORD y1);
void gFigura(WORD foglio, WORD fr, WORD x, WORD y, UBYTE livello, UBYTE *dove, BOOL segna); void gIcona(WORD o, WORD x, WORD y, WORD doppia); void gOmbra(WORD cx, WORD cy, WORD rx, WORD ry, UBYTE livello);
void gBuio(WORD x0, WORD y0, WORD x1, WORD y1, WORD cx, WORD cy, WORD rx, WORD ry); void gRett(WORD x0, WORD y0, WORD x1, WORD y1, UBYTE c); void gCarta(WORD x0, WORD y0, WORD x1, WORD y1, WORD punta, WORD px, WORD py);
extern WORD *perZona, *perImmagine, *perVignetta, *stanzaMaschera, *camminate, *passate, *conOmbra, *perVolto; extern const UBYTE *colori, *tabBuio, *tabOmbra; extern WORD nNascondi; extern const WORD *nascondi; extern LONG gMemoria;
/* scritte */
WORD tLarga(const char *s, WORD n); void tScrivi(const char *s, WORD n, WORD x, WORD y, WORD stile); WORD tRiquadro(const char *s, WORD x, WORD y, WORD w, WORD stile, BOOL centro, BOOL scrivi); extern WORD tAlta;
enum { TX_CARTA, TX_CHIARO, TX_GIALLO, TX_ROSSO, TX_GRIGIO, TX_BORDO, TX_BORDOG };
/* colori fissi */
enum { CO_NERO, CO_CARTA, CO_INK = 7, CO_BARRA, CO_BARRA2, CO_BARRA3, CO_ROSSO, CO_GIALLO, CO_GIALLO2, CO_VIOLA, CO_SABBIA, CO_VERDE };
#endif
