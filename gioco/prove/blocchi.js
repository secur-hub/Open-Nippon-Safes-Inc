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
/* secondo giro di controllo: blocchi e scorciatoie trovati giocando fuori dalla strada giusta */
const sceglie = (m, t) => { const x = G.mosse(m, true).find(a => a[0] === t); return !!x && x[1](); }, conta = (m, o) => m.inv.filter(q => q === o).length;
prova('Dino, robot: fermo al suo posto non si colpisce; dopo il colpo il pulsante non blocca piu\' la partita', () => {
  const [m, l] = fino('dino', (m, x) => /^c roboint/.test(x)); assert(!G.mosse(m, true).some(x => /^u SUPERFAGIOLI robotani/.test(x[0])), 'si colpisce da fermo');
  for (let x = 0; x < 320; x += 3) for (let y = 0; y < 200; y += 3) { const z = m.colpisci({ o: 'SUPERFAGIOLI' }, x, y); assert(!z || z.n !== 'robotani', 'si colpisce in ' + x + ',' + y); }
  const c = copia(m); sceglie(c, 'f roboint/C'); passi(c, 2500); assert(c.pronto(), 'chiamato e non colpito'); finisce(c, l);
  gioca(m, [l[0]]); for (let k = 0; k < 3; k++) { m.fai(m.cerca('roboint'), 45, 120); passi(m, 1500); assert(m.pronto() && m.salva(), 'fermo dopo il pulsante'); } finisce(m, l.slice(1));
});
prova('Dino, scienziati: il pulsante toccato appena entrati non blocca la partita', () => {
  for (const attesa of [0, 2, 5, 10, 15, 20, 40]) { const [m, l] = fino('dino', (m, x) => /^f corpo\/D/.test(x)), R = l[0].split('|')[1].split(',').map(Number); let i = 0, n = 0, fatto = 0; sceglie(m, 'f corpo/D');
    for (let k = 0; k < 9000; k++) { if (m.nome === 'dinoit/labo1' && n++ >= attesa && !fatto) { fatto = 1; m.fai(m.cerca('roboint'), 45, 120); } if (m.modale) { if (m.modale.fase === 'risposte') m.scegli(m.modale.risposte.length > 1 ? R[i++] || 0 : 0); else m.avanti(); } else m.passoGioco(); }
    assert(m.pronto(), 'fermo in ' + m.nome + ', attesa ' + attesa); finisce(m, l.slice(1)); }
});
prova('Dough, Pacinko: finite le palline se ne trova un\'altra, e la storia si finisce', () => {
  const [m, l] = fino('dough', (m, x) => /^u PALLINA startgioca/.test(x)); for (let k = 0; k < 30 && m.ha('PALLINA'); k++) { sceglie(m, 'u PALLINA startgioca/C'); G.avanti(m, () => 0); sceglie(m, 'w'); }
  if (!m.ha('PALLINA')) { gioca(m, ['f exit/D', 'f pacinko/D', 'e sportello1/E']); assert(m.ha('PALLINA'), m.inv + ''); sceglie(m, 'f pacinkoexa/C') || sceglie(m, 'f gioca/C'); }
});
prova('Dough, taxi: tornando in piazza con il biglietto il taxi c\'e\'', () => {
  const [m, l] = fino('dough', (m, x) => /^u BIGLIETTOSUMO/.test(x)); gioca(m, ['f taxista/S', 'f piazza/D', 'f exit/D']); assert(m.visibile(m.cerca('taxista'))); finisce(m, l);
});
prova('Dough, monastero: toccare la piattaforma dopo il citofono non lo lascia invisibile', () => {
  const l = mosse('dough'), n = l.lastIndexOf('f citofono/S|0') ; assert(n > 0); const base = new Motore(D); base.nuova('dough'); G.avanti(base, () => 0); gioca(base, l.slice(0, n + 1)); sceglie(base, 'w'); G.avanti(base, () => 0);
  for (let d = 0; d < 60; d += 2) { const m = copia(base); sceglie(m, 'f citofono/S'); let g = 0; while (!m.modale && g++ < 500) m.passoGioco(); g = 0; while ((m.modale || m.attesa) && g++ < 500) passi(m, 1); passi(m, d); if (m.pronto()) sceglie(m, 'f sali/D'); passi(m, 900); assert(m.visibile(m.pg), 'invisibile dopo ' + d); }
});
prova('Dough, fogne: l\'esplosivo vuole il buco, e il telecomando vale una volta sola', () => {
  let [m] = fino('dough', (m, x) => /^u COSSIGA piccona/.test(x)); m.usa('PLASTIC', 200, 150); G.avanti(m, () => 0); sceglie(m, 's TELE'); G.avanti(m, () => 0); assert(!m.globali.has('PRIGIONIERA')); assert(m.ha('PLASTIC'));
  const [q, l] = fino('dough', (m, x) => x === 's TELE'); gioca(q, [l[0]]); const p = q.punti, k = conta(q, 'KCRIPTA'); for (let i = 0; i < 4; i++) { sceglie(q, 's TELE'); G.avanti(q, () => 0); } assert.equal(q.punti, p); assert.equal(conta(q, 'KCRIPTA'), k); finisce(q, l.slice(1));
});
prova('Dough, calamita ripetuta: palline e punti una volta sola', () => {
  const [m, l] = fino('dough', (m, x) => /^u MAGNETE vinci/.test(x)), una = copia(m); gioca(una, [l[0]]); for (let i = 0; i < 5; i++) { sceglie(m, 'u MAGNETE vinci/C'); passi(m, 2); } G.avanti(m, () => 0); assert.equal(m.punti, una.punti); assert.equal(conta(m, 'PALLINE'), conta(una, 'PALLINE'));
});
prova('Donna: la casa di Dough non regala soprammobili all\'infinito, la katana si prende solo dalla cassaforte', () => {
  const [m, l] = fino('donna', m => m.globali.has('FINITO') && m.nome.endsWith('vicolo') && m.pronto()), p = m.punti, s = conta(m, 'SOPRA1'); for (let k = 0; k < 8; k++) { gioca(m, ['f casad/D']); if (m.nome.endsWith('casadough')) gioca(m, ['f porta/D']); } assert.equal(m.punti, p); assert.equal(conta(m, 'SOPRA1'), s); finisce(m, l);
  const [q, r] = fino('donna', (m, x) => /^u SOPRA1 quadropen/.test(x)); q.fai(q.cerca('katana'), 280, 156); G.avanti(q, () => 0); assert(!q.ha('KATANA')); finisce(q, r);
});
prova('Donna, museo: toccare il caveau dal pian terreno non la fa uscire', () => {
  const m = new Motore(D); m.impostaPg('donna'); m.cambiaStanza('museo'); G.avanti(m, () => 0); const z = m.cerca('caveau'); if (m.pg.y + m.pg.h > 105) { assert(!m.fai(z, 310, 50)); G.avanti(m, () => 0); assert.equal(m.nome, 'donnait/museo'); }
});
prova('Dough, Chan: il vaso pieno si scambia una volta sola, le palline tornano in borsa e la storia si finisce', () => {
  const [m, l] = fino('dough', (m, x) => /^u VASOPALLE vasobara2/.test(x)); gioca(m, ['u VASOPALLE vasobara2/S|1']); assert(!m.ha('VASOPALLE') && m.ha('PALLINE') && conta(m, 'VASINO') === 1, m.inv + ''); gioca(m, ['u VASINO vasobara3/S']); assert(m.ha('CHIAVEING') && !m.ha('VASINO'), m.inv + ''); finisce(m, l.slice(1));
});
prova('Tangenziale: la vignetta dell\'asfalto una volta sola, poi i due capi restano chiusi e senza frecce', () => {
  require('../vie.js'); const V = globalThis.VIE; for (const chi of ['dough', 'donna']) {
    const m = new Motore(D); let avvisi = 0, viste = 0; m.ui.cieca = () => avvisi++; m.impostaPg(chi); const capo = (s, n) => { m.inizio = [150, 105]; m.cambiaStanza(s); G.avanti(m, () => 0); const z = m.cerca(n), x = (z.r[0] + z.r[2]) / 2; const freccia = V.frecce(m, () => '', 'it').some(q => q.z === z), fatto = m.fai(z, x, 150); let g = 0; while ((!m.pronto() || m.cambio || g < 40) && !m.modale && g++ < 2000) m.passoGioco(); if (m.modale && m.modale.tipo === 'slide') viste++; G.avanti(m, () => 0); assert(m.nome.endsWith('/' + s)); return [freccia, fatto]; };
    assert.deepEqual(capo('tgz5', 'exit'), [true, true]); assert.equal(viste, 1); for (const [s, n] of [['tgz5', 'exit'], ['tgz3', 'exit1'], ['tgz5', 'exit']]) assert.deepEqual(capo(s, n), [false, false]); assert.equal(viste, 1); assert.equal(avvisi, 3);
    const c = copia(m); assert(c.cieca(c.cerca('exit'))); m.camminaVerso(60, 150); let g = 0; while (m.cammino && g++ < 2000) m.passoGioco(); assert(!m.cambio && !m.modale && m.nome.endsWith('/tgz5')); gioca(m, ['f exit1/D']); assert(m.nome.endsWith('/tgz4'));
  }
});
prova('Donna, tangenziale: col cartello basta toccare la strada, in qualunque momento, e l\'auto si ferma', () => {
  const [base, l] = fino('donna', (m, x) => x === 'w autob' && m.nome === 'donnait/tgz4');
  for (let d = 0; d < 300; d += 23) { const m = copia(base); passi(m, d); G.avanti(m, () => 0); const x = d * 7 % 300 + 10; assert(m.usa('TIOKO', x, 185)); G.avanti(m, () => 0); let g = 0; while (m.nome === 'donnait/tgz4' && g++ < 1500) { if (m.modale) G.avanti(m, () => 0); else m.passoGioco(); } assert.equal(m.nome, 'donnait/tgz6', 'dopo ' + d); if (!d) finisce(m, l.slice(l.findIndex(q => /^u TIOKO/.test(q)) + 2)); }
  const m = copia(base); assert(!m.usa('TIOKO', 200, 40)); assert(!m.aspettaAuto); assert(m.usa('TIOKO', 200, 185)); m.cambiaStanza('tgz5'); passi(m, 400); assert(!m.aspettaAuto && m.nome === 'donnait/tgz5' && m.ha('TIOKO'));
});
