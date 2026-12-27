# Stato dei lavori

Quaderno di lavoro del rifacimento: che cosa è stato fatto, come funziona ogni parte, con quali strumenti, come si prova e che cosa manca. Serve a chi riprende il lavoro. Aggiornato al **28 dicembre 2026**.

Per giocare basta il [README](README.md). **Attenzione: qui e nelle prove ci sono anticipazioni sugli enigmi.**


## Firma dei salvataggi (vale per tutti gli account)

Autore e firma di ogni commit sono sempre **secur-hub**, mai lo strumento usato, e senza righe "Co-Authored-By": altrimenti GitHub lo mette fra i contributori. Prima del primo commit, in ogni copia nuova del progetto:

```
git config user.name secur-hub
git config user.email "$(git log --author=secur-hub -1 --format=%ae)"
```

Prima di pubblicare si controlla con `git log -5 --format='%an | %cn'`.

## In breve

| Parte | Stato |
|---|---|
| Tre storie (Doug, Donna, Dino) e finale comune (Dr. Ki) | si completano, verificate da prove automatiche |
| Fondali, personaggi, oggetti, ritratti | ridisegnati; restano del 1992 pochi dettagli |
| Musiche ed effetti | rifatti |
| Lingue | italiano, inglese, francese, tedesco |
| Voci | italiano completo (1.149 file, circa 92 minuti, 30 MB) e inglese completo (1.149 file, 29 MB); in francese e tedesco c'è il testo |
| Labbra che seguono la voce | finite per tutti i personaggi che parlano |
| Telefono | scena a tutto schermo in verticale, borsa a scomparsa in orizzontale |
| Pubblicazione | questo deposito (ramo `main`) e un sito di prova che si aggiorna a ogni invio |

## Regole decise, da rispettare sempre

1. **Enigmi, testi, oggetti, soluzioni e ordine degli eventi restano quelli del 1992.** Cambiano solo il modo di dare i comandi, la grafica, i suoni. Eccezione voluta dal proprietario: si correggono gli errori del 1992 che bloccavano la partita o traducevano male una frase (vedi "Giro di controllo").
2. **Gli aiuti non svelano mai la soluzione**, nemmeno l'ultimo dei tre gradini: niente mosse, combinazioni o risposte esatte. Niente pulsante che evidenzia i punti attivi (tolto: troppo facile).
3. **Stile: fumetto dipinto, realistico e dettagliato.** Niente che sembri ritagliato e incollato. Movimenti fluidi e naturali.
4. **Personaggi inventati:** nessuna somiglianza con persone reali. Un busto che somigliava a qualcuno è stato rifatto.
5. **Voci recitate, non lette**, con molto carattere: Donna sensuale, Doug preciso e professionale, Dino lento e tonto.
6. **Il gioco deve funzionare anche aprendo il file dal disco** (`file://`), senza server: per questo dati e indici sono file `.js` e non `.json`.
7. **Prima di pubblicare:** cercare nei file nomi privati, indirizzi email, percorsi del computer e chiavi; far passare tutte le prove. Unica eccezione voluta dal proprietario: il collegamento PayPal.Me delle donazioni in `schermo.js` (senza email). `.gitignore` è un elenco di ciò che *si* pubblica: una cartella nuova va aggiunta lì.
8. Il gioco si distribuisce **gratis**, secondo [LICENZA-ORIGINALE.txt](LICENZA-ORIGINALE.txt).
9. **Questo quaderno va sempre tenuto sincronizzato**, perché al progetto si lavora da più account: prima di cominciare scaricare `main` e rileggere questo file; a ogni modifica aggiornarlo e inviarlo insieme al codice.

## Come è fatto il gioco

JavaScript senza dipendenze e senza passaggi di costruzione: si apre `gioco/index.html`.

| File in `gioco/` | Che cosa fa |
|---|---|
| `index.html` | pagina, scelta della lingua, caricamento degli script in ordine; riprova da sola se un file non arriva |
| `dati.js` | stanze, zone, dialoghi, animazioni e comandi originali (lo costruisce `strumenti/prepara_dati.py`) |
| `nomi.js` | nomi leggibili degli oggetti |
| `motore.js` | **la logica**: zone, comandi, dialoghi, cammino, enigmi, salvataggi. Non sa nulla dello schermo, quindi si prova da solo |
| `schermo.js` | disegno, comandi, suoni, menu, finestre, dialoghi, telecamera |
| `stile.css` | aspetto di pagina, borsa, dialoghi, menu e telefono |
| `scheletro.js` | personaggi con lo scheletro (WebGL): camminata, gesti, ballo di Donna |
| `vivo.js` | ciò che si muove negli sfondi (acqua, fiamme, insegne, lava, nuvole) ed esplosioni |
| `traffico.js` | auto, semafori e pedoni all'incrocio di Subo |
| `palline.js` | fisica del pacinko e giocatore che ci sta davanti |
| `rumori.js` | tabella dei rumori che nel 1992 mancavano |
| `vie.js` | parole e direzione della freccia per ogni uscita |
| `aiuti.js` | aiuti graduali |
| `lingua.js`, `lingue/` | traduzioni |
| `pc.js` | il gioco dentro il computer di Doug |
| `voce.js`, `voci/` | voci, bocche, palpebre, apparecchi che parlano |
| `hd/` | disegni nuovi e loro tabelle; `orig/` disegni del 1992 (si rivedono con F1) |
| `audio/` | musiche, effetti, ambienti |
| `prove/` | prove automatiche |

### Regole del motore prese dal programma Amiga

- Gli elenchi di comandi si eseguono dall'ultima riga alla prima.
- Fra zone sovrapposte vince l'ultima definita; una zona che richiede un oggetto reagisce solo se il giocatore ha scelto quell'oggetto.
- Differenze volute: tolta la schermata della password; il personaggio gira attorno agli ostacoli invece di fermarsi; si salva ovunque; una spiegazione compare quando qualcosa non si può ancora fare.
- Tempo del motore: 33 ms a passo (scelta nostra, quello vero dell'Amiga non è misurato).

### Schermo

- Coordinate del gioco: 320 × 200. `k` è la scala della tela; `--k`, in CSS, la scala dei riquadri.
- Una stanza nuova appare solo quando sfondo, maschere e figure sono pronti (`stanzaPronta`); intanto resta la scena di prima, sotto un velo unico.
- **Prima il gesto, poi l'effetto:** il personaggio si gira e allunga la mano, l'effetto parte circa mezzo secondo dopo.
- Le figure prendono la luce della stanza da `hd/luci.js` (da rifare con `strumenti/luci.py` se cambia uno sfondo).

## Che cosa è stato fatto, in ordine

### 23 dicembre 2026
- Estratti gli archivi Amiga (`strumenti/estrai.py`) e ricostruita la logica, studiando il programma originale.
- Scelta diretta del personaggio al posto della password. Clic sinistro = azione naturale, clic destro = esamina, trascinamento per usare e unire gli oggetti; un piccolo menu solo quando ci sono più azioni nello stesso punto.
- Ridisegnati sfondi, personaggi, oggetti e ritratti; ognuno riappoggiato sulle posizioni originali, così le zone da cliccare restano le stesse.
- Rifatti tutti gli effetti di scena dell'originale (buio, riflettore, foglio, matita, dissolvenze, sarcofagi, scossa).
- Aiuti in tre gradini, un salvataggio automatico per personaggio e quattro posti a scelta.
- Personaggi con lo scheletro: camminata continua, piede fermo a terra, respiro, gesti.
- Soluzioni complete delle storie, rigiocate dalle prove con le sole mosse di un giocatore.
- Logo, menu, schermate, prima pubblicazione.

### 24 dicembre 2026
- **Suoni:** musiche risuonate dalle note originali, alcune rielaborate; effetti nuovi; un ambiente diverso per ogni luogo che non si ripete; passi secondo il pavimento e a tempo con il piede; radio di Doug con un disco del 1925. Fonti nel README.
- **Lingue:** testi della storia dalle traduzioni originali del 1992, il resto tradotto a mano (`strumenti/lingue/*.txt`).
- **Scene vive:** traffico di Subo, pacinko con palline vere, Donna che balla a tempo, barista, Max e Kos che conversano, fontana, alberi, nuvole, uccelli, metro, lampade di Chan.
- **Uscite:** frecce e parole giuste ("Vai in piazza", "Entra al ristorante").
- **Voci e labbra:** vedi sotto.
- **Telefono:** vedi sotto.
- **Sito di prova** collegato a questo deposito.
- **Suono su iPhone:** vedi sotto. **Finestre:** tutte hanno una X in alto a destra che resta visibile scorrendo; "Come si gioca" si apre dall'inizio (prima il fuoco andava sul pulsante in fondo, che ora si chiama "Chiudi") e contiene solo comandi e scopo; luogo e personaggi stanno nel pulsante "La trama" (`trama()`).
- **Cassetta degli attrezzi del prologo** e **spettacolo di Donna**: rifatti, vedi sotto.

## Giro di controllo (24 dicembre 2026)

Revisione generale del gioco, poi corretto quasi tutto quello che è emerso.

**Punti in cui si restava bloccati** (in `motore.js`; prova: `prove/blocchi.js`)

- Dino: museo lasciato prima dei sarcofagi, due tocchi sul robot, porta della torre TV. I salvataggi rimasti incastrati si riparano da soli (`ripara`).
- Donna: residenza chiusa se ci si allontanava dopo l'assunzione, 50 yen pagati due volte al giornalaio, biglietto del metrò usato due volte.
- Borsa: i doppioni non la riempiono più (`UNO_BASTA`, `TRE_BASTANO`); se è piena davvero, lo dice (`ui.piena`).
- **Suoni mancanti (26 dicembre 2026, versione 20): FATTO.** Il controllo aveva trovato oltre cento azioni mute; ora hanno un suono.
  - *Dove:* `gioco/rumori.js`. Non tocca la logica: dopo ogni passo guarda che cosa e' cambiato nella stanza (una cosa compare, sparisce, si apre, cambia posa) e suona. Tabella `REGOLE` = [zona, quando, suono, volume, ritardo in fotogrammi, condizione]; `ANTE` = mobili e tende secondo il disegno (regola unica); `VARCHI` = passaggi da porte vere; `PRIMA` = bussare, citofono, telefono (il gioco aspetta mezzo secondo); `VIGNETTE`; `INVECE` = suoni del 1992 sbagliati o fuori tempo in una scena. **Per aggiungere un rumore basta una riga nella tabella.**
  - *Suoni:* `gioco/audio/rm_*.ogg`, 62 file (circa 1,2 MB), fatti da `strumenti/rumori_veri.py` con registrazioni CC0 di BigSoundBank (elenco nel README); solo il fischio della caduta, il campanello dell'ascensore e le due sigle della tele sono inventati. Si caricano entrando nella stanza.
  - *Motore:* le zone HEAR suonano subito (`suona`), prima di due insieme se ne perdeva una e con `GET` tacevano (scossa a Dino, Buddha). In labo1 la scossa dura quanto il lampo rosso e poi torna il ronzio; il robot colpito mentre torna non ronza piu' per sempre. Caricando una partita i suoni d'ingresso non partono due volte (`rimandati`).
  - *Prova:* `node gioco/prove/rumori.js` gioca tutte le storie e controlla file, zone, precarica, raffiche entrando o caricando.
  - *Televisore di Doug* (versione 22, `guardaTv` in `schermo.js`): scatto d'accensione, fruscio della neve, sigla del quiz con applausi, sigla del telegiornale, schiocco quando si spegne. Le due sigle sono composte da `strumenti/rumori_veri.py` (`melodia`). *Manganelli* (`manganello`): un colpo sul palmo per ogni agente, quando la posa ha finito di cambiare; valgono in tutte le scene con gli agenti. Per rifare solo qualche suono: aggiungere i nomi in fondo al comando.
  - I volumi sono misurati, non ascoltati da una persona: se uno e' troppo forte o debole si cambia il numero nella tabella.
- **Effetti a tempo (26 dicembre 2026):** prima ogni effetto si scaricava quando serviva e arrivava tardi (l'allarme dell'auto dopo le luci, il calcio al dottor Ki quasi perso). Ora si caricano entrando nella stanza (`preparaEffetti`) e partono dalla memoria (`subito` in `audio`); se non sono ancora arrivati si usa il lettore di prima. Il calcio all'Hot Sushi suona quando il dottor Ki vola fuori (9 fotogrammi dopo il comando originale). Misurato nel browser con 250 ms di ritardo di rete: calcio insieme al volo, allarme a 30 ms dalle luci.
- I suoni continui (allarme, macchine) tornano caricando una partita; nel menu si sentono piano.

**Telefono**

- Se il protagonista è fuori scena, durante uno scoppio e davanti al museo nel prologo si vede tutta la scena (`inquadra`).
- Menu in orizzontale rifatto: pulsanti a sinistra, disegno a destra, niente si copre.
- Con un oggetto scelto si può scorrere la scena; la borsa non torna più all'inizio, mostra la cosa appena presa e sfuma dove continua (`bordiBorsa`).
- Il secondo tocco di un doppio tocco non sceglie più una risposta (`saltata`).
- Radio di Doug su un lettore già sbloccato. Sfondi vivi, traffico e scoppi ripartono se il telefono spegne la grafica 3D. Le immagini perse per la rete si richiedono da capo; quelle delle stanze lontane si liberano (`sfoltisci`).

**Avvio e salvataggi**
- Le versioni nuove non cancellano le partite: stanno nel browser del giocatore. Provato il 25 dicembre 2026 con 766 salvataggi creati da due versioni vecchie: stessa stanza e stessa borsa.

- `hd/ossa.js` e `hd/vivo.js` (8,6 MB su 12) arrivano dopo il menu (`IN_ARRIVO` in `index.html`); la stanza li aspetta al massimo 6 secondi, poi si gioca con i disegni fermi. Intanto c'è una barra; se un file manca dopo tre tentativi compare "Riprova".
- Accanto all'automatico resta una riserva: il punto prima di entrare nella stanza (`ns_riserva_<personaggio>`). Finita la storia, automatico e riserva si cancellano.
- "Partita salvata" compare solo se è vero (`scrivi`); a memoria bloccata i dati restano a mente fino alla chiusura (`aMente`). Un salvataggio rovinato viene spiegato, non rompe il gioco.

**Lingue:** le sviste del 1992 stanno in `strumenti/lingue/correzioni.txt` e si applicano con `python -I strumenti/correggi.py` (domande sbagliate, l'indizio di Subu all'arena del sumo, refusi). Il verbo non si ripete più ("Examine examine..."), i nomi propri restano maiuscoli, gli articoli ci sono anche in francese e tedesco.

**Fatto (versione 37):** la registrazione `drki_5aeda9` (Dr. Ki, `dinoit/plaza4`) era tagliata dopo un secondo ed era stata tolta. L'originale era intero: rimontata, 6,24 secondi, con le sue bocche.

**Non toccati:** il nome Doug/Dough nei testi italiani, che oscilla già nell'originale; i vecchi suoni non usati in `gioco/audio` (`rifatta_action`, `rifatta_donnasing`, `rifatta_karasing`, `nuovo_strada`, `nuovo_passo*`), che i giocatori non scaricano.

**Aiuti riscritti** perché svelavano quasi la soluzione (regola 2), nelle quattro lingue: interruttori del caveau, domande del laboratorio, indovinelli del maestro.

## Cassetta degli attrezzi (prologo)

Sul telefono si finiva per aprirla e chiuderla senza riuscire a prendere niente. Ora, appena si apre, si guarda dentro da vicino: plastico e telecomando sono grandi e si toccano lì. In `schermo.js`, da `CASSETTA` a `guardaDentro`.

- Cambia solo dove si tocca: le mosse passano sempre da `m.fai` sulle zone del 1992, quindi enigma, battute e ordine degli eventi restano uguali.
- Finché dentro resta qualcosa, toccare la cassetta aperta la fa guardare invece di chiuderla. Si esce con la X, toccando fuori o con Esc. Vuota, si apre e si chiude come prima.
- Il disegno è `gioco/hd/cassetta_dentro.webp`, fatto da `strumenti/disegni/cassetta.html` (`node strumenti/disegni/cassetta.js` lo rifà). Gli oggetti sono figure a parte.

## Hanno finito il gioco (versione 36)

Sul sito dal 27 dicembre 2026, col sì del proprietario. Un suo amico aveva finito il gioco senza che comparisse niente: aveva cominciato prima della classifica.

- Chi ha finito le tre storie ma non ha tutti e tre i tempi può iscriversi all'elenco "Hanno finito il gioco" (nome, bandiera, ritratto a scelta, senza tempo). Tabella `finiti` in `nippon-gloria`; quando arrivano i tre tempi la riga passa da sola in classifica. Dalla pagina di gestione si toglie come le altre.
- La finestra si apre da sola una volta per ogni risultato nuovo (`invitaGloria()`), guardando la memoria a ogni menu: funziona anche se il gioco si chiude durante il finale, e per chi aveva finito prima.

## Privacy e cookie (versione 35)

Sul sito dal 26 dicembre 2026, su richiesta e col sì del proprietario. Come responsabile dei dati compare "Secur Hub", per sua scelta: niente nome e cognome.

- Pagina in quattro lingue: `privacy/`, `en/privacy/`, `fr/confidentialite/`, `de/datenschutz/`. **Il testo sta in `strumenti/privacy.js`** (con titolare, posta e data in cima); la pagina la scrive `node strumenti/pagine.js`.
- Collegamenti: in fondo al menu, nella Hall of Fame (sotto il nome), in "Scrivici", in "Scopri il gioco". Si apre in un'altra scheda.
- **Deve dire il vero**: se cambia un dato salvato, un servizio, una durata o la casella di posta, aggiornare testo (quattro lingue) e data. `gioco/prove/pagine.js` si ferma se nel gioco compare un indirizzo esterno non raccontato o un cookie.
- Niente avviso di consenso: il gioco non mette cookie e usa solo memoria tecnica. Se un giorno si aggiunge altro, va rivisto.
- **Cloudflare Web Analytics** è acceso su nipponsafes.app dal pannello di Cloudflare (non dal codice), con l'opzione che esclude chi si collega dall'Unione Europea: è dichiarato nella pagina. Se si spegne o si cambia l'opzione, aggiornare il testo.

## Hall of Fame (versione 34)

Sul sito dal 26 dicembre 2026, su richiesta e col sì del proprietario.

- Pulsante "★ Hall of Fame" nel menu (`gloria()` in `schermo.js`); si apre anche da sola al primo menu dopo aver finito la terza storia, se il tempo è migliore di quello già iscritto. Dal disco si vedono solo i propri tempi.
- **Punteggio**: somma dei tempi migliori di Doug, Donna e Dino; prologo e finale non contano. Ritratto = storia più veloce. Bandiera = paese ricavato da Cloudflare (`cf.country`).
- **Orologio** (`gioco/gloria.js`, memoria `ns_tempi`): un secondo alla volta, solo a gioco aperto, fermo dopo due minuti senza toccare niente. Ogni salvataggio porta la sua `corsa`: ricaricare non fa tornare indietro il tempo. Le partite cominciate prima della 34 non hanno orologio: la storia va rigiocata.
- **Servizio** `nippon-gloria` (`strumenti/gloria/gloria.js`), a parte come gli altri: oggetto durevole con SQLite (classe `Gloria`, migrazione `v1` già fatta: non ripeterla), collegamenti `GLORIA`, `SITO`, freni `FRENO` 40 e `PORTA` 8 al minuto. Non si aggiorna con il push. Conserva nome, paese, tempi, giorno e un codice casuale del dispositivo; **mai l'indirizzo di rete**. `?prove` usa un archivio separato.
- Contro i furbi: tempi sotto il minimo possibile rifiutati (240, 240, 170 secondi), nomi con indirizzi o parolacce rifiutati, un posto per dispositivo. I tempi li conta il dispositivo: chi sa programmare può falsificarli, e si tolgono a mano.
- **Gestione**: https://nippon-gloria.faraone-fabrizio.workers.dev, per togliere un nome. Accesa dal 26 dicembre 2026: il proprietario ha creato il segreto `PAROLA` in quel servizio (mai scriverlo qui o in chat); è una copia separata da quella di `nippon-numeri`. Ripubblicando, `keep_bindings: ["secret_text"]`.
- Bandiere in `gioco/bandiere.woff2`, perché Windows non le ha. Prove: `node gioco/prove/gloria.js`.

## Aiuti contati (versione 33)

Sul sito dal 26 dicembre 2026, su richiesta e col sì del proprietario.

- **Prologo: aiuti liberi**, senza conto (è lì che i nuovi si fermano). Nelle tre storie e nel finale due aiuti ciascuno; finiti quelli ne arriva **uno ogni mezz'ora di gioco vero** (`AIUTI_SUBITO`, `AIUTI_ATTESA`, `scorta()`, `passaScorta()` in `schermo.js`). Non si accumulano: la mezz'ora parte quando sono finiti e si ferma dopo due minuti senza toccare niente.
- Un aiuto = un indizio nuovo (aprire la finestra su un enigma mai aiutato, oppure "Dimmi di più"). Rileggere quelli già visti non costa niente.
- Il conto sta sul dispositivo (`ns_scorta`), fuori dai salvataggi: ricaricare non lo azzera, ricominciare la storia sì (`scordaAiuti`).
- A scorta finita il pulsante è spento ma si apre per rileggere, e l'invito "Bloccato? Premi Aiuto." non esce.

## Primo minuto sul telefono (versione 32)

Sul sito dal 26 dicembre 2026, chiesta dal proprietario dopo i primi numeri: 16 partite da telefono duravano in media 2 minuti, 12 da computer 25.

- **Attesa dopo Comincia** (rete simulata da 10 megabit: da 7-8 secondi a meno di 2): `anticipa()` in `schermo.js` scarica la prima stanza con precedenza mentre si guarda il menu (non con il risparmio dati). In `index.html` i due file pesanti arrivano uno per volta: prima `ossa.js`, poi `vivo.js`; `IN_ARRIVO` conta solo `ossa`, e non si aspetta se sta parlando il narratore. Se serve attendere si vede "Sto preparando la scena…" con la barra (`#arrivo`).
- **Primo consiglio** ("Scorri il dito…"): esce quando il narratore ha finito e resta finché non si scorre o si cammina (`invito`).
- **Inquadratura iniziale in verticale:** `AVVIO` dice fin dove deve vedersi a destra la prima stanza; solo quella delle fogne.
- **Invito all'Aiuto** nella prima stanza: da 35 a 30 secondi.
- Da riguardare nei numeri fra qualche giorno: durata da telefono e partite ferme nelle fogne, versione 32 contro le precedenti.

## Camminata verso il fondo e uscite in basso (versione 31)

Sul sito dal 26 dicembre 2026, col sì del proprietario.

- **Inchino alle uscite** (`gesto()` in `schermo.js`): il gesto di allungare la mano partiva anche per i passaggi e, con quelli in basso, il personaggio si piegava. Ora nei passaggi non c'è gesto; le porte vere si aprono alla maniglia; mobili e oggetti a terra restano come prima.
- **Passaggi saltati fra piazza e vicolo**: chi stava fuori dal pavimento (accanto al giornalaio) non trovava la strada e la scena in lontananza partiva subito. `suolo()` in `motore.js` ora lo fa rientrare dalla parte dove deve andare; `lontano()` non disegna più la figura fuori campo (x ≥ 320) e non la fa scivolare al suo posto.
- **Passi di fronte e di spalle** (`Attore.intera()` in `scheletro.js`): piede avanti più vicino o più lontano secondo la vista, ginocchio che si piega, braccia più ampie; ampiezza dimezzata per tuniche, kimono e bastone. Ritmo più lento salendo e scendendo.
- Se non bastasse: tavole disegnate di 16 pose per la camminata di fronte e di spalle, come per il ballo.

## Spettacolo di Donna

- **Versione 30 (26 dicembre 2026), sul sito col sì del proprietario.** Donna balla, si gira e cammina con fotogrammi disegnati, da tre tavole di 16 pose fatte dal proprietario con ChatGPT (`strumenti/disegni/ballo_fronte.png`, `ballo_giro.png`, `ballo_passi.png`). `python3 strumenti/ballo_disegnato.py` (con `giro` rifà solo giro e passi) crea in `gioco/hd/` `ballo_fronte.webp` (96 fotogrammi), `ballo_giro.webp` (48 viste più le braccia che scendono) e `ballo_passi.webp` (64). `capelli()` porta chioma, rosso e verde alla stessa misura in ogni fotogramma (il proprietario vedeva i capelli cambiare grandezza); la metà sinistra del giro è la destra allo specchio. In `scheletro.js`: `PASSI` è la coreografia a tempo, `GIRATA` il giro, `PASSO` e `STRADA` la camminata senza scivolare, `fotogramma` disegna; di spalle ondeggia. Il corpo a pezzi di prima resta solo come riserva finché i fogli non sono arrivati. Corretto anche il sipario, le cui chiazze di luce sbordavano sul vestito (`luceBar`). Se cambia un foglio, cambiare `v` in `hd.js`. I fogli si caricano entrando nel locale (`Scheletro.prepara`). Non ancora provato su un iPhone vero. Il ramo `ballo-disegnato` ora è uguale a `main`.
- **RIFATTO e approvato dal proprietario (26 dicembre 2026), versione 23, sul sito.** Prima tutto il numero piegava un solo dipinto e Donna si deformava. Ora **nessun dipinto viene piegato o stirato**: testa, busto, gonna, omero, avambraccio e gambe sono pezzi rigidi che ruotano sulle articolazioni. La strada dei filmati con l'AI è stata scartata: l'API video di ElevenLabs chiede il piano Pro e i crediti non bastano.
- **Pezzi**: nella tavola `ballo` di `gioco/hd/ossa.js`, fatti da `python3 strumenti/ballo_pezzi.py` a partire dalle parti già dipinte (si può rilanciare; va rilanciato dopo `strumenti/scena.py`).
- **Seconda versione (26 dicembre 2026)**, dopo "ancora un po' scattoso e poco reale": il movimento è una curva continua, non più molle da una posa all'altra.
- **Coreografia** in `scheletro.js`, classe `Ballo`. `FIGURE` = braccia [omero, avambraccio, mano], `FRASI` = quattro pose da due tempi ciascuna, `NUMERI` = ordine delle frasi. Per cambiare il ballo si toccano solo queste tabelle.
- Il peso passa da un'anca all'altra in quattro tempi (`peso`); petto e testa seguono in ritardo dalla parte opposta; il piede scarico si alza e si sposta (`piede`) e il suo ginocchio cede. Le gambe scorrono sotto la gonna quando scende. Le braccia stanno dietro le spalle dipinte sul busto: evitare gesti con la mano davanti al corpo.
- **Girarsi** (`quale`, `volta`, `esci`, `apri`): prima scendono le braccia, poi si passa dai dipinti di fronte, tre quarti, profilo e spalle con una breve dissolvenza. La giravolta si fa al massimo ogni 7 secondi. Anche per cominciare a camminare si gira prima di profilo.
- **Il tempo è quello della musica**: quattro tempi per battuta, riallineati di continuo al brano che si sente. Durata e ordine della scena restano del 1992.
- **Luci** in `schermo.js`: `ballo` (fasci e luce a terra), `figuraBallo` (contorno acceso e riflesso), `luciPalco` (ribalta, foschia, pulviscolo), `effetti` (buio in sala e riflettore che la segue). I colori cambiano ogni due battute. Niente lampeggi; con "meno movimento" nel sistema i fasci stanno fermi.
- In verticale la telecamera (`inquadra`) segue il palco durante il numero.

## Casa di Doug: computer e televisore

**Computer (sorpresa).** Nel 1992, esaminando il computer sullo scaffale, Doug dice che «per giocare a tetris va bene». Ora in quel riquadro c'è **Accendi il computer** (`accendiPc` in `schermo.js`): si vede da vicino la cassa arancione e dentro gira *Nippon Bloks*, un gioco di blocchi che cadono scritto da zero (`pc.js`, scaricato solo quando serve).

- Schermo 240 × 200 con i sedici colori EGA, caratteri disegnati a punti, avvio finto coerente con le parole di Doug, cicalino a onda quadra. Ogni otto righe si apre una cassaforte e si accelera. Nome e disegni sono nostri: quello del gioco famoso è un marchio registrato e compare solo nella battuta originale.
- Comandi: i cinque tasti grandi della tastiera (tenendo premuto ripetono), un tocco sullo schermo gira il pezzo; frecce, spazio, P ed Esc sul computer. Si mette in pausa da solo se si apre una finestra o si cambia scheda.
- Non tocca la partita: conserva solo il record (`ns_blocchi`). Vale solo nella storia di Doug, dietro la tenda.

**Cose che si aprono.** Tende, cassetti, armadi, portadischi, cassapanche, cassetta degli attrezzi e della posta, una volta aperti, restano aperti finché si resta nella stanza (`contenitore` e `inerte` in `motore.js`): il tocco va a ciò che c'è dentro. Tornando nella stanza sono di nuovo chiusi e si riaprono con gli oggetti al loro posto (`allinea`). Le porte vere non cambiano. Prova in `prove/salva.js`.

**Per provarli subito:** aggiungere `?prova=doug` all'indirizzo del sito. Apre la stanza di Doug con la tenda aperta, con la chiave di casa in borsa, in una partita che non si salva (`m.prova`): le partite vere non cambiano. Riaprendo il link si riparte da capo.

**Televisore.** Il telegiornale si guarda dentro lo schermo (`televisore` e `dipingiTv` in `schermo.js`): neve all'accensione, poi lo studio con l'annunciatore (ritratto, voce e labbra di prima), titolo che scorre e la torre in diretta; dopo la notizia, la sigla del telequiz. Con la grafica del 1992 resta il ritratto semplice. Testi e ordine non cambiano.

## Davanti al museo: il cestino

Sul telefono il cestino resta fuori vista a destra, e in mezzo alla strada c'era un'uscita invisibile del 1992 (50 × 20 punti): chi toccava a destra finiva in piazza. Ora per uscire si tocca il fondo della strada a sinistra del centro (`USCITE_LARGHE`, `plaza3/piazza`); toccando più a destra, o più in alto, ci si passa oltre (`stretta` e `vai` in `motore.js`). Vale per tutti e tre i personaggi. Prova in `prove/blocchi.js`.

## L'arresto di Dino davanti al museo

- Nel 1992 l'agente che salta giù dal furgone era un disegno a parte (`police`, pose 2 e 3), più grande, sopra quelli già a terra: per un attimo sembravano tre. Con la grafica nuova quel disegno non si mostra (`sostituita`) e ogni agente fa un solo salto dal portellone al suo posto (`scende`, chiamata da `pattuglia`), uno dopo l'altro. Tempi, testi e ordine della scena non cambiano; con la grafica del 1992 resta com'era.
- Vignetta della camionetta (`prologob`): motore, scossoni e sirena finché resta aperta (`guardaCamionetta`), file `audio/amb_furgone.ogg`, prodotto da `python3 -I strumenti/ambienti.py <uscita> x furgone`.

## Quanto si gioca: contatore anonimo

- Nel gioco (`contaPasso`, `contaInvia`, `numeri` in `schermo.js`): dopo 5 secondi di gioco vero, poi ogni minuto e quando si esce, manda minuti, personaggio (o prologo), lingua, telefono o computer, ultima stanza e fine della storia o del prologo. Dalla versione 26 (chiesto dal proprietario) anche ultimo enigma (`passo` di `aiuti.js`), quante volte si apre l'Aiuto, se la partita è nuova o ripresa, versione del gioco. La pagina mostra il prologo tappa per tappa (solo partite nuove) e gli enigmi dove si smette; medie e tabelle generali restano da 20 secondi in su, come prima. Chi non vuole contare le proprie partite spegne le statistiche in fondo al menu. Conta solo a pagina visibile e con un tocco negli ultimi 2 minuti. Mai dal disco, dai collegamenti `?prova=` o in locale. **Per giocare senza finire nei numeri:** https://nipponsafes.app/?prove (gioco intero, salvataggi normali, vale finché la scheda resta aperta; `diProva`).
- **Resta anonimo:** niente nomi, cookie, indirizzi di rete o codici che restano sul dispositivo. Il codice della seduta nasce a caso ogni volta. Non aggiungere altri dati senza chiederlo al proprietario e senza aggiornare il testo di `numeri()` nelle quattro lingue. Si spegne in fondo al menu; è già spento per chi ha chiesto al browser di non essere seguito.
- Servizio Cloudflare a parte, `nippon-numeri` (`strumenti/numeri/numeri.js`): archivio in un oggetto durevole con SQLite (classe `Numeri`, migrazione `v1`), righe cancellate dopo 400 giorni. Non si aggiorna con il push: va ripubblicato. Collegamenti: `NUMERI` (oggetto durevole), `SITO` (indirizzi del gioco separati da spazio), `ARCHIVIO` = `tutti` (`prova` per i collaudi, archivio separato), freni `FRENO` 30 e `PORTA` 6 al minuto, segreto `PAROLA`. Ripubblicando, conservare il segreto (`keep_bindings: ["secret_text"]`) e non ripetere la migrazione.
- I numeri si leggono su https://nippon-numeri.faraone-fabrizio.workers.dev con la password `PAROLA`, scelta dal proprietario su Cloudflare: **mai scriverla qui o in chat**.
- Le visite (paesi, provenienza) si vedono invece in Cloudflare, Web Analytics.

## Motori di ricerca e condivisioni

- **`strumenti/pagine.js` scrive tutto** (testata di `gioco/index.html` fra i segni `<!-- pagina -->`, copie `en/`, `fr/`, `de/`, pagina "Scopri il gioco" in quattro lingue, `sitemap.xml`, `robots.txt`). **Dopo ogni modifica a `gioco/index.html`, o alle frasi del gioco usate lì, va rilanciato:** `node strumenti/pagine.js`. Le copie non si toccano a mano; `prove/pagine.js` avvisa se sono vecchie.
- Le copie in lingua usano gli stessi file del gioco (`<base href="../">`) e gli stessi salvataggi. Vince sempre la lingua scelta nel menu, poi quella della pagina (`LINGUA_PAGINA`).
- L'indirizzo che vale per i motori è `https://nipponsafes.app/` (`canonical`), anche sul vecchio `workers.dev`, che non rimanda al nuovo per non far perdere le partite salvate lì.
- Anteprime 1200 × 630 e icone: `strumenti/anteprime.js` → `gioco/condividi/`. Sotto i 300 KB, altrimenti WhatsApp può non mostrarle.
- In cima a `README.md` c'è il collegamento grande a `nipponsafes.app`, con le tre lingue: va lasciato lì, sopra l'avviso di versione modificata.
- Pulsante **Condividi** nel menu (`condividi` in `schermo.js`): foglio del sistema sul telefono, finestra con i collegamenti sul computer.
- La dicitura "versione modificata, non ufficiale" resta nelle descrizioni e nelle pagine: la chiede la licenza del 1992.

## Donazioni

- Pulsante "Sostieni il progetto" nei due menu (`sostieni` e `DONA` in `schermo.js`), in quattro lingue: spiega a che cosa serve e apre la pagina PayPal.Me del proprietario, nella lingua del gioco, oppure la pagina GitHub. La pagina PayPal "donate" non va usata: il conto non la accetta.
- La licenza vieta di far pagare il gioco: la donazione deve restare libera, senza niente in cambio, con i diritti di Dynabyte scritti in chiaro.

## Salvataggio del prologo

- Il prologo ha il suo salvataggio automatico (`ns_auto_prologo`), cancellato quando finisce. Prima finiva in quello di Doug, Dino e Dr. Ki: scegliendo il personaggio compariva "Hai già una partita", e rifare il prologo cancellava le partite vere.
- Un salvataggio è del prologo se la prima stanza visitata sono le fogne (`Motore.delPrologo`): vale anche per quelli vecchi, che all'avvio vengono spostati o tolti.
- Chi lascia il prologo a metà ritrova "Riprendi il prologo" e "Ricomincia da capo".

## Cose piccole da vicino e tangenziale (26 dicembre 2026, versione 28)

Chiesto dal proprietario: non trovava la mostarda di Donna, e la vignetta "asfalto a perdita d'occhio" tornava a ogni strada sbagliata.

- **Lente** (`LENTI`, `apriLente`, `muoviLente`, `guardaLente` in `schermo.js`; `.fondo.lente` in `stile.css`): come la cassetta degli attrezzi, ma lo sfondo è la scena vera ingrandita, quindi non servono disegni nuovi. Le mosse passano sempre da `m.fai` sulle zone del 1992. Solo con la grafica nuova.
  - Donna, Last Food (mostarda); Doug, cestino della tangenziale (lattina e linguetta); Dino: i quattro portadischi con i dischetti, gli interruttori del museo (dopo aver tolto pannello ed estintore), l'interruttore del laboratorio, la monetina nella fontana.
  - `sola: true` = si apre da sé appena la cosa compare. `resta: true` = resta aperta dopo il tocco (interruttori). Per aggiungerne una basta una riga in `LENTI`.
- **Mostarda e monetina ora si vedono** anche sulla scena (`DIPINTI`): prima non erano disegnate. Il barattolo sta appoggiato sul bancone, sotto l'insegna (chiesto dal proprietario: più in alto sembrava sospeso); posizione uguale in `LENTI` e `DIPINTI`.
- **Oggetti appoggiati** (chiesto dal proprietario): lattina e linguetta stanno dentro la bocca del cestino (`giro` = inclinazione, `fino` = sotto questa riga non si vedono), la monetina è sdraiata sul fondo della vasca (`acqua`). Ogni cosa nuova va controllata a occhio: niente oggetti sospesi.
- **Fontana del parco**: tolto il riquadro attorno alla colonnina (catena, bordo e acqua ora combaciano). Fatto da `strumenti/disegni/fontana.py`, da passare una volta sola se si rifà la pezza con `strumenti/hd/parte_5.py`; poi `strumenti/vivo.py disk4/fontana disk4/fontana2` (vuole `opencv-python-headless`) e il codice `v` in `gioco/hd/hd.js` va cambiato, così i telefoni scaricano l'immagine nuova.
- **Cose piccole senza lente** (coltello, seghetto, ciotola, foglie…): toccando lì accanto si prende la cosa piccola, non quella grande dietro (`piccola`).
- **Asfalto**: la vignetta si vede una volta sola per partita (segno `ASFALTO` nel salvataggio). Poi i due capi della strada (tgz3 a destra, tgz5 a sinistra) sono chiusi: niente freccia, e toccandoli esce un avviso breve (`cieca` in `motore.js`).
- **Autostop** (versione 29, chiesto dal proprietario): in tgz4, con il cartello TIOKO in mano, basta toccare la strada o Donna; esce un avviso e la prima auto della corsia in basso si ferma (`autostop` e `aspettaAuto` in `motore.js`). Toccare l'auto in corsa funziona come prima.
- **Aiuto di Donna**: prima il cartello, poi la mostarda, dicendo che servirà in città e non per partire.
- Prova: ultima voce di `gioco/prove/blocchi.js`. Lenti provate nel browser in formato telefono e computer, non su un iPhone vero.

## Prologo più chiaro per chi è nuovo (versione 26)

Dai numeri: 7 partite su 18 finivano nella prima stanza dopo circa un minuto.

- **Invito all'Aiuto**: in `doughit/fogne` del prologo, dopo 35 secondi giocabili senza passi avanti compare "Bloccato? Premi Aiuto." per 6 secondi e il pulsante si accende; poi ogni 60 a enigma nuovo. Altrove resta a 240 secondi. Codice accanto a `passoVisto` in `schermo.js`.
- **Aiuti del prologo**: prima davano quelli della storia di Doug o di Dino, sbagliati. Ora c'è `PROLOGO` in `aiuti.js`, dieci passi nelle quattro lingue, senza soluzioni. Prova in `gioco/prove/aiuti.js`.
- **Racconto scritto** (chiesto dal proprietario; dalla versione 27 anche in tutte le storie): la voce fuori campo si legge anche, in grande (`racconto` in `schermo.js`, `.scheda.racconto`). Si chiude da sola a fine voce, o dopo il tempo di leggere in francese e tedesco. La scelta "Testo dei dialoghi" vale solo per i dialoghi.
- `strumenti/lingue_aiuti.js` non traduce più i nomi interni dei passi: servono uguali in tutte le lingue per le statistiche.

## Secondo giro di controllo: CORRETTO (26 dicembre 2026, versione 25)

Sei controlli separati, poi corretto tutto l'elenco, compresi i tre enigmi che si potevano saltare già nel 1992 (deciso dal proprietario). Le prove sono in fondo a `gioco/prove/blocchi.js` e falliscono tutte sul motore della versione 24.

- **Partita che si bloccava o non si finiva** (`motore.js`)
  - `dinoit/labo1`: pulsante del robot dopo averlo colpito (`inutile`) e pulsante appena entrati con gli scienziati (`inScena`, attesa `delay`).
  - `doughit/pacinko`: fino a 4 `PALLINA`; rientrando senza palline lo sportello ne dà un'altra (`cambiaStanza`).
  - `doughit/endtgz`: con il biglietto del sumo in borsa il taxi c'è sempre (`MONASTERO`).
  - `donnait/casadough`: con `FINITO` la scena della lettera non si ripete.
  - `doughit/basemon` e `donnait/resest`: durante il salto e il tuffo i clic aspettano (`inScena`).
- **Enigmi che si saltavano**: katana solo dalla cassaforte aperta; esplosivo solo dopo il buco (`BUCATO`); robot da colpire mentre è fuori (`LARGHE['labo1/nocolpo']`). In `soluzioni.js` la mossa di Dino è `c roboint SUPERFAGIOLI robotani`: `c zona OGGETTO bersaglio` è una mossa nuova di `giocatore.js`, tocca la zona e usa l'oggetto appena il bersaglio esce.
- **Doppioni e punti in più**: telecomando e calamita valgono una volta (`inutile`); da Chan il vaso pieno si scambia una volta e le palline tornano in borsa.
- **Partite perse** (`schermo.js`)
  - Ogni finestra ignora i tocchi nei primi 450 ms (`apriFinestra`): il doppio tocco non sceglie più da solo.
  - Caricando un altro punto o ricominciando, la partita di prima resta in `ns_prima_<personaggio>` (`tieni`) e si trova in Carica come "Automatico, partita messa da parte". Se ne tiene una per personaggio.
  - Si salva anche chiudendo la pagina o cambiando scheda. Se la memoria del browser è bloccata il gioco lo dice, invece di dire che ha salvato.
  - `ns_partita` si cancella dopo il passaggio; finito il prologo o il gran finale si tolgono automatico, riserva e copia; la cassetta di Doug si chiude caricando un'altra partita.
- **Voci, aiuti, testi**: Kos dice il punteggio (`codice` in `voce.js`); aiuti `fagioli`, `bussa`, `fine`, `mostarda` nelle quattro lingue; punteggio di Donna in tedesco; in francese zeri al posto della lettera O (`correggi.py`) e firma del dottor Ki nella lettera.
- **Schermo**: senza 3D, sul telefono in verticale lo spettacolo di Donna resta inquadrato. Il caveau toccato dal pian terreno del museo non fa più uscire Donna.
- **Lasciato com'era**: Donna che cammina all'indietro in una scena (1992); senza 3D le scarpe sul palco possono toccare il bordo.
- **Non provato** su un iPhone vero.

## Porta dell'Hot Sushi nel prologo (versione 24)

- Senza cravatta il dottor Ki veniva buttato fuori la prima volta, ma la porta restava segnata come aperta e al secondo tentativo si entrava. Difetto presente fin dalla prima pubblicazione. Ora `respinge` in `motore.js` tiene chiusa la porta finché non c'è il segno `CRAVATTA`, anche riprendendo un salvataggio vecchio (`ripara`). È l'unica porta del gioco con questo problema. Prova in `gioco/prove/salva.js`.

## Titoli dopo il prologo

La scena originale (la mano che disegna i tre protagonisti, poi loro che passeggiano fra i nomi degli autori) c'è tutta: `titledesk`, `title1`-`title4`, `intro`.

- Tolti i 17 secondi iniziali di scrivania vuota e buia: si parte dal foglio che arriva (`calma` in `motore.js`, programma `disk1/lhand`).
- Un tocco (o Invio, Spazio) la mette in pausa e chiede "Vuoi interrompere la presentazione e iniziare l'avventura?" (`saltaTitoli` in `schermo.js`; versione 21, 26 dicembre 2026). Con Sì si va al menu dei tre personaggi, con No riprende da dov'era. Alla fine (saltata o vista tutta) i tre ritratti compaiono in una finestra (`scegliChi`). Vale anche la prima volta (deciso dal proprietario).

## Perché questa riedizione

Pulsante nel menu iniziale e in quello di gioco (`perche()` in `schermo.js`), nelle quattro lingue: la storia raccontata dal proprietario, il restauro scena per scena con Claude Fable e Codex, vicino all'originale, il motore riscritto in JavaScript (nomi voluti dal proprietario), le voci, il grazie agli autori e all'Amiga, l'indirizzo per scrivere (`POSTA`), le donazioni.

- **Autori** (manuale del 1992, Hall of Light, ScummVM): Paolo Costabel programmazione Amiga, Massimo Magnasciutti grafica e animazioni, Marco Caprelli musica ed effetti, Riccardo Ballarino e Sandro Carrara programmazione PC, Bruno Boz produzione.
- **Numeri:** 1.148 battute, 96 minuti, oltre 69.000 caratteri di testo (contati dai file). I token o crediti spesi non sono scritti da nessuna parte nel deposito: si aggiungono se il proprietario li ricava dal conto ElevenLabs.
- Se cambiano le voci, aggiornare i numeri in `perche()`.
- **Musiche e suoni:** musiche rifatte sulle melodie del 1992; rumori e ambienti da raccolte di pubblico dominio o a uso libero (fonti nel README); il disco del 1925 nella radio di Doug.
- **Prossimi passi** scritti nella pagina: altre lingue, altri dialoghi parlati, errori da togliere, esperienza di gioco, forse un'app negli store, sempre gratuita. C'è anche il collegamento a GitHub.
- **Cronistoria delle versioni** (`cronistoria()`): elenco in `versioni()`, le prime 16 ricavate dalle pubblicazioni su GitHub e raggruppate. I numeri sono stati dati a posteriori. **A ogni novità importante si aggiunge una versione in fondo**, con le traduzioni: il numero attuale, nel menu e nella finestra, si aggiorna da solo.
- **Prima e dopo:** tre scene (castello, strada, casa di Doug) con un cursore fra il disegno del 1992 (`orig/sfondi_*`) e quello nuovo (`hd/`).
- **Modulo "Scrivici": acceso** (solo sul sito; nel gioco scaricato resta il collegamento alla posta). `scrivici()` in `schermo.js` spedisce al servizio Cloudflare separato `nippon-contatto` (sorgente `strumenti/contatto/contatto.js`), che controlla l'antibot Turnstile (widget "Nippon safes"), frena chi insiste e manda una email al proprietario senza conservare niente. `CHIAVE` è quella pubblica; quella segreta sta solo in `TURNSTILE_SECRET` del servizio, mai nel deposito.
  L'email arriva solo se l'indirizzo di destinazione è confermato in Email Routing di Cloudflare: **da verificare con un messaggio vero**. Il servizio non fa parte della pubblicazione automatica: se si cambia il sorgente va ripubblicato a parte, conservando la chiave segreta (`keep_bindings`).

## Voci

- 1.088 battute diverse in italiano, più 64 frasi intere per il punteggio che dice Kos: in tutto 1.149 file. Voci sintetiche inventate per il gioco con ElevenLabs. Registrazioni di partenza, copione e regia restano fuori da questo deposito.
- Ogni battuta ha un codice `personaggio_impronta` che nasce dal testo italiano: cambia solo se cambia la battuta.
- `voci/posti.js` collega ogni punto del gioco al codice. Chiave: `stanza|zona|nodo|parte`. Parti: `d` domanda, `r0` `r1`… risposte, `esame`, e per la stanza `|com` e `|fine`.
- `voci/it.js` contiene, per codice, durata e bocche: coppie lettera + durata (cifre in base 62, unità di 20 ms).
- `strumenti/voci.py` fa tutto sul computer: toglie i silenzi, porta il volume a -18 LUFS, applica gli effetti già pronti (citofoni, radio, robot…), converte in Ogg Opus mono, allinea testo e suono e ricava le bocche. Scarto misurato: mediana 6 ms, 86% entro 20 ms.
- **Nel gioco:** l'altro parla, le risposte sono già cliccabili; il protagonista dice solo la risposta scelta. Un clic salta la battuta. Se c'è una sola risposta, prosegue da solo. Menu, finestre e scheda nascosta fermano la voce. Il volume di musica e ambiente si abbassa mentre qualcuno parla.
- I file si scaricano solo quando servono (i successivi, in anticipo). Se un file manca o non parte in tempo, compare il testo.
- Dal menu: *Voci: alte / basse / spente* e *Testo dei dialoghi: sì / no*. Il menu appare solo nelle lingue registrate.
- Restano solo testo tre punti: le battute col punteggio di Kos in versione generica, sostituite dalle 64 frasi.

### Voci in inglese: accese nel gioco (26 dicembre 2026, col sì del proprietario)

Deciso il 25 dicembre 2026: prima i testi e il copione, poi una prova piccola (un dialogo tra Doug e Donna), poi il resto. Nessun credito ElevenLabs ancora speso.

- **Testi rivisti** in `strumenti/lingue/parlato.en.txt`: una riga per battuta, `codice della voce|testo`, valida in tutti i punti dove quella battuta compare. Tolti refusi, sbagli di traduzione ("date" per "appuntamento", "change" per "chance", la risposta sbagliata del monaco) e frasi goffe. Si applica con `python -I strumenti/correggi.py`, che scrive `gioco/lingue/en.js`: sono anche i testi che si leggono nel gioco.
- **Una sola versione per battuta:** dove il 1992 aveva due traduzioni della stessa frase ora ce n'è una, quindi l'inglese non ha bisogno di `VOCI.varianti`.
- **Nomi uguali dappertutto in inglese:** Doug, Dr. Ki (a volte era Dr. Woo), Tyoko, Susy Yong, Breadway, Kaiten-Zushi, "Dead Mouse" e "Allen key" come nella borsa.
- **Copione:** `node strumenti/copione.js` scrive `strumenti/lingue/copione.en.tsv`: 1.149 registrazioni, circa 73.700 caratteri, con gli stessi codici dell'italiano. La colonna "da dire" ha numeri, yen e sigle in lettere e niente parole tutte maiuscole. Le 64 frasi dei punteggi di Kos sono già per esteso. Restano solo testo, come in italiano, le risposte dei quiz e i profili del test.
- **Chan parla in modo normale in inglese** (deciso dal proprietario): nel 1992 scambiava la erre con la elle. L'italiano, testo e voce, non è cambiato. Nella recitazione: simpatico e un po' furbo, senza accento caricato.
- **Labbra in inglese pronte** (`strumenti/inglese.py`, usato da `strumenti/voci.py en ...`): pronuncia di tutte le 2.254 parole del copione in `strumenti/lingue/pronuncia.en.txt` (CMUdict, licenza BSD, più i nomi del gioco in `NOSTRE`), dittonghi in due bocche, "th" con la lingua, "r" arrotondata solo prima di vocale, pronuncia britannica e americana. I disegni delle bocche sono quelli italiani.
  - *Poche registrazioni* (meno di 5 minuti, come la prova): i tempi li dà `pocketsphinx`, che conosce già l'inglese. *Tante:* si addestrano i nostri modelli partendo da lì, in pochi minuti.
  - *Precisione* su 160 frasi vere segnate a mano (campione TIMIT di NLTK, solo come metro, non è nel deposito; ritocchi tarati su metà delle voci e misurati sull'altra metà): scarto mediano 9,7 ms col riconoscitore pronto (77% entro 20 ms), 8,6 ms coi nostri modelli (78%). È parlato letto e tranquillo: con voci recitate, urla e risate va ricontrollato.
  - L'italiano non cambia: stesse uscite di prima, confrontate su tutti i testi.
- **Come si fa quando arrivano le voci:** `pip install pocketsphinx numpy`; mp3 in `voci/en/registrazioni/<codice>.mp3`; indicazioni fra parentesi quadre, se servono, in `voci/en/regia/regia.json` (altrimenti il testo viene dal copione); `python strumenti/voci.py en`; poi `node gioco/prove/voci.js en`. Scrive `gioco/voci/en/*.ogg` e `gioco/voci/en.js`. Per accendere le voci: in `gioco/index.html` cambiare `/^(it)$/` in `/^(it|en)$/` e lanciare `node strumenti/pagine.js`. Provato su una copia del gioco, con audio finto. Parola nuova nei testi: `python strumenti/inglese.py dizionario <cmudict.dict>`.
- **Tutti i personaggi registrati (25 dicembre 2026), col sì del proprietario:** 1.149 battute, circa 89 minuti, le stesse voci italiane del conto ElevenLabs (`eleven_v4`, `language_code` en, stabilità 0,5). Il proprietario le ascolta sulla pagina privata del copione e segna quelle da rifare. **Accese nel gioco** (versione 18): `gioco/voci/en/` e `en.js`, 29 MB, si scarica solo la battuta che serve. Francese e tedesco restano con il solo testo. Gli mp3 non sono nel deposito: si riscaricano dalla cronologia del conto (`/v1/history`).
- **Nel deposito:** testi recitati in `strumenti/lingue/regia.en.txt` (letti da `voci.py en`; le parole devono restare quelle del copione), tempi delle parole in `strumenti/lingue/tempi.en.txt` (non si possono riscaricare: non cancellarli). `donna_89d725` è la stessa registrazione di `donna_787b1d`.
- **Controlli:** 98,3% delle vocali cade nella parola giusta secondo i tempi di ElevenLabs; dove i nostri modelli escono dai tempi (166 battute) `voci.py` usa da solo il riconoscitore guidato; `gioco/prove/voci.js en` passa su una copia del gioco (1.313 punti su 1.316 con voce). L'orecchio del proprietario resta il controllo vero.
- **Registrare sempre con `/v1/text-to-speech/<voce>/with-timestamps`** (stesso prezzo): dà anche il tempo di ogni lettera, da salvare in `voci/en/tempi/<codice>.json` come `{"lettere": [[carattere, inizio, fine], ...]}`. Con quella guida `inglese.py` riconosce una frasetta alla volta e non si perde su risate, sussurri e urla. Senza guida il riconoscitore pronto riesce su 112 frasi di prova su 160.
- **Crediti:** spesi per l'inglese 39.777 in tutto; ne restano 34.335 fino al 24 gennaio 2027 (circa 0,4 per carattere, indicazioni comprese).
- **Indicazioni di recitazione:** quelle italiane, fra quadre, si rileggono dalla cronologia del conto ElevenLabs (`/v1/history`, campo `dialogue`): corrispondono esattamente per 948 battute su 1.149. Vanno riportate sul testo inglese in `voci/en/regia/regia.json`.
- **Effetti delle voci: in inglese mancano ancora.** Qui era scritto che non esistono: non è così. In italiano erano pronti (75 battute) ma non erano mai entrati nel gioco, vedi "Effetti delle voci".
- Voci di poliziotto grosso e secondo monaco: "Direttore del museo" e "Figaro", come in italiano. `giornalaio_429b3a` è la stessa registrazione di `giornalaio_15631b`.
- **Corretto insieme:** in inglese, francese e tedesco i commenti del narratore all'ingresso di 14 stanze (e uno alla fine) erano testo semplice e non un elenco di righe: lo schermo dava errore e non comparivano. Sistemato in `lingua.js`, con una prova in `prove/lingua.js`.
- **Traduzioni del menu:** `lingue.py` vuole gli archivi del 1992; per cambiare solo il menu si aggiorna `menu.txt` e si riscrive la voce `menu` di `gioco/lingue/*.js` con le stesse regole.
- **Mancano:** l'ascolto del proprietario e i rifacimenti. Per rifare una battuta: registrarla, `voci.py en`, copiare `.ogg` e `en.js`.

### Effetti delle voci (versione 37)

- 75 battute italiane si sentono attraverso qualcosa o hanno un timbro diverso da chi divide la stessa voce: citofoni, radio e televisore, imperatore dietro lo spioncino, nastro del vecchio socio, uccello, robot, karaoke; ritocchi leggeri a monaci, cassiera, Mister Y e pochi altri.
- **Perché mancavano:** erano stati preparati pochi minuti dopo il montaggio delle voci, e `voci.py` non li leggeva. Ora in `audio` usa `voci/effetti/<codice>.flac` al posto della registrazione, se c'è, e rifà il file quando l'effetto cambia. Durata e tempi sono quelli della registrazione, quindi le bocche non cambiano.
- Le registrazioni e gli effetti stanno solo sul computer del proprietario (`voci/effetti.py` li crea): **non rimontare le voci italiane senza quella cartella**, o si perdono di nuovo.
- **Inglese:** gli effetti non ci sono. Per averli servono le registrazioni inglesi e la stessa tabella di `voci/effetti.py`.

### Dubbi da riascoltare
- "Doug" suona "Dag" quasi sempre: per ora lasciato così.
- Una battuta di Kos ("NO! MIA!") contiene tre grida.
- Corretto: in `donnait/casadough` l'ultima risposta di Donna portava a `donna13`, ma nei dati del 1992 quel nodo era senza nome e la risposta di Doug («un evasione? umhh...») non si sentiva. Ora il nodo ha il suo nome in `dati.js` e `posti.js`; `prepara_dati.py` e `voci.py` lo rimettono a ogni rigenerazione. Testo e voce sono quelli di prima.

## Labbra

- Bocche: `M` chiusa, `A`, `E`, `O`, `U`, `F` (f v), `L` (l n t d r), `S` (s z c g k), `X` riposo, `c` occhi chiusi.
- Per ogni espressione di un ritratto si prepara un **foglio 3 × 3** (1254 × 1254 punti): nove copie dello stesso viso. Il programma di disegno ridipinge solo la bocca nelle prime otto e chiude gli occhi nella nona.
- `strumenti/labbra.py` riallinea ogni casella al ritratto, ne pareggia i colori, taglia solo la zona cambiata con il bordo sfumato e scrive `gioco/hd/labbra_<nome>.webp` e `gioco/hd/labbra.js`.
- In `labbra.js` ogni ritratto ha una casella per espressione: `0` = non ancora disegnata (o mai usata), quindi il ritratto resta fermo ma la voce si sente lo stesso. `s` = apparecchi (griglia che vibra, spia, barre, scritta che ondeggia). `come` = ritratto di gruppo che usa le bocche di altri. `sotto` = testa in giù (il guru).
- `voce.js` muove anche testa e palpebre; con "riduci movimento" attivo nel sistema le figure stanno ferme.

### Come aggiungere un ritratto
1. Descriverlo in `strumenti/labiale/altri.py`: riquadro del viso (x, y, lato, nella casella da 400) per ogni espressione, chi è, che umore ha. Lasciare aria sotto il mento: a bocca aperta scende.
2. `python -I strumenti/labiale/fogli.py` scrive in `prova-hd/labiale/` il riferimento `rif_<nomeN>.png` e la richiesta `<nomeN>.txt` per i soli fogli mancanti.
3. Far disegnare il foglio e salvarlo come `prova-hd/labiale/<nomeN>.png` (circa 40 disegni per volta con il limite attuale).
4. `python -I strumenti/labbra.py <nome>` (circa 9 secondi a ritratto).
5. `python strumenti/labiale/tabella.py tavola.png 160 <nome> …` monta una tavola da guardare in `prova-hd/labiale/fogli/`. Controllare mento, baffi e bordi.
6. Se un taglio è brutto: zone precise con `bocca=` e `occhi=` in `altri.py`; se il disegno è sbagliato, rifare il foglio.

### A che punto è
- Disegnate, ritagliate e provate nel gioco tutte le espressioni che parlano: 91 visi. Altri 5 apparecchi (radio, citofoni, spioncini) hanno solo luci e vibrazioni.
- Restano a `0` quattro espressioni che nel gioco non parlano mai: `disk1_police` 1 e 2, `disk2_imperatore` 4, `disk3_police` 2.
- I fogli delle bocche si caricano insieme ai ritratti della stanza (`bocche` in `schermo.js`), così la prima battuta non parte a viso fermo.
- `labbra.js` e i `.webp` vanno sempre pubblicati insieme: se uno dei due è vecchio, le pezze finiscono fuori posto. Dopo un ritaglio ricaricare la pagina.
- Per controllare un ritratto nel gioco guardare le battute dell'altro (`Voce.chi === 'lui'`): molti dialoghi cominciano dal protagonista.

## Telefono e finestra

Tutto in fondo a `schermo.js` ("misure della finestra e telecamera") e nelle ultime sezioni di `stile.css`.

- `#palco` è la finestra che si vede, `#mondo` contiene le tele e può essere più grande. L'oggetto `vista` è la telecamera: `W H` palco, `k` scala, `s` ingrandimento del momento, `x y` punto del gioco al centro.
- **Verticale** (classe `ritto`): la scena riempie lo spazio, segue il protagonista e si sposta scorrendo il dito. Sotto restano una riga di oggetti e i quattro comandi. Nei dialoghi chi parla sta in alto a destra, il protagonista in basso a sinistra, le risposte in fondo a tutta larghezza.
- **Orizzontale** (classe `largo`, solo con il tocco): scena intera; borsa e comandi in un cassetto che si apre con il pulsante a forma di borsa. Si chiude da solo quando si sceglie o si trascina fuori un oggetto. Il pulsante si accende quando arriva un oggetto nuovo.
- Il pulsante con gli angoli passa da scena intera a ingrandita; la scelta resta salvata (`intera`, `grande` in `ns_impostazioni`), una per orientamento.
- Con un oggetto in mano, vicino al bordo la vista scorre da sola.
- Primi piani e scene di racconto, dove il protagonista non c'è, si vedono interi.
- **Frecce delle uscite** (`mostraUscite` in `schermo.js`, `VIE.frecce` in `vie.js`): solo col dito e **solo in tangenziale e fuori dal carcere** (deciso dal proprietario: nelle altre stanze niente frecce). Toccando la scena per camminare compaiono per meno di due secondi (`usciteFino`), senza nomi, e si toccano per uscire, anche mentre il personaggio cammina. Se l'uscita è fuori vista stanno sul bordo.
- **Tangenziale e carcere** (`VIE.fermo`): nel 1992 i passaggi sono riquadri invisibili in mezzo alla strada. Col dito toccare la strada fa solo camminare: si esce con le frecce. Con il mouse come prima.
- Gesti: tocco = agisci, due tocchi = svelto, tieni premuto = esamina, scorri = sposta la vista (o leggi i nomi, se la scena è intera).
- Computer e tavolette in orizzontale: come prima, borsa a destra.

## Suono su iPhone

In `schermo.js`, sezione "suoni" (vale quando il gioco arriva dal sito; aprendo dal disco restano i lettori normali).

- Safari lascia partire da solo un lettore solo se è già stato avviato con un tocco. Perciò `lettori` ne tiene 16, avviati in silenzio al primo tocco (`sblocca`) e poi riusati cambiando file (`prendiLettore`, `rendiLettore`). Non creare `new Audio()` sparsi.
- `riprova` fa ripartire a ogni tocco e a ogni ritorno ciò che dovrebbe suonare ed è fermo. Un file non arrivato si richiede di nuovo.
- Uscendo dal gioco (altra scheda, notifica, chiamata) sul telefono va tutto in pausa (`esci`); al ritorno riparte (`rientra`). Se il mescolatore si dice attivo ma il suo orologio è fermo, `rifaiAudio` lo ricostruisce.
- **Audio bloccato di nascosto:** a volte il telefono dice che il mescolatore va, ma l'orologio è fermo e non si sente niente. Si controlla ogni secondo e all'inizio di ogni battuta (`o.prova` in `voce.js`): se è fermo compare il testo e `rifaiAudio` rimette tutto in moto, al più tardi al primo tocco.
- **Musica e salvataggi:** quasi tutte le stanze tengono la musica di quella prima, quindi il motore ricorda quale si sente (`musicaOra`), la salva (`suona`) e la rimette (`riprendiMusica`), anche con i salvataggi vecchi. Caricando si liberano subito tutti i lettori.
- Le prime parole di chi è nella stanza si caricano in anticipo, così partono anche con la rete lenta.
- `navigator.audioSession` = `playback`: il gioco si sente anche con la levetta del silenzioso, e ferma la musica di altre app.
- I file sono Ogg: Safari li legge da iOS 18.4 in poi.
- Provato solo simulando le regole di iPhone in Chromium: **da confermare su un iPhone vero.**

## Prove

Serve Node.js. Dalla cartella principale:

```
node gioco/prove/prova.js 0/3      (anche 1/3 e 2/3: insieme fanno le 36 prove degli enigmi)
node gioco/prove/salva.js          salvataggi: a ogni mossa si salva, si riprende e si arriva allo stesso punto
node gioco/prove/aiuti.js          ogni passo delle storie ha i suoi tre aiuti
node gioco/prove/voci.js           ogni battuta trova il suo file; bocche e ritratti completi
node gioco/prove/rumori.js         i rumori aggiunti scattano, senza raffiche
node gioco/prove/blocchi.js        fuori dalla strada giusta non si resta bloccati
node gioco/prove/caso.js           mosse a caso con seme fisso: niente errori, sempre qualcosa da fare (parte 0/4, numero di mosse)
node gioco/prove/pagine.js         pagine per i motori di ricerca e anteprime aggiornate
node gioco/prove/pc.js             regole del gioco dentro il computer di Doug
node gioco/prove/frecce.js         ogni freccia porta altrove e nessuna strada ne è senza
LINGUA=en node -r ./gioco/prove/lingua.js gioco/prove/prova.js      (anche fr e de)
```

Per giocare dal computer: `python -I strumenti/servi.py 8765`, poi `http://localhost:8765/`. Provare anche l'apertura dal disco: lì suoni e WebGL seguono un'altra strada.

Da guardare a mano dopo ogni modifica allo schermo: 390 × 664 e 844 × 340 con il tocco, 768 × 1024, 1280 × 760; un dialogo con quattro risposte (`doughit/guru`), un primo piano, il prologo.

## Pubblicazione

- **Deposito:** ramo `main`. Nei messaggi e nei file niente nomi degli strumenti automatici usati per lavorare.
- **Indirizzo ufficiale: https://nipponsafes.app** (dominio su Cloudflare, collegato al progetto `nippon-safes`: si aggiorna insieme). Il vecchio indirizzo `workers.dev` resta acceso; i salvataggi sono separati fra i due. Il modulo "Scrivici" accetta entrambi (`SCRIVI` in `schermo.js`, variabile `SITO` di `nippon-contatto`, separati da uno spazio); ogni indirizzo va anche aggiunto fra gli hostname del widget Turnstile "Nippon safes".
- **Sito di prova:** progetto Cloudflare `nippon-safes`, collegato a `main`; a ogni invio ripubblica la sola cartella `gioco/` (nessuna costruzione). Comando: `npx wrangler deploy --name nippon-safes --assets gioco --compatibility-date 2026-12-01`. L'indirizzo gratuito si legge nel pannello Cloudflare.
- **Dominio definitivo:** da comprare e collegare allo stesso progetto.
- Limiti da ricordare: massimo 25 MB per file e 20.000 file per versione sul piano gratuito. Oggi circa 3.000 file, 198 MB.

## Menu sul telefono (versione 39)

- I tasti si creano con `tasti(r)` in `schermo.js`: `B(testo, classe, azione, gruppo, icona)`. Gruppi: `primo` (il tasto rosso, da solo), `partite`, `scopri` (con le icone di `ICONE`), `regole` (dentro "Impostazioni"). Un tasto nuovo va messo nel suo gruppo.
- Sul computer i gruppi sono `display:contents`, quindi una fila sola come prima; la griglia vale per telefoni e finestre strette (in fondo a `stile.css`, "menu sul telefono").
- "Versione per Windows" sta accanto alle bandiere (`invitoWindows`), assente nel programma per Windows.

## Programma per Windows (versione 38)

- `strumenti/windows/`: `NipponSafes.cs` (finestra senza bordi con WebView2, il motore di Edge gia' in Windows), `setup.iss` (setup in quattro lingue, per il solo utente, voci a scelta), `costruisci.ps1` (li costruisce; in cima c'e' scritto che cosa serve). Il risultato va in `windows-prova/`, fuori dal deposito: setup di 214 MB, programma 169 KB.
- Il gioco e' la stessa cartella `gioco/` del sito. Dentro il programma esiste `NIPPON_APP` (`app` in `schermo.js`): il menu mostra "Esci" e "Schermo intero" parla con la finestra. La Hall of Fame mostra solo i propri tempi, "Scrivici" usa la posta, il contatore delle partite e' spento.
- Parte a schermo intero e ricorda la scelta; F11 cambia. Salvataggi in `%LOCALAPPDATA%\NipponSafesInc`, separati da quelli del sito: disinstallando si chiede se cancellarli.
- Il numero del setup e' quello della versione del gioco (righe della cronistoria).
- **Dove sta:** fra le Releases di GitHub, file `NipponSafes-setup.exe`. Il sito (menu, pulsante dorato "Versione per Windows" accanto alle bandiere; pagina "Scopri il gioco") e il README puntano a `releases/latest/download/NipponSafes-setup.exe`: **il nome del file non deve cambiare** e ogni release deve averlo.
- **Per una versione nuova:** `costruisci.ps1`, poi `gh release create v<numero> windows-prova/NipponSafes-setup.exe`. Non parte da solo col push: il programma resta alla versione dell'ultima release.
- Provando il setup su un PC dove il gioco e' gia' installato si tocca quella copia (stesso `AppId`).
- **Da provare:** installazione dove WebView2 manca (il setup lo scarica da Microsoft), Windows 10, collegamenti che si aprono nel browser. Il setup non e' firmato: Windows puo' mostrare "PC protetto".

## Versione per AmigaOS (ramo `versione-amiga`)

- **A che punto è:** si gioca tutto, dal prologo al gran finale, con suoni, voci (italiano e inglese), quattro lingue e salvataggi. Ci sono l'installer, l'archivio LHA e il disco HDF. **Provato solo su ami68x**, mai su un Amiga vero né su un altro emulatore.
- **Dove sta:** il codice sul ramo `versione-amiga`; i due file nella release `amiga-1` di GitHub, che **non** va segnata come "latest": i collegamenti di Windows e Mac puntano a `releases/latest`. Il sito e il README puntano a `releases/download/amiga-1/...`: per una versione nuova si cambia quel numero (`gh release create amiga-2 --latest=false`).
- **Macchina** (scelta del proprietario): un programma solo con due misure. 320 x 240, 256 colori: AGA, 68020, 4 MB di Fast, disco rigido. 640 x 480, 256 colori: scheda grafica o AGA veloce, circa 8 MB. Serve AmigaOS 3.0.
- **Velocità (stima, non prova):** circa 80.000 istruzioni a fotogramma nella misura piccola e 240.000 in quella grande. Un A1200 base con Fast dovrebbe stare sui 20-25 fotogrammi al secondo; la misura grande chiede un 68030 a 50 MHz o meglio.
- **Che cosa non c'è:** gli aiuti graduali, la Hall of Fame, il contatore, lo spettacolo in alta definizione e le figure rifatte solo per il web. Le voci francesi e tedesche non esistono in nessuna versione.
- **Attrezzi:** vbcc 0.9h, il suo target m68k-amigaos e l'NDK 3.2, scaricati da Aminet in una cartella fuori dal progetto, scritta in `amiga-prova/attrezzi.txt`. vbcc gira dentro ami68x. `amiga-prova/` non va su GitHub.

**Come si rifà** (dalla radice del progetto):

1. `node strumenti/amiga/dati.js` e `python strumenti/amiga/grafica.py`: testi, regole e disegni (i passaggi sono scritti in testa ai file).
2. `node strumenti/amiga/suoni.js regole`, poi `converti suoni|it|en I/N` (a pezzi, anche tre insieme), poi `impacca`. Serve ffmpeg.
3. `python strumenti/amiga/compila.py nippon`
4. `node strumenti/amiga/pacchetto.js`: scrive in `amiga-prova/uscita/` `NipponSafes-Amiga.lha` (117 MB) e `NipponSafes-Amiga.hdf` (123 MB). Dentro non c'è niente di Commodore: né ROM, né Workbench, né il programma Installer.

**Com'è fatto** (`strumenti/amiga/sorgenti/`): `motore.c` è la logica, uguale mossa per mossa a `gioco/motore.js`; `gioco.c` stanze, dialoghi, borsa e menu; `schermo.c`, `grafica.c`, `c2p.s` il disegno; `audio.c`, `rumori.c` i suoni (due processi: uno mescola, uno legge dal disco). L'installer è `strumenti/amiga/pacchetto/Installa`, le icone le fa `icone.py`, il disco `disco.js`.

**Prove:**

- `python strumenti/amiga/prova_motore.py`: otto partite registrate dal gioco web e rifatte dal motore in C. Dopo ogni modifica al motore deve dire TUTTO UGUALE.
- `python strumenti/amiga/prova_gioco.py NOME "EVENTI"`: clic e schermate. Con `PROGRAMMA=nippon_prova`: `RIVEDI=dino.tra` ridisegna una partita intera, `FINO=n` la lascia al passo n a chi prova (così si arriva ai finali), `TESTI` misura tutti i fumetti.
- `python strumenti/amiga/ascolta.py registrato.wav originale.ogg`: quanto il suono assomiglia all'originale.
- `python strumenti/amiga/prova_installer.py NOME "EVENTI"`: installa con un Installer vero (4.33) dentro una copia di un disco di Workbench del proprietario, poi rilegge il disco e confronta i file.

**Da sapere:**

- Chi passa nel parco e per strada nasce per qualche istante nell'angolo in alto a sinistra. Su Amiga non si disegna (`nascosta()` in `gioco.c`); nella versione web il lampo può vedersi ancora.
- Quasi tutti gli Installer dicono "english" anche su un sistema italiano: lo script legge la lingua da `ENV:Language`.
- Fuori dai giochi WHDLoad ami68x non ha copper, sprite e accesso diretto a Paula: il programma usa solo le librerie di sistema, e va bene anche per un Amiga vero.
- **Difetto di ami68x** (non corretto, è di un altro progetto): con più processi, le risposte di `audio.device` arrivano solo quando un programma si ferma davvero. Chi gira con `WaitTOF()` e `GetMsg()` resta senza suoni. Il gioco lo evita aspettando con `timer.device`.

**Da provare:** un Amiga vero o WinUAE (velocità, suono, avvio dal disco HDF, scheda grafica), un Installer diverso dal 4.33.

## Che cosa manca

1. Riascoltare i dubbi sulle voci; effetti di citofoni, radio e nastri anche nelle voci inglesi.
2. Voci in francese e tedesco (facoltativo: circa 1.100 battute per lingua).
3. Prova su telefoni veri, soprattutto iPhone: musica ed effetti, ritorno da un'altra app, sincronia, fluidità (anche durante lo spettacolo di Donna), cassetto della borsa, cassetta degli attrezzi, radio di Doug.
4. Idee non decise: controller.

## Materiale che non è qui

Per peso o per diritti restano solo sul computer di chi lavora: `prova-hd/` (fogli disegnati e prove), `voci/` (registrazioni, copione, regia, effetti), `indagine/` e `estratti/` (studio dei file originali), `musiche-suno/`. Alcuni script in `strumenti/` ne hanno bisogno; il gioco no.
