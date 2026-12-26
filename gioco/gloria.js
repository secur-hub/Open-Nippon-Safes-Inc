/* I tempi delle tre storie per la Hall of Fame. Si contano i secondi di gioco vero di ogni partita ("corsa"), dal primo istante della storia alla fine.
   Ogni salvataggio porta con se' la sua corsa e il suo tempo: ricaricare un punto piu' vecchio non fa tornare indietro l'orologio, e un salvataggio di un'altra partita riprende il tempo di quella.
   Una partita cominciata prima che ci fosse l'orologio non vale. Qui non c'e' niente che si vede: finestra e pulsanti sono in schermo.js. */
(function (r) {
  'use strict';
  const STORIE = ['dough', 'donna', 'dino'], ORLO = 40;
  function Tempi(leggi, scrivi) {
    const T = () => { const t = leggi('ns_tempi') || {}; return { ora: t.ora || {}, corse: t.corse || {}, fatti: t.fatti || {}, ordine: t.ordine || [] }; }, va = c => STORIE.includes(c), codice = () => r.crypto && r.crypto.randomUUID ? r.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
    const metti = t => { while (t.ordine.length > ORLO) { const i = t.ordine.findIndex(q => !Object.values(t.ora).includes(q)); if (i < 0) break; delete t.corse[t.ordine[i]]; t.ordine.splice(i, 1); } scrivi('ns_tempi', t); };
    return {
      nuova(c) { if (!va(c)) return; const t = T(), id = codice(); t.ora[c] = id; t.corse[id] = 0; t.ordine.push(id); metti(t); },
      passa(c, s) { const t = T(), id = t.ora[c]; if (!id || !(s > 0)) return; t.corse[id] = Math.round(((t.corse[id] || 0) + s) * 10) / 10; metti(t); },
      segno(c) { const t = T(), id = t.ora[c]; return id ? { id, s: t.corse[id] || 0 } : null; },      // da mettere nel salvataggio
      riprende(c, g) { if (!va(c)) return; const t = T(); if (g && typeof g.id === 'string' && g.s >= 0) { if (!(g.id in t.corse)) t.ordine.push(g.id); t.corse[g.id] = Math.max(t.corse[g.id] || 0, g.s); t.ora[c] = g.id; } else delete t.ora[c]; metti(t); },
      finita(c) { const t = T(), id = t.ora[c]; if (!id) return null; const s = Math.max(1, Math.round(t.corse[id])); delete t.ora[c]; if (!t.fatti[c] || s < t.fatti[c]) t.fatti[c] = s; metti(t); return s; },
      inCorso(c) { const q = this.segno(c); return q && Math.round(q.s); },
      fatti() { const f = T().fatti; return Object.fromEntries(STORIE.filter(c => f[c]).map(c => [c, f[c]])); },
      completi() { const f = this.fatti(); return STORIE.every(c => f[c]) ? f : null; }
    };
  }
  const totale = f => STORIE.reduce((a, c) => a + f[c], 0), migliore = f => STORIE.reduce((a, c) => f[c] < f[a] ? c : a), orologio = s => Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0'), bandiera = p => /^[A-Z]{2}$/.test(p) ? String.fromCodePoint(...[...p].map(c => 0x1F1A5 + c.charCodeAt(0))) : '🌍';
  const G = { STORIE, Tempi, totale, migliore, orologio, bandiera }; if (typeof module !== 'undefined') module.exports = G; else r.GLORIA = G;
})(typeof window !== 'undefined' ? window : globalThis);
