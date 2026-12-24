/* Chi prova le cose a caso non deve bloccare il gioco: mosse a sorte (sempre le stesse, il seme e' fisso) in tutte le storie, salvando e riprendendo ogni tanto.
   node gioco/prove/caso.js [parte/di quante] [mosse]      il gioco deve restare giocabile, senza errori e con la borsa in ordine */
require('../dati.js'); const Motore = require(process.env.MOTORE || '../motore.js'), G = require('./giocatore.js'), T = require('./soluzioni.js'), D = globalThis.DATI, assert = require('assert');
const [q, di] = (process.argv[2] || '0/1').split('/').map(Number), QUANTE = +process.argv[3] || 120, dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const righe = chi => T[chi].righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim()).filter(Boolean)); let k = -1;
for (const chi of ['dino', 'donna', 'dough']) for (const parte of [0, .25, .5, .75]) {
  if (++k % di !== q) continue; const l = righe(chi), r = dado(1992 + k), vere = Math.random; let ultima = ''; Math.random = r;
  try {
    let m = new Motore(D); m.nuova(chi); G.avanti(m, () => 0); for (const x of l.slice(0, Math.floor(l.length * parte))) G.gioca(m, ['x: ' + x]); let ferme = 0; const viste = new Set();
    for (let n = 0; n < QUANTE && !m.finita; n++) {
      const M = m.pronto() ? G.mosse(m, true) : []; ultima = m.nome + ' ' + n; if (!M.length) { G.avanti(m, () => 0); assert(++ferme < 5, 'nessuna mossa possibile'); continue; } ferme = 0; const a = M[Math.floor(r() * M.length)]; ultima += ' ' + a[0]; a[1](); G.avanti(m, () => Math.floor(r() * 3)); viste.add(m.nome);
      assert(m.inv.length <= 30, 'borsa troppo piena'); if (n % 15 === 14 && m.pronto()) { const s = m.salva(); if (s) { const c = new Motore(D); c.finiti = m.finiti; c.carica(JSON.parse(JSON.stringify(s))); G.avanti(c, () => 0); assert.equal(c.nome, m.nome); m = c; } }
    } console.log('OK  ', chi, 'dal', parte * 100 + '%:', viste.size, 'stanze', m.finita ? '(storia finita)' : '');
  } catch (e) { process.exitCode = 1; console.log('NO  ', chi, 'dal', parte * 100 + '%', ultima, '\n     ', e.stack.split('\n').slice(0, 4).join('\n      ').slice(0, 600)); } Math.random = vere;
}
