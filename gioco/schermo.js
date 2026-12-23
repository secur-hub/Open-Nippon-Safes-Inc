/* Nippon Safes, versione Windows modificata - schermo, comandi, suoni. */
(function () {
  'use strict';
  const D = window.DATI, HD = window.HD || { stanze: {}, passo: {} }, $ = i => document.getElementById(i);
  const tela = $('tela'), fondo = $('fondo'), gf = fondo.getContext('2d', { alpha: false }), palco = $('palco'), g = tela.getContext('2d'), appoggio = document.createElement('canvas'), ga = appoggio.getContext('2d');
  const BATTITO = 33;                                   // ms per fotogramma di gioco
  const imp = Object.assign({ hd: true, volume: .7 }, leggi('ns_impostazioni') || {});
  let k = 4, m = null, resto = 0, ultimo = 0, svelto = false, mano = null, trascino = null, punta = null, modaleVista = null, modaleFase = null, gioca = false;

  function leggi(c) { try { return JSON.parse(localStorage.getItem(c)); } catch (e) { return null; } }
  function scrivi(c, v) { try { localStorage.setItem(c, JSON.stringify(v)); } catch (e) { /* senza memoria si gioca lo stesso */ } }

  // ---------- immagini
  const cache = {};
  function img(p) { let i = cache[p]; if (!i) { i = cache[p] = new Image(); i.onerror = () => console.warn('immagine mancante', p); i.src = p + (HD.v ? '?' + HD.v : ''); } return i; }
  const pronta = i => i.complete && i.naturalWidth > 0;
  const base = c => c.split('/')[1];
  const hdStanza = () => imp.hd && m && m.stanza && HD.stanze[m.stanza.disk + '/' + m.stanza.bg];

  function pixel(c, chiave, fr, x, y, w, h) {             // fotogramma originale
    const q = D.immagini[chiave]; if (!q) return; const i = img('orig/' + q[0]); if (!pronta(i)) return;
    fr = ((fr % q[3]) + q[3]) % q[3]; c.imageSmoothingEnabled = false;
    c.drawImage(i, (fr % q[4]) * q[1], Math.floor(fr / q[4]) * q[2], q[1], q[2], x, y, w, h);
  }
  // disegno nuovo di un oggetto: prima quello fatto apposta per la stanza, poi quello del disco, poi quello col solo nome
  function nomeHD(o, chiave, nome) { const S = m.stanza, r = m.nome + '/' + o.n, q = S.disk + '/' + S.bg + '/' + o.n; return HD[r] ? r : HD[q] ? q : HD[chiave] ? chiave : nome; }
  function hdCella(c, nome, fr, x, y, s) {                // fotogramma nuovo, x,y in unita' originali
    const a = HD[nome], q = a && a.c[fr]; if (q === 0) return true; if (!q) return false;   // 0 = casella vuota di proposito
    const i = img('hd/' + a.f); if (!pronta(i)) return false;
    const n = nome + fr + '|' + s, w = Math.max(1, Math.round(q[6] * s)), h = Math.max(1, Math.round(q[7] * s)); let r = ridotte.get(n);
    if (!r) { if (ridotte.size > 260) ridotte.clear(); r = document.createElement('canvas'); r.width = w; r.height = h; const e = r.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(i, q[0], q[1], q[2], q[3], 0, 0, w, h); ridotte.set(n, r); }
    c.imageSmoothingEnabled = true; c.drawImage(r, (x + q[4]) * s, (y + q[5]) * s); return true;
  }
  const ridotte = new Map();                             // figure gia' ridimensionate alla finestra: si ridisegnano senza ricalcoli
  function velata(i, H) {                                // maschera di profondita' alla misura della finestra
    const taglio = m.mascheraTagliata, n = i.src + '|' + k + (taglio ? '|t' : ''); let r = ridotte.get(n); if (r) return r;
    r = document.createElement('canvas'); r.width = tela.width; r.height = tela.height; const e = r.getContext('2d'); e.imageSmoothingEnabled = !!H; e.imageSmoothingQuality = 'high'; e.drawImage(i, 0, 0, r.width, r.height); if (taglio) e.clearRect(90 * k, 45 * k, 200 * k, 45 * k); ridotte.set(n, r); return r;
  }

  // ---------- movimento morbido: media delle ultime posizioni, solo per il disegno
  function ricorda(o) {
    const h = o._h; if (!h || !m.visibile(o) || Math.abs(h[0][0] - o.x) > 14 || Math.abs(h[0][1] - o.y) > 14 || !o._v) { o._h = [[o.x, o.y], [o.x, o.y], [o.x, o.y], [o.x, o.y]]; o._d = 0; }
    else { h.unshift([o.x, o.y]); h.length = 4; }
    o._v = m.visibile(o); const n = 3, a = o._h; o._mov = Math.hypot(a[0][0] - a[n][0], a[0][1] - a[n][1]) / n; o._d = (o._d || 0) + o._mov;
  }
  function posto(o, t) {
    const h = o._h; if (!h) return [o.x, o.y]; const n = o.yourself ? 1 : 3; let x = 0, y = 0;
    for (let i = 0; i < n; i++) { x += h[i][0] * t + h[i + 1][0] * (1 - t); y += h[i][1] * t + h[i + 1][1] * (1 - t); } return [x / n, y / n];
  }
  function fotogrammaHD(o, nome) {
    const f = o.fr;
    if (o.yourself) {
      const C = HD.cammina && HD.cammina[nome]; if (!C || !m.cammino || C.fermi.includes(f)) return f;      // fermi = in piedi: destra, sinistra, fronte, spalle
      const v = f < C.fermi[1] ? 0 : f < C.fermi[2] ? 1 : f < C.fermi[3] ? 2 : 3, l = C.passi[v];
      return l[(v < 2 ? 2 + Math.floor(o._d / C.lungo * l.length) : Math.floor(o._d / 9)) % l.length];
    }
    const p = HD.passo[nome]; if (!p || o._mov < .3) return f;
    const l = p.g ? p.g[Math.floor(f / p.n)] : p.s && f >= 3 ? p.s : p.d; return l[Math.floor(o._d / p.c * 4) % 4];
  }

  // ---------- vita dei personaggi: il motore dice dove sono, qui si decide come si muovono (vedi scheletro.js)
  const CORPO = { dino: ['dino', 1], dough: ['dough', 1], donna: ['donna', 1], minidino: ['dino', .5], minidough: ['dough', .5], minidonna: ['donna', .484], donnatras: ['donnatras', 1], minidonnatras: ['donnatras', .484], drki: ['drki', .976], minidrki: ['drki', .46] };
  const vita = { a: null, chi: '', x: 0, y: 0, v: '', d: 1, prima: null, cambio: 9, chiede: '', da: 0, guarda: 0, attesa: 0, fatto: null, luce: null, stanza: '' };
  function vivo() {                                      // il personaggio e' in una posa normale (in piedi o in cammino): lo muove lo scheletro
    if (!imp.hd || !m || !m.pg || typeof Scheletro === 'undefined') return null; const p = m.pg, c = CORPO[p.img], C = HD.cammina && HD.cammina[p.img]; if (!c || !C || !HD[p.img] || !Scheletro.pronto(c[0])) return null;
    return m.cammino || C.fermi.includes(p.fr) ? c : null;
  }
  function animaVita(dt, t) {
    orologio += dt;
    const c = vivo(), p = m && m.pg; if (!c || !m.visibile(p)) { vita.chi = ''; return; } const [n, z] = c, C = HD.cammina[p.img], h = p._h, X = h ? h[0][0] * t + h[1][0] * (1 - t) : p.x, Y = h ? h[0][1] * t + h[1][1] * (1 - t) : p.y, s = dt / 1000;
    const verso = p.fr < C.fermi[1] ? 'dx' : p.fr < C.fermi[2] ? 'sx' : p.fr < C.fermi[3] ? 'fronte' : 'spalle';
    if (vita.chi !== p.img || vita.stanza !== m.nome || Math.hypot(X - vita.x, Y - vita.y) > 22) { if (vita.chi !== p.img || !vita.a) vita.a = new Scheletro.Attore(n); Object.assign(vita, { chi: p.img, stanza: m.nome, x: X, y: Y, v: verso, chiede: verso, cambio: 9, guarda: '', luce: null }); }
    const q = 1 - Math.exp(-s / (svelto ? .03 : .06)), dx = (X - vita.x) * q, dy = (Y - vita.y) * q; vita.x += dx; vita.y += dy;
    if (m.cammino) vita.guarda = ''; const f = m.modale; if (f && f.tipo === 'dialogo' && f !== vita.dial) { vita.dial = f; giraVerso(f.zona); } if (!f) vita.dial = null;
    const vuole = vita.guarda || verso; if (vuole !== vita.chiede) { vita.chiede = vuole; vita.da = 0; } else vita.da += s;
    if (vuole !== vita.v && vita.da > .05) {              // chi si gira passa per la vista di fronte (o di spalle), non si ribalta di colpo
      const opposti = /x/.test(vuole) && /x/.test(vita.v); if (vita.cambio > .085) { vita.prima = vita.v; vita.v = opposti ? (dy < -.02 ? 'spalle' : 'fronte') : vuole; vita.cambio = 0; }
    }
    vita.cambio += s * (svelto ? 2 : 1);
    let su = 0; if (punta && punta.sopra && !m.cammino && !f) { const cx = vita.x + p.w / 2, cy = vita.y + p.h * .2, a = Math.abs(punta.x - cx); su = Math.max(-1, Math.min(1, (cy - punta.y) / Math.max(30, a))); if ((vita.v === 'dx') !== (punta.x > cx)) su *= .4; }
    vita.a.muovi(s, Math.hypot(dx, dy) / z, { parla: f && f.tipo === 'dialogo' && (f.fase === 'risposte' || f.zona && f.zona.img === 'yourself'), sguardo: su });
  }
  function giraVerso(z) { const p = m.pg, r = z && (z.r || z.w && [z.x, z.y, z.x + z.w, z.y + z.h]); if (!r || z.o || r[2] - r[0] > 200) return; const d = (r[0] + r[2]) / 2 - (p.x + p.w / 2); if (Math.abs(d) > 5) vita.guarda = d > 0 ? 'dx' : 'sx'; }
  /* prima di prendere, aprire o usare: si gira, allunga la mano, e solo quando la mano arriva succede la cosa */
  function gesto(z) {
    const c = vivo(), p = m.pg; if (!c || !m.visibile(p) || !vita.a || z.o === undefined && !/GET|DOOR/.test(z.t) || /EXAMINE|SPEAK|HEAR/.test(z.t) && !z.o) return 0; const r = z.r; if (!r || r[2] - r[0] > 240) return 0;
    giraVerso(z); const s = c[1], cx = Math.max(r[0], Math.min(r[2], p.x + p.w / 2)), av = Math.abs((r[0] + r[2]) / 2 - (p.x + p.w / 2)), piedi = p.y + p.h, cy = Math.max(r[1], Math.min(r[3], piedi - 34 * s)); if (Math.abs(cx - p.x - p.w / 2) > 46 * s || z.f.NOWALK) return 0;
    vita.a.fai(z.t === 'GET' && !z.o ? 'prendi' : 'usa', [Math.max(9, Math.min(23, av / s)), Math.max(2, Math.min(60, (piedi - (z.t === 'GET' ? (r[1] + r[3]) / 2 : cy)) / s))]); return z.t === 'GET' && !z.o ? 430 : 480;
  }
  /* luce della stanza sulla figura: colore medio dello sfondo attorno al busto e del pavimento ai piedi */
  const lumi = {};
  function luceIn(x, y) {
    const H = hdStanza(), s = H && window.LUCI && LUCI[H.bg]; if (!s) return null; const L = lumi[H.bg] || (lumi[H.bg] = Uint8Array.from(atob(s), c => c.charCodeAt(0)));
    const u = Math.max(0, Math.min(14.999, x / 20 - .5)), v = Math.max(0, Math.min(8.999, y / 20 - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, g = (i, j, c) => L[(j * 16 + i) * 3 + c]; return [0, 1, 2].map(c => ((g(i, j, c) * (1 - a) + g(i + 1, j, c) * a) * (1 - b) + (g(i, j + 1, c) * (1 - a) + g(i + 1, j + 1, c) * a) * b) / 255);
  }
  function tinta(c, forza) { const l = Math.max(.05, c[0] * .3 + c[1] * .59 + c[2] * .11), e = Math.max(.66, Math.min(1.06, .62 + l * 1.05)); return c.map(q => (1 + (Math.max(.55, Math.min(1.5, q / l)) - 1) * forza) * e); }
  function luceFigura(x, su, giu) { const a = luceIn(x, su), b = luceIn(x, giu); return a ? { a: tinta(a, .3), b: tinta(b, .28) } : null; }
  function scheletro(c, H) {                              // disegna il personaggio animato in x,y della vita
    const p = m.pg, [, z] = CORPO[p.img], q = HD[p.img].c[HD.cammina[p.img].fermi[0]], X = vita.x + p.w / 2, Y = vita.y + q[5] + q[7], A = vita.a;
    vita.luce = accosta(vita.luce, X, Y, z); mostra(c, A, X, Y, z, vita.v, vita.prima, vita.cambio, vita.luce);
  }
  function accosta(luce, X, Y, z) { const l = luceFigura(X, Y - 40 * z, Y - 2) || { a: [1, 1, 1], b: [1, 1, 1] }; if (!luce) return l; for (const k of ['a', 'b']) luce[k] = luce[k].map((v, i) => v + (l[k][i] - v) * .08); return luce; }
  function mostra(c, A, X, Y, z, v, prima, cambio, luce) {     // la figura animata; quando si gira le due viste si danno il cambio stringendosi appena, come un corpo che ruota
    const uno = (v, alfa, stretto) => { const d = A.disegna(k, { a: luce.a, b: luce.b, piedi: .82, forza: 1 }, z, v === 'fronte' || v === 'spalle' ? v : 'lato'); if (!d) return; c.save(); c.globalAlpha = alfa; c.imageSmoothingEnabled = true; c.translate(X * k, Y * k); c.scale(v === 'sx' ? -stretto : stretto, 1); c.drawImage(d.tela, d.sx, d.sy, d.w, d.h, -d.centro, -d.piedi, d.w, d.h); c.restore(); };
    const giro = Math.min(1, cambio / .09); uno(v, 1, .8 + .2 * giro); if (giro < 1 && prima) uno(prima, (1 - giro) * (1 - giro), 1 - .25 * giro);
  }
  /* i comprimari che hanno le parti del corpo: OSSA[n].chi = { nome del disegno: [vista per ogni gruppo di pose] } */
  let COMPARSE = null, orologio = 0;
  function comparsa(c, o, nome, x, y) {
    if (!COMPARSE) { COMPARSE = {}; for (const n in window.OSSA || {}) for (const h in OSSA[n].chi || {}) COMPARSE[h] = [n, OSSA[n].chi[h]]; }
    const C = COMPARSE[nome]; if (!C || typeof Scheletro === 'undefined') return false; const [n, viste] = C, v = viste[o.fr]; if (!v || !Scheletro.pronto(n)) return false;
    const q = HD[nome].c[viste.fermo[v]]; if (!q) return false; const z = q[7] / OSSA[n].alto, X = x + q[4] + q[6] / 2, Y = y + q[5] + q[7]; let W = o._viva;
    if (!W || W.n !== n || W.stanza !== m.nome || Math.hypot(X - W.x, Y - W.y) > 20 || orologio - W.t > 400) W = o._viva = { n, a: W && W.n === n ? W.a : new Scheletro.Attore(n), stanza: m.nome, x: X, y: Y, v, prima: null, cambio: 9, t: orologio, luce: null };
    const s = (orologio - W.t) / 1000, d = Math.hypot(X - W.x, Y - W.y), f = m.modale; W.t = orologio; W.x = X; W.y = Y; if (v !== W.v && W.cambio > .085) { W.prima = W.v; W.v = v; W.cambio = 0; } W.cambio += s;
    W.a.muovi(s, d / z, { parla: f && f.tipo === 'dialogo' && f.zona && (f.zona === o || f.zona.n === o.n) && f.fase === 'domanda', sguardo: 0 }); W.luce = accosta(W.luce, X, Y, z);
    macchia(c, X + 1.5 * z, Y - .2 * z, 18 * z, 3.8 * z, .5); if (/x/.test(v) && OSSA[n].parti.gamba) W.a.ossa().gambe.forEach(g => { const su = Math.max(0, g.py - OSSA[n].misure.caviglia); macchia(c, X + (v === 'sx' ? -1 : 1) * (g.px + 2) * z, Y - .6 * z, (7.5 + su * .4) * z, 1.9 * z, .75 * Math.max(.12, 1 - su / 5)); });
    // la posizione cambia a ogni fotogramma, la posa dei comprimari uno si' e uno no: in una strada piena il lavoro si dimezza
    const w = Math.ceil(92 * z * k), h = Math.ceil(84 * z * k); if (!W.c) { W.c = document.createElement('canvas'); W.pari = COMPARSE.n = (COMPARSE.n || 0) + 1; } const nuova = W.c.width !== w || W.c.height !== h;
    if (nuova || ++W.pari % 2 === 0 || W.cambio < .1) { if (nuova) { W.c.width = w; W.c.height = h; } const e = W.c.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, w, h); mostra(e, W.a, w / 2 / k, (h - 5 * z * k) / k, z, W.v, W.prima, W.cambio, W.luce); }
    c.imageSmoothingEnabled = true; c.drawImage(W.c, X * k - w / 2, Y * k - (h - 5 * z * k)); return true;
  }
  function ombraVita(c) {                                  // un'ombra larga e morbida sotto il corpo e una piu' scura dove ogni scarpa tocca terra
    const p = m.pg, [, z] = CORPO[p.img], q = HD[p.img].c[HD.cammina[p.img].fermi[0]], X = vita.x + p.w / 2, Y = vita.y + q[5] + q[7] - .6 * z, d = vita.v === 'sx' ? -1 : 1, O = vita.a.ossa(), lato = /x/.test(vita.v); macchia(c, X + 1.5 * z, Y + .4 * z, 18 * z, 3.8 * z, .5);
    O.gambe.forEach((g, i) => { const su = lato ? Math.max(0, g.py - 3.6) : 0; macchia(c, X + (lato ? d * (g.px + 2) : (i ? 1 : -1) * 3.4) * z, Y - (i && lato ? .5 : 0), (7.5 + su * .4) * z, 1.9 * z, .75 * Math.max(.12, 1 - su / 5)); });
  }
  function macchia(g, x, y, w, h, a) { g.save(); g.translate(x * k, y * k); g.scale(w * k, h * k); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(12,8,20,' + a + ')'); r.addColorStop(.5, 'rgba(12,8,20,' + a * .55 + ')'); r.addColorStop(1, 'rgba(12,8,20,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }

  // ---------- disegno
  const nomeMaschera = (H, S, stanza) => { const q = H.maschere; return q && (q[stanza] || q[S.mask] || q[S.bg]) || H.maschera; };       // stesso sfondo, maschere diverse (parchi, piazza con l'auto)
  function livello(z) { const M = maschera(); if (!M) return 3; if (m.mascheraTagliata && z < 500) return 0; for (let i = 0; i < 3; i++) if (M.soglie[i + 1] > z) return i; return 3; }
  function maschera() { const S = m.stanza; return D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[S.disk + '/' + S.bg]; }
  function ombra(cx, cy, w, g) { g.save(); g.translate(cx * k, cy * k); g.scale(1, .22); const r = g.createRadialGradient(0, 0, 0, 0, 0, w * k); r.addColorStop(0, 'rgba(12,8,20,.55)'); r.addColorStop(1, 'rgba(12,8,20,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, w * k, 0, 7); g.fill(); g.restore(); }

  function sotto(nome, fr, x, y, c) { const q = HD.ombre.includes(nome) && HD[nome].c[fr]; if (q) ombra(x + q[4] + q[6] / 2, y + q[5] + q[7] - 1, q[6] * .62, c || g); }
  function figura(o, chiave, nome, t, H) {              // H = stanza ridisegnata; Q = figura ridisegnata, anche in una stanza del 1992
    nome = nomeHD(o, chiave, nome); const Q = H || (imp.hd && !!HD[nome]);
    const io = o.yourself && vita.chi === o.img && Q; const [x, y] = io ? [vita.x, vita.y] : Q ? posto(o, t) : [o.x, o.y], w = o.w, h = o.h; if (x > 330 || x + w < -10) return;
    const liv = o.f.NOMASKED ? 3 : livello(o.y + h), M = maschera(), copre = liv < 3 && M && M.livelli[liv], c = copre ? ga : g, fr = Q ? fotogrammaHD(o, nome) : o.fr;
    if (copre) { ga.globalCompositeOperation = 'source-over'; ga.clearRect((x - 16) * k, (y - 16) * k, (w + 32) * k, (h + 32) * k); }
    const sua = !io && H && window.OSSA && Object.values(OSSA).some(q => q.chi && q.chi[nome] && q.chi[nome][o.fr]);
    if (io) ombraVita(c); else if (sua) ; else if (Q && o.f.CHARACTER && HD[nome]) ombra(x + w / 2, y + h - 1, 11, c); else if (H) sotto(nome, fr, x, y, c);      // sullo stesso strato della figura: cio' che copre lei copre anche l'ombra
    const gente = !io && H && HD[nome] && (o.f.CHARACTER || HD.passo[nome] || HD.ombre.includes(nome));
    if (io) scheletro(c, H); else if (gente && comparsa(c, o, nome, x, y)) ; else if (gente) persona(c, o, nome, fr, x, y); else if (!(Q && hdCella(c, nome, fr, x, y, k))) pixel(c, chiave, o.fr, Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k));
    if (copre) {
      const i = img(H ? 'hd/' + nomeMaschera(H, m.stanza, m.nome) + liv + '.webp' : 'orig/' + M.img + '_' + liv + '.png');
      const X = Math.max(0, x - 16), Y = Math.max(0, y - 16), W = Math.min(320, x + w + 16) - X, A = Math.min(200, y + h + 16) - Y; if (W <= 0 || A <= 0) return;
      if (pronta(i)) { ga.globalCompositeOperation = 'destination-out'; ga.drawImage(velata(i, H), X * k, Y * k, W * k, A * k, X * k, Y * k, W * k, A * k); }
      g.drawImage(appoggio, X * k, Y * k, W * k, A * k, X * k, Y * k, W * k, A * k);
    }
  }
  /* gli altri personaggi: respirano appena, tengono i piedi fermi e prendono la luce della stanza */
  let intinta = null;
  function persona(c, o, nome, fr, x, y) {
    const q = HD[nome].c[fr]; if (!q) return; const X = x + q[4] + q[6] / 2, Y = y + q[5] + q[7], n = o._seme || (o._seme = 1 + Math.random() * 9), t = performance.now() / 1000 + n * 7, f = (o._mov || 0) > .3 || HD[nome].fermo ? 0 : 1, di = m.modale && m.modale.tipo === 'dialogo' && m.modale.zona && (m.modale.zona === o || m.modale.zona.n === o.n) && m.modale.fase === 'domanda' ? 1 : 0;
    const L = luceFigura(X, Y - 40, Y - 2), P = 6, W = Math.ceil((q[6] + 2 * P) * k), A = Math.ceil((q[7] + 2 * P) * k), i = intinta || (intinta = document.createElement('canvas')); if (i.width < W) i.width = W; if (i.height < A) i.height = A;
    const e = i.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, i.width, i.height);
    if (!hdCella(e, nome, fr, P - q[4], P - q[5], k)) return hdCella(c, nome, fr, x, y, k);
    if (L) { const s = e.createLinearGradient(0, P * k, 0, A - P * k), v = l => 'rgb(' + l.map(z => Math.min(255, z * 255) | 0) + ')'; s.addColorStop(0, v(L.a)); s.addColorStop(.6, v(L.a)); s.addColorStop(.93, v(L.b)); s.addColorStop(1, v(L.b.map(z => z * .8))); e.globalCompositeOperation = 'multiply'; e.fillStyle = s; e.fillRect(0, 0, W, A); e.globalCompositeOperation = 'destination-in'; hdCella(e, nome, fr, P - q[4], P - q[5], k); e.globalCompositeOperation = 'source-over'; }
    c.save(); c.imageSmoothingEnabled = true; c.translate(X * k, Y * k); c.transform(1, 0, f * (Math.sin(t * .7) * .006 + Math.sin(t * .31) * .005) + di * Math.sin(t * 3.1) * .012, 1 + f * Math.sin(t * 1.8) * .0045 + di * Math.sin(t * 6.3) * .006, 0, 0); c.drawImage(i, 0, 0, W, A, -(q[6] / 2 + P) * k, -(q[7] + P) * k, W, A); c.restore();
  }
  let fondoFatto = null;
  let scaldate = '';                                     // prepara i passi in anticipo, pochi per volta, cosi' il primo passo non scatta
  function scalda() {
    if (!imp.hd || !m || !m.stanza) return;
    const n = [m.pg.img, ...m.animazioni().map(a => nomeHD(a, a.chiave, a.img))].filter((x, i, l) => HD[x] && l.indexOf(x) === i), f = n.join() + k; if (f === scaldate) return;
    let fatti = 0; for (const x of n) for (let c = 0; c < HD[x].c.length; c++) { if (ridotte.has(x + c + '|' + k)) continue; ga.clearRect(0, 0, 4, 4); if (!hdCella(ga, x, c, -99, -99, k)) return; if (++fatti > 2) return; }
    scaldate = f;
  }
  // ---------- la stanza si mostra solo quando le sue immagini sono pronte: fino ad allora resta ferma la scena di prima
  const decodificate = new Set(); let mostrata = '', attesaDa = 0, chieste = '', lista = [];
  function servono(S, scena) {                          // scena: sfondo, maschere e figure; altrimenti ritratti e schede da vicino
    const H = imp.hd && HD.stanze[S.disk + '/' + S.bg], l = new Set(), metti = (c, n, zona) => { const q = S.disk + '/' + S.bg + '/' + zona, h = imp.hd && (HD[q] || HD[c] || HD[n]); if (h && h.f) l.add('hd/' + h.f); else if (c && D.immagini[c]) l.add('orig/' + D.immagini[c][0]); };
    const trova = n => D.immagini[S.disk + '/' + n] ? S.disk + '/' + n : m.trova(n);
    if (scena) {
      const M = D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[S.disk + '/' + S.bg], b = trova(S.bg + '.bkgnd');
      if (H) l.add('hd/' + H.bg); else if (b) l.add('orig/' + D.immagini[b][0]);
      for (let i = 0; i < 3; i++) if (M && M.livelli[i]) l.add(H ? 'hd/' + nomeMaschera(H, S, S === m.stanza ? m.nome : '') + i + '.webp' : 'orig/' + M.img + '_' + i + '.png');
    }
    const C = HD.cicli && HD.cicli[S.disk + '/' + S.bg]; if (scena && !H && C) l.add('hd/' + C.f);
    if (!scena) for (const z of S.z) for (const d of [z.loc, ...(z.c || []).map(q => q.c === 'LOCATION' && q.a[0])]) if (d && /\.slide\./i.test(d)) metti(trova(d.toLowerCase().split('.')[0]), '', '');
    for (const z of S.z) { const vicino = z.k !== 'A' && (z.t === 'EXAMINE' || z.t === 'SPEAK'); if (!z.img && scena) metti(null, '', z.n); if (z.img && z.img !== 'yourself' && vicino !== !!scena) metti(trova(z.img), z.img, z.n); if (!scena) for (const n of [z.tf, z.t === 'SPEAK' && z.img + '.talk']) if (n && trova(n)) metti(trova(n), n, ''); }
    return l;
  }
  function carica(p) {                                  // vero quando l'immagine si puo' disegnare senza attese (o manca del tutto)
    if (decodificate.has(p)) return true; const i = img(p); if (!i._chiesta) { i._chiesta = true; const f = () => decodificate.add(p), poi = () => setTimeout(f, 300); if (pronta(i)) poi(); else i.addEventListener('load', poi, { once: true });   // a finestra nascosta decode() resta in sospeso: basta che sia arrivata
      const prova = n => i.decode().then(f, () => { if (pronta(i) || n > 2) f(); else setTimeout(() => { i.src = i.src; prova(n + 1); }, 150 * n); }); prova(1); } return false;
  }
  function stanzaPronta(ora) {
    const c = m.nome + '|' + imp.hd + '|' + m.pg.img; if (c === mostrata) return true;
    if (c !== chieste) { chieste = c; attesaDa = ora; lista = [...servono(m.stanza, true)]; const h = imp.hd && HD[m.pg.img], o = D.immagini[m.pg.chiave || 'disk0/' + m.pg.img]; if (h) lista.push('hd/' + h.f); else if (o) lista.push('orig/' + o[0]); }
    const manca = lista.filter(p => !carica(p)).length; if (manca && ora - attesaDa < 6000) { palco.classList.add('carica'); return false; }
    const altra = !mostrata.startsWith(m.nome + '|'); mostrata = c; palco.classList.remove('carica'); if (altra && !(m.pausa && m.pausa.tipo === 'dissolve')) { palco.classList.remove('entra'); void palco.offsetWidth; palco.classList.add('entra'); }
    const S = m.stanza; setTimeout(() => {              // con calma: ritratti e schede di qui, poi le stanze vicine
      if (!m || m.stanza !== S) return; for (const p of servono(S, false)) carica(p); const v = mioVolto(); if (v) { const h = imp.hd && (HD[v] || HD[base(v)]); carica(h ? 'hd/' + h.f : 'orig/' + D.immagini[v][0]); }
      for (const z of S.z) if (z.loc) { const q = D.stanze[m.chiaveStanza(z.loc.toLowerCase().split('.')[0])]; if (q && q.bg) for (const p of servono(q, true)) carica(p); }
    }, 250);
    return true;
  }
  function disegna(t) {
    if (!m || !m.stanza) return; const H = hdStanza(), S = m.stanza, W = tela.width, A = tela.height;
    const b = m.trova(S.bg + '.bkgnd'), i = H ? img('hd/' + H.bg) : b && img('orig/' + D.immagini[b][0]);
    const nuovo = p => HD[p.img] ? p.img : HD[base(p.img)] ? base(p.img) : null, T = (m.timbri || []).filter(p => p.stanza === m.nome), si = i && pronta(i), firma = [i && i.src, si, W, A, m.foglio, T.length + '/' + (T.length ? T[T.length - 1].x + ':' + T[T.length - 1].fr : ''), m.stanza === cicloDi && cicloFase, T.every(p => pronta(img(H && nuovo(p) ? 'hd/' + HD[nuovo(p)].f : 'orig/' + D.immagini[p.img][0])))].join();
    if (firma !== fondoFatto) {                          // lo sfondo si ridisegna solo quando cambia
      fondoFatto = firma; if (si) { gf.imageSmoothingEnabled = !!H; gf.imageSmoothingQuality = 'high'; gf.drawImage(i, 0, 0, W, A); } else { gf.fillStyle = '#17121c'; gf.fillRect(0, 0, W, A); }
      if (!H) coloriVivi(); if (m.foglio !== null) foglio(H);
      for (const p of T) { if (p.maschera && /titledesk$/.test(m.nome)) continue; const q = D.immagini[p.img]; if (H && nuovo(p) && hdCella(gf, nuovo(p), p.fr, p.x, p.y, k)) continue; pixel(gf, p.img, p.fr, p.x * k, p.y * k, q[1] * k, q[2] * k); }
    }
    if (m.segni.length) matita(H, T.find(p => p.maschera), nuovo);
    g.clearRect(0, 0, W, A);
    // prima porte e contenitori, poi gli oggetti da prendere, che cosi' non restano nascosti (accendino nel cubo)
    const chiuse = m.zone.filter(z => z.t === 'DOOR' && z.f.CLOSED && !z.f.REMOVE && z.k === 'Z' && z.stanza === m.nome && z.r && z.chiave), coperto = z => z.t === 'GET' && chiuse.some(p => { const a = Math.min(z.r[2], p.r[2]) - Math.max(z.r[0], p.r[0]), b = Math.min(z.r[3], p.r[3]) - Math.max(z.r[1], p.r[1]); return a > 0 && b > 0 && a * b > .7 * (z.r[2] - z.r[0]) * (z.r[3] - z.r[1]) && m.zone.indexOf(p) > m.zone.indexOf(z); });      // dietro una tenda o porta chiusa: nell'originale la porta era disegnata dopo
    for (const tipo of ['DOOR', 'GET']) for (const z of m.zone) if (z.t === tipo && z.k === 'Z' && z.stanza === m.nome && (z.chiave || H && HD[nomeHD(z)]) && z.r && !z.f.REMOVE && (z.t === 'DOOR' || z.t === 'GET') && !coperto(z)) {
      const fr = z.t === 'DOOR' ? (z.f.CLOSED ? 0 : 1) : 0; if (z.chiave && fr >= z.quanti) continue;
      if (H) sotto(nomeHD(z, z.chiave, z.img), fr, z.r[0], z.r[1]);
      if (!(H && hdCella(g, nomeHD(z, z.chiave, z.img), fr, z.r[0], z.r[1], k))) pixel(g, z.chiave, fr, z.r[0] * k, z.r[1] * k, z.w * k, z.h * k);
    }
    const L = m.animazioni().filter(a => m.visibile(a) && a.chiave && !(H && H.nascondi && H.nascondi[a.n] && m.animazioni().some(b => b.n === H.nascondi[a.n] && m.visibile(b)))); if (m.visibile(m.pg)) L.push(m.pg);
    for (const a of L.sort((p, q) => p.z - q.z)) figura(a, a.yourself ? a.chiave || 'disk0/' + a.img : a.chiave, a.img, t, H);
    effetti(W, A);
  }
  // ---------- effetti di scena dell'originale (i dati li tiene il motore: buio, faro, foglio, segni, esito, pausa)
  /* colori che girano negli sfondi del 1992 (acqua, insegne): ogni gruppo ha le sue immagini gia' colorate, una per fase */
  let cicloDi = null, cicloFase = '', giri = [];
  function avanzaColori() {
    const S = m.stanza, C = HD.cicli && !hdStanza() && HD.cicli[S.disk + '/' + S.bg]; if (!C) { cicloDi = null; return; } if (cicloDi !== S) { cicloDi = S; giri = C.g.map(q => q.r.map(() => [0, 0])); }
    C.g.forEach((q, i) => q.r.forEach(([v, giu], j) => { const s = giri[i][j]; s[0] += v * 2; if (s[0] >= 16384) { s[0] = 0; s[1] += giu ? 1 : -1; } })); cicloFase = giri.map((q, i) => { const n = C.g[i].c.length; return ((q.reduce((a, s) => a + s[1], 0) % n) + n) % n; }).join();
  }
  function coloriVivi() {
    const S = m.stanza, C = HD.cicli && HD.cicli[S.disk + '/' + S.bg]; if (!C || cicloDi !== S) return; const i = img('hd/' + C.f); if (!pronta(i)) return;
    cicloFase.split(',').forEach((f, n) => { const q = C.g[n], N = 'ciclo|' + C.f + n + '|' + f; let r = ridotte.get(N);
      if (!r) { r = document.createElement('canvas'); r.width = 320; r.height = 200; const e = r.getContext('2d'), a = document.createElement('canvas'); a.width = 320; a.height = 200; const b = a.getContext('2d'); q.c.forEach((_, j) => { b.globalCompositeOperation = 'copy'; b.drawImage(i, (q.i + j) * 320, 0, 320, 200, 0, 0, 320, 200); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#' + q.c[(j + +f) % q.c.length]; b.fillRect(0, 0, 320, 200); e.drawImage(a, 0, 0); }); ridotte.set(N, r); }
      gf.imageSmoothingEnabled = false; gf.drawImage(r, 0, 0, tela.width, tela.height); });
  }
  function foglio(H) {                                    // foglio bianco che scivola sul tavolo: da x a x+215, y 47-199
    const x = m.foglio * k, y = 47 * k, w = 215 * k, h = 153 * k; if (H) { const q = gf.createLinearGradient(x + w, 0, x + w + 7 * k, 0); q.addColorStop(0, 'rgba(20,12,8,.5)'); q.addColorStop(1, 'rgba(20,12,8,0)'); gf.fillStyle = q; gf.fillRect(x + w, y + 3 * k, 7 * k, h); }
    if (H) { const q = gf.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, '#fffdf4'); q.addColorStop(1, '#ece4d2'); gf.fillStyle = q; } else gf.fillStyle = '#fff'; gf.fillRect(x, y, w, h);
  }
  let velo = null, scoperti = 0;                          // cio' che la matita ha gia' scoperto del disegno
  function matita(H, p, nuovo) {
    if (!p) return; if (!velo || velo.width !== tela.width || velo._m !== m || scoperti > m.segni.length) { velo = document.createElement('canvas'); velo.width = tela.width; velo.height = tela.height; velo._m = m; scoperti = 0; }
    const v = velo.getContext('2d'), tutto = scoperti === m.segni.length; v.strokeStyle = v.fillStyle = '#000'; v.lineCap = 'round'; v.lineWidth = (H ? 5 : 1.6) * k;
    for (; scoperti < m.segni.length; scoperti++) { const [r, a, b, c, d] = m.segni[scoperti]; if (r) v.fillRect(a * k, b * k, (c - a) * k, (d - b) * k); else { v.beginPath(); v.moveTo(a * k, b * k); v.lineTo(c * k, d * k); v.stroke(); } }
    if (tutto && velo._f === fondoFatto) return; velo._f = fondoFatto; const X = 64 * k, Y = 40 * k, W = 214 * k, A = 150 * k, q = D.immagini[p.img];
    ga.globalCompositeOperation = 'source-over'; ga.clearRect(X, Y, W, A); if (!(H && nuovo(p) && hdCella(ga, nuovo(p), p.fr, p.x, p.y, k))) pixel(ga, p.img, p.fr, p.x * k, p.y * k, q[1] * k, q[2] * k);
    ga.globalCompositeOperation = 'destination-in'; ga.save(); ga.beginPath(); ga.rect(X, Y, W, A); ga.clip(); ga.drawImage(velo, 0, 0); ga.restore(); ga.globalCompositeOperation = 'source-over'; gf.drawImage(appoggio, X, Y, W, A, X, Y, W, A);
  }
  let ombraBuio = null;
  function effetti(W, A) {
    const p = m.pausa;
    if (m.buio) {                                         // mezzo buio dell'Amiga: colori dimezzati, tranne nel cerchio del riflettore
      if (!ombraBuio || ombraBuio.width !== W || ombraBuio.height !== A) { ombraBuio = document.createElement('canvas'); ombraBuio.width = W; ombraBuio.height = A; }
      const e = ombraBuio.getContext('2d'); e.globalCompositeOperation = 'copy'; e.fillStyle = 'rgba(0,0,0,.5)'; e.fillRect(0, 0, W, A);
      if (m.faro) { const z = m.cerca('police'), w = z && z.w || 48, h = z && z.h || 64, [x, y] = m.faro, H = hdStanza(); e.globalCompositeOperation = 'destination-out'; if (H || !z || !z.chiave) { e.save(); e.translate((x + w / 2) * k, (y + h / 2) * k); e.scale(w / 2 * k, h / 2 * k); const q = e.createRadialGradient(0, 0, 0, 0, 0, 1.12); q.addColorStop(0, '#000'); q.addColorStop(.82, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = q; e.beginPath(); e.arc(0, 0, 1.12, 0, 7); e.fill(); e.restore(); } else pixel(e, z.chiave, 0, x * k, y * k, w * k, h * k); }
      g.drawImage(ombraBuio, 0, 0);
    }
    if (m.esito) { g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '700 ' + 11 * k + 'px "Trebuchet MS",sans-serif'; g.lineWidth = 2.4 * k; g.strokeStyle = '#17121c'; g.fillStyle = '#fff4d9'; m.esito.slice(0, 2).forEach((s, i) => { s = s.trim(); g.strokeText(s, 160 * k, (38 + 20 * i) * k, 312 * k); g.fillText(s, 160 * k, (38 + 20 * i) * k, 312 * k); }); }
    if (p && p.tipo === 'dissolve') { g.fillStyle = 'rgba(0,0,0,' + (1 - p.n / p.durata) + ')'; g.fillRect(0, 0, W, A); }
    if (p && p.tipo === 'scossa') { g.fillStyle = 'rgba(210,20,10,' + (.55 * Math.abs(Math.sin(p.n / p.durata * Math.PI * 3))) + ')'; g.globalCompositeOperation = 'multiply'; g.fillRect(0, 0, W, A); g.globalCompositeOperation = 'source-over'; }   // l'originale lampeggia a ogni fotogramma: qui tre onde lente, per non dare fastidio agli occhi
  }

  // ---------- testi: accenti e apostrofi della tastiera Amiga
  const RESTA = new Set(['po', 'mo', 'va', 'fa', 'da', 'di', 'sta', 'to', 'be', 'cos', 'ca']);
  function bello(s) {
    s = s.replace(/@@/g, '…').replace(/%s/g, m ? m.punti : 0).replace(/\s*\/\s*/g, '\n').replace(/([a-zàèéìòù])' +(?=[aeiouhàèéìòù])/gi, (t, a, p, q) => { const w = q.slice(0, p + 1).match(/[a-zàèéìòù]+$/i)[0].toLowerCase(); return /[bcdfglmnrstvz]$/.test(w) ? a + "'" : t; });
    s = s.replace(/([a-zàèéìòù]*)([aeiou])'(?![a-z])/gi, (t, a, v) => { const w = (a + v).toLowerCase(); if (RESTA.has(w)) return t; const acuto = /(ch|^n|^s|ventitr|tr)e$/.test(w); return a + ({ a: 'à', e: acuto ? 'é' : 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' })[v]; });
    s = s.replace(/([a-zàèéìòù"][!?.] +)([a-zàèéìòù])/g, (t, p, l) => p + l.toUpperCase());
    s = s.trim(); const i = s.search(/[a-zàèéìòù]/i); return i >= 0 && i < 3 ? s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1) : s;
  }
  const etichetteOgg = {}; for (const q in D.stanze) for (const z of D.stanze[q].z) if (z.ic && z.l && !etichetteOgg[z.ic]) etichetteOgg[z.ic] = z.l;
  const nomeOgg = o => { const n = window.NOMI[o] || etichetteOgg[o] || o.toLowerCase(); return n[0].toUpperCase() + n.slice(1); };

  // ---------- suoni
  const canali = {}; let ambiente = null, musica = null;
  function audio(f, vol, loop, ritmo) { const a = new Audio('audio/' + f); a.loop = !!loop; a._v = vol; a.volume = vol * imp.volume; if (ritmo) { a.preservesPitch = false; a.playbackRate = Math.min(8, Math.max(.1, ritmo)); } a.play().catch(() => {}); return a; }
  function breve(n, v) { if (imp.volume > 0) audio('nuovo_' + n + '.wav', v === undefined ? .6 : v); }
  function zitto(a) { if (a) { a.pause(); a.src = ''; } }
  function fermaSuoni(tutto) { for (const c in canali) { zitto(canali[c]); delete canali[c]; } if (tutto) { zitto(ambiente); ambiente = null; } }
  function volumi() { for (const a of [ambiente, musica, ...Object.values(canali)]) if (a) a.volume = a._v * imp.volume; }
  const NUOVI = { 'disk3/via1': 'nuovo_strada.ogg' };
  let passoFatto = 0;
  function passi() {
    const p = m.pg; if (!m.cammino || !p._mov) { passoFatto = 0; return; }
    if (vita.chi === p.img) { const n = Math.floor(vita.a.fase * 2 + .02); if (n !== passoFatto) { passoFatto = n; breve('passo' + (Math.random() * 4 | 0), .22); } return; }
    const C = imp.hd && HD.cammina && HD.cammina[p.img], q = (C ? C.lungo : 52.8) / 2, n = Math.floor((p._d + q / 2) / q); if (n !== passoFatto) { passoFatto = n; breve('passo' + (Math.random() * 4 | 0), .22); }
  }

  // ---------- collegamento con la logica
  const ui = {
    suono(n, c, loop, freq) { const s = D.suoni[n]; if (!s) return; zitto(canali[c]); canali[c] = audio(s[0], .55, loop, freq ? freq / s[1] : 0); },
    fermaSuoni, ambiente(n) { const s = D.suoni[n.replace('.snd', '')]; if (s) { zitto(ambiente); ambiente = audio(s[0], .35, true); } },
    musica(n) { zitto(musica); musica = D.musiche[n] ? audio(D.musiche[n], .5, true) : null; }, fermaMusica() { zitto(musica); musica = null; },
    cambioStanza() { const S = m && m.stanza, n = S && imp.hd && NUOVI[S.disk + '/' + S.bg]; if (n) { zitto(ambiente); ambiente = audio(n, .5, true); } chiudiScelte(); lascia(); svelto = false; salvaDopo = 3; },
    oggetto(o, preso) { if (preso) { nuovo = o; breve(/\dY$/.test(o) ? 'moneta' : /SPORT|DIVA|KINZA|SUBU|TOZAIKU|AUTOGRAFO|PRISON|TIOKO/.test(o) ? 'carta' : 'preso'); } else if (/\dY$/.test(o)) breve('moneta', .4); if (mano === o && m && !m.ha(o)) lascia(); borsaDaRifare = true; },
    speciale(n) { console.info('effetto originale non ancora rifatto:', n); },
    finita(c) { const l = new Set(leggi('ns_finiti') || []); l.add(c); scrivi('ns_finiti', [...l]); },
    fine(c) { ferma(); apriMenu(c === 'intro' ? 'Ora scegli con chi giocare.' : c ? 'Hai concluso la storia di ' + CHI[c][0] + '!' : 'Fine. Grazie per aver giocato!'); }
  };
  let nuovo = null, borsaDaRifare = true, salvaDopo = 0;

  // ---------- borsa
  function icona(c, o, lato) {
    c.width = c.height = lato; const q = c.getContext('2d'), A = Object.keys(HD).find(q => /^icone/.test(q) && HD[q].nomi.includes(o)), n = A ? HD[A].nomi.indexOf(o) : -1, dis = () => {
      q.clearRect(0, 0, lato, lato); if (imp.hd && n >= 0 && hdCella(q, A, n, 0, 0, lato / 24)) return;
      const car = m.car + (m.car === 'donna' && m.travestita ? 'tras' : ''), d = D.immagini['disk0/' + car + '.objs'], f = 5 + D.oggetti[m.car].indexOf(o), i = img('orig/' + d[0]); if (f < 5 || !pronta(i)) return;
      q.imageSmoothingEnabled = false; q.drawImage(i, (f % d[4]) * d[1], Math.floor(f / d[4]) * d[2], 24, 24, 0, 0, lato, lato);
    }; dis(); for (const p of [A ? 'hd/' + HD[A].f : 0, 'orig/' + (D.immagini['disk0/' + m.car + '.objs'] || [])[0]]) { if (!p) continue; const i = img(p); if (!pronta(i)) i.addEventListener('load', dis, { once: true }); }
  }
  function rifaiBorsa() {
    borsaDaRifare = false; const e = $('oggetti'); e.textContent = '';
    for (const o of m.inv) {
      const b = document.createElement('button'); b.className = 'ogg' + (o === mano ? ' scelto' : '') + (o === nuovo ? ' nuovo' : ''); b.dataset.o = o; b.setAttribute('aria-label', nomeOgg(o)); const c = document.createElement('canvas'); b.append(c); icona(c, o, 112);
      b.onpointerdown = v => { if (v.button === 2) return; v.preventDefault(); if (mano && mano !== o) { unisci(mano, o); return; } trascino = { o, x: v.clientX, y: v.clientY, mosso: false, gia: mano === o }; b.setPointerCapture && b.releasePointerCapture && 0; };
      b.oncontextmenu = v => { v.preventDefault(); lascia(); if (!m.esaminaOggetto(o)) avviso(nomeOgg(o)); };
      b.onclick = v => { if (v.detail === 0) mano === o ? lascia() : mano ? unisci(mano, o) : prendiInMano(o); };
      b.onmouseenter = b.onfocus = () => { $('nomeogg').textContent = mano ? '' : nomeOgg(o); }; b.onmouseleave = b.onblur = () => { $('nomeogg').textContent = ''; };
      e.append(b);
    } nuovo = null;
  }
  function prendiInMano(o) { mano = o; const e = $('mano'); e.textContent = ''; const c = document.createElement('canvas'); e.append(c); icona(c, o, 128); e.style.display = 'block'; if (punta) sposta(punta.cx, punta.cy); palco.classList.add('preso'); document.querySelectorAll('.ogg').forEach(b => b.classList.toggle('scelto', b.dataset.o === o)); $('nomeogg').textContent = ''; breve('tocco', .4); }
  function lascia() { mano = null; $('usacon').style.display = 'none'; $('mano').style.display = 'none'; palco.classList.remove('preso'); document.querySelectorAll('.ogg.scelto').forEach(b => b.classList.remove('scelto')); $('nomeogg').textContent = ''; }
  function sposta(x, y) { const e = $('mano'); e.style.left = x + 'px'; e.style.top = y + 'px'; }
  function nonVa(o) { breve('niente'); aVuoto++; const b = document.querySelector('.ogg[data-o="' + CSS.escape(o) + '"]'); if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } avviso('Non succede niente.'); }
  function unisci(a, b) { if (!m.pronto()) return; if (!m.unisci(a, b)) nonVa(a); lascia(); }
  function usaQui(o, x, y) { if (!m.pronto()) return; if (!m.usa(o, x, y)) nonVa(o); lascia(); }
  let tAvviso; function avviso(t) { const e = $('avviso'); e.textContent = t; e.classList.add('si'); clearTimeout(tAvviso); tAvviso = setTimeout(() => e.classList.remove('si'), 1500); }

  // ---------- clic sulla scena
  const VERBI = { SCALE: 'Usa', SPEAK: 'Parla', GET: 'Prendi', DOOR: 'Vai', COMMAND: '', EXAMINE: 'Esamina' };
  const verbo = a => a.t === 'GET' && /^sarc\d$/.test(a.z.n) ? 'Sposta' : a.t === 'DOOR' && a.z.f.CLOSED && !a.z.f.LOCKED ? 'Apri' : VERBI[a.t];
  function inScena(v) { const r = tela.getBoundingClientRect(); return [(v.clientX - r.left) / r.width * 320, (v.clientY - r.top) / r.height * 200]; }
  const dentro = (x, y) => x >= 0 && x < 320 && y >= 0 && y < 200;
  function chiudiScelte() { document.querySelectorAll('.scelte').forEach(e => e.remove()); }
  function agisci(a, x, y) { chiudiScelte(); if (a.t === 'SCALE') { m.vai(a.meta[0], a.meta[1]); return; } if (m.fai(a.z, x, y)) breve('tocco', .25); }
  function clic(x, y, destro, doppio) {
    if (document.querySelector('.scelte')) { chiudiScelte(); return; }
    if (m.saltabile()) { m.salta(); return; }
    if (m.cammino) { if (doppio) svelto = true; return; }
    if (!m.pronto() || palco.classList.contains('carica')) return; svelto = doppio;
    if (mano) { if (destro) lascia(); else usaQui(mano, x, y); return; }
    const A = m.azioni(x, y);
    if (destro) { const e = A.find(a => a.t === 'EXAMINE'); if (e) agisci(e, x, y); else { const l = m.etichetta(null, x, y); if (l) avviso(bello(l)); } return; }
    const { prima, altre } = m.naturale(x, y);
    if (altre.length) {
      const e = document.createElement('div'); e.className = 'scelte'; for (const a of [prima, ...altre]) { const b = document.createElement('button'); b.textContent = [verbo(a) || 'Usa', a.z.l && !a.z.f.NONAME ? bello(a.z.l).toLowerCase() : ''].join(' ').trim(); b.onclick = v => { v.stopPropagation(); agisci(a, x, y); }; e.append(b); }
      e.style.left = Math.max(15, Math.min(85, x / 3.2)) + '%'; e.style.top = Math.max(10, Math.min(90, y / 2)) + '%'; palco.append(e); e.firstChild.focus(); return;
    }
    if (prima) agisci(prima, x, y); else m.vai(x, y);
  }
  /* con un oggetto in mano: "Usa accendino con termometro", sulla scena e nella borsa */
  const PROPRI = /^(Chan|Doug|Donna|Dino|Dr\.|Max|Mr\.|Bobo|Gioconda|Figaro|Hot Sushi|CD|Buddha)\b/, minimo = t => PROPRI.test(t) ? t : t[0].toLowerCase() + t.slice(1);
  function aggiornaUsa() {
    const e = $('usacon'); if (!mano || !punta || !gioca || !m || m.modale || aiutoAperto()) { e.style.display = 'none'; return; }
    const s = document.elementFromPoint(punta.cx, punta.cy), b = s && s.closest && s.closest('.ogg'); let t = null;
    if (b) { if (b.dataset.o !== mano) t = nomeOgg(b.dataset.o); } else if (s === tela && dentro(punta.x, punta.y) && !m.bloccato) t = AIUTI.bersaglio(m, mano, punta.x, punta.y);
    const testo = mano + '|' + t; if (e._t !== testo) { e._t = testo; e.textContent = ''; e.append('Usa '); el('b', '', e).textContent = minimo(nomeOgg(mano)); e.append(' con '); if (t) el('b', '', e).textContent = minimo(bello(t)); else e.append('…'); e.classList.toggle('pronto', !!t); }
    e.style.display = 'block'; const w = e.offsetWidth / 2 + 6; e.style.left = Math.max(w, Math.min(innerWidth - w, punta.cx)) + 'px'; e.style.top = Math.max(e.offsetHeight + 4, punta.cy - 36) + 'px';
  }
  // ---------- aiuti graduali (i testi e i passi sono in aiuti.js)
  let aVuoto = 0, passoVisto = null, secondi = 0; const aiutoAperto = () => document.getElementById('aiuto');
  function chiudiAiuto() { const e = aiutoAperto(); if (e) e.remove(); }
  function apriAiuto() {
    if (!m || !gioca) return; chiudiAiuto(); lascia(); chiudiScelte(); $('b_aiuto').classList.remove('chiama'); aVuoto = 0; secondi = 0;
    const p = m.strada ? null : AIUTI.passo(m), visti = leggi('ns_aiuti') || {}, v = el('div', '', palco); v.id = 'aiuto'; v.onclick = q => { if (q.target === v) chiudiAiuto(); };
    const f = el('div', 'foglio', v), rifai = () => {
      f.textContent = ''; el('h3', '', f).textContent = 'Aiuto'; const n = p ? Math.min(p.testi.length, visti[p.id] || 1) : 0; if (p && visti[p.id] !== n) { visti[p.id] = n; scrivi('ns_aiuti', visti); }
      if (p) for (const t of p.testi.slice(0, n)) el('p', '', f).textContent = t; else el('p', '', f).textContent = m.strada ? 'Questa è solo una prova della strada: gli aiuti ci sono nelle storie complete.' : 'Qui non c\'è niente da risolvere: goditi la scena.';
      const r = el('div', 'bottoni', f), ok = el('button', n && n < p.testi.length ? '' : 'si', r); ok.textContent = 'Ho capito'; ok.onclick = chiudiAiuto;
      if (n && n < p.testi.length) { const b = el('button', 'si', null); r.prepend(b); b.textContent = n === p.testi.length - 1 ? 'Un ultimo indizio' : 'Dimmi di più'; b.onclick = () => { breve('tocco', .4); visti[p.id] = n + 1; scrivi('ns_aiuti', visti); rifai(); }; b.focus({ focusVisible: false }); } else ok.focus({ focusVisible: false });
    }; rifai(); breve('tocco', .4);
  }
  $('b_aiuto').onclick = () => aiutoAperto() ? chiudiAiuto() : apriAiuto();
  setInterval(() => {                                      // fermi da un po' sullo stesso passo, o tanti tentativi a vuoto: il pulsante si fa notare, senza svelare niente
    if (!m || !gioca || document.hidden || aiutoAperto() || m.strada) return; const p = AIUTI.passo(m), id = p && p.id; if (id !== passoVisto) { passoVisto = id; secondi = 0; aVuoto = 0; $('b_aiuto').classList.remove('chiama'); return; }
    if (id && (++secondi === 240 || aVuoto >= 4) && !$('b_aiuto').classList.contains('chiama')) { aVuoto = 0; $('b_aiuto').classList.add('chiama'); avviso('Bloccato? Premi Aiuto.'); }
  }, 1000);
  function aggiornaEtichetta() {
    aggiornaUsa();
    const e = $('etichetta'); let l = null, v = '', c = false;
    if (punta && dentro(punta.x, punta.y) && punta.sopra && m && gioca && !m.modale && !m.bloccato && !document.querySelector('.scelte')) {
      const { x, y } = punta;
      if (!mano) { const i = m.indica(x, y); if (i) { l = i.l; if (i.a) { v = verbo(i.a); c = true; } } }
    }
    palco.classList.toggle('mano', c); if (!l) { e.style.display = 'none'; return; }
    e.textContent = ''; if (v) { const b = document.createElement('b'); b.textContent = v; e.append(b); } const t = bello(l); e.append(v && !/^(Chan|Doug|Donna|Dino|Hot Sushi)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t); e.style.display = 'block';
    const w = e.offsetWidth / 2 + 4, W = palco.clientWidth; e.style.left = Math.max(w, Math.min(W - w, punta.x / 320 * W)) + 'px'; e.style.top = Math.max(e.offsetHeight * 1.7, punta.y / 200 * palco.clientHeight) + 'px';
  }

  tela.addEventListener('pointerdown', v => { const [x, y] = inScena(v); if (v.button === 0 || v.button === 2) clic(x, y, v.button === 2, v.detail > 1); });
  let primo = 0; tela.addEventListener('dblclick', () => { svelto = true; });
  document.addEventListener('contextmenu', v => { if (gioca) v.preventDefault(); });
  document.addEventListener('pointermove', v => {
    const [x, y] = inScena(v); punta = { x, y, cx: v.clientX, cy: v.clientY, sopra: v.target === tela || !!trascino };
    if (trascino && !trascino.mosso && Math.hypot(v.clientX - trascino.x, v.clientY - trascino.y) > 7) { trascino.mosso = true; prendiInMano(trascino.o); }
    if (mano) sposta(v.clientX, v.clientY);
  });
  document.addEventListener('pointerup', v => {
    const t = trascino; trascino = null; if (!t || !gioca) return;
    if (!t.mosso) { t.gia ? lascia() : prendiInMano(t.o); sposta(v.clientX, v.clientY); return; }
    const s = document.elementFromPoint(v.clientX, v.clientY), b = s && s.closest && s.closest('.ogg');
    if (b && b.dataset.o !== t.o) unisci(t.o, b.dataset.o); else if (s === tela) { const [x, y] = inScena(v); usaQui(t.o, x, y); } else lascia();
  });
  document.addEventListener('keydown', v => {
    if (finestra()) { if (v.key === 'Escape') { v.preventDefault(); chiudiFinestra(); } return; }
    if (!gioca) { if (v.key === 'Escape' && m) riprendi(); return; }
    if (aiutoAperto()) { if (v.key === 'Escape' || /^h$/i.test(v.key)) { v.preventDefault(); chiudiAiuto(); } return; }
    if (/^h$/i.test(v.key)) { v.preventDefault(); apriAiuto(); return; }
    if (v.key === 'Escape') { if (mano) lascia(); else if (document.querySelector('.scelte')) chiudiScelte(); else chiediMenu(); }
    else if ((v.key === ' ' || v.key === 'Enter') && m.saltabile()) { v.preventDefault(); m.salta(); }
    else if (v.key === ' ' && !(m.modale && m.modale.fase === 'risposte')) { v.preventDefault(); if (m.modale) avanza(); }
    else if (v.key === 'Enter' && m.modale && m.modale.fase !== 'risposte') { v.preventDefault(); avanza(); }
    else if (/^[1-5]$/.test(v.key) && m.modale && m.modale.fase === 'risposte') { m.scegli(+v.key - 1); breve('tocco', .4); }
    else if (v.key === 'F1') { v.preventDefault(); cambiaGrafica(); }
  });
  $('b_salva').onclick = () => conSalvataggio(s => apriSalva(s)); $('b_carica').onclick = () => apriCarica(); $('b_menu').onclick = () => chiediMenu();

  // ---------- riquadri: dialoghi, esame, commento, cartelli
  function ritratto(e, chiave, umore) {
    const c = document.createElement('canvas'); c.width = c.height = 420; e.append(c); const q = c.getContext('2d'), n = chiave && (HD[chiave] ? chiave : base(chiave)), f = umore & 15, dis = () => {
      q.clearRect(0, 0, 420, 420); const H = imp.hd && HD[n], fr = H ? Math.min(f, H.c.length - 1) : f;
      if (H && hdCella(q, n, fr, 0, 0, 420 / 96)) return; const d = D.immagini[chiave]; if (d && !H) { e.style.border = '0'; e.style.boxShadow = 'none'; e.style.background = 'none'; e.style.borderRadius = '0'; pixel(q, chiave, f, 0, 0, 420, 420 * d[2] / d[1]); }
    }; dis(); for (const p of [HD[n] && 'hd/' + HD[n].f, D.immagini[chiave] && 'orig/' + D.immagini[chiave][0]]) if (p) { const i = img(p); if (!pronta(i)) i.addEventListener('load', dis, { once: true }); }
  }
  const mioVolto = () => m.trova(m.car + (m.car === 'donna' && m.travestita ? 'tras' : '') + '.talk', 'disk0');
  function voltoZona(z) { const n = z.tf || z.img; return !n || n === 'yourself' ? null : m.trova(n) || m.trova(n + '.talk'); }
  function avanza() { const f = m.modale; if (!f || palco.classList.contains('carica')) return; breve('tocco', .3); m.avanti(); }
  const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  function vistaModale() {
    const f = m && m.modale; if (f && f.tipo === 'dialogo' && f.fase === 'domanda' && f.q.r.length && f.q.r[0].t !== 'NULL' && f.q.r.slice(0, 5).some(a => m.vale(a.i))) { f.insieme = f.q; m.mostraRisposte(); }   // domanda e risposte insieme: un clic in meno
    const chi = f && (f.tipo === 'dialogo' ? f.q.n + '|' + f.fase + '|' + f.q.t : f.tipo + (f.img || '')); if (f === modaleVista && chi === modaleFase) return; modaleVista = f; modaleFase = chi;
    const F = $('fumetti'); F.textContent = ''; if (!f) return; lascia(); chiudiScelte();
    const v = el('div', 'velo', F);
    if (f.tipo === 'dialogo') {
      const lui = voltoZona(f.zona), t = f.fase === 'domanda' || f.insieme === f.q ? f.q.t : null, rispondo = f.fase === 'risposte';
      if (lui) ritratto(el('div', 'volto lui', v), lui, f.q.m); else if (t) ritratto(el('div', 'volto lui', v), mioVolto(), f.q.m);
      if (t) { const n = el('div', 'nuvola lui', v); n.textContent = bello(t); n.style.whiteSpace = 'pre-line'; }
      if (rispondo) {
        const l = el('div', 'volto lei', v), n = el('div', 'nuvola lei', v); ritratto(l, mioVolto(), f.risposte[0].m);
        f.risposte.forEach((a, i) => { const b = el('button', '', n); if (f.risposte.length > 1) el('i', '', b).textContent = i + 1; el('span', '', b).textContent = bello(a.t); b.onclick = q => { q.stopPropagation(); breve('tocco', .4); m.scegli(i); }; b.onmouseenter = b.onfocus = () => { if (l._m !== a.m) { l._m = a.m; l.textContent = ''; ritratto(l, mioVolto(), a.m); } }; });
        if (f.risposte.length === 1) v.onclick = () => { breve('tocco', .4); m.scegli(0); }; else v.style.cursor = 'default';      // una sola risposta: vale un clic ovunque
        n.firstChild.focus({ focusVisible: false });
      } else v.onclick = avanza;
    } else if (f.tipo === 'titoli') {
      const s = el('div', '', v); s.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:.5em;text-align:center;font:700 calc(var(--k)*13px)/1.25 Impact,"Trebuchet MS",sans-serif;letter-spacing:.03em;color:#fff4d9;text-shadow:0 .08em 0 #17121c,0 0 .4em #17121c,0 0 .15em #17121c'; if (!f.tempo) v.classList.add('scuro');
      let n = -1; const altra = () => { if (m.modale !== f || !s.isConnected) return; if (++n >= f.pagine.length) return; s.textContent = ''; for (const r of f.pagine[n]) if (r) el('div', '', s).textContent = r; if (f.tempo) setTimeout(altra, f.tempo); }; altra(); v.onclick = avanza;
    } else if (f.tipo === 'slide') {
      const s = el('div', 'slide', v), c = el('canvas', '', s); c.width = 1280; c.height = 800; const q = c.getContext('2d'), dis = () => pixel(q, f.img, 0, 0, 0, 1280, 800); dis(); if (f.img) img('orig/' + D.immagini[f.img][0]).addEventListener('load', dis, { once: true });
      if (f.testo) el('p', '', s).textContent = [].concat(f.testo).join(' ').replace(/\\n/g, ' '); v.onclick = avanza;
    } else {
      if (f.tipo === 'commento') v.classList.add('scuro'); const s = el('div', 'scheda', v), d = f.img && D.immagini[f.img];
      if (d) { const c = el('canvas', '', s); c.width = d[1] * 6; c.height = d[2] * 6; const q = c.getContext('2d'), dis = () => { q.clearRect(0, 0, c.width, c.height); if (!(imp.hd && hdCella(q, f.img, 0, 0, 0, 6))) pixel(q, f.img, 0, 0, 0, c.width, c.height); }; dis(); for (const p of [HD[f.img] && 'hd/' + HD[f.img].f, 'orig/' + d[0]]) if (p) img(p).addEventListener('load', dis, { once: true }); }
      const t = f.testo.map(r => r.trim()).join(' '); el('span', '', s).textContent = t ? bello(t) : bello(f.zona && f.zona.l || ''); v.onclick = avanza;
    }
  }

  // ---------- salvataggi: uno automatico per personaggio e quattro posti a scelta. Ognuno: { s: partita, quando, dove }
  const LUOGHI = { ufficio: 'Ufficio del direttore', museo: 'Museo', caveau: 'Caveau del museo', estmuseo: 'Davanti al museo', endtgz: 'Davanti al museo', plaza1: 'Piazza dell\'Hot Sushi', intsushi: 'Hot Sushi', hotsushi: 'Hot Sushi', via1: 'Via dell\'edicola', via2: 'Via dei Grandi Magazzini', vicolo: 'Vicolo', market: 'Grandi Magazzini', resest: 'Residenza imperiale', resint: 'Dentro la residenza', salone: 'Salone della residenza', stanzaimp: 'Stanza dell\'imperatore', metro: 'Metrò', metrolab1: 'Tunnel del metrò', metrolab2: 'Tunnel del metrò', kinza: 'Stazione di Kinza', subu: 'Stazione di Subu', tozaiku: 'Stazione di Tozaiku', plaza2: 'Piazza di Subu', plaza4: 'Piazza di Kinza', tvtower: 'Torre TV', towertop: 'Cima della torre TV', arenasumo: 'Arena del sumo', sento: 'Bagni Sento', sentoantic: 'Bagni Sento', ristoint: 'Ristorante', punks: 'Parco, i punk', pacinko: 'Sala Pacinko', pacinkoexa: 'Sala Pacinko', salonbeaute: 'Salone di bellezza', hotelest: 'Hotel', corrihotel: 'Hotel', hotel: 'Hotel', corpohall: 'Mitsushita', salatest: 'Mitsushita', labo1: 'Laboratorio', labo2: 'Laboratorio', casadough: 'Casa di Doug', estcarcere: 'Fuori dal carcere', taxint: 'Taxi', basemon: 'Ai piedi del monastero', piazzale1: 'Monastero', piazzale2: 'Giardino del monastero', guru: 'Monastero', cucina: 'Monastero', corridoio: 'Monastero', salabudda: 'Monastero', estgrotta: 'Grotta', intgrotta: 'Grotta', fornace: 'Grotta', night: 'Notte a Tioko' };
  const luogo = n => LUOGHI[n] || (/^parco/.test(n) ? 'Parco' : /^fogne/.test(n) ? 'Fogne' : /^tgz/.test(n) ? 'Tangenziale' : /^cella/.test(n) ? 'Monastero' : 'In viaggio'), POSTI_S = [1, 2, 3, 4];
  const quando = t => { if (!t) return 'prima di oggi'; const d = new Date(t), o = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === new Date().toDateString() ? 'oggi' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })) + ' alle ' + o; };
  const incarta = s => ({ s, quando: Date.now(), dove: luogo(s.stanza) }), inCorso = () => m && m.stanza && !m.finita && !m.strada && /^(dino|donna|dough|drki)$/.test(m.car) ? m : null;
  { const v = leggi('ns_partita'); if (v && v.car && !leggi('ns_auto_' + v.car)) scrivi('ns_auto_' + v.car, { s: v, quando: 0, dove: luogo(v.stanza) }); }     // la partita salvata dalle versioni precedenti
  const automatici = () => ['dino', 'donna', 'dough', 'drki'].map(c => leggi('ns_auto_' + c)).filter(x => x && x.s).sort((a, b) => b.quando - a.quando);
  let ultimoAuto = ''; function salvaDaSolo() { if (!inCorso()) return; const s = m.salva(); if (!s) return; const t = JSON.stringify([s.inv, s.globali, s.locali, s.stanza, s.sarc, Math.round(s.x / 20), s.scena && s.scena.zone.map(z => [z.f.REMOVE, z.f.CLOSED])]); if (t === ultimoAuto) return; ultimoAuto = t; scrivi('ns_auto_' + m.car, incarta(s)); }
  setInterval(() => { if (gioca && !finestra()) salvaDaSolo(); }, 4000);
  const finestra = () => document.getElementById('finestra'); function chiudiFinestra() { const e = finestra(); if (e) e.remove(); }
  /* una finestra con titolo, testo e pulsanti [scritta, funzione, principale] */
  function apriFinestra(titolo, testo, bottoni) {
    chiudiFinestra(); chiudiAiuto(); lascia(); chiudiScelte(); const v = el('div', '', document.body); v.id = 'finestra'; const f = el('div', 'foglio', v); f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', titolo); el('h3', '', f).textContent = titolo; if (testo) el('p', '', f).textContent = testo; const L = el('div', 'elenco', f), r = el('div', 'bottoni', f); let primo = null;
    for (const [t, fa, si] of bottoni) { const b = el('button', si ? 'si' : '', r); b.textContent = t; b.onclick = () => { chiudiFinestra(); if (fa) fa(); }; if (si && !primo) primo = b; } (primo || r.lastChild).focus({ focusVisible: false }); breve('tocco', .4); return L;
  }
  function conSalvataggio(f) {                             // mentre si cammina aspetta che il personaggio si fermi
    if (!m || !gioca) return; if (!inCorso()) { avviso('Questa è solo una prova: non si salva.'); return; } let n = 0;
    (function prova() { const s = m.salva(); if (s) { f(s); return; } if (m.cammino && n++ < 40) { setTimeout(prova, 150); return; } avviso('Adesso non si può salvare: lascia finire la scena.'); })();
  }
  const voce = (p, x, sopra) => { const b = el('button', 'posto', p); el('b', '', b).textContent = sopra; el('span', '', b).textContent = x ? CHI_NOME[x.s.car] + ', ' + x.dove : 'Vuoto'; el('small', '', b).textContent = x ? quando(x.quando) : ''; return b; }, CHI_NOME = { dino: 'Dino', donna: 'Donna', dough: 'Doug', drki: 'Dr. Ki' };
  function apriSalva(s, dopo) {
    const L = apriFinestra('Salva la partita', 'Scegli dove salvare.', [['Annulla']]);
    for (const n of POSTI_S) { const x = leggi('ns_posto_' + n), fatto = () => { chiudiFinestra(); scrivi('ns_posto_' + n, incarta(s)); scrivi('ns_auto_' + s.car, incarta(s)); if (leggi('ns_posto_' + n)) avviso('Partita salvata.'); else avviso('Non riesco a salvare: la memoria del browser è bloccata.'); if (dopo) dopo(); };
      voce(L, x && x.s ? x : null, 'Posto ' + n).onclick = () => x && x.s ? apriFinestra('Sovrascrivere?', 'Nel posto ' + n + ' c\'è già ' + CHI_NOME[x.s.car] + ', ' + x.dove + ', ' + quando(x.quando) + '.', [['Scegli un altro posto', () => apriSalva(s, dopo), 1], ['Sovrascrivi', fatto]]) : fatto(); }
  }
  function riparti(x) { avvia(q => q.carica(x.s)); }
  function apriCarica() {
    const A = automatici(), P = POSTI_S.map(n => [n, leggi('ns_posto_' + n)]).filter(([, x]) => x && x.s), L = apriFinestra('Carica una partita', A.length || P.length ? 'Scegli da dove riprendere.' : 'Non c\'è ancora nessuna partita salvata.', [['Annulla']]);
    const scegli = x => { if (!gioca || !inCorso()) { chiudiFinestra(); riparti(x); return; } apriFinestra('Caricare questa partita?', 'Lasci la partita di adesso e riprendi ' + CHI_NOME[x.s.car] + ', ' + x.dove + ', ' + quando(x.quando) + '.', [['Resta nel gioco', null, 1], ['Carica', () => riparti(x)]]); };
    for (const [n, x] of P) voce(L, x, 'Posto ' + n).onclick = () => scegli(x); for (const x of A) voce(L, x, 'Automatico').onclick = () => scegli(x);
  }
  function chiediMenu() {
    if (!m || !gioca) return; if (!inCorso()) { apriMenu(); return; } const s = m.salva(); if (s) scrivi('ns_auto_' + m.car, incarta(s));
    apriFinestra('Vuoi andare al menu?', s ? 'Il gioco ha appena salvato da solo questo punto: lo ritrovi con Continua. Se vuoi, tienilo anche in uno dei quattro posti.' : 'C\'è una scena in corso: se esci adesso riprendi dall\'ultimo salvataggio automatico.', [['Resta nel gioco', null, 1], ...(s ? [['Salva e vai al menu', () => apriSalva(s, () => apriMenu())]] : []), ['Vai al menu', () => apriMenu()]]);
  }

  // ---------- menu
  const CHI = { donna: ['Donna Fatale', 'Intrigante, vanitosa, senza scrupoli: un tipo sexy.'], dough: ['Dough Nuts', 'Geniale, intraprendente, opportunista: un tipo smart.'], dino: ['Dino Fagioli', 'Altruista, ingenuo, pasticcione: un tipo sucker.'] };
  function apriMenu(titolo) {
    gioca = false; chiudiAiuto(); lascia(); const M = $('menu'); M.className = 'aperto'; M.textContent = ''; const d = el('div', 'dentro', M), T = el('div', 'tre', el('div', 'logo', d)), P = el('div', 'pannello', d);
    el('h1', '', T).textContent = 'Nippon Safes Inc.'; const F = leggi('ns_finiti') || [], frase = titolo || 'Scegli un personaggio per cominciare la sua storia.';
    const r = el('div', 'riga', P), ultime = automatici(), s = ultime[0], B = (t, c, f) => { const b = el('button', c, r); b.textContent = t; b.onclick = f; return b; };
    const aperta = m && m.stanza && !m.finita && !m.strada; if (aperta) B('Riprendi', 'grosso', riprendi); else if (s) B('Continua: ' + CHI_NOME[s.s.car] + ', ' + s.dove, 'grosso', () => riparti(s));
    if (['dino', 'donna', 'dough'].every(p => F.includes(p))) B('Il gran finale', 'grosso', () => avvia(q => q.nuova('drki')));
    B('Carica una partita', 'piano', () => apriCarica()); B('Prologo', 'piano', () => avvia(q => q.nuova('prologo'))).title = 'Prologo e introduzione'; B('Come si gioca', 'piano', () => comeSiGioca());
    const bg = B('', 'piano', () => { cambiaGrafica(); tg(); }), tg = () => { bg.textContent = 'Grafica: ' + (imp.hd ? 'nuova' : '1992'); }; tg();
    const bv = B('', 'piano', () => { imp.volume = imp.volume > .6 ? .35 : imp.volume > 0 ? 0 : .7; scrivi('ns_impostazioni', imp); volumi(); tv(); }), tv = () => { bv.textContent = 'Volume: ' + (imp.volume > .6 ? 'alto' : imp.volume > 0 ? 'basso' : 'muto'); }; tv();
    B('Schermo intero', 'piano', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); });
    const dice = el('p', 'dice', P); dice.textContent = frase;
    for (const p of ['dough', 'donna', 'dino']) {                 // i tre ritratti del logo sono i pulsanti dei personaggi
      const b = el('button', 'chi ' + p, T); b.setAttribute('aria-label', CHI[p][0] + '. ' + CHI[p][1]); if (F.includes(p)) el('span', 'fatto', b).textContent = '✓ Finita';
      b.onpointerenter = b.onfocus = () => { dice.textContent = CHI[p][0] + ': ' + CHI[p][1][0].toLowerCase() + CHI[p][1].slice(1); }; b.onpointerleave = b.onblur = () => { dice.textContent = frase; };
      b.onclick = () => {
        const x = leggi('ns_auto_' + p), da = () => { scrivi('ns_aiuti', {}); avvia(q => q.nuova(p)); }; if (!x || !x.s) { da(); return; }
        apriFinestra('Hai già una partita con ' + CHI_NOME[p], x.dove + ', ' + quando(x.quando) + '. Se ricominci, il salvataggio automatico si perde; i quattro posti restano.', [['Continua', () => riparti(x), 1], ['Ricomincia da capo', da], ['Annulla']]); };
    }
    el('footer', '', P).textContent = 'VERSIONE MODIFICATA, non ufficiale. Gioco originale e contenuti © 1992 Dynabyte Software, distribuito gratuitamente; la licenza è nel file LICENZA-ORIGINALE.txt.';
  }
  function comeSiGioca() {
    const L = apriFinestra('Come si gioca', '', [['Ho capito', null, 1]]); L.className = 'comandi';
    for (const [a, b] of [['Clic', 'cammina o agisci; doppio clic per fare in fretta'], ['Clic destro', 'esamina'], ['Trascina', 'un oggetto dalla borsa sulla scena o su un altro oggetto, per usarlo'], ['H', 'un indizio'], ['F1', 'grafica nuova o del 1992'], ['Salva', 'quattro posti a tua scelta; il gioco salva anche da solo']]) { el('b', '', L).textContent = a; el('span', '', L).textContent = b; }
  }
  function riprendi() { $('menu').className = ''; gioca = true; ultimo = 0; if (ambiente && ambiente.paused) ambiente.play().catch(() => {}); }
  function ferma() { fermaSuoni(true); ui.fermaMusica(); }
  function avvia(f) { ferma(); m = new Motore(D, ui); m.finiti = new Set(leggi('ns_finiti') || []); modaleVista = undefined; f(m); borsaDaRifare = true; riprendi(); }
  function provaStrada() {
    avvia(q => { q.strada = true; q.impostaPg('donna'); for (const f of ['RISTORANTE', 'LETTOLETTERA', 'PICCHIADOPO']) q.globali.add(f); q.inv = ['50Y', '50Y', '100Y', '500Y']; q.cambiaStanza('via1'); });
  }
  function cambiaGrafica() { imp.hd = !imp.hd; scrivi('ns_impostazioni', imp); borsaDaRifare = true; modaleVista = undefined; }

  // ---------- misure della finestra
  function misura() {
    const W = innerWidth, H = innerHeight, P = Math.max(132, Math.min(210, W * .11)), Q = 92, a = Math.min((W - P) / 320, H / 200), b = Math.min(W / 320, (H - Q) / 200), lato = a >= b * .97; k = lato ? a : b;
    $('gioco').classList.toggle('sotto', !lato); const w = Math.floor(320 * k), h = Math.floor(200 * k); palco.style.width = w + 'px'; palco.style.height = h + 'px'; palco.style.setProperty('--k', k);
    const B = $('borsa'); B.style.width = (lato ? P : w) + 'px'; B.style.height = (lato ? h : Q) + 'px';
    const r = Math.min(devicePixelRatio || 1, 2560 / w); tela.width = appoggio.width = Math.round(w * r); tela.height = appoggio.height = Math.round(h * r); fondo.width = tela.width; fondo.height = tela.height; fondoFatto = null; scaldate = ''; ridotte.clear(); k = tela.width / 320;
  }
  addEventListener('resize', misura); misura();

  // ---------- ciclo
  function giro(ora) {
    requestAnimationFrame(giro); if (!m || !gioca) return; if (finestra()) { ultimo = 0; return; }
    let dt = ultimo ? Math.min(150, ora - ultimo) : 0; ultimo = ora; if (!m.cammino && !m.evento) svelto = false; if (svelto) dt *= 2.6;
    if (m.stanza && !stanzaPronta(ora)) { resto = 0; if (borsaDaRifare) rifaiBorsa(); return; }
    const tocca = () => m.evento && !m.cammino && !m.bloccato && !m.pausa && !m.modale && m.evento !== vita.fatto;      // arrivato davanti alla cosa: prima il gesto, poi l'effetto
    if (tocca()) { vita.fatto = m.evento; vita.attesa = gesto(m.evento); } if (!m.evento) vita.fatto = null;
    if (vita.attesa > 0) { vita.attesa -= dt; resto = 0; } else resto += dt;
    while (resto >= BATTITO) {
      const prima = m.stanza; if (tocca()) break; resto -= BATTITO; m.passoGioco(); if (m.stanza !== prima) { resto = 0; if (!stanzaPronta(ora)) return; } if (m.stanza) { for (const a of m.animazioni()) ricorda(a); ricorda(m.pg); passi(); }
      if (m.stanza) avanzaColori();
      if (salvaDopo && m.pronto() && !--salvaDopo) salvaDaSolo();
    }
    if (borsaDaRifare) rifaiBorsa(); vistaModale(); { const t = m.modale || vita.attesa > 0 ? 1 : Math.min(1, resto / BATTITO); animaVita(dt, t); disegna(t); } aggiornaEtichetta(); scalda();
  }
  requestAnimationFrame(giro); apriMenu();
  if (/[?&]misura/.test(location.search)) {              // prova di fluidita': il risultato finisce nel registro del server
    provaStrada(); let n = 0, a = 0, peggio = 0, t0 = 0; setTimeout(() => { t0 = a = performance.now(); m.vai(60, 180); requestAnimationFrame(function f(t) { n++; peggio = Math.max(peggio, t - a); a = t; if (t - t0 < 6000) requestAnimationFrame(f); else fetch('risultato?fps=' + (n / (t - t0) * 1000).toFixed(1) + '&peggiore_ms=' + peggio.toFixed(0) + '&tela=' + tela.width + 'x' + tela.height); }); }, 2500);
  }
  window.GIOCO = { get m() { return m; }, vita, bello, imp, provaStrada, disegna, giro, tela };
})();
