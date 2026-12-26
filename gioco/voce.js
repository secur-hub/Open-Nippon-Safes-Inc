/* Le voci dei dialoghi e i ritratti che parlano: quale file va in quale punto, come si suona, che bocca fare in ogni istante, palpebre e testa.
   Gli indici stanno in voci/posti.js e voci/<lingua>.js (strumenti/voci.py), le bocche in hd/labbra.js (strumenti/labbra.py). Se manca qualcosa il gioco mostra il testo. */
(function (r) {
  'use strict';
  const I = r.VOCI || {}, cod = r.LINGUA ? r.LINGUA.cod : 'it', E = I[cod] || null, P = I.posti || {}, W = (I.varianti || {})[cod] || {};
  const STORIA = { dino: 'dinoit', donna: 'donnait', dough: 'doughit', drki: 'drkiit' }, EROE = { dough: 'doug' };
  const CIFRE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', PASSO = .02, ATTESA = 3000;

  // ---------- quale battuta: "stanza|zona|nodo|parte"; gli oggetti della borsa stanno nella stanza "common" della storia
  function codice(m, resto) {
    if (!E || !m || !m.nome) return null; const chi = EROE[m.car] || m.car;
    for (const k of [m.nome, STORIA[m.car] + '/common', 'it/common']) for (const s of ['', '|' + chi]) { const q = k + '|' + resto + s; if (q in P) { const c = W[q] || P[q], n = c + '_' + String(m.punti || 0).padStart(2, '0'); return E[c] ? c : E[n] ? n : null; }      /* Kos dice il punteggio: una frase intera per ogni valore */ }
    return null;
  }

  // ---------- il suono. "banco" e' il mescolatore del gioco: { cx(), uscita(), eco(), volume() }
  let banco = null, ora = null, scaldato = false;      // il primissimo suono puo' tardare: il computer deve accendere l'audio
  const file = c => 'voci/' + cod + '/' + c + '.ogg', pronti = new Map();
  function carica(c) {
    let q = pronti.get(c); if (q) { pronti.delete(c); pronti.set(c, q); return q; } const cx = banco.cx();
    if (cx) q = { p: fetch(file(c)).then(x => x.ok ? x.arrayBuffer() : Promise.reject(Error('manca ' + c))).then(b => new Promise((si, no) => cx.decodeAudioData(b, si, no))) };
    else { const a = new Audio(); a.preload = 'auto'; a.src = file(c); q = { a }; }
    if (q.p) q.p.catch(() => { if (pronti.get(c) === q) pronti.delete(c); }); pronti.set(c, q); while (pronti.size > 14) pronti.delete(pronti.keys().next().value); return q;
  }
  function bocca(c) { const q = E[c]; if (!q[2]) { const l = []; let t = 0; for (let i = 0; i + 1 < (q[1] || '').length; i += 2) { const d = CIFRE.indexOf(q[1][i + 1]) * PASSO, u = l[l.length - 1]; t += d; if (u && u[1] === q[1][i]) { u[0] = t; u[2] += d; } else l.push([t, q[1][i], d]); } for (const x of l) if (x[1] === 'A' && x[2] < .09) x[1] = 'E';      // una "a" di passaggio non spalanca la bocca
    q[2] = l; } return q[2]; }
  /* fine(true) = la battuta e' arrivata in fondo; manca() = non e' partita in tempo: chi chiama mostra il testo */
  function parla(c, chi, fine, manca) {
    zitta(); const o = ora = { c, chi, b: bocca(c), i: 0, dura: E[c][0], via: false, chiusa: false, t0: 0 }, cx = banco.cx(), q = carica(c);
    const chiudi = f => { if (o.chiusa) return; o.chiusa = true; clearTimeout(o.sveglia); clearTimeout(o.prova); if (ora === o) ora = null; if (o.ferma) o.ferma(); f(); }, no = () => chiudi(manca), ok = () => chiudi(() => fine(true));
    o.chiudi = chiudi; o.sveglia = setTimeout(no, scaldato ? ATTESA : 3500); const parte = () => { o.via = scaldato = true; clearTimeout(o.sveglia); o.sveglia = setTimeout(ok, (o.dura + 2.5) * 1000); };      // se il suono si inceppa si va avanti lo stesso
    if (q.p) q.p.then(b => {
      if (o.chiusa) return; const suona = () => { if (o.chiusa) return; const s = cx.createBufferSource(), g = cx.createGain(), e = banco.eco(); s.buffer = b; g.gain.value = banco.volume(); s.connect(g).connect(banco.uscita()); let u = null; if (e) { u = cx.createGain(); u.gain.value = e[1]; g.connect(u).connect(e[0]); }
        o.dura = b.duration; o.t0 = cx.currentTime + .02; s.start(o.t0); const da = cx.currentTime; o.prova = setTimeout(() => { if (o.chiusa || cx.currentTime > da) return; if (banco.fermo) banco.fermo(); no(); }, 700);      // iPhone a volte dice che l'audio va, ma l'orologio e' fermo e non si sente niente: si mostra il testo e si rimette in moto
        o.volume = v => g.gain.setTargetAtTime(v, cx.currentTime, .05); s.onended = ok; o.ferma = () => { s.onended = null; const t = cx.currentTime; g.gain.setTargetAtTime(0, t, .02); try { s.stop(t + .12); } catch (x) { /* gia' finita */ } setTimeout(() => { g.disconnect(); if (u) u.disconnect(); }, 400); };
        o.tempo = () => cx.currentTime - o.t0 - (cx.outputLatency || cx.baseLatency || 0); parte(); };
      if (cx.state === 'running') suona(); else cx.resume().then(suona).catch(() => {});
    }).catch(no);
    else {
      const a = q.a; pronti.delete(c); a.volume = Math.min(1, banco.volume()); a.onended = ok; a.onerror = no; let letto = 0, quando = 0; o.volume = v => { a.volume = Math.min(1, v); }; o.ferma = () => { a.onended = a.onerror = a.onplaying = null; a.pause(); };
      a.onplaying = () => { if (!o.via) parte(); }; o.tempo = () => { const t = performance.now() / 1000; if (a.currentTime !== letto) { letto = a.currentTime; quando = t; } return letto + Math.min(.3, t - quando); };      // il lettore aggiorna il tempo a scatti: in mezzo lo si stima
      const p = a.play(); if (p) p.catch(no);
    }
  }
  function zitta() { const o = ora; if (o) o.chiudi(() => {}); }
  /* posizione della bocca adesso; un soffio in anticipo, perche' le labbra si preparano prima del suono */
  function posa() { const o = ora; if (!o || !o.via) return 'X'; const t = o.tempo() + .035; if (t < 0) return 'X'; if (o.i && o.b[o.i - 1] && t < o.b[o.i - 1][0]) o.i = 0; while (o.i < o.b.length && t >= o.b[o.i][0]) o.i++; return o.i < o.b.length ? o.b[o.i][1] : 'X'; }

  // ---------- il ritratto: volto disegnato, pezza della bocca, palpebre, e la testa che si muove sul collo a strisce sottili
  const L = 400, mezzo = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, tele = [], fermo = r.matchMedia && r.matchMedia('(prefers-reduced-motion:reduce)');
  const tela = i => { const c = tele[i] || (tele[i] = Object.assign(document.createElement('canvas'), { width: L, height: L })), q = c.getContext('2d'); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, L, L); return q; };
  /* radio, citofoni e schermi non hanno labbra: la griglia vibra, la spia si accende, le barre salgono, la scritta ondeggia con la voce. a = quanto e' forte adesso, da 0 a 1 */
  function apparecchio(e, i, c, [tipo, x, y, w, h, col], a, t) {
    e.save(); if (tipo === 'luce') { const g = e.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, 'rgba(' + h + ',' + .5 * a + ')'); g.addColorStop(.4, 'rgba(' + h + ',' + .22 * a + ')'); g.addColorStop(1, 'rgba(' + h + ',0)'); e.globalCompositeOperation = 'lighter'; e.fillStyle = g; e.fillRect(x - w, y - w, 2 * w, 2 * w); }
    else if (tipo === 'griglia') { const k = 1 + a * .014 * Math.sin(t * 95); e.beginPath(); e.ellipse(x, y, w, h, 0, 0, 7); e.clip(); e.translate(x, y); e.scale(k, k); e.drawImage(i, c[0] + x - w, c[1] + y - h, 2 * w, 2 * h, -w, -h, 2 * w, 2 * h); }
    else if (tipo === 'fessure') { e.beginPath(); e.rect(x, y, w, h); e.clip(); e.drawImage(i, c[0] + x, c[1] + y, w, h, x, y + a * 1.3 * Math.sin(t * 95), w, h); }
    else if (tipo === 'onda') for (let j = 0; j < h; j += 2) { const b = Math.sin(Math.PI * j / h), d = b * a * 5 * Math.sin(j * .11 + t * 11); e.drawImage(i, c[0] + x + 6, c[1] + y + j, w - 12, 2, x + 6 + d, y + j, w - 12, 2); }
    else if (tipo === 'barre') { const n = Math.floor(w / 7); e.shadowColor = '#7dff3c'; e.shadowBlur = 5; e.fillStyle = '#9dff5a'; for (let j = 0; j < n; j++) { const u = Math.round(a * (.45 + .55 * Math.abs(Math.sin(t * (9 + j * 2.7) + j * 1.9))) * h / 5); for (let k = 0; k < u; k++) e.fillRect(x + j * 7, y + h - 4 - k * 5, 5, 3); } }
    e.restore();
  }
  const APRE = { A: 1, O: .75, E: .6, L: .4, U: .3, S: .2, F: .15, M: 0, X: 0 };
  class Volto {
    constructor(chi) { this.chi = chi; this.fr = -1; this.nome = ''; this.n = Math.random() * 50; this.t = 0; this.par = 0; this.apre = 0; this.p = 'X'; this.p0 = 'X'; this.u = 1; this.batte = 1 + Math.random() * 3; this.b = 9; this.cambio = 9; this.vecchio = null; this.bocca = null; }
    /* HD = disegni, foto(nome) = immagine pronta o null. Restituisce false finche' il ritratto non e' caricato */
    dipingi(q, HD, foto, nome, fr, dt, parla) {
      const H = HD[nome], c = H && H.c[fr], i = c && foto('hd/' + H.f); if (!i) return false; const K = q.canvas.width, s = Math.min(.1, dt); this.t += s; const t = this.t + this.n;
      if (nome !== this.nome || fr !== this.fr) { if (this.nome === nome && this.ultimo) { this.vecchio = this.vecchio || Object.assign(document.createElement('canvas'), { width: K, height: K }); const v = this.vecchio.getContext('2d'); v.clearRect(0, 0, K, K); v.drawImage(q.canvas, 0, 0); this.cambio = 0; } this.nome = nome; this.fr = fr; this.p = this.p0 = 'X'; this.u = 1; }
      let B = HD.labbra && HD.labbra[nome], f2 = fr; if (B && B.come) { const x = B.come[fr] || []; B = HD.labbra[x[0]]; f2 = x[1]; } const Z = B && B.c[f2], ib = Z && B.f && foto('hd/' + B.f), F = Z && Z.fisso, giuSu = B && B.sotto;
      // ---- bocca: si passa da una posizione all'altra in pochi centesimi, sovrapponendo le due pezze
      let v = parla ? posa() : 'X'; if (v !== 'X' && Z && !Z[v] && !Z.s) v = 'X'; const pieno = parla && ora && ora.via; if (v !== this.p) { this.p0 = this.u > .5 ? this.p : this.p0; this.p = v; this.u = 0; } this.u = Math.min(1, this.u + s / (v === 'M' || v === 'F' ? .045 : .07)); this.apre += (APRE[v] - this.apre) * (1 - Math.exp(-s / .06)); this.par += ((pieno ? 1 : 0) - this.par) * (1 - Math.exp(-s / .25));
      const e = tela(0); e.drawImage(i, c[0], c[1], c[2], c[3], 0, 0, L, L); /* la pezza e' il rettangolo gia' finito: si dissolve al posto di quello che c'e', cosi' anche il contorno del mento si sposta */
      const pezza = (k, a, q) => { if (!q || !ib || a < .004 || k !== 'X' && !Z[k]) return; const [x, y, w, h] = q, [sx, sy] = k === 'X' ? [c[0] + x, c[1] + y] : Z[k]; if (a < .996) { e.globalCompositeOperation = 'destination-out'; e.globalAlpha = a; e.fillRect(x, y, w, h); e.globalCompositeOperation = 'lighter'; } else e.clearRect(x, y, w, h); e.drawImage(k === 'X' ? i : ib, sx, sy, w, h, x, y, w, h); e.globalCompositeOperation = 'source-over'; e.globalAlpha = 1; };
      if (this.p0 !== 'X' && this.u < 1) pezza(this.p0, 1, Z && Z.b); if (this.p !== 'X' || this.u < 1) pezza(this.p, mezzo(this.u), Z && Z.b);
      // ---- palpebre: ogni tanto, a volte due volte di fila; chi parla batte un po' piu' spesso
      if (this.t > this.batte) { this.b = 0; this.batte = this.t + (Math.random() < .14 ? .3 : 1.7 + Math.random() * (parla ? 2.6 : 4.2)); } this.b += s; if (this.b < .19) pezza('c', this.b < .06 ? this.b / .06 : this.b < .1 ? 1 : (.19 - this.b) / .09, Z && Z.o);
      if (Z && Z.s && this.apre > .01) for (const x of Z.s) apparecchio(e, i, c, x, this.apre, t);
      // ---- testa: annuisce e si inclina mentre parla, respira quando ascolta; il collo segue, le spalle restano ferme
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, K, K); const z = K / L; if (F || fermo && fermo.matches) q.drawImage(tele[0], 0, 0, K, K);
      else {
        const a = this.par, collo = B && B.collo || 285, lato = Math.sin(t * .55) * 1.1 + a * (Math.sin(t * 1.35) * 2.2 + Math.sin(t * 2.9 + 1) * 1.1), piega = Math.sin(t * .43 + 1) * .008 + a * (Math.sin(t * 1.05 + 2) * .017 + Math.sin(t * 2.3) * .008), giu = Math.sin(t * 1.7) * .5 + a * (Math.sin(t * 2.1 + 1) * 1.3 + Math.sin(t * 3.7) * .8 - this.apre * 1.5), S = 4;
        if (giuSu) for (let y = L - S; y >= 0; y -= S) { const w = mezzo((y - collo + 42) / 84), w2 = mezzo((y + S - collo + 42) / 84); q.drawImage(tele[0], 0, y, L, S, (lato + piega * (y - collo)) * w * z, (y - giu * w) * z, K, (S + giu * Math.abs(w2 - w)) * z + .6); }      // chi parla a testa in giu' ha il collo in alto
        else for (let y = 0; y < L; y += S) { const w = mezzo((collo + 42 - y) / 84), y1 = y + giu * w, x1 = (lato + piega * (collo - y)) * w, w2 = mezzo((collo + 42 - y - S) / 84), h = S + giu * (w2 - w); q.drawImage(tele[0], 0, y, L, S, x1 * z, y1 * z, K, h * z + (y + S < L ? .6 : 0)); }
      }
      if (this.vecchio && this.cambio < 1) { this.cambio += s / .14; const a = 1 - mezzo(this.cambio); if (a > 0) { q.globalAlpha = a; q.drawImage(this.vecchio, 0, 0); q.globalAlpha = 1; } }
      this.ultimo = true; return true;
    }
  }
  r.Voce = { lingua: !!E, quante: E ? Object.keys(E).length : 0, codice, parla, zitta, posa, Volto, banco(b) { banco = b; }, prepara(c) { if (c && E[c]) carica(c); }, volume(v) { if (ora && ora.volume) ora.volume(v); }, get chi() { return ora ? ora.chi : ''; }, get attende() { return !!ora && !ora.via; }, get ora() { return ora && { c: ora.c, chi: ora.chi, via: ora.via, t: ora.via ? ora.tempo() : 0, dura: ora.dura }; } };
})(typeof window !== 'undefined' ? window : globalThis);
