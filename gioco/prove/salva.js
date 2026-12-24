/* Prove dei salvataggi:  node gioco/prove/salva.js */
require('../dati.js'); const Motore = require('../motore.js'), G = require('./giocatore.js'), D = globalThis.DATI, assert = require('assert');
const prova = (n, f) => { try { f(); console.log('OK  ', n); } catch (e) { console.log('NO  ', n, '\n     ', e.stack.split('\n').slice(0, 4).join('\n      ')); process.exitCode = 1; } };
const giro = m => { const s = m.salva(); if (!s) return null; const t = JSON.stringify(s), n = new Motore(D); n.carica(JSON.parse(t)); return [n, JSON.parse(t)]; };
prova('caveau: si salva e si riprende a ogni passo, fino all\'allarme', () => {
  let m = new Motore(D); m.impostaPg('dino'); m.globali.add('LETTOLETTERA'); m.inizio = [290, 90, 7]; m.cambiaStanza('caveau'); G.avanti(m, () => 0); for (let k = 0; k < 300; k++) m.passoGioco();
  const fa = (o, n) => { const z = m.cerca(n); for (const [x, y] of G.punti(z)) { if (o ? m.colpisci({ o }, x, y) === z && m.usa(o, x, y) : m.fai(z, x, y)) { G.avanti(m, () => 0); break; } } const r = giro(m); assert(r || m.nome !== 'dinoit/caveau', 'non salva dopo ' + n); if (r) { assert.deepEqual(r[0].salva(), r[1], n); m = r[0]; } };
  for (const n of ['minestra', 'apriscatole', 'quadro1', 'termo']) fa(null, n); assert.deepEqual([...m.inv].sort(), ['APRISCATOLE', 'MINESTRACLOSE', 'QUADRO1', 'TERMOMETRO']); m.unisci('APRISCATOLE', 'MINESTRACLOSE'); m = giro(m)[0]; m.usaSuDiSe('MINESTRAOPEN'); G.avanti(m, () => 0); m = giro(m)[0];
  fa('SUPERFAGIOLI', 'cubo'); fa(null, 'accendino'); assert(m.ha('ACCENDINO')); m.unisci('ACCENDINO', 'TERMOMETRO'); m.unisci('ACCENDINOACCESO', 'QUADRO1'); m = giro(m)[0]; assert(m.ha('QUADROBRUCIA')); assert(m.usa('QUADROBRUCIA', 154, 53)); G.avanti(m, () => 0); assert.equal(m.nome, 'dinoit/museo');
});
prova('ogni stanza delle tre storie: salvata e ripresa e\' identica', () => { let n = 0, no = []; for (const k in D.stanze) { const [c, st] = k.split('/'), car = { dinoit: 'dino', donnait: 'donna', doughit: 'dough' }[c]; if (!car || st === 'common') continue; const m = new Motore(D); m.impostaPg(car); m.cambiaStanza(st); G.avanti(m, () => 0, 3000); const r = giro(m); if (!r) { no.push(k); continue; } assert.deepEqual(r[0].salva(), r[1], k); n++; } console.log('     stanze', n, 'non salvabili ferme cosi\':', no.join(' ')); });
prova('la musica che si sentiva riparte dal salvataggio, anche da quelli vecchi', () => {
  const nuovo = () => { const l = [], m = new Motore(D, { musica: n => l.push(n), fermaMusica: () => l.push(null) }); return [m, l]; }, riprende = (s, atteso, che) => { const [n, l] = nuovo(); n.carica(JSON.parse(JSON.stringify(s))); assert.equal(l.length ? l[l.length - 1] : null, atteso, che); };
  const [m] = nuovo(); m.impostaPg('donna'); m.cambiaStanza('parco1'); G.avanti(m, () => 0); m.cambiaStanza('parco5'); G.avanti(m, () => 0); let s = m.salva(); assert(s); riprende(s, 'bosco', 'parco'); delete s.suona; riprende(s, 'bosco', 'parco, salvataggio vecchio');
  m.cambiaStanza('plaza1'); G.avanti(m, () => 0); s = m.salva(); if (s) riprende(s, null, 'piazza: silenzio');
  const [q] = nuovo(); q.impostaPg('drki'); q.cambiaStanza('night'); q.modale = null; q.esegui([{ c: 'START', a: ['donna'] }], null); for (let i = 0; i < 260 && !(s = q.buio && q.salva()); i++) q.passoGioco(); assert(s, 'spettacolo non salvato'); riprende(s, 'action', 'spettacolo'); delete s.suona; riprende(s, 'action', 'spettacolo, salvataggio vecchio');
});
prova('titoli dopo il prologo: il foglio arriva subito e la scena va fino in fondo', () => {
  const m = new Motore(D), viste = []; m.impostaPg('drki'); m.cambiaStanza('titledesk.doughr'); assert(!m.buio, 'scrivania al buio'); let foglio = 0;
  for (let i = 1; i < 20000 && !m.finita; i++) { if (viste[viste.length - 1] !== m.nome) viste.push(m.nome); m.passoGioco(); if (!foglio && m.foglio !== null) foglio = i; if (m.modale) m.avanti(); }
  assert(foglio && foglio < 60, 'foglio dopo ' + foglio + ' passi'); assert(m.finita, 'non finisce: ' + viste); assert.deepEqual(viste.map(n => n.split('/')[1]), ['titledesk', 'title1', 'title2', 'title3', 'title4', 'intro']);
});
prova('i salvataggi del prologo non si confondono con quelli delle storie', () => {
  const T = require('./soluzioni.js');
  for (const chi of Object.keys(T)) { const m = new Motore(D); m.nuova(chi); let n = 0; G.gioca(m, T[chi].righe, () => { const s = m.salva(); if (s) { n++; assert.equal(Motore.delPrologo(JSON.parse(JSON.stringify(s))), chi === 'prologo', chi + ' in ' + m.nome); } }); assert(n > 3, chi + ': ' + n); }
});
let S = {}; try { S = require('./soluzioni.js'); } catch (e) { /* non ancora */ }
for (const car in S) prova('partita di ' + car + ' salvata e ripresa a ogni mossa: si arriva allo stesso punto', () => {
  const a = new Motore(D); a.nuova(car); G.gioca(a, S[car].righe); let m = new Motore(D), salvate = 0; m.nuova(car); G.avanti(m, () => 0);
  for (const r of S[car].righe) for (const t of r.replace(/^[^:]*:/, '').split(';').map(x => x.trim()).filter(Boolean)) { G.gioca(m, [': ' + t]); const g = giro(m); if (g) { m = g[0]; salvate++; } }
  assert.equal(m.nome, a.nome); assert.deepEqual([...m.inv].sort(), [...a.inv].sort()); const senza = q => [...q.globali].sort(); assert.deepEqual(senza(m), senza(a)); console.log('     riprese', salvate);
});
