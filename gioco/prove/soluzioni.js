/* Partite verificate, nel formato di Giocatore.gioca(motore, righe): "stanza: mossa; mossa|risposte". finita = arriva alla fine della storia.
   Scritte da strumenti/pubblica_soluzione.js a partire dai piani di prova-hd/parte6/piani */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.Soluzioni = f(); })(typeof self !== 'undefined' ? self : this, function () {
  return {
    dough: { finita: false, righe: [
      "estcarcere: f exit2/D",
      "tgz4: f exit1/D",
      "tgz5: e cestino/E; f linguetta/G; f lattina/G; f exit1/D",
      "tgz4: f exit/D",
      "estcarcere: f exit/D",
      "tgz1: f exit1/D",
      "tgz2: u LINGUETTA smanetta/E; f taxista/S|0; w",
      "taxint: e cruscotto/E; f taxista/S|1,0; f taxista/S|1",
      "plaza1: f entrata/D",
      "intsushi: u LETTERA show/S; f mek/S; f infos/S|2; f uscita/D",
      "plaza1: f via/C",
      "via1: f exit/D",
      "endtgz: f taxista/S; f piazza/D",
      "via1: f plaza1/D",
      "plaza1: f entrata/D",
      "intsushi: f infos/S|2; f barman/S|2; u 1000Y buybirra/G; u BIRRA infobirra/S; f uscita/D",
      "plaza1: f via/C",
      "via1: f vicolo/C",
      "vicolo: u KCASA pcasad/N; u KCASA pcasad/N",
      "casadough: f cassapanca/D; f chiave/G; u CHIAVEING magnete/G; f porta/D",
      "vicolo: f exit/D",
      "via1: f exit/D",
      "endtgz: u CHIAVEING parc/C; t davola/T; s VOLA1; s VOLA2; f piazza/D",
      "via1: f giornalaio/S|1; u MONETA buykinza/G"]},
    drki: { finita: true, righe: [
      "estgrotta: w",
      "intgrotta: u MAGNETE magnete/C; u KATANA spada/C; u BUDDA budda/C; w"]}
  };
});
