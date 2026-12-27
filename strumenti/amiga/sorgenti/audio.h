/* Suoni: musica, ambiente, effetti e voci mescolati insieme (audio.c) */
#ifndef AUDIO_H
#define AUDIO_H
#include <exec/types.h>
BOOL aApri(const char *cartella, WORD lingua); void aChiudi(void); BOOL aCiSono(void);
void aMusica(WORD m); void aFermaMusica(void); void aSuono(WORD so, WORD canale, BOOL ciclo); void aFermaSuoni(BOOL tutti); void aAmbiente(WORD so); void aEffetto(WORD quale);
BOOL aVoce(WORD v); void aZitto(void); BOOL aParla(void); void aGira(void); void aVolumi(BOOL musica, BOOL voci); void aLingua(WORD l);
enum { EF_TOCCO, EF_PRENDI, EF_NIENTE, EF_PASSO };
#endif
