/* Le frecce delle uscite sul telefono: solo in tangenziale e fuori dal carcere. Ogni freccia mostrata lungo le storie porta davvero in un'altra stanza, e li' nessuna strada usata nelle soluzioni ne e' senza.   node gioco/prove/frecce.js */
globalThis.window = globalThis; globalThis.matchMedia = null; require('../dati.js'); require('../lingua.js'); require('../vie.js');
const Motore = require('../motore.js'), G = require('./giocatore.js'), T = require('./soluzioni.js'), D = globalThis.DATI, V = globalThis.VIE, L = globalThis.LINGUA, provate = new Map(), senza = new Set();
for (const chi in T) {
  const m = new Motore(D); m.nuova(chi); G.avanti(m, () => 0);
  for (const x of T[chi].righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim()).filter(Boolean))) {
    if (m.pronto()) {
      const F = V.frecce(m, L.italiano, 'it'); if (F.length && !/\/(tgz\d|estcarcere)$/.test(m.nome)) senza.add(m.nome + ' non dovrebbe averne'); const n = (/^f (\w+)\//.exec(x) || [])[1], z = n && m.cerca(n); if (z && !F.some(f => f.z.n === n) && V.uscita(m.nome, z, z.l || '', q => m.cerca(q), 'it') && /\/(tgz\d|estcarcere)$/.test(m.nome)) senza.add(m.nome + ' ' + n);
      for (const f of F) { const k = m.nome + ' ' + f.z.n + (f.z.f.CLOSED ? ' chiusa' : ''); if ((provate.get(k) || 0) > 0) continue; const s = m.salva(); if (!s) continue; const c = new Motore(D); c.finiti = m.finiti; c.carica(JSON.parse(JSON.stringify(s))); G.avanti(c, () => 0); const z = c.cerca(f.z.n), da = c.nome; c.fai(z, f.x, f.y); G.avanti(c, () => 0); provate.set(k, c.nome !== da || c.finita ? 1 : (provate.get(k) || 0) - 1); }
    } G.gioca(m, ['x: ' + x]);
  }
}
/* ai due capi della tangenziale, nel 1992, c'e' solo la vignetta dell'asfalto e si resta li' */
const ferme = [...provate].filter(([k, v]) => v < 1 && !/tgz(3 exit1|5 exit|6 exit)$/.test(k)).map(([k]) => k); console.log(ferme.length ? 'NO  ' : 'OK  ', provate.size + ' frecce portano altrove', ferme.join(', ')); console.log(senza.size ? 'NO  ' : 'OK  ', 'nessuna strada senza freccia', [...senza].join(', ')); 
/* toccando la strada, in qualunque punto e da qualunque punto di arrivo, si resta nella stanza */
let fughe = 0, tocchi = 0; for (const k in D.stanze) if (/\/(tgz\d|estcarcere)$/.test(k)) for (const da of [[70, 105], [150, 105], [220, 105], [130, 130], [200, 120]]) for (let x = 4; x < 320; x += 24) for (const y of [130, 150, 170, 185, 198]) {
  const m = new Motore(D); m.impostaPg({ dinoit: 'dino', donnait: 'donna', doughit: 'dough' }[k.split('/')[0]]); m.inizio = da; m.cambiaStanza(k.split('/')[1]); G.avanti(m, () => 0); if (m.nome !== k || !m.pronto()) continue; const n = m.nome; m.vai(...V.fermo(m, x, y)); G.avanti(m, () => 0); tocchi++; if (m.nome !== n) { if (!fughe++) console.log(k, da, x, y, '->', m.nome); }
} console.log(fughe ? 'NO  ' : 'OK  ', tocchi + ' tocchi sulla strada, uscite per sbaglio: ' + fughe); process.exitCode = ferme.length || senza.size || fughe || !tocchi ? 1 : 0;
