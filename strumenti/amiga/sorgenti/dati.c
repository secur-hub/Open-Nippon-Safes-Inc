/* Caricamento di gioco.dat e dei testi; apertura LZ4. */
#include <exec/memory.h>
#include <dos/dos.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <string.h>
#include "motore.h"
Dati D; static UBYTE *datFile, *testFile; static LONG datLungo, testLungo; static char **testPunta; static ULONG testN;
UBYTE *leggiFile(const char *nome, LONG *lungo)
{
  BPTR f = Open((STRPTR)nome, MODE_OLDFILE); UBYTE *b = NULL; LONG n;
  if (!f) return NULL; Seek(f, 0, OFFSET_END); n = Seek(f, 0, OFFSET_BEGINNING);
  if (n > 0 && (b = AllocMem(n, MEMF_ANY))) { if (Read(f, b, n) != n) { FreeMem(b, n); b = NULL; } }
  Close(f); if (lungo) *lungo = n; return b;
}
void apriLZ4(const UBYTE *s, UBYTE *d, LONG quanti)
{
  UBYTE *fine = d + quanti;
  for (;;) {
    ULONG t = *s++, l = t >> 4, m = t & 15, v; const UBYTE *q;
    if (l == 15) do { v = *s++; l += v; } while (v == 255);
    if (l > 32) { CopyMem((APTR)s, d, l); s += l; d += l; } else while (l--) *d++ = *s++;
    if (d >= fine) return;
    q = d - (s[0] | (ULONG)s[1] << 8); s += 2; if (m == 15) do { v = *s++; m += v; } while (v == 255); m += 4;
    do *d++ = *q++; while (--m);
  }
}
BOOL testiCarica(const char *nome)
{
  ULONG i, *p; if (testFile) { FreeMem(testFile, testLungo); FreeMem(testPunta, testN * 4); testFile = NULL; }
  if (!(testFile = leggiFile(nome, &testLungo))) return FALSE; p = (ULONG *)testFile; testN = p[0]; if (!(testPunta = AllocMem(testN * 4, MEMF_ANY))) return FALSE;
  for (i = 0; i < testN; i++) testPunta[i] = (char *)testFile + p[i + 1]; D.testi = testPunta; D.nTesti = testN; return TRUE;
}
BOOL datiCarica(const char *nome)
{
  ULONG *p; if (!(datFile = leggiFile(nome, &datLungo))) return FALSE; p = (ULONG *)datFile; if (p[0] != 0x4e534131) return FALSE; p += 2;
#define SEZ(n, campo) D.campo = (void *)(datFile + p[(n) * 2 + 1])
  SEZ(0, immagini); SEZ(1, trova); SEZ(2, zone); SEZ(3, stanze); SEZ(4, comandi); SEZ(5, parole); SEZ(6, nodi); SEZ(7, risposte); SEZ(8, prog); SEZ(9, passi); SEZ(10, vars); SEZ(11, mete); SEZ(12, pg); SEZ(13, strade); SEZ(14, nomeO); SEZ(15, uomini); SEZ(16, frasi); SEZ(17, mappe); SEZ(18, luoghi);
  D.nImmagini = p[0]; D.nTrova = p[2]; D.nZone = p[4]; D.nStanze = p[6]; D.nNodi = p[12]; D.nMappe = p[34]; return D.nStanze == QUANTI_R;
}
void datiLibera(void) { if (datFile) FreeMem(datFile, datLungo); if (testFile) { FreeMem(testFile, testLungo); FreeMem(testPunta, testN * 4); } datFile = testFile = NULL; }
