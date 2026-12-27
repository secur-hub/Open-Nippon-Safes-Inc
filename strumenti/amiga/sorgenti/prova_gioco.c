/* Il gioco, piu' due prove che non vanno nella versione da distribuire:
   RIVEDI=partita.tra   rigioca una partita registrata disegnando la scena, e salva due viste di ogni stanza in PROGDIR:viste
   TESTI                misura tutti i fumetti e controlla che stiano nello schermo */
#define PROVE
long rivediFino = 0;                         /* FINO=n: rigioca n passi e poi lascia il gioco a chi prova */
#include "gioco.c"
static BPTR rapporto; static ULONG disegnati, tempoScena, tempoMostra;
static void scriviVista(const char *n, WORD k) { char p[60]; BPTR f; sprintf(p, "PROGDIR:viste/%s.%d.%ld", n, k, (long)M.nome); if ((f = Open(p, MODE_NEWFILE))) { Write(f, colori, 768); Write(f, tela, (LONG)SW * SH); Close(f); } }
static ULONG eora(void) { struct EClockVal v; ReadEClock(&v); return v.ev_lo; }
void rivedi(const char *file, const char *nome)
{
  LONG l, n = 0, passi = 0, dopo = 0; static UBYTE viste[2][QUANTI_R + 1]; UWORD *t = (UWORD *)leggiFile(file, &l); WORD c, x, y, i; BPTR lk = CreateDir("PROGDIR:viste"); if (lk) UnLock(lk); if (!t) { printf("manca %s\n", file); return; } memset(viste, 0, sizeof viste); disegnati = tempoScena = tempoMostra = 0; etichetta[0] = 0; mano = -1;
#define LEGGI() ((WORD)t[n++])
  while ((c = LEGGI())) {
    if (rivediFino && passi >= rivediFino) { printf("al passo %ld tocca a te: stanza %d\n", (long)passi, M.nome); FreeMem(t, l); if (disegno) { FreeMem(disegno, (LONG)SW * SCH); disegno = NULL; } stanzaNuova = FALSE; entra(); mostrata = FALSE; gioca(); return; }
    switch (c) { case 1: mNuova(LEGGI()); break; case 2: mPasso(); if (!rivediFino) rGuarda(); passi++; if (!rivediFino && !(passi & 63)) pausa(); break; case 3: mAvanti(); break; case 4: mScegli(LEGGI()); break; case 5: { WORD z = LEGGI(); x = LEGGI(); y = LEGGI(); mFai(z < 1000 ? &M.zone[z] : &M.com[z - 1000], x, y); break; }
      case 6: { WORD o = LEGGI(); x = LEGGI(); y = LEGGI(); mUsa(o, x, y); break; } case 7: mEsaminaOggetto(LEGGI()); break; case 8: x = LEGGI(); y = LEGGI(); mUnisci(x, y); break; case 9: x = LEGGI(); y = LEGGI(); mVai(x, y); break; case 10: n += 2 + 6; continue; default: printf("mossa %d?\n", c); return; }
    c = LEGGI(); if (t[n] != (UWORD)M.nome) { printf("DIVERSO al passo %ld: stanza %d, attesa %d\n", (long)passi, M.nome, (WORD)t[n]); return; } n += 9; if (c == 21) { n += 5; x = LEGGI(); for (i = 0; i < x; i++) n += M.zone[i].d->anim ? 10 : 10; x = LEGGI(); n += x; }
    if (stanzaNuova && !rivediFino) { stanzaNuova = FALSE; rStanza(); if (M.S->sfondo >= 0) { gStanza(M.nome); if (disegno) { FreeMem(disegno, (LONG)SW * SCH); disegno = NULL; } fogliVisti = -1; timbriFirma = 0; tagliata = FALSE; nSegni = 0; memset(scie, 0, sizeof scie); mostrata = FALSE; barraDaRifare = TRUE; sColori(colori, 256); } dopo = 0; }
    if (!rivediFino && M.S && M.S->sfondo >= 0) { ricordaTutte(); dopo++; if (dopo % 6 == 1 || dopo == 30 || dopo == 150) { ULONG a = eora(), b; scena(256); if (barraDaRifare) barra(); b = eora(); tempoScena += b - a; sMostra(); tempoMostra += eora() - b; mostrata = TRUE; disegnati++; if (dopo == 30 && !viste[0][M.nome]) { viste[0][M.nome] = 1; scriviVista(nome, 0); } if (dopo >= 150 && !viste[1][M.nome]) { viste[1][M.nome] = 1; scriviVista(nome, 1); } } }
  }
  printf("%s: %ld passi, %ld disegni, scena %ld us, mostra %ld us\n", file, (long)passi, (long)disegnati, (long)(tempoScena / disegnati * 1000 / (eclock / 1000)), (long)(tempoMostra / disegnati * 1000 / (eclock / 1000))); FreeMem(t, l); esci = TRUE;
}
static WORD alt(const char *s, WORD w) { return tRiquadro(s, 0, 0, w, TX_CARTA, FALSE, FALSE); }
void provaTesti(void)
{
  LONG i, k, male = 0, fumetti = 0, spazio = 9999; const WORD fondoD = SH - 4 * K;
  for (i = 0; i < D.nNodi; i++) { const Nodo *q = D.nodi + i; WORD h1 = alt(TESTO(q->t), 192 * K) + 10 * K + 6 * K, h = 12 * K; for (k = 0; k < q->rn; k++) h += alt(TESTO(D.risposte[q->r + k].t), 190 * K) + 3 * K; fumetti++; if (fondoD - h - h1 < spazio) spazio = fondoD - h - h1; if (h1 > fondoD - h) { if (male++ < 25) printf("  %ld: domanda fino a %d, risposte da %d: %.60s\n", (long)i, h1 / K, (fondoD - h) / K, TESTO(q->t)); } }
  for (i = 0; i < D.nTesti; i++) { WORD h = alt(TESTO(i), 246 * K); if (h > SH - 14 * K) { printf("  testo %ld alto %d: %.60s\n", (long)i, h / K, TESTO(i)); male++; } }
  printf("lingua %s, misura %d: %ld fumetti, %ld fuori posto, spazio minimo %ld\n", LINGUE[S.lingua], K, (long)fumetti, (long)male, (long)spazio / K); esci = TRUE;
}
