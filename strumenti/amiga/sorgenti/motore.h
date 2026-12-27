/* Nippon Safes, versione Amiga modificata - logica di gioco (da gioco/motore.js, stessa logica e stessi nomi).
   Non sa nulla dello schermo: chiama le funzioni ui_... che ogni programma scrive per conto suo. */
#ifndef MOTORE_H
#define MOTORE_H
#include <exec/types.h>
#include "nomi.h"
typedef LONG Fix;                       /* 16.16 */
#define FIX(v) ((Fix)(v) << 16)
#define INT(v) ((WORD)((v) >> 16))
#define NO (-32768)
#define TONDO(v) ((WORD)(((v) + 32768) >> 16))

enum { T_NONE_, T_DOOR, T_GET, T_SPEAK, T_HEAR, T_EXAMINE, T_MERGE, T_COMMAND, T_TRAP, T_SCALE_, T_YOU };
enum { FR_REMOVE = 1, FR_ACTIVE = 2, FR_LOOPING = 4, FR_NONAME = 8, FR_FIXED = 16, FR_NOWALK = 32, FR_CLOSED = 64, FR_LOCKED = 128, FR_ACTING = 256, FR_NOMASKED = 512, FR_CHARACTER = 1024 };
enum { CM_SET, CM_CLEAR, CM_TOGGLE, CM_START, CM_STOP, CM_SPEAK, CM_GET, CM_LOCATION, CM_OPEN, CM_CLOSE, CM_ON, CM_OFF, CM_CALL, CM_DROP, CM_MOVE, CM_QUIT };
enum { OP_SHOW, OP_WAIT, OP_ENDSCRIPT, OP_ON, OP_OFF, OP_START, OP_SOUND, OP_LOOP, OP_ENDLOOP, OP_CALL, OP_MOVE, OP_PUT, OP_INC, OP_DEC, OP_METTI, OP_ARROT };
enum { DINO, DONNA, DOUGH, DRKI };

typedef struct { WORD w, h, n; } Immagine;
typedef struct {
  WORD n; UBYTE anim, t; UWORD f, at; WORD r[4], l, o, ic, o1, o2, o3, mx, my, spx, spy, spf, loc, img, tf, so, soch, fr, c, cn, dg, dgn, prog, d, p[3], st, voce;
} ZonaD;
typedef struct { WORD z, zn, nodi, nodin, disk, bg, sx, sy, sf, com, fine, musica, suono, f0, c, cn, ac, acn, mappa, slide, soglie[4], livelli, vcom, vfine, sfondo, vslide; } StanzaD;
typedef struct { WORD c, cond, a, b; } Comando;
typedef struct { WORD t, m, r, rn, voce; } Nodo;
typedef struct { WORD t, m, nx, cond, c, cn, voce; } Risposta;
typedef struct { WORD o, on, v, vn, scenetta; } Programma;
typedef struct { UBYTE t, f; WORD z; LONG v; } Oper;
typedef struct { UBYTE c, mod; WORD z; Oper a, b; } Passo;
typedef struct { WORD n, v, min, max; } Var;
typedef struct { WORD slide, pg, r[5], poi, asfalto; } Meta;
typedef struct { WORD car, mini, tras, img; } Pg;

typedef struct {
  Immagine *immagini; WORD (*trova)[5]; ZonaD *zone; StanzaD *stanze; Comando *comandi; WORD *parole; Nodo *nodi; Risposta *risposte; Programma *prog; Passo *passi; Var *vars; Meta *mete; Pg *pg; WORD (*strade)[2]; WORD *nomeO; WORD *uomini; WORD (*frasi)[2]; WORD *luoghi;
  ULONG nImmagini, nTrova, nZone, nStanze, nMappe; UBYTE *mappe;
  char **testi; ULONG nTesti, nNodi;
} Dati;
extern Dati D;

#define VARMAX 12
typedef struct Zona {
  const ZonaD *d; WORD stanza; UWORD f; WORD r[4]; Fix x, y, z, fr; WORD w, h, quanti, img, chiave;
  WORD ip, giro; LONG giri; LONG var[VARMAX];
} Zona;
typedef struct { WORD img, x, y, z, fr, maschera; } Timbro;
enum { MD_NESSUNO, MD_COMMENTO, MD_ESAME, MD_DIALOGO, MD_SLIDE, MD_TITOLI };
enum { POI_NIENTE, POI_ZONA, POI_AC, POI_META, POI_FINITA, POI_FINALE, POI_INTRO };
enum { FASE_NESSUNA, FASE_DOMANDA, FASE_RISPOSTE };
typedef struct {
  WORD tipo, poi, meta, img, testo, voce, fase, quante, cn, titoli; Zona *zona; const Nodo *q; const Risposta *risposte[5]; const Risposta *scelta; const Comando *c;
} Modale;
enum { PS_NESSUNA, PS_FARO, PS_DISSOLVE, PS_SCOSSA };
#define SEGNIL ((QUANTI_F + 31) / 32)
#define ZONEMAX 180
#define COMMAX 32
#define BORSA 40
#define POSTI 26
#define STRADAMAX 160
#define TIMBRIMAX 80
#define CICLIMAX 8
#define TRATTI 342
typedef struct {
  WORD car; UBYTE mini, tras; ULONG gl[SEGNIL], loc[QUANTI_R][SEGNIL]; UBYTE vista[QUANTI_R]; WORD prima;     /* vista: la stanza ha i suoi segni; prima = la prima stanza della partita */
  WORD inv[BORSA], ninv, punti, foglie; WORD nome; const StanzaD *S; Zona zone[ZONEMAX]; WORD nz; Zona com[COMMAX]; WORD nc; Zona pg;
  LONG tick; WORD strada[STRADAMAX][2], ns, si; BOOL cammina, rientro; WORD passo, base; Zona *evento, *attesa; WORD cambio; Modale md; UBYTE bloccato, finita, giroDovuto, aspettaAuto; Zona *trappola, *portaFatta;
  WORD musicaScelta, musicaOra, finto; struct { WORD tipo, n, durata; } pausa; UBYTE buio, faroAcceso, tagliata; WORD faro[2], foglio, tratto, esito; Timbro timbri[TIMBRIMAX]; WORD nt; WORD inizio[3]; BOOL conInizio; WORD andava;
  UBYTE sarc, sarcMossa; WORD sarcLibero, sarcN, sarcD, sarcSu; struct { WORD ch, so, fr; } cicli[CICLIMAX]; WORD ncicli; Zona *rimandati[16]; WORD nrim; BOOL rimanda; LONG fatti; WORD finiti; WORD errore; BOOL mappaPronta, isolePronte;
} Motore;
extern Motore M;
typedef struct { WORD t; Zona *z; WORD mx, my; } Azione;

/* dati.c */
BOOL datiCarica(const char *nome); BOOL testiCarica(const char *nome); void datiLibera(void);
void apriLZ4(const UBYTE *da, UBYTE *a, LONG quanti);
UBYTE *leggiFile(const char *nome, LONG *lungo);
#define TESTO(i) ((i) < 0 ? "" : D.testi[i])

/* motore.c */
BOOL mPrepara(void); void mLibera(void); void mAzzera(void); void mNuova(WORD meta); void mPasso(void); BOOL mPronto(void); BOOL mInScena(void);
void mAvanti(void); void mScegli(WORD n); BOOL mFai(Zona *z, WORD x, WORD y); BOOL mUsa(WORD o, WORD x, WORD y); BOOL mUsaSuDiSe(WORD o); BOOL mEsaminaOggetto(WORD o); WORD mUnisci(WORD a, WORD b); void mVai(WORD x, WORD y); BOOL mSalta(void); BOOL mSaltabile(void);
Zona *mCerca(WORD n); Zona *mColpisci(WORD tipo, WORD o, WORD x, WORD y); WORD mAzioni(WORD x, WORD y, Azione *a); WORD mNaturale(WORD x, WORD y, Azione *prima, Azione *altre); BOOL mIndica(WORD x, WORD y, WORD *testo, Azione *a); BOOL mVisibile(const Zona *z); BOOL mHa(WORD o); BOOL mLibero(WORD x, WORD y);
WORD mLivello(WORD z); WORD mTrova(WORD img, WORD disk); void mCambiaStanza(WORD meta); BOOL mSegno(BOOL globale, WORD f);
LONG mSalva(UBYTE *a, LONG max); BOOL mCarica(const UBYTE *da, LONG quanti); BOOL mDelPrologo(void);
extern const WORD TRATTO[TRATTI][2];

/* avvisi del motore: li scrive chi lo usa */
void ui_suono(WORD so, WORD ch, BOOL ciclo, WORD fr); void ui_fermaSuoni(BOOL tutti); void ui_ambiente(WORD so); void ui_musica(WORD m); void ui_fermaMusica(void); void ui_cambioStanza(void); void ui_oggetto(WORD o, BOOL preso); void ui_piena(void); void ui_punti(WORD p); void ui_fine(WORD chi); void ui_finita(WORD car); void ui_muto(Zona *z); void ui_cieca(void); void ui_tornello(void); void ui_autostop(void); void ui_radio(BOOL magnete); void ui_chiuso(void); void ui_segno(WORD tipo, WORD x0, WORD y0, WORD x, WORD y);
#endif
