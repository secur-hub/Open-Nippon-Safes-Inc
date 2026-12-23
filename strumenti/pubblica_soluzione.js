/* Rigioca una partita scritta da scrivi_storia.js e, se funziona, la mette in gioco/prove/soluzioni.js.   node strumenti/pubblica_soluzione.js dough partita.txt */
require('../gioco/dati.js'); const M = require('../gioco/motore.js'), G = require('../gioco/prove/giocatore.js'), fs = require('fs'), F = __dirname + '/../gioco/prove/soluzioni.js';
const [chi, file] = process.argv.slice(2), righe = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean), m = new M(DATI); m.nuova(chi); const n = G.gioca(m, righe), fine = !!(m.finita || m.finiti.size);
let S = {}; try { S = require(F); } catch (e) { /* primo giro */ } const v = S[chi]; if (v && v.finita && !fine) { console.log('gia\' presente quella completa: non cambio'); process.exit(0); }
S[chi] = { finita: fine, righe }; const j = Object.keys(S).map(k => '    ' + k + ': { finita: ' + S[k].finita + ', righe: [\n' + S[k].righe.map(r => '      ' + JSON.stringify(r)).join(',\n') + ']}').join(',\n');
fs.writeFileSync(F + '.tmp', `/* Partite verificate, nel formato di Giocatore.gioca(motore, righe): "stanza: mossa; mossa|risposte". finita = arriva alla fine della storia.
   Scritte da strumenti/pubblica_soluzione.js a partire dai piani di prova-hd/parte6/piani */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.Soluzioni = f(); })(typeof self !== 'undefined' ? self : this, function () {
  return {
${j}
  };
});
`); fs.renameSync(F + '.tmp', F); console.log(chi, n, 'mosse, finita:', fine, 'in', m.nome);
