/* Fuori dalla strada giusta non si resta bloccati:  node gioco/prove/blocchi.js */
require('../dati.js'); const Motore = require(process.env.MOTORE || '../motore.js'), G = require('./giocatore.js'), T = require('./soluzioni.js'), D = globalThis.DATI, assert = require('assert');
const prova = (n, f) => { try { f(); console.log('OK  ', n); } catch (e) { console.log('NO  ', n, '\n     ', e.stack.split('\n').slice(0, 4).join('\n      ').slice(0, 700)); process.exitCode = 1; } };
const mosse = chi => T[chi].righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim()).filter(Boolean)), gioca = (m, l) => G.gioca(m, l.map(x => 'x: ' + x));
/* la storia fino al momento giusto (prima della mossa n), e il seguito */
const fino = (chi, basta) => { const m = new Motore(D), l = mosse(chi); m.nuova(chi); G.avanti(m, () => 0); for (let n = 0; n < l.length; n++) { if (basta(m, l[n])) return [m, l.slice(n)]; gioca(m, [l[n]]); } throw new Error('momento non trovato'); };
const copia = m => { const n = new Motore(D); n.carica(JSON.parse(JSON.stringify(m.salva()))); return n; }, tocca = (m, x, y) => { const p = m.naturale(x, y).prima; if (p && p.z && p.t !== 'SCALE') m.fai(p.z, x, y); else m.vai(x, y); G.avanti(m, () => 0); }, passi = (m, n) => { while (n--) if (m.modale) { if (m.modale.fase === 'risposte') m.scegli(0); else m.avanti(); } else m.passoGioco(); };
const finisce = (m, l) => { gioca(m, l); assert(m.finita || m.finiti.size, 'storia non finita: ' + m.nome); };

prova('Dino, museo: l\'uscita non scatta prima dei sarcofagi, nemmeno toccandola due volte', () => {
  const [m, l] = fino('dino', m => m.nome === 'dinoit/museo' && m.pronto()); for (let k = 0; k < 3; k++) tocca(m, 290, 180); assert.equal(m.nome, 'dinoit/museo'); finisce(m, l);
});
prova('Dino, museo: un vecchio salvataggio rimasto fuori dallo schermo torna nel museo', () => {
  const [m, l] = fino('dino', m => m.nome === 'dinoit/museo' && m.pronto()); m.inizio = [320, 200]; m.cambiaStanza('estmuseo'); G.avanti(m, () => 0); const n = copia(m); G.avanti(n, () => 0); assert.equal(n.nome, 'dinoit/museo'); finisce(n, l);
});
prova('Dino, laboratorio: due tocchi sul robot non tolgono i comandi', () => {
  const [m0] = fino('dino', (m, x) => m.nome === 'dinoit/labo1' && m.pronto() && G.mosse(m, true).some(a => a[0] === 'f roboint/C'));
  for (let a = 0; a < 80; a += 8) { const m = copia(m0), usa = () => { const x = G.mosse(m, true).find(q => q[0] === 'f roboint/C'); return x && x[1](); }; assert(usa()); let g = 0; do passi(m, 1); while (!m.pronto() && g++ < 3000); passi(m, a); usa(); for (g = 0; g < 4000 && !m.pronto(); g++) passi(m, 1); assert(m.pronto(), 'fermo dopo ' + a); }
});
prova('Dino, torre: porta provata a mani nude e poi aperta con la brugola, si entra', () => {
  const [m] = fino('dino', m => m.nome === 'dinoit/tvtower'); gioca(m, ['f door/D', 'u BRUGOLA brugola/C']); if (m.nome === 'dinoit/tvtower') gioca(m, ['f door/D']); assert.equal(m.nome, 'dinoit/towertop');
});
prova('Donna, residenza: assunta, si allontana e torna: la porta e\' aperta', () => {
  for (const giro of [['f leftexit/D', 'f exit/D'], ['f via2/D', 'f resest/D']]) { const [m, l] = fino('donna', (m, x) => x === 'f citofono/S|1' && m.globali.has('BUONO')); gioca(m, [l[0], ...giro, 'f residenza/D']); assert.equal(m.nome, 'donnait/resint'); if (giro[0] !== 'f via2/D') finisce(m, l.slice(2)); }      // passando da via2 cambia il cartellone pubblicitario che la soluzione scritta si aspetta
});
prova('Donna, giornalaio: i primi 50 yen non si pagano due volte', () => {
  const [m, l] = fino('donna', (m, x) => /^u 50Y buykinza\/S/.test(x)); gioca(m, [l[0], 'f giornalaio/S|1', 'u 50Y buykinza/S']); assert(m.ha('KINZA'), m.inv + '');
});
prova('Donna, metropolitana: il biglietto usato due volte non blocca il viaggio dopo', () => {
  for (const pausa of [5, 60, 150]) { const [m] = fino('donna', m => m.nome.endsWith('/subu') && m.pronto()); gioca(m, ['u SUBU fessura/C']); const usa = () => m.usa('SUBU', 137, 122); usa(); passi(m, pausa); usa(); passi(m, 2500);
    for (let v = 0; v < 3; v++) { usa(); passi(m, 2500); assert(m.pronto(), 'viaggio ' + v + ' fermo in ' + m.nome + ', pausa ' + pausa); } }
});
prova('borsa: i doppioni non la riempiono', () => {
  { const [m, l] = fino('dough', (m, x) => /^f prendipesci/.test(x)); for (let k = 0; k < 40; k++) gioca(m, [l[0]]); assert.equal(m.inv.filter(o => o === 'PESCI').length, 1); finisce(m, l.slice(1)); }
  { const [m, l] = fino('dino', (m, x) => /^f cont3/.test(x)); for (let k = 0; k < 15; k++) for (const d of ['f disk7/G', 'f disk8/G', 'f disk9/G', 'f cont3/D']) { const x = G.mosse(m, true).find(a => a[0] === d); if (x) { x[1](); G.avanti(m, () => 0); } } assert(m.inv.length < 20, m.inv + ''); }
});
prova('borsa gia\' piena di doppioni (vecchi salvataggi): si libera da sola, altrimenti avvisa', () => {
  const [m, l] = fino('dough', (m, x) => /^f prendipesci/.test(x)); while (m.inv.length < 26) m.inv.push('PESCI'); finisce(m, l);
  let detto = 0; const n = new Motore(D, { piena: () => detto++ }); n.nuova('dough'); G.avanti(n, () => 0); n.inv = Array(26).fill('KCASA'); assert.equal(n.prendi({ t: 'GET', f: {}, ic: 'BUDDA' }), false); assert.equal(detto, 1);
});
prova('i suoni continui ripartono dopo il caricamento', () => {
  const [m] = fino('dino', m => m.nome === 'dinoit/labo1' && m.pronto()); passi(m, 60); const s = m.salva(), L = []; assert(s.cicli && s.cicli.length, 'nessun suono continuo'); const n = new Motore(D, { suono: (n, c, l) => l && L.push(n) }); n.carica(JSON.parse(JSON.stringify(s))); assert.deepEqual(L, s.cicli.map(c => c[1][0]));
});
prova('davanti al museo: toccando a destra o in alto non si finisce nella piazza, il cestino si raggiunge e l\'uscita funziona', () => {
  const [d] = fino('dino', (m, l) => m.nome === 'dinoit/estmuseo' && /piazza/.test(l) && m.pronto()), DINO = JSON.stringify(d.salva());      // Dino dopo la scenetta iniziale, che lo porta da sola nel museo
  for (const [car, st] of [['dough', 'endtgz'], ['donna', 'endtgz'], ['dino', 'estmuseo']]) {
    const nuovo = () => { const m = new Motore(D); if (car === 'dino') m.carica(JSON.parse(DINO)); else { m.impostaPg(car); m.cambiaStanza(st); } G.avanti(m, () => 0); return m; }, tocca = (m, x, y) => { const { prima: a } = m.naturale(x, y); if (a) m.fai(a.z, x, y); else m.vai(x, y); let n = 0; while (n++ < 900 && m.nome.endsWith('/' + st) && !m.modale) m.passoGioco(); };
    for (let y = 100; y < 200; y += 9) for (let x = 100; x < 318; x += 9) { if (y > 185 && x > 134 && x < 180) continue; const m = nuovo(), { prima: a } = m.naturale(x, y); if (a && a.t !== 'EXAMINE') continue; tocca(m, x, y); assert(!m.nome.endsWith('/via1'), car + ': toccando ' + x + ',' + y + ' si cambia stanza: ' + m.nome); }
    let m = nuovo(); tocca(m, 193, 194); assert(m.pg.x + (m.pg.w >> 1) > 200, car + ' non passa oltre'); tocca(m, 302, 162); assert(m.modale && m.modale.tipo === 'esame', car + ': cestino'); assert(m.pg.x + (m.pg.w >> 1) > 260, car + ' lontano dal cestino');
    m = nuovo(); tocca(m, 160, 192); assert(m.nome.endsWith('/via1'), car + ': uscita');
  }
});
