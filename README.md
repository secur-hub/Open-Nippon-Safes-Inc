# Open Nippon Safes Inc

> **ATTENZIONE: questa è una VERSIONE MODIFICATA** di *Nippon Safes Inc.* (Amiga, versione italiana 1.0).
> **NOTICE: this is a MODIFIED VERSION** of the original game. It is not an official release and is not endorsed by Dynabyte.

Rifacimento amatoriale e gratuito per Windows di *Nippon Safes Inc.*, l'avventura grafica di Dynabyte Software (1992): stessa storia e stessi enigmi, con immagini ridisegnate in alta risoluzione e comandi più moderni.

**Stato: lavori in corso.** Alcune scene usano ancora la grafica originale, la colonna sonora è ancora quella del 1992 e non tutte le storie sono state provate dall'inizio alla fine.

## Come si gioca

1. Scarica il progetto (Code → Download ZIP) ed estrailo.
2. Su Windows apri `gioco/Gioca.cmd` (usa Microsoft Edge). In alternativa apri `gioco/index.html` in un browser.
3. Scegli Donna Fatale, Dough Nuts o Dino Fagioli.

- **Clic**: cammina o agisci. **Clic destro**: esamina.
- **Trascina** un oggetto dalla borsa sulla scena o su un altro oggetto per usarlo.
- **H** o *Aiuto*: un indizio (non svela mai la soluzione). **F1**: grafica nuova o originale.
- Il gioco salva da solo; *Salva* e *Carica* gestiscono quattro posti a scelta.

## Che cosa cambia rispetto all'originale

- Motore riscritto in JavaScript, senza dipendenze.
- Fondali, personaggi e oggetti ridisegnati con l'aiuto di un'intelligenza artificiale, a partire dalla grafica originale.
- Inventario più semplice, indizi, salvataggi; tolta la schermata della password.

## Cartelle

- `gioco/`: il gioco. `gioco/prove/`: prove automatiche (Node.js), per esempio `node gioco/prove/prova.js`.
- `strumenti/`: script usati per estrarre i dati e ritagliare le immagini (alcuni richiedono file di lavorazione non inclusi).
- `game_orig/`: i file originali Amiga, con la loro licenza.

## Licenza

Tutti i contenuti del gioco sono **(C) Dynabyte Software 1992**. Il gioco originale e questa versione modificata si distribuiscono **gratuitamente** secondo i termini in [LICENZA-ORIGINALE.txt](LICENZA-ORIGINALE.txt): non è permesso far pagare il gioco. Fornito "così com'è", senza garanzie.
