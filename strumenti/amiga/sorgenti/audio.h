/* Suoni: musica, ambiente, effetti e voci mescolati insieme (audio.c); quale suono quando (rumori.c) */
#ifndef AUDIO_H
#define AUDIO_H
#include <exec/types.h>
#include "motore.h"
enum { CA_MUSICA, CA_AMBIENTE, CA_VOCE, CA_EFFETTI, CANALI = 11 };      /* 0-2 letti dal disco mentre suonano; gli altri otto stanno in memoria (i primi quattro sono quelli del motore) */
/* audio.c */
BOOL aApri(const char *cartella, WORD lingua); void aChiudi(void); void aVolumi(BOOL musica, BOOL voci); void aLingua(WORD l);
void aLungo(WORD canale, WORD suono, WORD vol); void aBreve(WORD canale, WORD suono, WORD vol, BOOL ciclo); void aFerma(WORD canale, WORD passo); BOOL aSuona(WORD primo, WORD quanti); void aPrepara(WORD suono); BOOL aVoce(WORD v); void aZitto(void); BOOL aParla(void); WORD aCaso(WORD n);
extern WORD *aRegole[14]; extern LONG aRegoleN[14];
/* rumori.c */
enum { EF_TOCCO, EF_NIENTE, EF_PRESO, EF_CARTA, EF_MONETA };
void rEffetto(WORD quale, WORD vol); void rOggetto(WORD o, BOOL preso); void rSuono(WORD so, WORD ch, BOOL ciclo); void rFermaSuoni(BOOL tutti); void rMusica(WORD m); void rRadio(void); void rStanza(void); void rGuarda(void); void rPasso(BOOL donna); WORD rPrima(const Zona *z); void rVignetta(void);
#endif
