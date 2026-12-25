/* Le stesse prove in un'altra lingua: LINGUA=en node -r ./gioco/prove/lingua.js gioco/prove/prova.js 0/2 */
const l = process.env.LINGUA, M = require('module'), trova = M._resolveFilename;
if (l && l !== 'it') {
  require('../dati.js'); const prima = JSON.parse(JSON.stringify(DATI)); require('../lingue/' + l + '.js'); require('../lingua.js');
  for (const k in DATI.stanze) for (const b of ['com', 'fine']) if (DATI.stanze[k][b] && !Array.isArray(DATI.stanze[k][b])) throw new Error(k + ': ' + b + ' deve essere un elenco di righe, come in italiano');
  // la traduzione puo' cambiare soltanto etichette, descrizioni, didascalie, commenti, domande e risposte: tutto il resto deve restare identico
  const TESTO = /^\/stanze\/[^/]+\/[^/]+\/((com|fine)(\/\d+)?|z\/\d+\/(l|d\/\d+|d|st\/\d+|st|dg\/\d+\/(t|r\/\d+\/t)))$/, diversi = [], I = globalThis.ITALIANO = new Map();
  (function giro(a, b, via) { const testo = via === '/lingua' || TESTO.test(via); if (typeof a === 'string' && typeof b === 'string' && a !== b) { const v = I.get(b); I.set(b, v && !v.includes(a) ? v + ' | ' + a : v || a); } if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) giro(a[k], b[k], via + '/' + k); } else if (a !== b && !testo) diversi.push(via + ' ' + a + ' -> ' + b); })(prima, DATI, '');
  if (diversi.length) { console.log('NO la traduzione ' + l + ' ha cambiato la logica:\n' + diversi.slice(0, 20).join('\n')); process.exit(1); } console.log('OK ' + l + ': cambiano solo le parole');
  M._resolveFilename = function (r, ...a) { return trova.call(this, /(^|\/)aiuti\.js$/.test(r) && a[0] && /prove/.test(a[0].filename || '') ? __dirname + '/../lingue/aiuti_' + l + '.js' : r, ...a); };
}
