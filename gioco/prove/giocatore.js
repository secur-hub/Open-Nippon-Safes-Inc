/* Un giocatore automatico: fa solo cio' che si puo' fare con il mouse (clic sinistro, clic destro, oggetti dalla borsa, unioni, risposte ai dialoghi, attesa).
   Serve alle prove (prova.js) e a strumenti/risolvi_storie.js, che cerca le soluzioni. Non tocca mai flag, oggetti o stanze.
   Una mossa si scrive in una riga:  "f portone"  clic su una zona | "e portone" clic destro (esamina) | "u CHIAVE portone" oggetto su una zona | "s LETTERA" oggetto su di se' |
   "m UNO DUE" unione | "t passaggio" cammina dentro una zona che scatta al passaggio | "w" aspetta | "w auto" aspetta finche' l'auto si puo' cliccare ; dopo "|" i numeri delle risposte date nei dialoghi, in ordine */
(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.Giocatore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const rett = z => z.k === 'A' ? [z.x, z.y, z.x + z.w, z.y + z.h] : z.r;
  function* punti(z) {                                   // punti da provare dentro una zona: prima il centro
    const r = rett(z); if (!r) return; const a = Math.max(0, r[0] + 1), b = Math.max(0, r[1] + 1), c = Math.min(319, r[2] - 1), d = Math.min(199, r[3] - 1); if (c < a || d < b) return;
    yield [(a + c) >> 1, (b + d) >> 1]; for (const n of [3, 9]) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) yield [Math.round(a + (c - a) * i / n), Math.round(b + (d - b) * j / n)];
  }
  const nome = (m, z) => { const l = m.elenco().concat(m.animazioni()).filter(q => q.n === z.n && q.t === z.t && q.o === z.o), i = l.indexOf(z); return z.n + '/' + z.t[0] + (i > 0 ? i : ''); };
  /* tutte le mosse possibili adesso: [testo, funzione che la fa] */
  function mosse(m, tutte, solo) {                       // solo(zona) = facoltativo, per guardarne solo alcune
    const M = [], viste = new Set(), metti = (t, f) => { if (!viste.has(t)) { viste.add(t); M.push([t, f]); } };
    for (const z of m.elenco().concat(m.animazioni())) {
      if (z.f.REMOVE || z.t === 'MERGE' || z.t === 'NONE' && !z.o || z.k === 'A' && !m.visibile(z) || solo && !solo(z)) continue;
      if (z.o) {
        if (!m.ha(z.o)) continue;
        if (z.r && z.r[0] === -1) { if (m.elenco().find(q => !q.f.REMOVE && q.r && q.r[0] === -1 && q.o === z.o) === z) metti((z.t === 'NONE' ? 'n ' : 's ') + z.o, () => m.esaminaOggetto(z.o)); continue; }
        for (const [x, y] of punti(z)) if (m.colpisci({ o: z.o }, x, y) === z) { metti('u ' + z.o + ' ' + nome(m, z), () => m.usa(z.o, x, y)); break; } continue;
      }
      if (z.t === 'TRAP') { const s = [...punti(z)].find(([x, y]) => m.libero(x, y)) || null; if (s) metti('t ' + nome(m, z), () => { m.vai(...s); return true; }); else for (const [x, y] of punti(z)) { const a = m.scale(x, y); if (a && a.z === z) { metti('t ' + nome(m, z), () => { m.vai(...a.meta); return true; }); break; } } continue; }
      if (z.t === 'EXAMINE') { if (!tutte && !z.c) continue; for (const [x, y] of punti(z)) { const a = m.azioni(x, y).find(q => q.t === 'EXAMINE'); if (a && a.z === z) { metti('e ' + nome(m, z), () => m.fai(z, x, y)); break; } } continue; }
      for (const [x, y] of punti(z)) { if (m.colpisci(z.t === 'COMMAND' ? null : z.t, x, y) !== z) continue; const { prima, altre } = m.naturale(x, y); if (prima && prima.z === z && prima.t !== 'EXAMINE' && prima.t !== 'SCALE' || altre.some(a => a.z === z)) { metti('f ' + nome(m, z), () => m.fai(z, x, y)); break; } }
    }
    if (!solo) for (const z of m.elenco()) if (z.t === 'MERGE' && !z.f.REMOVE && m.ha(z.o1) && m.ha(z.o2)) metti('m ' + z.o1 + ' ' + z.o2, () => m.unisci(z.o1, z.o2));
    if (tutte && !solo) for (const n of new Set(m.zone.filter(z => z.k === 'A' && !z.f.REMOVE && (z.l || z.o)).map(z => z.n)))      // aspetta finche' una cosa che si muove si puo' cliccare
      metti('w ' + n, () => { for (let i = 0; i < 3000 && !m.modale && !m.cambio; i++) { m.passoGioco(); const a = m.zone.find(z => z.n === n), c = a.x + a.w / 2; if (i % 3 === 0 && c > 40 && c < 280 && m.pronto() && mosse(m, true, z => z.n === n).length > 1) return true; } return false; });
    metti('w', () => { for (let i = 0; i < 400 && !m.modale && !m.cambio; i++) m.passoGioco(); return true; });
    return M;
  }
  /* una scenetta in corso che alla fine parla, cambia stanza o sposta il personaggio: una persona la guarda fino in fondo */
  const scena = m => m.zone.some(z => z.k === 'A' && z.f.ACTING && !z.f.LOOPING && z.prog && ((z.c || []).some(c => (c.c === 'SPEAK' || c.c === 'LOCATION') && m.vale(c.i)) || z.prog.some(o => o[0] === 'MOVE')));
  /* va avanti finche' il giocatore puo' di nuovo agire; scegli(risposte) = numero della risposta. Restituisce le risposte date */
  function avanti(m, scegli, max) {
    const R = []; let n = 0, fermo = 0;
    while (!m.finita && n++ < (max || 6000)) {
      if (m.modale) { if (m.modale.fase === 'risposte') { const k = m.modale.risposte.length, i = k > 1 ? scegli(m.modale) : 0; if (k > 1) R.push(i); m.scegli(i); } else m.avanti(); continue; }
      // pronto = fermo davvero, nemmeno spostato da un'animazione
      const px = m.pg.x, py = m.pg.y, st = m.nome; m.passoGioco(); if (m.modale) continue;
      if (m.pronto() && !(m.bloccato) && m.nome === st && m.pg.x === px && m.pg.y === py) { if (++fermo > (m.visibile(m.pg) && !scena(m) ? 2 : 700)) break; } else fermo = 0;
    }
    return R;
  }
  /* "c zona OGGETTO bersaglio": tocca la zona e, appena il bersaglio esce, ci usa sopra l'oggetto (il robot di Dino rientra dopo pochi secondi) */
  function alVolo(m, zona, o, chi) {
    const z = m.cerca(zona), [x, y] = punti(z).next().value; if (!m.fai(z, x, y)) return false;
    for (let i = 0; i < 1500; i++) { if (m.modale) { if (m.modale.fase === 'risposte') m.scegli(0); else m.avanti(); continue; } m.passoGioco(); const b = m.cerca(chi); if (m.pronto() && z !== m.evento) for (const [a, c] of punti(b)) if (m.colpisci({ o }, a, c) === b) return m.usa(o, a, c); } return false;
  }
  /* una partita scritta: lista di righe "stanza: mossa; mossa|1,0; ..." */
  function gioca(m, righe, dopo) {
    let n = 0; avanti(m, () => 0);
    for (const riga of righe) for (const t of riga.replace(/^[^:]*:/, '').split(';').map(s => s.trim()).filter(Boolean)) {
      const [q, r] = t.split('|'), S = (r || '').split(',').filter(Boolean).map(Number), M = q[0] === 'c' ? [q, () => alVolo(m, ...q.trim().split(' ').slice(1))] : mosse(m, true).find(x => x[0] === q.trim()); let i = 0;
      const dove = 'mossa ' + n + ' "' + t + '" in ' + m.nome; if (!M) throw new Error(dove + ': non e\' possibile. Possibili: ' + mosse(m, true).map(x => x[0]).join('; ') + ' | borsa ' + m.inv);
      if (!M[1]()) throw new Error(dove + ': non succede niente'); avanti(m, () => S[i++] || 0); n++; if (dopo) dopo(m, t, n); if (m.errore) throw new Error(dove + ': ' + m.errore);
    }
    return n;
  }
  return { mosse, avanti, gioca, punti };
});
