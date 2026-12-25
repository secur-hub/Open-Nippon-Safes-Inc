/* Il computer di Doug: una sorpresa. Nel 1992 Doug dice che "per giocare a tetris va bene": qui si accende davvero.
   Blocchi = le regole (senza schermo, provate da prove/pc.js); PC.apri = il computer visto da vicino. Non tocca mai la partita: si salva solo il record. */
(function (r) {
  'use strict';
  /* ogni pezzo: lato del quadrato in cui gira, celle, colore EGA */
  const PEZZI = [[4, [[0, 1], [1, 1], [2, 1], [3, 1]], 11], [2, [[0, 0], [1, 0], [0, 1], [1, 1]], 14], [3, [[1, 0], [0, 1], [1, 1], [2, 1]], 13], [3, [[1, 0], [2, 0], [0, 1], [1, 1]], 10], [3, [[0, 0], [1, 0], [1, 1], [2, 1]], 12], [3, [[0, 0], [0, 1], [1, 1], [2, 1]], 9], [3, [[2, 0], [0, 1], [1, 1], [2, 1]], 6]];
  const L = 10, A = 18, PER_CASSAFORTE = 8, VALE = [0, 100, 300, 500, 800];

  class Blocchi {
    constructor(caso) { this.caso = caso || Math.random; this.campo = Array.from({ length: A }, () => Array(L).fill(0)); this.punti = this.righe = 0; this.cassaforte = 1; this.finito = false; this.sacco = []; this.tempo = 0; this.dopo = this.pesca(); this.nuovo(); }
    pesca() { if (!this.sacco.length) { this.sacco = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i > 0; i--) { const j = Math.floor(this.caso() * (i + 1)); [this.sacco[i], this.sacco[j]] = [this.sacco[j], this.sacco[i]]; } } return this.sacco.pop(); }
    nuovo() { const n = this.dopo, P = PEZZI[n]; this.dopo = this.pesca(); this.pezzo = { n, lato: P[0], celle: P[1].map(c => [...c]), colore: P[2], x: Math.floor((L - P[0]) / 2), y: P[0] === 4 ? -1 : 0 }; this.tempo = 0; if (!this.entra(0, 0)) this.finito = true; }
    entra(dx, dy, celle) { const p = this.pezzo; return (celle || p.celle).every(([a, b]) => { const x = p.x + a + dx, y = p.y + b + dy; return x >= 0 && x < L && y < A && (y < 0 || !this.campo[y][x]); }); }
    sposta(d) { if (this.finito || !this.entra(d, 0)) return false; this.pezzo.x += d; return true; }
    gira() { if (this.finito) return false; const p = this.pezzo, c = p.celle.map(([a, b]) => [p.lato - 1 - b, a]); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]) if (this.entra(dx, dy, c)) { p.x += dx; p.y += dy; p.celle = c; return true; } return false; }
    /* un passo in giu'; se non si puo' il pezzo si ferma. Torna null se scende, altrimenti { righe, aperta } */
    scendi(apposta) { if (this.finito) return null; if (this.entra(0, 1)) { this.pezzo.y++; this.tempo = 0; if (apposta) this.punti++; return null; } return this.posa(); }
    cadi() { if (this.finito) return null; while (this.entra(0, 1)) { this.pezzo.y++; this.punti += 2; } return this.posa(); }
    ombra() { let d = 0; while (this.entra(0, d + 1)) d++; return d; }
    posa() {
      const p = this.pezzo; for (const [a, b] of p.celle) if (p.y + b >= 0) this.campo[p.y + b][p.x + a] = p.colore; else this.finito = true;
      const piene = []; this.campo.forEach((q, y) => { if (q.every(Boolean)) piene.push(y); }); this.campo = this.campo.filter(q => !q.every(Boolean)); while (this.campo.length < A) this.campo.unshift(Array(L).fill(0));
      const n = piene.length, prima = this.cassaforte; this.punti += VALE[n] * prima; this.righe += n; this.cassaforte = 1 + Math.floor(this.righe / PER_CASSAFORTE); if (!this.finito) this.nuovo(); return { righe: n, piene, aperta: this.cassaforte > prima };
    }
    attesa() { return Math.max(80, 820 * Math.pow(.84, this.cassaforte - 1)); }
    passa(ms) { if (this.finito) return null; this.tempo += ms; return this.tempo >= this.attesa() ? this.scendi() : null; }
  }
  r.Blocchi = Blocchi; Blocchi.LARGO = L; Blocchi.ALTO = A; if (typeof document === 'undefined') { if (typeof module !== 'undefined') module.exports = Blocchi; return; }

  // ---------- lo schermo: 240 x 200, sedici colori EGA
  const EGA = ['#000000', '#0000aa', '#00aa00', '#00aaaa', '#aa0000', '#aa00aa', '#aa5500', '#aaaaaa', '#555555', '#5555ff', '#55ff55', '#55ffff', '#ff5555', '#ff55ff', '#ffff55', '#ffffff'], SCURO = { 6: 4, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 6 }, CHIARO = { 6: 14, 9: 11, 10: 15, 11: 15, 12: 14, 13: 15, 14: 15 };
  const LETTERE = {}; ' 0000000000|!00005F0000|(001C224100|)0041221C00|-0808080808|.0060600000|/2010080402|03E5149453E|100427F4000|24261514946|32141454B31|41814127F10|52745454539|63C4A494930|70171090503|83649494936|9064949291E|:0036360000|>4122140800|\\0204081020|A7E1111117E|B7F49494936|C3E41414122|D7F4141221C|E7F49494941|F7F09090901|G3E4149497A|H7F0808087F|I00417F4100|J2040413F01|K7F08142241|L7F40404040|M7F020C027F|N7F0408107F|O3E4141413E|P7F09090906|Q3E4151215E|R7F09192946|S4649494931|T01017F0101|U3F4040403F|V1F2040201F|W3F4038403F|X6314081463|Y0708700807|Z6151494543'.split('|').forEach(q => { LETTERE[q[0]] = q.slice(1).match(/../g).map(h => parseInt(h, 16)); });
  const nuda = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toUpperCase();

  function apri(o) {
    const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; }, tr = o.tr;
    const V = el('div', 'velo', o.dove); V.id = 'pc'; const C = el('div', 'cassa', V), vetro = el('div', 'vetro', el('div', 'cornice', C)), tela = el('canvas', '', vetro), lato = el('div', 'lato', C), T = el('div', 'tastiera', C); tela.width = 240; tela.height = 200; const q = tela.getContext('2d');
    el('b', '', lato).textContent = '80586'; el('i', 'disco', lato); el('i', 'disco', lato); el('i', 'prese', lato); const spia = el('i', 'spia', lato), spegni = el('button', 'interruttore', lato); spegni.title = tr('Spegni'); spegni.setAttribute('aria-label', tr('Spegni')); const X = el('button', 'chiudi', C); X.textContent = '×'; X.title = tr('Chiudi'); X.setAttribute('aria-label', tr('Chiudi')); el('i', 'finti', T); const R = el('div', 'veri', T);
    let G = null, fase = 'avvio', da = performance.now(), prima = da, vivo = true, lampo = null, avviso = null, record = +o.record() || 0, primato = false, nr = 0; const sta = n => { fase = n; da = performance.now(); };

    const pieno = (c, x, y, w, h) => { q.fillStyle = EGA[c]; q.fillRect(x, y, w, h); }, scrivi = (t, x, y, c, k) => { k = k || 1; q.fillStyle = EGA[c]; for (const l of nuda(t)) { const g = LETTERE[l] || LETTERE[' ']; g.forEach((b, i) => { for (let j = 0; j < 7; j++) if (b >> j & 1) q.fillRect(x + i * k, y + j * k, k, k); }); x += 6 * k; } }, largo = (t, k) => nuda(t).length * 6 * (k || 1) - (k || 1), centro = (t, cx, y, c, k) => scrivi(t, Math.round(cx - largo(t, k) / 2), y, c, k);
    const cubo = (c, x, y) => { pieno(c, x, y, 10, 10); pieno(CHIARO[c], x, y, 9, 1); pieno(CHIARO[c], x, y, 1, 9); pieno(SCURO[c], x, y + 9, 10, 1); pieno(SCURO[c], x + 9, y, 1, 10); pieno(SCURO[c], x + 3, y + 3, 4, 4); pieno(c, x + 4, y + 4, 3, 3); };
    const riquadro = (x, y, w, h) => { pieno(8, x, y, w, h); pieno(7, x, y, w, 1); pieno(7, x, y, 1, h); pieno(0, x + 3, y + 3, w - 6, h - 6); pieno(7, x + 3, y + h - 4, w - 6, 1); pieno(7, x + w - 4, y + 3, 1, h - 6); };
    function forziere(x, y, giro) { pieno(8, x, y, 64, 58); pieno(7, x, y, 64, 2); pieno(7, x, y, 2, 58); pieno(3, x + 5, y + 5, 54, 48); pieno(11, x + 5, y + 5, 54, 1); pieno(11, x + 5, y + 5, 1, 48); pieno(8, x + 6, y + 58, 10, 4); pieno(8, x + 48, y + 58, 10, 4); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pieno(15, Math.round(x + 27 + Math.cos(a) * 14), Math.round(y + 28 + Math.sin(a) * 14), 2, 2); } for (let i = 0; i < 10; i++) for (const s of [0, Math.PI / 2]) { const a = giro + s; pieno(14, Math.round(x + 27 + Math.cos(a) * i), Math.round(y + 28 + Math.sin(a) * i), 2, 2); pieno(14, Math.round(x + 27 - Math.cos(a) * i), Math.round(y + 28 - Math.sin(a) * i), 2, 2); } pieno(14, x + 50, y + 18, 4, 20); }

    const RIGHE = ['NIPPON BIOS 1.0  (C) 1992', '80586  100 MHZ ....... OK', '32 MB RAM ............ OK', 'HARD DISK 700 GB ..... OK', 'SUPERCGA 16 COLORI ... OK', '', 'C:\\>BLOKS'].map((t, i) => i === 4 ? ('SUPERCGA 16 ' + nuda(tr('colori')) + ' ').padEnd(22, '.') + ' OK' : t);
    function disegna(ora) {
      const t = (ora - da) / 1000; pieno(0, 0, 0, 240, 200);
      if (fase === 'avvio') { const n = Math.floor(t / .28); RIGHE.slice(0, n + 1).forEach((r, i) => scrivi(i === 6 ? r.slice(0, 4 + Math.max(0, Math.floor((t - 1.7) / .1))) : r, 10, 12 + i * 12, i ? 7 : 15)); if (Math.floor(t * 3) % 2) pieno(7, 10, 12 + Math.min(7, n + 1) * 12, 5, 7); if (n > nr && n < 5) { nr = n; bip(n === 1 ? 1000 : 1400, .03); } if (t > 2.7) sta('titolo'); return; }
      if (fase === 'titolo') {
        for (let x = 0; x < 24; x++) for (const y of [0, 19]) cubo([9, 11, 13, 12, 14, 10][(x + (y ? 3 : 0) + Math.floor(t * 3)) % 6], x * 10, y * 10); centro('NIPPON', 121, 23, 4, 3); centro('NIPPON', 120, 22, 12, 3); centro('BLOKS', 121, 51, 1, 4); centro('BLOKS', 120, 50, 11, 4); forziere(88, 88, t * 1.3);
        if (Math.floor(t * 2) % 2 === 0) centro(tr('Premi un tasto'), 120, 160, 15); centro('RECORD ' + record, 120, 176, 14); return;
      }
      riquadro(5, 7, 108, 188); const X0 = 9, Y0 = 11, giu = fase === 'gioco' && !lampo ? G.ombra() : 0; for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) if (!(x + y & 1)) pieno(8, X0 + x * 10 + 4, Y0 + y * 10 + 4, 1, 1);
      const campo = lampo ? lampo.campo : G.campo; campo.forEach((r, y) => r.forEach((c, x) => { if (c) cubo(c, X0 + x * 10, Y0 + y * 10); })); if (lampo) { const k = (ora - lampo.da) / 260; for (const y of lampo.piene) pieno(k < .5 ? 15 : 14, X0 + 50 - Math.round(50 * Math.min(1, k * 1.4)), Y0 + y * 10, Math.round(100 * Math.min(1, k * 1.4)), 10); if (k >= 1) lampo = null; }
      else if (!G.finito) { const p = G.pezzo; for (const [a, b] of p.celle) { const x = X0 + (p.x + a) * 10, y = p.y + b + giu; if (giu && y >= 0) { pieno(8, x + 1, Y0 + y * 10 + 1, 8, 8); pieno(0, x + 2, Y0 + y * 10 + 2, 6, 6); } } for (const [a, b] of p.celle) if (p.y + b >= 0) cubo(p.colore, X0 + (p.x + a) * 10, Y0 + (p.y + b) * 10); }
      scrivi('NIPPON', 122, 9, 12, 1); scrivi('BLOKS', 162, 9, 11, 1); const riga = (n, v, y, c) => { scrivi(n, 122, y, 7); scrivi(String(v), 122, y + 10, c, 2); }; riga(tr('Punti'), G.punti, 26, 15); riga('RECORD', Math.max(record, G.punti), 57, 14); riga(tr('Righe'), G.righe, 88, 10); riga(tr('Cassaforte'), G.cassaforte, 119, 11);
      scrivi(tr('Dopo'), 122, 150, 7); const P = PEZZI[G.dopo]; for (const [a, b] of P[1]) cubo(P[2], 122 + a * 10, 162 + b * 10 - (P[0] === 4 ? 6 : 0));
      const cartello = (a, b, c) => { const w = Math.max(largo(a), largo(b)) + 16, x = Math.min(59 - w / 2, 59 - w / 2), x0 = Math.max(2, Math.round(x)); pieno(15, x0, 78, w, 38); pieno(c, x0 + 2, 80, w - 4, 34); centro(a, x0 + w / 2, 86, 15); centro(b, x0 + w / 2, 101, 14); };
      if (fase === 'pausa') cartello(tr('Pausa'), tr('Premi un tasto'), 1); else if (fase === 'fine') { if (t > .5) cartello(primato ? tr('Nuovo record!') : tr('Fine partita'), tr('Premi un tasto'), primato ? 2 : 4); } else if (avviso) { if (ora - avviso.da > 1500) avviso = null; else cartello(tr('Cassaforte') + ' ' + avviso.n, tr('Aperta!'), 5); }
    }

    // il cicalino di una volta: un'onda quadra e basta
    let CX = null; function bip(f, d, ritardo) { const v = o.volume(); if (!(v > 0)) return; try { const c = o.contesto() || (CX = CX || new (window.AudioContext || window.webkitAudioContext)()), n = c.createOscillator(), g = c.createGain(), t = c.currentTime + (ritardo || 0); n.type = 'square'; n.frequency.value = f; g.gain.setValueAtTime(.05 * v, t); g.gain.setValueAtTime(.05 * v, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d); n.connect(g); g.connect(o.uscita() || c.destination); n.start(t); n.stop(t + d + .02); } catch (e) { } }
    const esito = (e, campo) => { if (e) { if (e.righe) { lampo = { da: performance.now(), piene: e.piene, campo }; [523, 659, 784, 1047].slice(0, e.righe).forEach((f, i) => bip(f, .07, i * .06)); } else bip(110, .04); if (e.aperta) { avviso = { da: performance.now(), n: G.cassaforte - 1 }; [523, 659, 784, 1047, 1319].forEach((f, i) => bip(f, .09, .25 + i * .09)); } } if (G.finito) { molla(); primato = G.punti > record; if (primato) { record = G.punti; o.salva(record); } [392, 330, 262, 196].forEach((f, i) => bip(f, .14, i * .15)); sta('fine'); } };
    /* il campo com'era con il pezzo posato, per far lampeggiare le righe prima che spariscano */
    const prova = f => { const p = G.pezzo, d = f === 'cadi' ? G.ombra() : 0, C1 = G.campo.map(r => [...r]); for (const [a, b] of p.celle) if (p.y + b + d >= 0 && p.y + b + d < A) C1[p.y + b + d][p.x + a] = p.colore; return C1; };
    const VAI = { sx: () => G.sposta(-1) && bip(220, .012), dx: () => G.sposta(1) && bip(220, .012), gira: () => G.gira() && bip(440, .02), giu: () => { const c = prova(); esito(G.scendi(true), c); }, cadi: () => { const c = prova('cadi'); esito(G.cadi(), c); } };
    function comanda(n) { if (!vivo) return; if (fase === 'avvio') { sta('titolo'); return; } if (fase === 'titolo' || fase === 'fine' && performance.now() - da > 900) { G = new Blocchi(); lampo = avviso = null; primato = false; bip(660, .06); bip(880, .08, .07); sta('gioco'); return; } if (fase === 'pausa') { sta('gioco'); return; } if (fase === 'gioco' && !lampo && VAI[n]) VAI[n](); }
    const pausa = () => { molla(); if (fase === 'gioco') sta('pausa'); };

    // i tasti: quelli della tastiera di Doug si toccano, e tenendoli premuti ripetono
    let tenuto = 0; const molla = () => { clearTimeout(tenuto); tenuto = 0; for (const b of R.children) b.classList.remove('giu'); }, FRECCIA = 'M12 3 21 13h-5.500v8h-7v-8H3z', DISEGNI = { sx: [FRECCIA, -90], dx: [FRECCIA, 90], gira: ['M12 5V1l7 6-7 6V9a5 5 0 1 0 5 5h4a9 9 0 1 1-9-9z', 0], giu: [FRECCIA, 180], cadi: ['M12 14 4 6h5V1h6v5h5zM3 17h18v4H3z', 0] }, NOMI = { sx: tr('A sinistra'), dx: tr('A destra'), gira: tr('Gira'), giu: tr('Giù'), cadi: tr('Lascia cadere') };
    for (const n of ['sx', 'dx', 'gira', 'giu', 'cadi']) { const b = el('button', 't-' + n, R); b.setAttribute('aria-label', NOMI[n]); b.title = NOMI[n]; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + DISEGNI[n][0] + '" transform="rotate(' + DISEGNI[n][1] + ' 12 12)"/></svg>'; b.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); molla(); b.classList.add('giu'); try { b.setPointerCapture(v.pointerId); } catch (e) { } const era = fase; comanda(n); if (era === 'gioco' && n !== 'gira' && n !== 'cadi') { const ripeti = () => { if (fase !== 'gioco') return; comanda(n); tenuto = setTimeout(ripeti, 55); }; tenuto = setTimeout(ripeti, 190); } }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = molla; b.onclick = v => { v.stopPropagation(); if (!v.detail) comanda(n); }; }
    vetro.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); comanda('gira'); };
    const TASTI = { ArrowLeft: 'sx', ArrowRight: 'dx', ArrowUp: 'gira', ArrowDown: 'giu', ' ': 'cadi', Enter: 'gira', a: 'sx', d: 'dx', w: 'gira', s: 'giu' };
    const tasto = v => { if (o.coperto() || v.ctrlKey || v.metaKey || v.altKey) return; const k = v.key.length === 1 ? v.key.toLowerCase() : v.key; if (k === 'Tab') return; v.stopImmediatePropagation(); if (k === 'Escape') { v.preventDefault(); chiudi(); return; } if (/^F\d/.test(k)) return; if ((k === 'Enter' || k === ' ') && v.target && v.target.tagName === 'BUTTON' && V.contains(v.target) && !R.contains(v.target)) return; v.preventDefault(); if (k === 'p') { if (fase === 'gioco') pausa(); else if (fase === 'pausa') sta('gioco'); return; } const n = TASTI[k]; if (v.repeat && (fase !== 'gioco' || n === 'gira' || n === 'cadi')) return; if (n || fase !== 'gioco') comanda(n); };
    document.addEventListener('keydown', tasto, true); const nascosta = () => { if (document.hidden) pausa(); }; document.addEventListener('visibilitychange', nascosta);

    function misura() { const w = o.dove.clientWidth, h = o.dove.clientHeight, ritto = h > w * 1.02, basso = !ritto && h < 480; V.className = 'velo ' + (ritto ? 'ritto1' : basso ? 'basso1' : 'largo1'); const s = Math.floor(ritto ? Math.min(w - 46, (h - 196) * 1.2) : basso ? Math.min((h - 44) * 1.2, w - 330) : Math.min((h - 220) * 1.2, w - 240, 720)); C.style.setProperty('--s', Math.max(150, s) + 'px'); }
    misura(); addEventListener('resize', misura);
    function giro(ora) { if (!V.isConnected) { smonta(); return; } if (!vivo) return; const ms = Math.min(100, ora - prima); prima = ora; if (o.coperto()) pausa(); if (fase === 'gioco' && !lampo) { const c = G.tempo + ms >= G.attesa() && !G.entra(0, 1) ? prova() : null; esito(G.passa(ms), c); } disegna(ora); requestAnimationFrame(giro); }
    function smonta() { vivo = false; molla(); removeEventListener('resize', misura); document.removeEventListener('keydown', tasto, true); document.removeEventListener('visibilitychange', nascosta); if (CX) CX.close().catch(() => { }); }
    function chiudi(subito) { if (!vivo) return; smonta(); if (subito === true) { V.remove(); return; } bip(180, .05); V.classList.add('spento'); setTimeout(() => V.remove(), 330); }
    V.onclick = V.onpointerdown = V.onpointermove = V.onwheel = v => v.stopPropagation(); spegni.onclick = X.onclick = v => { v.stopPropagation(); chiudi(); }; bip(880, .08); requestAnimationFrame(giro);
    return { chiudi, stato: () => ({ fase, G }), comanda };
  }
  r.PC = { apri };
})(typeof window !== 'undefined' ? window : globalThis);
