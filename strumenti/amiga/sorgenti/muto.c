/* Al posto di audio.c nelle prove senza suoni */
#include "audio.h"
WORD *aRegole[14]; LONG aRegoleN[14];
BOOL aApri(const char *c, WORD l) { return FALSE; } void aChiudi(void) {} void aVolumi(BOOL m, BOOL v) {} void aLingua(WORD l) {} void aLungo(WORD c, WORD s, WORD v) {} void aBreve(WORD c, WORD s, WORD v, BOOL g) {} void aFerma(WORD c, WORD p) {} BOOL aSuona(WORD p, WORD q) { return FALSE; } void aPrepara(WORD s) {}
BOOL aVoce(WORD v) { return FALSE; } void aZitto(void) {} BOOL aParla(void) { return FALSE; } WORD aCaso(WORD n) { return 0; }
