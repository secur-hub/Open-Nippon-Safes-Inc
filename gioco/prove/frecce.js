/* Le frecce delle uscite sul telefono: ogni freccia mostrata lungo le storie porta davvero in un'altra stanza, e nessuna strada usata nelle soluzioni ne e' senza.   node gioco/prove/frecce.js */
globalThis.window = globalThis; globalThis.matchMedia = null; require('../dati.js'); require('../lingua.js'); require('../vie.js');
const Motore = require('../motore.js'), G = require('./giocatore.js'), T = require('./soluzioni.js'), D = globalThis.DATI, V = globalThis.VIE, L = globalThis.LINGUA, provate = new Map(), senza = new Set();
/* si toccano o si aprono come le altre cose della scena: porte da scoprire, non strade */
const PORTE = /\/(corpohall exit|museo (caveau|esterno)|parco17 (mangiata|risto)|plaza4 (arena|porta3)|salatest hall|via2 market|resest residenza|resint salone|vicolo casad|labo1 labo2|labo2 labo1|sentoantic sento|tvtower door)$/;
for (const chi in T) {
  const m = new Motore(D); m.nuova(chi); G.avanti(m, () => 0);
  for (const x of T[chi].righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim()).filter(Boolean))) {
    if (m.pronto()) {
      const F = V.frecce(m, L.italiano, 'it'), n = (/^f (\w+)\//.exec(x) || [])[1], z = n && m.cerca(n); if (z && !F.some(f => f.z.n === n) && V.uscita(m.nome, z, z.l || '', q => m.cerca(q), 'it') && !PORTE.test(m.nome + ' ' + n)) senza.add(m.nome + ' ' + n);
      for (const f of F) { const k = m.nome + ' ' + f.z.n + (f.z.f.CLOSED ? ' chiusa' : ''); if ((provate.get(k) || 0) > 0) continue; const s = m.salva(); if (!s) continue; const c = new Motore(D); c.finiti = m.finiti; c.carica(JSON.parse(JSON.stringify(s))); G.avanti(c, () => 0); const z = c.cerca(f.z.n), da = c.nome; c.fai(z, f.x, f.y); G.avanti(c, () => 0); provate.set(k, c.nome !== da || c.finita ? 1 : (provate.get(k) || 0) - 1); }
    } G.gioca(m, ['x: ' + x]);
  }
}
/* ai due capi della tangenziale, nel 1992, c'e' solo la vignetta dell'asfalto e si resta li' */
const ferme = [...provate].filter(([k, v]) => v < 1 && !/tgz(3 exit1|5 exit|6 exit)$/.test(k)).map(([k]) => k); console.log(ferme.length ? 'NO  ' : 'OK  ', provate.size + ' frecce portano altrove', ferme.join(', ')); console.log(senza.size ? 'NO  ' : 'OK  ', 'nessuna strada senza freccia', [...senza].join(', ')); process.exitCode = ferme.length || senza.size ? 1 : 0;
