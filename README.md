# Open Nippon Safes Inc

![Nippon Safes Inc.: Dough Nuts, Donna Fatale e Dino Fagioli](immagini/logo.webp)

> **ATTENZIONE: questa è una VERSIONE MODIFICATA** di *Nippon Safes Inc.* (Amiga, versione italiana 1.0).
> **NOTICE: this is a MODIFIED VERSION** of the original game. It is not an official release and is not endorsed by Dynabyte.

Rifacimento amatoriale e gratuito per Windows di *Nippon Safes Inc.*, l'avventura grafica di Dynabyte Software (1992): stessa storia e stessi enigmi, con immagini ridisegnate in alta risoluzione e comandi più moderni.

**Stato: lavori in corso.** Le tre storie si possono finire; qualche dettaglio usa ancora la grafica originale e la colonna sonora rifatta è in prova.

## Schermate

| | |
|---|---|
| ![La piazza dell'Hot Sushi](immagini/piazza.webp)<br>La piazza dell'Hot Sushi | ![Il museo](immagini/museo.webp)<br>Il museo |
| ![La piazza di Kinza](immagini/kinza.webp)<br>La piazza di Kinza | ![Il caveau](immagini/caveau.webp)<br>Il caveau |
| ![In taxi](immagini/taxi.webp)<br>In taxi | ![Fuori dal carcere](immagini/carcere.webp)<br>Fuori dal carcere |
| ![La residenza imperiale](immagini/residenza.webp)<br>La residenza imperiale | ![Il salone della residenza](immagini/salone.webp)<br>Il salone della residenza |
| ![La sala Pacinko](immagini/pacinko.webp)<br>La sala Pacinko | ![A casa di Dough](immagini/casa.webp)<br>A casa di Dough |
| ![Il parco](immagini/parco.webp)<br>Il parco | ![Il menu](immagini/menu.webp)<br>Il menu |

### Prima e dopo

| Amiga, 1992 | Questa versione |
|---|---|
| ![Il museo nell'originale](immagini/museo_1992.webp) | ![Il museo ridisegnato](immagini/museo.webp) |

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
- Personaggi animati con uno scheletro: camminata continua, respiro, gesti, luce della stanza sul corpo. Percorsi, tempi della storia ed enigmi restano quelli originali.
- Acqua, fiamme, insegne ed esplosioni animate dal vivo; Donna balla davvero sul palco dell'Hot Sushi e il barista asciuga i bicchieri.
- Musiche risuonate dalle note originali con strumenti nuovi, effetti sonori rifatti e un ambiente per ogni luogo. Con la grafica originale (**F1**) tornano anche i suoni del 1992.
- Inventario più semplice, indizi, salvataggi; tolta la schermata della password.

## Cartelle

- `gioco/`: il gioco. `gioco/prove/`: prove automatiche (Node.js), per esempio `node gioco/prove/prova.js`.
- `strumenti/`: script usati per estrarre i dati e ritagliare le immagini (alcuni richiedono file di lavorazione non inclusi).
- `game_orig/`: i file originali Amiga, con la loro licenza.

## Licenza

Tutti i contenuti del gioco sono **(C) Dynabyte Software 1992**. Il gioco originale e questa versione modificata si distribuiscono **gratuitamente** secondo i termini in [LICENZA-ORIGINALE.txt](LICENZA-ORIGINALE.txt): non è permesso far pagare il gioco. Fornito "così com'è", senza garanzie.
