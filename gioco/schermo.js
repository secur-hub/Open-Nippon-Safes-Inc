/* Nippon Safes, versione Windows modificata - schermo, comandi, suoni. */
(function () {
  'use strict';
  const aMente = {};
  const tr = LINGUA.T;
  const D = window.DATI, HD = window.HD || { stanze: {}, passo: {} }, $ = i => document.getElementById(i);
  const tela = $('tela'), fondo = $('fondo'), gf = fondo.getContext('2d', { alpha: false }), palco = $('palco'), g = tela.getContext('2d'), appoggio = document.createElement('canvas'), ga = appoggio.getContext('2d');
  const BATTITO = 33;                                   // ms per fotogramma di gioco
  const imp = Object.assign({ hd: true, volume: .7 }, leggi('ns_impostazioni') || {});
  let k = 4, m = null, resto = 0, ultimo = 0, svelto = false, mano = null, trascino = null, punta = null, modaleVista = null, modaleFase = null, gioca = false;

  /* se la memoria del browser e' bloccata o piena, i dati restano a mente fino alla chiusura: si gioca lo stesso. scrivi dice se ha salvato davvero */
  function leggi(c) { if (c in aMente) return JSON.parse(aMente[c]); try { return JSON.parse(localStorage.getItem(c)); } catch (e) { return null; } }
  function scrivi(c, v) { const t = JSON.stringify(v); try { localStorage.setItem(c, t); delete aMente[c]; return true; } catch (e) { aMente[c] = t; return false; } }
  const finiti = () => { const l = leggi('ns_finiti'); return Array.isArray(l) ? l : []; };

  // ---------- immagini
  const cache = {};
  const app = window.NIPPON_APP, dalSito = !!app || /^https?:$/.test(location.protocol);      // app: il programma per Windows o per Mac (strumenti/windows, strumenti/mac), gli si parla con app('schermo') e app('esci')
  /* il telefono ha poca memoria: le immagini non piu' usate da otto stanze si lasciano andare. Quelle perse per la rete si richiedono da capo */
  let stanzeViste = 0; function sfoltisci(tutte) { for (const p in cache) if (cache[p]._rotta || tutte && conDito && cache[p]._uso < stanzeViste - 8) { delete cache[p]; decodificate.delete(p); } }
  addEventListener('online', () => { sfoltisci(); mostrata = ''; });
  function img(p, presto) { let i = cache[p]; if (i) i._uso = stanzeViste; if (!i) { i = cache[p] = new Image(); if (presto) i.fetchPriority = 'high'; i._uso = stanzeViste; let prove = 0; const u = p + (HD.v ? '?' + HD.v : ''); i.onerror = () => { if (prove++ < 4 && dalSito) { setTimeout(() => { i.src = u + (HD.v ? '&' : '?') + 'r=' + prove; }, 400 * prove * prove); return; } i._rotta = true; console.warn('immagine mancante', p); }; i.src = u; } return i; }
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
  /* la stessa persona e' registrata su dischi diversi (chi corre sta nel parco e per strada): il corpo vivo vale per tutte le copie con gli stessi disegni */
  const corpiArrivati = () => { if (window.OSSA && window.HD) { const noti = new Set(Object.values(OSSA).flatMap(q => Object.keys(q.chi || {}))); for (const n in OSSA) for (const h of Object.keys(OSSA[n].chi || {})) for (const g in HD) if (!noti.has(g) && HD[g] && HD[g].c && HD[h] && g.split('/').pop() === h.split('/').pop() && HD[g].c.length === HD[h].c.length) { noti.add(g); OSSA[n].chi[g] = OSSA[n].chi[h]; } } COMPARSE = null; }; addEventListener('ossa', () => corpiArrivati());      // hd/ossa.js arriva dopo il menu (index.html)
  function hdCella(c, nome, fr, x, y, s) {                // fotogramma nuovo, x,y in unita' originali
    const a = HD[nome], q = a && a.c[fr]; if (q === 0) return true; if (!q) return false;   // 0 = casella vuota di proposito
    const i = img('hd/' + a.f); if (!pronta(i)) return false;
    const n = nome + fr + '|' + s, w = Math.max(1, Math.round(q[6] * s)), h = Math.max(1, Math.round(q[7] * s)); let r = ridotte.get(n);
    if (!r) { if (ridotte.size > (conDito ? 130 : 260)) ridotte.clear(); r = document.createElement('canvas'); r.width = w; r.height = h; const e = r.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(i, q[0], q[1], q[2], q[3], 0, 0, w, h); ridotte.set(n, r); }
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

  /* chi sta parlando in un dialogo: con le voci decide chi si sente davvero, senza voci la fase del dialogo */
  const parlaLei = f => !!f && (f.tipo === 'dialogo' ? f.voce ? Voce.chi === 'lei' || Voce.chi === 'lui' && f.zona && f.zona.img === 'yourself' : f.fase === 'risposte' || f.zona && f.zona.img === 'yourself' : Voce.chi === 'lei'), parlaLui = f => f.voce ? Voce.chi === 'lui' : f.fase === 'domanda';

  // ---------- vita dei personaggi: il motore dice dove sono, qui si decide come si muovono (vedi scheletro.js)
  const CORPO = { dino: ['dino', 1], dough: ['dough', 1], donna: ['donna', 1], minidino: ['dino', .5], minidough: ['dough', .5], minidonna: ['donna', .484], donnatras: ['donnatras', 1], minidonnatras: ['donnatras', .484], drki: ['drki', .976], minidrki: ['drki', .46] };
  const vita = { a: null, chi: '', x: 0, y: 0, v: '', d: 1, prima: null, cambio: 9, chiede: '', da: 0, guarda: 0, attesa: 0, fatto: null, luce: null, stanza: '' };
  function vivo() {                                      // il personaggio e' in una posa normale (in piedi o in cammino): lo muove lo scheletro
    if (!imp.hd || !m || !m.pg || typeof Scheletro === 'undefined') return null; const p = m.pg, c = CORPO[p.img], C = HD.cammina && HD.cammina[p.img]; if (!c || !C || !HD[p.img] || !Scheletro.pronto(c[0])) return null;
    return m.cammino || C.fermi.includes(p.fr) || p.fr < C.fermi[3] + 3 ? c : null;      // anche quando a muoverlo e' un copione
  }
  function animaVita(dt, t) {
    orologio += dt;
    const c = vivo(), p = m && m.pg; if (!c || !m.visibile(p)) { vita.chi = ''; return; } const [n, z] = c, C = HD.cammina[p.img], h = p._h, X = h ? h[0][0] * t + h[1][0] * (1 - t) : p.x, Y = h ? h[0][1] * t + h[1][1] * (1 - t) : p.y, s = dt / 1000;
    const verso = p.fr < C.fermi[1] ? 'dx' : p.fr < C.fermi[2] ? 'sx' : p.fr < C.fermi[3] ? 'fronte' : 'spalle';
    if (vita.chi !== p.img || vita.stanza !== m.nome || Math.hypot(X - vita.x, Y - vita.y) > 22) { const R = rientro, da = R && R.a.n === n && orologio - R.t < 250 && Math.hypot(R.X - p.w / 2 - X, R.Y - HD[p.img].c[C.fermi[0]][5] - HD[p.img].c[C.fermi[0]][7] - Y) < 26; if (da) vita.a = R.a; else if (!vita.a || vita.a.n !== n) vita.a = new Scheletro.Attore(n); Object.assign(vita, { chi: p.img, stanza: m.nome, x: da ? R.X - p.w / 2 : X, y: da ? R.Y - HD[p.img].c[C.fermi[0]][5] - HD[p.img].c[C.fermi[0]][7] : Y, v: verso, chiede: verso, cambio: 9, guarda: '', luce: null }); }
    const q = 1 - Math.exp(-s / (svelto ? .03 : .06)), dx = (X - vita.x) * q, dy = (Y - vita.y) * q; vita.x += dx; vita.y += dy; vita.visto = orologio;
    if (m.cammino) vita.guarda = ''; const f = m.modale; if (f && f.tipo === 'dialogo' && f !== vita.dial) { vita.dial = f; giraVerso(f.zona); } if (!f) vita.dial = null;
    const vuole = vita.guarda || verso; if (vuole !== vita.chiede) { vita.chiede = vuole; vita.da = 0; } else vita.da += s;
    if (vuole !== vita.v && vita.da > .05) {              // chi si gira passa per la vista di fronte (o di spalle), non si ribalta di colpo
      const opposti = /x/.test(vuole) && /x/.test(vita.v); if (vita.cambio > .085) { vita.prima = vita.v; vita.v = opposti ? (dy < -.02 ? 'spalle' : 'fronte') : vuole; vita.cambio = 0; }
    }
    vita.cambio += s * (svelto ? 2 : 1);
    let su = 0; if (punta && punta.sopra && !m.cammino && !f) { const cx = vita.x + p.w / 2, cy = vita.y + p.h * .2, a = Math.abs(punta.x - cx); su = Math.max(-1, Math.min(1, (cy - punta.y) / Math.max(30, a))); if ((vita.v === 'dx') !== (punta.x > cx)) su *= .4; }
    vita.a.muovi(s, Math.hypot(dx, dy * (/x/.test(vita.v) ? 1 : .95)) / z, { parla: parlaLei(f), sguardo: su });
  }
  /* il protagonista che va verso il fondo o ne torna: nel 1992 erano otto disegni sempre piu' piccoli. Qui e' la stessa figura viva di sempre, che si allontana senza scatti */
  const LONTANI = { dinop: ['dino', 'spalle'], dinopa: ['dino', 'fronte'], 'disk3/doughp': ['dough', 'spalle'], 'disk3/doughpa': ['dough', 'fronte'], donnap: ['donna', 'spalle'], donnapa: ['donna', 'fronte'] };
  let rientro = null;                                    // ultima figura vista in lontananza: il protagonista riprende da li'
  function lontano(c, o, nome, x, y) {
    const L = LONTANI[nome]; if (!L || typeof Scheletro === 'undefined' || !Scheletro.pronto(L[0]) || !HD[L[0]]) return false; const [n, v] = L, C = HD[nome].c, q = C[o.fr], F = HD[L[0]].c[HD.cammina[L[0]].fermi[v === 'spalle' ? 3 : 2]]; if (!q) return false;
    let W = o._lon; const X = x + 16, Y = y + q[5] + q[7]; if (x >= 320) return true; const alto = i => C[Math.max(0, Math.min(C.length - 1, i))][7] / F[7];
    if (!W || W.stanza !== m.nome || orologio - W.t > 300 || Math.hypot(X - W.x, Y - W.y) > 60) { const io = vita.a && vita.a.n === n && orologio - (vita.visto || -1e4) < 300 && Math.hypot(vita.x + 16 - X, vita.y + F[5] + F[7] - Y) < 40; W = o._lon = { a: io ? vita.a : new Scheletro.Attore(n), stanza: m.nome, x: io ? vita.x + 16 : X, y: io ? vita.y + F[5] + F[7] : Y, z: alto(o.fr), fr: o.fr, da: 0, passo: .29, prima: io ? vita.v : null, cambio: io ? 0 : 9, luce: io ? vita.luce : null, t: orologio }; }
    const s = Math.min(.08, (orologio - W.t) / 1000); W.t = orologio; if (o.fr !== W.fr) { if (W.da > .12) W.passo = Math.min(.5, W.da); W.fr = o.fr; W.da = 0; } else W.da += s; W.cambio += s;
    const u = Math.min(1, W.da / W.passo), meta = alto(o.fr) * (1 - u) + alto(o.fr + 1) * u, e = 1 - Math.exp(-s / .09), va = Math.hypot(X - W.x, Y - W.y) > .25; W.x += (X - W.x) * e; W.y += (Y - W.y) * e; W.z += (meta - W.z) * e;
    W.a.muovi(s, va ? 54 * s : 0, { sguardo: 0 });      // cammina a passo normale: e' la distanza a farlo sembrare piu' lento
    W.luce = accosta(W.luce, W.x, W.y, W.z); const z = W.z; macchia(c, W.x + 1.5 * z, W.y - .4 * z, 18 * z, 3.8 * z, .5); for (const l of [-1, 1]) macchia(c, W.x + l * 3.4 * z, W.y - .6 * z, 7 * z, 1.8 * z, .6); mostra(c, W.a, W.x, W.y, z, v, W.prima, W.cambio, W.luce);
    rientro = { a: W.a, X: W.x, Y: W.y, z, t: orologio }; return true;
  }
  function giraVerso(z) { const p = m.pg, r = z && (z.r || z.w && [z.x, z.y, z.x + z.w, z.y + z.h]); if (!r || z.o || r[2] - r[0] > 200) return; const d = (r[0] + r[2]) / 2 - (p.x + p.w / 2); if (Math.abs(d) > 5) vita.guarda = d > 0 ? 'dx' : 'sx'; }
  /* prima di prendere, aprire o usare: si gira, allunga la mano, e solo quando la mano arriva succede la cosa */
  function gesto(z) {
    const c = vivo(), p = m.pg; if (!c || !m.visibile(p) || !vita.a || z.o === undefined && !/GET|DOOR/.test(z.t) || /EXAMINE|SPEAK|HEAR/.test(z.t) && !z.o) return 0; const r = z.r; if (!r || r[2] - r[0] > 240) return 0;
    const porta = z.t === 'DOOR' && !z.o, via = porta && (VIE.uscita(m.nome, z, LINGUA.italiano(m.nome, z) || '', n => m.cerca(n), 'it') || z.loc && { verso: '' }); if (via && (via.verso === 'giu' || !(z.img && z.f.CLOSED))) return 0;      // un passaggio non si apre: ci si cammina dentro. Prima, con quelli in basso, si chinava come a raccogliere qualcosa
    giraVerso(z); const s = c[1], cx = Math.max(r[0], Math.min(r[2], p.x + p.w / 2)), av = Math.abs((r[0] + r[2]) / 2 - (p.x + p.w / 2)), piedi = p.y + p.h, cy = Math.max(r[1], Math.min(r[3], piedi - 34 * s)); if (Math.abs(cx - p.x - p.w / 2) > 46 * s || z.f.NOWALK) return 0;
    vita.a.fai(z.t === 'GET' && !z.o ? 'prendi' : 'usa', [Math.max(9, Math.min(23, av / s)), Math.max(2, Math.min(60, (piedi - (z.t === 'GET' ? (r[1] + r[3]) / 2 : via ? Math.min(cy, piedi - 34 * s) : cy)) / s))]); return z.t === 'GET' && !z.o ? 430 : 480;
  }
  /* luce della stanza sulla figura: colore medio dello sfondo attorno al busto e del pavimento ai piedi */
  const lumi = {};
  function luceIn(x, y) {
    const H = hdStanza(), s = H && window.LUCI && LUCI[H.bg]; if (!s) return null; const L = lumi[H.bg] || (lumi[H.bg] = Uint8Array.from(atob(s), c => c.charCodeAt(0)));
    const u = Math.max(0, Math.min(14.999, x / 20 - .5)), v = Math.max(0, Math.min(8.999, y / 20 - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, g = (i, j, c) => L[(j * 16 + i) * 3 + c]; return [0, 1, 2].map(c => ((g(i, j, c) * (1 - a) + g(i + 1, j, c) * a) * (1 - b) + (g(i, j + 1, c) * (1 - a) + g(i + 1, j + 1, c) * a) * b) / 255);
  }
  function tinta(c, forza) { const l = Math.max(.05, c[0] * .3 + c[1] * .59 + c[2] * .11), e = Math.max(.66, Math.min(1.06, .62 + l * 1.05)); return c.map(q => (1 + (Math.max(.55, Math.min(1.5, q / l)) - 1) * forza) * e); }
  function luceFigura(x, su, giu) { if (/^title/.test(m.stanza.bg)) return null; const a = luceIn(x, su), b = luceIn(x, giu); return a ? { a: tinta(a, .3), b: tinta(b, .28) } : null; }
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
  let COMPARSE = null, orologio = 0; const STRADE = /^(hotsushi|via1|plaza3)$/;      // dove chi passa viene avanti: vicino e' un po' piu' grande, lontano un po' piu' piccolo
  function comparsa(c, o, nome, x, y) {
    if (!window.OSSA) return false; if (!COMPARSE) { COMPARSE = {}; for (const n in OSSA) for (const h in OSSA[n].chi || {}) COMPARSE[h] = [n, OSSA[n].chi[h]]; }
    const C = COMPARSE[nome]; if (!C || typeof Scheletro === 'undefined') return false; const [n, viste] = C; let v = viste[o.fr]; if (!v || !Scheletro.pronto(n)) return false;
    const q = HD[nome].c[viste.fermo[v]]; if (!q) return false; const Xv = x + q[4] + q[6] / 2, Yv = y + q[5] + q[7], z = q[7] / OSSA[n].alto * (STRADE.test(m.stanza.bg) ? Math.max(.84, Math.min(1.14, 1 + (Yv - 168) * .0042)) : 1); let W = o._viva;
    if (!W || W.n !== n || W.stanza !== m.nome || Math.hypot(Xv - W.x, Yv - W.y) > 24 || orologio - W.t > 400) W = o._viva = { n, a: W && W.n === n ? W.a : new Scheletro.Attore(n), stanza: m.nome, x: Xv, y: Yv, vx: 0, vy: 0, v, prima: null, cambio: 9, t: orologio, luce: null };
    // nel 1992 si spostavano a scatti di quattro punti: qui il corpo avanza senza strappi, e si gira dalla parte in cui va davvero
    const s = (orologio - W.t) / 1000, f = m.modale, e0 = viste.moto ? 1 - Math.exp(-s / .13) : 1, gx = (Xv - W.x) * e0, gy = (Yv - W.y) * e0; W.t = orologio; W.x += gx; W.y += gy; const X = W.x, Y = W.y;
    if (viste.moto && s > 0) { const c = 1 - Math.exp(-s / .16), P = OSSA[n].parti; W.vx += (gx / s - W.vx) * c; W.vy += (gy / s - W.vy) * c; const ax = Math.abs(W.vx), ay = Math.abs(W.vy); if (ax + ay < 5) v = W.v; else { v = ax > ay * (/x/.test(W.v) ? .7 : 1.05) ? '' : W.vy > 0 ? 'fronte' : 'spalle'; if (!v || !P[v]) v = ax < 1 && /x/.test(W.v) ? W.v : W.vx < 0 ? 'sx' : 'dx'; } }
    if (v !== W.v && W.cambio > .085) { W.prima = W.v; W.v = v; W.cambio = 0; } W.cambio += s;
    const parla = f && f.tipo === 'dialogo' && f.zona && (f.zona === o || f.zona.n === o.n); W.a.muovi(s, (/x/.test(v) || n === 'passa2' ? Math.hypot(gx, gy) : Math.hypot(gx, gy * 1.7)) / z, { parla: parla && parlaLui(f), sguardo: 0 });
    if ((OSSA[n].stile || {}).volantini && !parla) { if (!W.offre) W.offre = orologio + 900; if (orologio > W.offre) { W.a.fai('dai', [20 + Math.random() * 4, 34 + Math.random() * 12]); W.offre = orologio + 2300 + Math.random() * 4200; } }
    const orma = Math.floor(W.a.fase * 2 + .06); if (W.orma !== undefined && orma > W.orma && W.a.w > .4) passoDiAltri(n, X, Y, z); W.orma = orma;
    W.luce = accosta(W.luce, X, Y, z);
    macchia(c, X + 1.5 * z, Y - .2 * z, 18 * z, 3.8 * z, .5); if (/x/.test(v) && OSSA[n].parti.gamba) W.a.ossa().gambe.forEach(g => { const su = Math.max(0, g.py - OSSA[n].misure.caviglia); macchia(c, X + (v === 'sx' ? -1 : 1) * (g.px + 2) * z, Y - .6 * z, (7.5 + su * .4) * z, 1.9 * z, .75 * Math.max(.12, 1 - su / 5)); });
    // la posizione cambia a ogni fotogramma, la posa dei comprimari uno si' e uno no: in una strada piena il lavoro si dimezza
    const w = Math.ceil(92 * z * k), h = Math.ceil(84 * z * k); if (!W.c) { W.c = document.createElement('canvas'); W.pari = COMPARSE.n = (COMPARSE.n || 0) + 1; } const nuova = W.c.width !== w || W.c.height !== h;
    if (nuova || ++W.pari % 2 === 0 || W.cambio < .1) { if (nuova) { W.c.width = w; W.c.height = h; } const e = W.c.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, w, h); mostra(e, W.a, w / 2 / k, (h - 5 * z * k) / k, z, W.v, W.prima, W.cambio, W.luce); }
    c.imageSmoothingEnabled = true; c.drawImage(W.c, X * k - w / 2, Y * k - (h - 5 * z * k)); return true;
  }
  /* il numero di Donna sul palco: il motore dice dove sta e quando cammina, passi e giravolte sono di Scheletro.Ballo, qui ci sono le luci.
     I vecchi fotogrammi in cui si girava su se stessa ora chiedono una piroetta; quelli di spalle la fanno voltare */
  const BALLO = { donna: 1, 'disk3/balla': 2 }, COLORI = [['255,120,190', '110,120,255'], ['255,176,86', '190,90,255'], ['120,200,255', '255,90,150'], ['255,214,130', '255,80,120']];
  function ballo(c, o, nome, x, y) {
    const tipo = m.stanza.bg === 'night' && BALLO[nome]; if (!tipo || typeof Scheletro === 'undefined' || !Scheletro.pronto('ballo') || !Scheletro.pronto('donna')) return false;
    const fr = o.fr, di = tipo === 1 && fr > 0 && fr < 9 ? 'dx' : tipo === 1 && fr > 9 && fr < 18 ? 'sx' : '', z = tipo === 2 ? .95 : 1, X = tipo === 2 ? x + 24.8 : x + 16, avanti = Math.max(0, Math.min(1, (y - 28) / 20)), Y = (tipo === 2 ? y + 63 : y + HD.donna.c[18][5] + HD.donna.c[18][7]) - (tipo === 2 ? 10 : 8 * avanti); let W = ballo.W;      // il palco dipinto finisce un po' prima di quello del 1992
    if (!W || W.stanza !== m.nome || orologio - W.t > 700) W = ballo.W = { a: new Scheletro.Ballo(), stanza: m.nome, x: X, y: Y, z, v: di || 'fronte', prima: null, cambio: 9, t: orologio, luce: null, fermo: 9, spalle: 0, vivo: 0 };
    const s = (orologio - W.t) / 1000, B = W.a; W.t = orologio; const q = 1 - Math.exp(-s / .09), gx = (X - W.x) * q; W.x += gx; W.y += (Y - W.y) * q; W.z += (z - W.z) * (1 - Math.exp(-s / .25));
    if (tipo === 2) W.spalle = 1; else if (fr === 22 || fr === 23) W.spalle = 1; else if (fr >= 18 && fr <= 20) W.spalle = 0; if (tipo === 1 && (fr === 0 || fr === 9) && !W.spalle && W.v === 'fronte') B.piroetta();
    const v = di && Math.abs(gx) / Math.max(s, .001) > 3 ? di : di && di === W.v ? di : 'fronte', esce = v !== 'fronte' && W.v === 'fronte'; if (v !== W.v && W.cambio >= .1) { if (!esce) B.apri(W.v === 'dx' ? 1 : -1); if (!esce || B.esci(v === 'dx' ? 1 : -1)) { W.prima = null; W.v = v; W.cambio = .1; } } W.cambio += s; const lato = /x/.test(W.v);
    const N0 = imp.hd && N.musiche.action, suona = musica && musica.el && musica.el[musica.el.length - 1], ferma = !!m.modale || !m.buio && !m.pausa; B.battuta = N0 && N0[2] || 1.92; W.vivo += ((ferma ? 0 : 1) - W.vivo) * (1 - Math.exp(-s / .5));
    B.muovi(s, Math.abs(gx) / z, { lato, esce: esce && !lato, ferma, dietro: !!W.spalle, numero: tipo === 2 ? 'finale' : 'palco', sguardo: .3, musica: suona && !suona.paused ? suona.currentTime - .03 : 0 });
    const n = Math.floor(B.t / B.battuta / 2), [C1, C2] = COLORI[n % COLORI.length], l = B.t * 2 * Math.PI / B.battuta, f = W.vivo * (.86 + .14 * (calmo ? .5 : B.colpo)); W.col = [C1, C2]; W.luce = { a: [1.16, 1.08, 1.02], b: [1, .92, .96] };
    // ---- dietro: tre fasci che si incrociano su di lei, piu' il riflesso sulle assi
    if (W.vivo > .02) { c.save(); c.globalCompositeOperation = 'lighter'; const p = calmo ? 0 : 1; for (const [x0, d, col, a] of [[112, 14 * Math.sin(l * .25), C1, .62], [208, -14 * Math.sin(l * .25 + .6), C2, .62], [160, 5 * Math.sin(l * .5), '255,236,206', .42]]) fascio(c, x0, 24, W.x + d * p, W.y, 15, col, a * f); c.restore(); pozza(c, W.x, W.y - .5, 25 * z, 5 * z, C1, .5 * f); pozza(c, W.x, W.y - .5, 15 * z, 3 * z, '255,240,214', .5 * f); }
    macchia(c, W.x, W.y - .3, 17 * z, 3.4 * z, .5); for (const i of [0, 1]) { const px = lato ? (i ? 2.8 : -2.8) : B.orma(i); macchia(c, W.x + px * z, W.y - .5, 5.4 * z, 1.7 * z, .6); }
    figuraBallo(c, W); return true;
  }
  /* un fascio di luce morbido dal faro (x0,y0) al punto (x,y), largo r in fondo */
  let raggi = null; function fascio(c, x0, y0, x, y, r, col, a) {
    if (!raggi) raggi = {}; let q = raggi[col]; if (!q) { q = raggi[col] = document.createElement('canvas'); q.width = 96; q.height = 160; const e = q.getContext('2d'), I = e.createImageData(96, 160), [R, V, B] = col.split(',').map(Number); for (let j = 0; j < 160; j++) { const u = j / 159, h = 6 + 40 * u; for (let i = 0; i < 96; i++) { const d = Math.abs(i - 47.5) / h, k = (j * 96 + i) * 4; I.data[k] = R; I.data[k + 1] = V; I.data[k + 2] = B; I.data[k + 3] = d < 1 ? 255 * Math.pow(1 - d * d, 1.6) * Math.min(1, u * 9) * (1 - .55 * u) * Math.min(1, (1 - u) * 7) : 0; } } e.putImageData(I, 0, 0); if (Object.keys(raggi).length > 14) raggi = null; }
    const dx = x - x0, dy = y - y0, L = Math.hypot(dx, dy) + 2; c.save(); c.globalAlpha = Math.max(0, Math.min(1, a)); c.translate(x0 * k, y0 * k); c.rotate(-Math.atan2(dx, dy)); c.imageSmoothingEnabled = true; c.drawImage(q, -r * 1.05 * k, 0, r * 2.1 * k, L * k); c.restore();
  }
  function pozza(c, x, y, w, h, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x * k, y * k); c.scale(w * k, h * k); const r = c.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(' + col + ',' + a + ')'); r.addColorStop(.5, 'rgba(' + col + ',' + a * .5 + ')'); r.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = r; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
  /* la figura passa da una tela sua: cosi' le si possono dare il contorno acceso dai due fari e il riflesso sul palco lucido */
  let telaB = null, orloB = null; function figuraBallo(c, W) {
    const z = W.z, w = Math.ceil(100 * z * k), h = Math.ceil(98 * z * k), sotto = 14 * z * k; if (!telaB) { telaB = document.createElement('canvas'); orloB = document.createElement('canvas'); } if (telaB.width !== w || telaB.height !== h) { telaB.width = orloB.width = w; telaB.height = orloB.height = h; }
    const e = telaB.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, w, h); mostra(e, W.a, w / 2 / k, (h - sotto) / k, z, W.v, W.prima, W.cambio, W.luce); const X = W.x * k - w / 2, Y = W.y * k - (h - sotto), f = W.vivo;
    if (f > .02) {                                        // riflesso: solo i piedi e il bordo del vestito, che si perde subito
      const o = orloB.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h); const R = 13 * z * k; o.save(); o.translate(0, R * 1.0); o.scale(1, -.62); o.drawImage(telaB, 0, h - sotto - R * 1.62, w, R * 1.62, 0, -R * 0 - R * 1.0 / .62 + 0, w, R * 1.62); o.restore();
      o.globalCompositeOperation = 'destination-in'; const s = o.createLinearGradient(0, 0, 0, R); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = s; o.fillRect(0, 0, w, h); c.save(); c.globalAlpha = .26 * f; c.drawImage(orloB, X, W.y * k - .6 * k); c.restore();
    }
    c.drawImage(telaB, X, Y); if (f < .02) return;
    const d = Math.max(1, .5 * k); [[1, W.col[1]], [-1, W.col[0]]].forEach(([v, col]) => { const o = orloB.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, w, h); o.drawImage(telaB, 0, 0); o.globalCompositeOperation = 'destination-out'; o.drawImage(telaB, -v * d, d * .55); o.drawImage(telaB, -v * d * .5, d * .3); o.globalCompositeOperation = 'source-in'; o.fillStyle = 'rgb(' + col + ')'; o.fillRect(0, 0, w, h); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (.62 + .25 * (calmo ? .5 : W.a.colpo)) * f; c.drawImage(orloB, X, Y); c.restore(); });
  }
  /* davanti a tutto, dopo il buio in sala: foschia nei fasci, luci di ribalta che corrono a tempo, pulviscolo */
  function luciPalco() {
    const W = ballo.W; if (!W || W.stanza !== m.nome || orologio - W.t > 60 || W.vivo < .02 || !W.col) return; const B = W.a, [C1, C2] = W.col, f = W.vivo, T = B.t / B.battuta * 4, col = calmo ? .5 : B.colpo;
    g.save(); g.globalCompositeOperation = 'lighter'; fascio(g, 112, 24, W.x + (calmo ? 0 : 14 * Math.sin(T * Math.PI / 8)), W.y, 15, C1, .30 * f); fascio(g, 208, 24, W.x - (calmo ? 0 : 14 * Math.sin(T * Math.PI / 8 + .6)), W.y, 15, C2, .30 * f); g.restore();
    for (let i = 0; i < 9; i++) { const x = 117 + i * 10.75, acc = calmo ? .5 : Math.max(0, 1 - Math.abs(((T * 2 - Math.abs(i - 4)) % 4 + 4) % 4 - .6) / .9), a = (.22 + .55 * acc) * f; pozza(g, x, 107.5, 6.5, 5, i % 2 ? C2 : C1, a * .6); pozza(g, x, 107.5, 1.5, 1.1, '255,246,224', a); }
    if (!calmo) for (let i = 0; i < 16; i++) { const u = (i * .618 + B.t * (.018 + .006 * (i % 3))) % 1, y = W.y - 4 - 62 * u, x = W.x + 22 * Math.sin(i * 2.4 + B.t * .22) + 3 * Math.sin(B.t * .7 + i), a = Math.sin(Math.PI * u) * (.35 + .35 * Math.sin(B.t * 2 + i * 1.9)) * f; if (a > .02) pozza(g, x, y, .75, .75, '255,240,215', a); }
  }
  /* il barista asciuga il bicchiere con piccoli giri del polso; ogni tanto lo alza, lo guarda in controluce e ricomincia. Misure in pixel del disegno di riferimento (21 = 1 unita') */
  function due(x, y, tx, ty, a, b, verso) { const dx = tx - x, dy = ty - y, d = Math.max(Math.abs(a - b) + 1, Math.min(a + b - 1, Math.hypot(dx, dy))), g = Math.atan2(dy, dx), A = Math.acos((a * a + d * d - b * b) / (2 * a * d)); return [x + Math.cos(g + verso * A) * a, y + Math.sin(g + verso * A) * a]; }
  /* Max e Kos al banco: una conversazione vera. Uno parla a frasi, con la bocca che segue le sillabe e la mano che accompagna; l'altro ascolta, annuisce, ogni tanto
     commenta o si guarda intorno; poi tocca a lui. Durate, gesti e pause sono sempre diversi. Se ti rivolgi a loro smettono e ti guardano. */
  const DUO = {
    max: { u: 33 / 376, collo: [118, 128], occhi: [[127, 69], [159.5, 77]], pelle: ['#cf8d63', '#c78660'], verso: 1, spalla: [196, 236], polso: [268, 242], bocca: 111 },
    kos: { u: 37 / 372, collo: [190, 118], occhi: [[174.5, 85], [212, 73]], pelle: ['#d79873', '#dca07a'], verso: -1, polso: [124, 278], bocca: 113 }
  };
  let colloquio = null;
  function chiacchiera() {
    const t = orologio / 1000, caso = (a, b) => a + Math.random() * (b - a); let Q = colloquio; if (!Q || Q.dove !== m.nome || t - Q.t > 1) { const P = () => ({ apre: 0, su: 0, vuoleSu: 0, capo: 0, vCapo: 0, gira: 0, vGira: 0, sguardo: 0, vSg: 0, batte: 9, prossimo: caso(1, 4), cenno: 0, gx: 0, vgx: 0, eco: 0 }); Q = colloquio = { dove: m.nome, t, chi: Math.random() < .5 ? 0 : 1, fino: t + caso(3, 6), frase: 0, zitto: true, sillaba: 0, apri: 0, p: [P(), P()], guarda: 0 }; }
    const s = Math.min(.06, t - Q.t); if (s <= 0) return Q; Q.t = t; const f = m.modale, conMe = !!f && f.zona && /^(max|kos|mek|infos|massimo|paolo|panini|show|info)/.test(f.zona.n);
    if (t > Q.fino) { if (Q.pausa) { Q.pausa = false; Q.chi = Math.random() < .82 ? 1 - Q.chi : Q.chi; Q.fino = t + caso(2.6, 8.5); Q.zitto = true; Q.frase = 0; } else { Q.pausa = true; Q.fino = t + (Math.random() < .25 ? caso(1.8, 4) : caso(.25, 1.1)); } }
    if (!Q.pausa && t > Q.frase) { Q.zitto = !Q.zitto; Q.frase = t + (Q.zitto ? caso(.18, .6) : caso(.7, 2.4)); if (!Q.zitto) { const p = Q.p[Q.chi]; p.vuoleSu = Math.random() < .62 ? 1 : 0; p.vCapo = caso(-1, 1); p.vGira = caso(.2, 1); } }
    if (t > Q.sillaba) { Q.sillaba = t + caso(.075, .19); Q.apri = Math.random() < .2 ? caso(0, .15) : caso(.35, 1); }
    Q.p.forEach((p, i) => {
      const parla = !conMe && !Q.pausa && i === Q.chi, voce = parla && !Q.zitto; if (!parla && Math.random() < s * .9) p.vuoleSu = 0; if (conMe) p.vuoleSu = 0;
      if (!parla && !conMe) { if (Math.random() < s * .42) p.cenno = t; if (Math.random() < s * .10) p.eco = t; if (Math.random() < s * .35) p.vCapo = caso(-.7, .7); }
      if (Math.random() < s * (parla ? .5 : .28)) p.vSg = conMe ? 0 : Math.random() < .74 ? 1 : caso(-.9, .2); if (conMe) p.vSg = 0; if (voce && Math.random() < s * 2.6) p.vgx = caso(-1, 1);
      const eco = t - p.eco < .32 && !conMe ? .55 : 0, va = (n, v, c) => { p[n] += (v - p[n]) * (1 - Math.exp(-s / c)); };
      va('apre', voce ? Q.apri : eco, .035); va('su', p.vuoleSu, .16); va('capo', conMe ? 0 : p.vCapo, .28); va('gira', conMe ? -.3 : parla ? p.vGira : .75, .35); va('sguardo', p.vSg, .05); va('gx', voce ? p.vgx : 0, .13);
      if (t > p.prossimo) { p.batte = t; p.prossimo = t + (Math.random() < .15 ? .28 : caso(1.8, 5.5)); }
      const q = t - p.cenno; p.nod = q < 1.1 ? Math.sin(q / 1.1 * Math.PI * 4) * (1 - q / 1.1) : 0; const b = t - p.batte; p.chiuso = b < .17 ? Math.sin(b / .17 * Math.PI) : 0; p.voce = voce ? 1 : 0;
    }); return Q;
  }
  function duetto(e, s0, ox, oy, chi) {
    const B = HD.dialogo, i = B && img('hd/' + B.f); if (!B || !pronta(i)) return false; const F = DUO[chi], Q = chiacchiera(), p = Q.p[chi === 'max' ? 0 : 1], P = B.p[chi], z = s0 * F.u, t = orologio / 1000, d = F.verso;
    e.save(); e.translate(ox * s0, oy * s0); e.scale(z, z);
    const parte = (n, a) => { const [x, y, w, h, X, Y] = P[n]; if (a !== undefined) e.globalAlpha = a; e.drawImage(i, x, y, w, h, X, Y, w, h); }, gira = (c, a, f) => { e.save(); e.translate(c[0], c[1]); e.rotate(a); e.translate(-c[0], -c[1]); f(); e.restore(); };
    /* braccio: fra le due pose c'e' un passaggio breve, mentre la mano sale o scende */
    const su = mezzo(p.su), pos = mezzo((p.su - .30) / .14), alza = (a) => {
      const giu = (1 - su) * .55, on = Math.sin(t * 5.1 + 1) * .05 * p.voce;
      if (chi === 'max') gira(F.spalla, giu * .55 + p.gx * .035, () => { parte('braccio', a); gira(F.polso, giu * .5 + p.gx * .22 + on, () => parte('mano', a)); });
      parte('su', a); if (chi === 'kos') gira(F.polso, -giu * .6 + p.gx * .16 + on, () => parte('mano', a)); };
    if (pos < .999) parte('giu', 1); if (pos > .001) { if (pos < .999) { const c = tela2(duetto.t = duetto.t || document.createElement('canvas'), e.canvas.width, e.canvas.height), o = e; c.setTransform(o.getTransform()); e = c; alza(1); e.setTransform(1, 0, 0, 1, 0, 0); e = o; const M = e.getTransform(); e.save(); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'destination-out'; e.globalAlpha = pos; e.fillRect(0, 0, e.canvas.width, e.canvas.height); e.globalCompositeOperation = 'lighter'; e.globalAlpha = pos; e.drawImage(duetto.t, 0, 0); e.restore(); e.setTransform(M); } else alza(1); }
    e.globalAlpha = 1;
    /* testa: annuisce, si inclina mentre parla, si volta un poco verso l'amico */
    const lar = 1 - .035 * Math.max(0, p.gira), ang = d * (p.nod * .035 + p.capo * .022 + p.apre * .012 * Math.sin(t * 3.1)) + d * p.gira * .012;
    e.save(); e.translate(F.collo[0], F.collo[1]); e.rotate(ang); e.translate(d * p.gira * 1.8, p.nod * 1.6 + p.apre * .5); e.scale(lar, 1); e.translate(-F.collo[0], -F.collo[1]); parte('testa', 1);
    for (let n = 0; n < 2; n++) { const [x, y] = F.occhi[n]; if (p.sguardo > .05 || p.sguardo < -.05) { const [sx, sy, w, h, X, Y] = P.testa, g = d * p.sguardo * 2.6; e.save(); e.beginPath(); e.ellipse(x, y, 7.5, 3.6, .1, 0, 7); e.clip(); e.drawImage(i, sx, sy, w, h, X + g, Y, w, h); e.restore(); }
      if (p.chiuso > .05) { e.fillStyle = F.pelle[n]; e.beginPath(); e.ellipse(x, y - 4.6 + 4.6 * p.chiuso, 9.5, .8 + 4.6 * p.chiuso, .1, 0, 7); e.fill(); e.strokeStyle = 'rgba(45,22,18,.85)'; e.lineWidth = 1.8; e.beginPath(); e.ellipse(x, y - 3 + 5 * p.chiuso, 9, 2.4, .1, .25, Math.PI - .25); e.stroke(); } }
    if (p.apre > .03) { const [x, y, w, h, X, Y] = P.bocca, a = Math.min(1, p.apre * 1.9), v = .72 + .3 * p.apre, l = 1.03 - .07 * p.apre, c = X + w / 2; e.globalAlpha = a; e.drawImage(i, x, y, w, h, c - w / 2 * l, F.bocca + (Y - F.bocca) * v, w * l, h * v); e.globalAlpha = 1; }
    e.restore(); e.restore(); return true;
  }
  function barista(e, s0, ox, oy) {                      // e = tela d'appoggio, s0 = pixel per unita', ox,oy = angolo della figura in unita'
    const B = HD.barista, i = B && img('hd/' + B.f); if (!B || !pronta(i)) return false; const f = s0 / 21, t = orologio / 1000, X = x => ox * s0 + (x - 30) * f, Y = y => oy * s0 + (y - 45) * f, C = 12.5, u = t % C, sale = mezzo((u - 7.2) / 1.1) * (1 - mezzo((u - 11) / 1.1)), resp = Math.sin(t * 1.7), asc = 1 - sale;
    const metti = (n, x, y, a, sx, sy) => { const [px, py, w, h, cx, cy] = B.p[n], z = s0 / B.u; e.save(); e.translate(X(x), Y(y)); e.rotate(a || 0); e.scale(z * (sx || 1), z * (sy || 1)); e.drawImage(i, px, py, w, h, -cx, -cy, w, h); e.restore(); };
    // le due mani: quella lontana tiene il bicchiere, quella vicina ci gira intorno col panno
    const giro = t * 7.4 + Math.sin(t * .9) * .8, ritmo = asc * (.55 + .45 * mezzo(Math.sin(t * .8) * 2 + .8)), gx = 118 + 6 * Math.sin(t * .7) - 12 * sale + ritmo * 4 * Math.sin(giro + 2), gy = 432 + resp * 2 - 178 * sale + ritmo * 3 * Math.cos(giro + 2), nx = 118 + 34 * sale + ritmo * 15 * Math.cos(giro), ny = 462 + resp * 2 + 118 * sale + ritmo * 11 * Math.sin(giro);
    const sp = 410 - resp * 3 - sale * 8, L1 = 236, L2 = 180, F1 = 236, F2 = 215, [ix, iy] = due(330, sp - 4, 118, 432, F1, F2, -1), W0 = Math.atan2(-62, -248), incl = (Math.atan2(432 - iy, 118 - ix) - W0) * (1 - sale) + sale * (.05 + .10 * Math.sin(t * 1.7)) + ritmo * .03 * Math.sin(giro), ex = gx - Math.cos(W0 + incl) * F2, ey = gy - Math.sin(W0 + incl) * F2, corto = Math.max(.35, Math.min(1.05, Math.hypot(ex - 330, ey - sp + 4) / F1)), [bx, by] = due(285, sp, nx, ny, L1, L2, -1), alza = Math.sin(t * .6) * .02;
    metti('braccio2', 330, sp - 4, Math.atan2(ey - sp + 4, ex - 330) - Math.PI / 2 + .02, 1, corto); metti('bicchiere', ex, ey, incl);
    const capo = -.015 + alza + sale * .15 + ritmo * .012 * Math.sin(giro * .5); metti('testa', 395, 262 - resp * 2.4 - sale * 3, capo);
    const T = B.p.busto, zz = s0 / B.u, vita = T[3] * .575, bx0 = X(188 + resp * -.8), by0 = Y(244 - resp * 2.6), bw = T[2] * zz * (1 + resp * .004); e.drawImage(i, T[0], T[1] + vita - 1, T[2], T[3] - vita + 1, bx0, by0 + (vita - 1) * zz, bw, (T[3] - vita + 1) * zz * 1.5); e.drawImage(i, T[0], T[1], T[2], vita, bx0, by0, bw, vita * zz);      // il grembiule arriva fino in fondo allo schermo
    metti('braccio', 285, sp, Math.atan2(by - sp, bx - 285) - Math.atan2(262, -25)); metti('mano', bx, by, Math.atan2(ny - by, nx - bx) - Math.atan2(-47, -204));
    barista.brace = [(230 - 30) / 21 + Math.sin(capo) * 2, (295 - 45) / 21 - capo * 8]; return true;
  }
  function fumo(c, x, y) { const t = orologio / 1000; c.save(); for (let i = 0; i < 9; i++) { const u = (t * .16 + i / 9) % 1, r = (.5 + u * 2.6) * k, X = (x + Math.sin(t * .8 + u * 7) * (.3 + 1.9 * u) - u * 1.5) * k, Y = (y - u * 21) * k, g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(214,214,226,' + (.17 * Math.sin(Math.PI * Math.min(1, u * 1.1 + .06))).toFixed(3) + ')'); g.addColorStop(1, 'rgba(214,214,226,0)'); c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r); } c.restore(); }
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

  /* auto, taxi e furgone: un solo disegno dalla forma costante (nell'originale tre viste di misure diverse); le ruote girano per lo spazio percorso e le sospensioni lavorano.
     q = ritaglio nel foglio, u = unita' per pixel, cx = centro nella cella, b = terra nella cella, r = mozzi [x, y] nel ritaglio, m = raggio del mozzo, g = raggio della gomma */
  const FIAT = (q, u, cx, b, r, m, g) => ({ q, u, cx, b, r, m, g });
  const MEZZI = { 'disk3/auto1': [FIAT([414, 2, 401, 189], .192, 39, 40, [[65, 161.5], [328, 161.5]], 17, 26)], 'disk3/auto2': [FIAT([431, 2, 425, 185], .188, 57, 40, [[81, 158], [353, 158]], 17, 26)],
    'disk3/auto3': [FIAT([343, 2, 337, 189], .19, 32, 39, [[63, 161.5], [270, 161.5]], 17, 26)], 'disk3/auto4': [FIAT([343, 2, 337, 189], .19, 32, 39, [[66, 161.5], [273, 161.5]], 17, 26)],
    'disk3/auto': [0, 0, 0, 1, 1, 1].map(d => d ? FIAT([1710, 2, 423, 211], .194, 57, 40, [[81, 183.5], [350, 183.5]], 17, 26) : FIAT([429, 2, 423, 211], .194, 39, 40, [[71, 183.5], [341, 183.5]], 17, 26)),
    'disk3/furgone': [FIAT([2, 2, 556, 323], .2266, 64, 64, [[184, 277.5], [484, 277.5]], 25, 44)] };
  function veicolo(c, o, nome, x, y) {
    const T = MEZZI[nome], M = T && (T[o.fr] || T[0]), i = M && img('hd/' + HD[nome].f); if (!M) return false; if (!pronta(i)) return true;
    const V = o._mez || (o._mez = { x, v: 0, t: orologio }), dt = Math.max(1, orologio - V.t); if (orologio > V.t) { const v = Math.abs(x - V.x) > 40 ? V.v : (x - V.x) / dt * 1000; V.a = ((V.a || 0) * .85 + (v - V.v) * .15); V.v += (v - V.v) * Math.min(1, dt / 90); V.x = x; V.t = orologio; }
    const [qx, qy, qw, qh] = M.q, u = M.u, vel = Math.min(1, Math.abs(V.v) / 90), X = x + M.cx - qw * u / 2, B = y + M.b, su = (Math.sin(x * .16) * .16 + Math.sin(x * .43 + 1) * .09) * vel, bec = Math.max(-.006, Math.min(.006, -V.a * .00025)), Y = B - qh * u;
    c.save(); c.imageSmoothingQuality = 'high';
    for (const [w, h, a] of [[.56, 3.6, .5], [.47, 1.9, .55]]) macchia(c, x + M.cx, B - .9, qw * u * w, h, a);
    c.save(); c.translate((x + M.cx) * k, (B - M.g * u) * k); c.rotate(bec); c.translate(-(x + M.cx) * k, -(B - M.g * u) * k); c.drawImage(i, qx, qy, qw, qh, X * k, (Y + su) * k, qw * u * k, qh * u * k); c.restore();
    for (const [rx, ry] of M.r) { const R = M.g * u * k, m2 = M.m * u * k, px = (X + rx * u) * k, py = (Y + ry * u) * k, giro = x / (M.g * u), n = vel > .25 ? 5 : 1;      // gomma ferma a terra, mozzo che ruota (veloce = sfocato)
      c.save(); c.beginPath(); c.arc(px, py, R * .97, 0, 7); c.clip(); c.drawImage(i, qx + rx - M.g, qy + ry - M.g, M.g * 2, M.g * 2, px - R, py - R, 2 * R, 2 * R); c.restore();
      c.save(); c.translate(px, py); c.beginPath(); c.arc(0, 0, m2, 0, 7); c.clip(); for (let j = 0; j < n; j++) { c.save(); c.globalAlpha = 1 / (j + 1); c.rotate(giro + j * .26 * vel); c.drawImage(i, qx + rx - M.m, qy + ry - M.m, M.m * 2, M.m * 2, -m2, -m2, 2 * m2, 2 * m2); c.globalAlpha *= .5; c.fillStyle = '#1b1720'; for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(Math.cos(q * 1.2566) * m2 * .62, Math.sin(q * 1.2566) * m2 * .62, m2 * .13, 0, 7); c.fill(); } c.restore(); }
      c.restore(); }
    c.restore(); return true;
  }
  function sotto(nome, fr, x, y, c) { const q = HD.ombre.includes(nome) && HD[nome].c[fr]; if (q) ombra(x + q[4] + q[6] / 2, y + q[5] + q[7] - 1, q[6] * .62, c || g); }
  /* gli agenti che circondano il ladro: nel 1992 comparivano tutti insieme, a coppie identiche, e muovevano il manganello all'unisono. Qui nelle fogne sbucano uno alla volta dal foro (nel locale li scopre il sipario), e poi ognuno ha il suo tempo */
  const AGENTE = /(^|\/)police$/, DALFONDO = /^fogne$/; let squadra = null;
  /* Dino arrestato davanti al museo: nel 1992 chi saltava giu' dal furgone era un disegno a parte, piu' grande, e per un attimo gli agenti sembravano tre. Qui ognuno scende dal portellone con un salto solo, della stessa misura, e resta dov'e' atterrato */
  const alMuseo = () => m.nome === 'dinoit/plaza3', PORTELLONE = [154, 149], SALTO = .95;
  function scende(a) {
    const T = Math.min(1, a.da / SALTO), C = HD[a.n].c, arrivo = [a.x + C[0][4] + C[0][6] / 2, a.y + C[0][5] + C[0][7]], v = Math.max(0, Math.min(1, (T - .22) / .42)), giu = Math.max(0, Math.min(1, (T - .64) / .36));
    const X = PORTELLONE[0] + (arrivo[0] - PORTELLONE[0]) * v, Y = PORTELLONE[1] + (arrivo[1] - PORTELLONE[1]) * v * v - Math.sin(v * Math.PI) * 1.5, z = .84 + .16 * v, fr = v < .3 ? 2 : T < .64 ? 3 : giu < .55 ? 2 : 0, q = C[fr], misura = fr === 2 ? .86 : 1, molla = fr === 2 && v === 1 ? 1 - .05 * Math.sin(giu / .55 * Math.PI) : 1;      // piegato era disegnato piu' in grande
    if (T >= .64 && a.orma < 1) { a.orma = 1; passoDiAltri('polizia', arrivo[0], arrivo[1], 1.3); } macchia(g, X, Y + (v > 0 && v < 1 ? 3 : -.4), 21 * z, 3.6 * z, .5 * (v < 1 ? .45 : 1));
    g.save(); g.globalAlpha = Math.min(1, T / .16); g.translate(X * k, Y * k); g.scale(z * misura, z * misura * molla); g.translate(-(a.x + q[4] + q[6] / 2) * k, -(a.y + q[5] + q[7]) * k); hdCella(g, a.n, fr, a.x, a.y, k); g.restore();
  }
  /* il manganello arriva sul palmo quando la posa ha finito di cambiare */
  function manganello(a) { const qui = m, stanza = m.nome; setTimeout(() => { if (gioca && m === qui && m.nome === stanza && !finestra()) rumore(RUMORI.PALMI[(a.i + (Math.random() < .3 ? 1 : 0)) % 3], .3); }, 70); }
  function pattuglia() {
    const P = (m.timbri || []).filter(p => p.stanza === m.nome && AGENTE.test(p.img)); if (!P.length) { squadra = null; return; }
    if (!squadra || squadra.stanza !== m.nome || orologio - squadra.t > 800) squadra = { stanza: m.nome, l: [], t: orologio }; const Q = squadra, s = Math.min(.08, (orologio - Q.t) / 1000); Q.t = orologio;
    for (const p of P) if (!Q.l.some(a => a.x === p.x && a.y === p.y)) Q.l.push({ x: p.x, y: p.y, n: HD[p.img] ? p.img : base(p.img), i: Q.l.length, da: 0, pugno: 0, fino: .5 + Math.random() * .7, mescola: 1, seme: Math.random() * 9, orma: 0 });
    const medio = Q.l.reduce((q, a) => q + a.x, 0) / Q.l.length, fondo = DALFONDO.test(m.stanza.bg);
    for (const a of Q.l) {
      const q = HD[a.n] && HD[a.n].c[0]; if (!q || !pronta(img('hd/' + HD[a.n].f))) continue; a.da += s; if (alMuseo() && a.da < SALTO) { scende(a); continue; } const dura = 1.05, u0 = fondo ? Math.max(0, Math.min(1, (a.da - a.i * .3) / dura)) : 1; if (u0 <= 0) continue; const u = 1 - Math.pow(1 - u0, 1.7), passi = u0 * 3.5;
      a.fino -= s; if (a.fino <= 0 && u0 >= 1) { a.pugno = 1 - a.pugno; if (!a.pugno) manganello(a); a.mescola = 0; a.fino = a.pugno ? .22 + Math.random() * .3 : Math.random() < .3 ? 1.1 + Math.random() * 1.3 : .3 + Math.random() * .25; } a.mescola = Math.min(1, a.mescola + s / .11);
      const n = Math.floor(passi); if (n > a.orma && u0 < 1) { a.orma = n; passoDiAltri('polizia', a.x + 24, a.y + 62, .9); }
      const t = orologio / 1000 + a.seme, z = .74 + .26 * u, X = a.x + q[4] + q[6] / 2 + (medio - a.x) * .55 * (1 - u), Y = a.y + q[5] + q[7] - 5 * (1 - u) - Math.abs(Math.sin(passi * Math.PI)) * 1.1 * (1 - u0 * .4), piega = u0 < 1 ? Math.sin(passi * Math.PI) * .022 : Math.sin(t * .9) * .006 + Math.sin(t * .37) * .005;
      if (u0 >= .2) macchia(g, X + 1, a.y + q[5] + q[7] - 5 * (1 - u) - .4, 21 * z, 3.6 * z, .5 * u);
      g.save(); g.globalAlpha = Math.min(1, u0 / .22); g.translate(X * k, Y * k); g.rotate(piega); g.scale(z, z * (1 + .004 * Math.sin(t * 1.7))); g.translate(-(a.x + q[4] + q[6] / 2) * k, -(a.y + q[5] + q[7]) * k);
      hdCella(g, a.n, a.pugno, a.x, a.y, k); if (a.mescola < 1) { g.globalAlpha = 1 - a.mescola; hdCella(g, a.n, 1 - a.pugno, a.x, a.y, k); } g.restore();
    }
  }
  /* Chan che apre: nel 1992 la saracinesca spariva in tre pezzi e il cartello di colpo. Qui si arrotola, il cartello scende sotto il banco e lui si tira su da dietro */
  let bottega = null;
  function apertura(L, H) {
    if (!H || S0() !== 'hotsushi') { bottega = null; return L; } const c = n => m.zone.find(z => z.n === n && z.k === 'A'), vede = n => { const z = c(n); return !!(z && m.visibile(z)); };
    if (!bottega || bottega.stanza !== m.nome || orologio - bottega.t > 600) bottega = { stanza: m.nome, visti: {}, su: null, giu: null, alza: null }; const B = bottega, s0 = B.t === undefined; B.t = orologio;
    for (const [n, k] of [['sara1', 'su'], ['cartello', 'giu'], ['mette', 'alza']]) { const v = vede(n); if (!s0 && B[k] === null && (n === 'mette' ? v && !B.visti[n] : !v && B.visti[n])) B[k] = orologio; B.visti[n] = v; }
    const parte = (q, dura) => q === null ? 1 : Math.min(1, (orologio - q) / dura), q = parte(B.su, 1250), u = q * q * (3 - 2 * q) + .012 * Math.sin(q * 40) * (1 - q), g0 = parte(B.giu, 520), scende = g0 * g0;
    const pezzo = (n, dy, y0, y1) => { const z = c(n), nome = z && nomeHD(z, z.chiave, z.img); if (!z || !HD[nome]) return; g.save(); g.beginPath(); g.rect(0, y0 * k, 80 * k, (y1 - y0) * k); g.clip(); if (/^sara/.test(n)) { g.beginPath(); [[13, 50], [52.4, 50], [52.4, 117], [13, 119.4]].forEach(([a, b]) => g.lineTo(a * k, (b + dy) * k)); g.clip(); } hdCella(g, nome, 0, z.x, z.y + dy, k); g.restore(); };
    if (B.giu !== null && g0 < 1) pezzo('cartello', scende * 28, 100, 142.3);
    if (B.su !== null && q < 1) for (const n of ['sara2', 'sara3']) pezzo(n, -64 * u, 64.5, 127);
    return B.su === null || q >= 1 ? L : L.filter(a => !/^sara\d$/.test(a.n));
  }
  const S0 = () => m.stanza.bg;
  function figura(o, chiave, nome, t, H) {
    const da = bottega && o.n === 'mette' && bottega.alza !== null ? (orologio - bottega.alza) / 620 : 1; if (da >= 1) return figuraIntera(o, chiave, nome, t, H);
    const u = 1 - Math.pow(1 - da, 3), q = HD[nomeHD(o, chiave, nome)], b = q && q.c[0] ? o.y + q.c[0][5] + q.c[0][7] : o.y + o.h; g.save(); g.beginPath(); g.rect(0, 0, 320 * k, b * k); g.clip(); g.translate(0, (1 - u) * 34 * k); figuraIntera(o, chiave, nome, t, H); g.restore();
  }
  function figuraIntera(o, chiave, nome, t, H) {              // H = stanza ridisegnata; Q = figura ridisegnata, anche in una stanza del 1992
    nome = nomeHD(o, chiave, nome); if (H && nome === 'disk2/pallina' && o.k === 'A') return; const Q = H || (imp.hd && !!HD[nome]);
    const io = o.yourself && vita.chi === o.img && Q; const [x, y] = io ? [vita.x, vita.y] : Q ? posto(o, t) : [o.x, o.y], w = o.w, h = o.h; if (x > 330 || x + w < -10) return;
    const liv = o.f.NOMASKED ? 3 : livello(o.y + h), M = maschera(), copre = liv < 3 && M && M.livelli[liv], c = copre ? ga : g, fr = Q ? fotogrammaHD(o, nome) : o.fr;
    if (copre) { ga.globalCompositeOperation = 'source-over'; ga.clearRect((x - 16) * k, (y - 16) * k, (w + 32) * k, (h + 52) * k); }
    const sua = !io && H && window.OSSA && Object.values(OSSA).some(q => q.chi && q.chi[nome] && q.chi[nome][o.fr]);
    const via = !io && H && LONTANI[nome] && typeof Scheletro !== 'undefined' && Scheletro.pronto(LONTANI[nome][0]);
    if (io) ombraVita(c); else if (sua || via || H && BALLO[nome] && m.stanza.bg === 'night') ; else if (H && MEZZI[nome]) ; else if (Q && o.f.CHARACTER && HD[nome]) ombra(x + w / 2, y + h - 1, 11, c); else if (H) sotto(nome, fr, x, y, c);      // sullo stesso strato della figura: cio' che copre lei copre anche l'ombra
    const gente = !io && H && HD[nome] && (o.f.CHARACTER || HD.passo[nome] || GENTE.test(nome));
    if (io) scheletro(c, H); else if (via && lontano(c, o, nome, x, y)) ; else if (H && ballo(c, o, nome, x, y) || H && veicolo(c, o, nome, x, y)) ; else if (gente && comparsa(c, o, nome, x, y)) ; else if (gente) persona(c, o, nome, fr, x, y); else if (!(Q && hdCella(c, nome, fr, x, y, k))) pixel(c, chiave, o.fr, Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k));
    if (copre) {
      const i = img(H ? 'hd/' + nomeMaschera(H, m.stanza, m.nome) + liv + '.webp' : 'orig/' + M.img + '_' + liv + '.png');
      const X = Math.max(0, x - 16), Y = Math.max(0, y - 16), W = Math.min(320, x + w + 16) - X, A = Math.min(200, y + h + 36) - Y; if (W <= 0 || A <= 0) return;
      if (pronta(i)) { ga.globalCompositeOperation = 'destination-out'; ga.drawImage(velata(i, H), X * k, Y * k, W * k, A * k, X * k, Y * k, W * k, A * k); }
      g.drawImage(appoggio, X * k, Y * k, W * k, A * k, X * k, Y * k, W * k, A * k);
    }
  }
  /* gli altri personaggi, seduti o fermi: il disegno e' un corpo elastico. Il petto si gonfia, il peso si sposta, la testa si muove per conto suo e chi parla annuisce;
     quando cambia posa la vecchia scivola nella nuova con un piccolo slancio, e la luce e' quella della stanza */
  const GENTE = /(^|\/)(ominosumo|segretaria|segretario|volantino|max|kos|barman|guanti|chan|mette|police|punka|punko|punkosu|cuoco|sento|suicida|direttore|giornalaio|pazza[123]|portiere|telefona|secondo|figaro|imperatore|cameriera|giocatore|guru|seduta|seduto|drkised|dinoseduto|dinoing|pufpuf|pacca|impalati|robot|losco|rice[12]|sgocciola|asciuga|bacio|diva|manol|manor|vecchio)$/;
  const SEDUTI = /(segretaria|max|kos|barman|chan|mette|punk|cuoco|sento|direttore|giornalaio|portiere|imperatore|seduta|seduto|drkised|figaro|giocatore|diva)$/, RIGIDI = /robot$/;
  let intinta = null, seconda = null; const mezzo = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function tela2(c, W, A) { if (c.width < W) c.width = W; if (c.height < A) c.height = A; const e = c.getContext('2d'); e.setTransform(1, 0, 0, 1, 0, 0); e.globalAlpha = 1; e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, W, A); return e; }
  function persona(c, o, nome, fr, x, y) {
    const C = HD[nome].c, q = C[fr]; if (!q) return; let V = o._corpo; if (!V || V.nome !== nome || V.stanza !== m.nome || orologio - V.t > 500) V = o._corpo = { nome, stanza: m.nome, fr, prima: null, da: 9, n: 1 + Math.random() * 9, t: orologio, parla: 0, colpo: 0, vel: 0, luce: null };
    const s = Math.min(.06, (orologio - V.t) / 1000); V.t = orologio; const mov = (o._mov || 0) > .3, f = m.modale, di = f && f.tipo === 'dialogo' && f.zona && (f.zona === o || f.zona.n === o.n) && parlaLui(f) ? 1 : 0;
    const duo = HD.dialogo && nome === 'disk3/max' ? 'max' : HD.dialogo && nome === 'disk3/kos' ? 'kos' : ''; if (nome === 'disk3/barman' && HD.barista || duo) fr = V.fr = 0; if (fr !== V.fr) { V.prima = V.da > .05 || !C[V.prima] ? V.fr : V.prima; V.fr = fr; V.da = 0; V.vel += mov ? 0 : 5; } V.da += s; V.parla += (di - V.parla) * (1 - Math.exp(-s / .2)); V.vel += (-V.colpo * 190 - V.vel * 13) * s; V.colpo += V.vel * s;
    const u = mov ? 1 : Math.min(1, V.da / .15), P0 = u < 1 && C[V.prima] ? C[V.prima] : null, P = 6, L0 = luceFigura(x + q[4] + q[6] / 2, y + q[5] + q[7] - 40, y + q[5] + q[7] - 2);
    const x0 = Math.min(q[4], P0 ? P0[4] : 1e3) - P - (nome === 'disk3/barman' ? 3 : nome === 'disk2/giocatore' ? 4 : 0), y0 = Math.min(q[5], P0 ? P0[5] : 1e3) - P, x1 = Math.max(q[4] + q[6], P0 ? P0[4] + P0[6] : -1e3) + P, y1 = Math.max(q[5] + q[7], P0 ? P0[5] + P0[7] : -1e3) + (nome === 'disk3/barman' && HD.barista ? 20 : P), W = Math.ceil((x1 - x0) * k), A = Math.ceil((y1 - y0) * k);
    intinta = intinta || document.createElement('canvas'); seconda = seconda || document.createElement('canvas'); const e = tela2(intinta, W, A);
    if (P0) { e.globalAlpha = 1 - mezzo(u); hdCella(e, nome, V.prima, -x0, -y0, k); e.globalCompositeOperation = 'lighter'; e.globalAlpha = mezzo(u); }      // le due pose si sommano al pixel: niente figura trasparente a meta' passaggio
    const gioca2 = nome === 'disk2/giocatore' && HD.pezzi && pronta(img('hd/' + HD.pezzi.f)) && Palline.giocatore(e, k, C[0][4] - x0, C[0][5] - y0, img('hd/' + HD.pezzi.f), HD.pezzi.p);      // il giocatore del pacinko si muove a tempo con le sue palline
    const bar = nome === 'disk3/barman' && !P0 && barista(e, k, C[0][4] - x0, C[0][5] - y0); if (!bar && !gioca2 && !(duo && !P0 && duetto(e, k, C[0][4] - x0, C[0][5] - y0, duo)) && !hdCella(e, nome, fr, -x0, -y0, k)) return hdCella(c, nome, fr, x, y, k); e.globalAlpha = 1; const X = x + q[4] + q[6] / 2, Y = y + q[5] + q[7];
    if (L0) { const z = tela2(seconda, W, A); z.drawImage(intinta, 0, 0, W, A, 0, 0, W, A); const G = e.createLinearGradient(0, P * k, 0, A - P * k), v = l => 'rgb(' + l.map(z => Math.min(255, z * 255) | 0) + ')'; G.addColorStop(0, v(L0.a)); G.addColorStop(.6, v(L0.a)); G.addColorStop(.93, v(L0.b)); G.addColorStop(1, v(L0.b.map(z => z * .8))); e.globalCompositeOperation = 'multiply'; e.fillStyle = G; e.fillRect(0, 0, W, A); e.globalCompositeOperation = 'destination-in'; e.drawImage(seconda, 0, 0, W, A, 0, 0, W, A); }
    // strisce orizzontali sottili, ognuna spostata e allargata del suo: insieme fanno una figura che si piega
    const alt = q[7], t = orologio / 1000 + V.n * 7, vivo = mov || HD[nome].fermo ? .25 : RIGIDI.test(nome) ? .45 : 1, sed = SEDUTI.test(nome), testa = Math.min(12.5 * (alt < 36 && !sed ? .5 : 1), alt * .42), collo = 1 - testa / alt, taglia = Math.min(1, alt / 46) * .5 + .5;
    const resp = Math.sin(t * 1.85 + Math.sin(t * .31) * .6), peso = (Math.sin(t * .47) * .6 + Math.sin(t * .83 + 1.3) * .4) * (sed ? .45 : 1), par = V.parla, cenno = Math.sin(t * 4.3) * (.5 + .5 * Math.sin(t * 1.1)) + Math.sin(t * 7.1) * .25, gira = (Math.sin(t * .61 + 2) * .7 + Math.sin(t * 1.27) * .3) * vivo * .035 + par * (Math.sin(t * 2.7) * .045 + cenno * .02);
    const su = h => (resp * .30 * vivo * mezzo((h - .3) / .35) + V.colpo * 1.5 * mezzo(h / .7) + par * cenno * .32 * mezzo((h - collo + .06) / .1)) * taglia, lato = h => (peso * .55 * vivo * mezzo(h / .75) * h + par * Math.sin(t * 1.9) * .5 * h * h) * taglia + gira * Math.max(0, h - collo) * alt, largo = h => 1 + (resp * .011 * vivo + V.colpo * -.02) * Math.exp(-Math.pow((h - (sed ? collo - .22 : .68)) / .13, 2));
    const passo = Math.max(1, Math.round(k * .5)), N = Math.ceil(A / passo), cx = (q[4] + q[6] / 2 - x0) * k, base = (q[5] + q[7] - y0) * k; c.save(); c.imageSmoothingEnabled = true; const dove = r => { const h = Math.max(0, Math.min(1.1, (base - r) / k / alt)); return r - su(h) * k; };
    let y2 = dove(0); for (let i = 0; i < N; i++) { const r = i * passo, r2 = Math.min(A, r + passo), h = Math.max(0, Math.min(1.1, (base - (r + r2) / 2) / k / alt)), a = y2, b = y2 = dove(r2), g = largo(h), px = X * k + lato(h) * k - cx * g, extra = Math.min(1, A - r2); c.drawImage(intinta, 0, r, W, r2 - r + extra, px, Y * k - base + a, W * g, (b - a) + extra); }
    c.restore(); if (bar) fumo(c, x + C[0][4] + barista.brace[0] - 6, y + C[0][5] + barista.brace[1]);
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
    const trova = n => D.immagini[S.disk + '/' + n] ? S.disk + '/' + n : m ? m.trova(n) : null;
    if (scena) {
      if (S.bg === 'pacinko' && imp.hd && HD.pezzi) { l.add('hd/' + HD.pezzi.f); for (const n of ['chiodo_0', 'chiodo_1', 'chiodo_2', 'chiodo_3', 'chiodo_4', 'chiodo_5', 'lancio', 'vinto', 'cascata']) prepara('ev_' + n + '.ogg'); }
      if (S.bg === 'night' && imp.hd && HD.barista) l.add('hd/' + HD.barista.f); if (S.bg === 'night' && imp.hd && typeof Scheletro !== 'undefined') Scheletro.prepara(); if (S.bg === 'intsushi' && imp.hd && HD.dialogo) l.add('hd/' + HD.dialogo.f);
      const M = D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[S.disk + '/' + S.bg], b = trova(S.bg + '.bkgnd');
      if (H) l.add('hd/' + H.bg); else if (b) l.add('orig/' + D.immagini[b][0]);
      for (let i = 0; i < 3; i++) if (M && M.livelli[i]) l.add(H ? 'hd/' + nomeMaschera(H, S, m && S === m.stanza ? m.nome : '') + i + '.webp' : 'orig/' + M.img + '_' + i + '.png');
    }
    const C = HD.cicli && HD.cicli[S.disk + '/' + S.bg]; if (scena && !H && C) l.add('hd/' + C.f);
    if (!scena) for (const z of S.z) for (const d of [z.loc, ...(z.c || []).map(q => q.c === 'LOCATION' && q.a[0])]) if (d && /\.slide\./i.test(d)) { const n = d.toLowerCase().split('.')[0], v = imp.hd && HD.vignette && HD.vignette[n]; if (v) l.add('hd/' + v); else metti(trova(n), '', ''); }
    for (const z of S.z) { const vicino = z.k !== 'A' && (z.t === 'EXAMINE' || z.t === 'SPEAK'); if (!z.img && scena) metti(null, '', z.n); if (z.img && z.img !== 'yourself' && vicino !== !!scena) metti(trova(z.img), z.img, z.n); if (!scena) for (const n of [z.tf, z.t === 'SPEAK' && z.img + '.talk']) if (n && trova(n)) { metti(trova(n), n, ''); for (const f of bocche(trova(n))) l.add(f); } }
    return l;
  }
  function bocche(v) { const L = imp.hd && Voce.lingua && HD.labbra, B = L && L[v]; return !B ? [] : B.come ? [...new Set(B.come.flatMap(q => bocche(q[0])))] : B.f ? ['hd/' + B.f] : []; }      // i fogli delle labbra: pronti prima che il ritratto parli
  function carica(p, presto) {                                  // vero quando l'immagine si puo' disegnare senza attese (o manca del tutto)
    if (decodificate.has(p)) return true; const i = img(p, presto); if (!i._chiesta) { i._chiesta = true; const f = () => decodificate.add(p), poi = () => setTimeout(f, 300); if (pronta(i)) poi(); else i.addEventListener('load', poi, { once: true });   // a finestra nascosta decode() resta in sospeso: basta che sia arrivata
      const prova = n => i.decode().then(f, () => { if (pronta(i) || n > 2) f(); else setTimeout(() => { i.src = i.src; prova(n + 1); }, 150 * n); }); prova(1); } return false;
  }
  /* mentre si guarda il menu arriva gia' la prima stanza: chi preme Comincia non deve aspettare */
  let anticipata = false; function anticipa() {
    if (anticipata || navigator.connection && navigator.connection.saveData) return; anticipata = true; const S = D.stanze['doughit/' + Motore.INIZI.prologo.split('.')[0]], h = imp.hd && HD.dough; if (!S) return;
    const L = [...servono(S, true), ...(h ? ['hd/' + h.f] : [])]; let n = L.length; window.PRIMA_SCENA = n > 0; const meno = () => { if (!--n) dispatchEvent(new Event('scena')); };
    for (const p of L) { carica(p, true); const i = img(p); if (i.complete) setTimeout(meno, 0); else { i.addEventListener('load', meno, { once: true }); i.addEventListener('error', meno, { once: true }); } }
  }
  function stanzaPronta(ora) {
    const c = m.nome + '|' + imp.hd + '|' + m.pg.img; if (c === mostrata) return true;
    if (c !== chieste) { chieste = c; attesaDa = ora; lista = [...servono(m.stanza, true)]; const h = imp.hd && HD[m.pg.img], o = D.immagini[m.pg.chiave || 'disk0/' + m.pg.img]; if (h) lista.push('hd/' + h.f); else if (o) lista.push('orig/' + o[0]); }
    const mancano = lista.filter(p => !carica(p, true)).length, corpi = imp.hd && window.IN_ARRIVO > 0 && !(m.modale && m.modale.tipo === 'commento') ? 1 : 0, manca = mancano || corpi && ora - attesaDa < 6000; if (manca && ora - attesaDa < 15000) { const A = $('arrivo'); A.firstChild.textContent = tr('Sto preparando la scena…'); A.lastChild.firstChild.style.width = Math.round(100 * (1 - (mancano + corpi) / (lista.length + 1))) + '%'; palco.classList.add('carica'); return false; }
    const altra = !mostrata.startsWith(m.nome + '|'); mostrata = c; palco.classList.remove('carica'); if (altra && !(m.pausa && m.pausa.tipo === 'dissolve')) { palco.classList.remove('entra'); void palco.offsetWidth; palco.classList.add('entra'); }
    const S = m.stanza; setTimeout(() => {              // con calma: ritratti e schede di qui, poi le stanze vicine
      if (!m || m.stanza !== S) return; for (const p of servono(S, false)) carica(p); const v = mioVolto(); if (v) { const h = imp.hd && (HD[v] || HD[base(v)]); carica(h ? 'hd/' + h.f : 'orig/' + D.immagini[v][0]); for (const f of bocche(v)) carica(f); }
      for (const z of S.z) if (z.loc) { const q = D.stanze[m.chiaveStanza(z.loc.toLowerCase().split('.')[0])]; if (q && q.bg) for (const p of servono(q, true)) carica(p); }
    }, 250);
    return true;
  }
  function disegna(t) {
    if (!m || !m.stanza) return; const H = hdStanza(), S = m.stanza, W = tela.width, A = tela.height;
    const b = m.trova(S.bg + '.bkgnd'), i = H ? img('hd/' + H.bg) : b && img('orig/' + D.immagini[b][0]);
    const vasca = H && m.zone.find(z => z.img === 'fontana' && z.stanza === m.nome && z.r && !z.f.REMOVE), nVasca = vasca && nomeHD(vasca, vasca.chiave, vasca.img), qVasca = nVasca && HD[nVasca] && img('hd/' + HD[nVasca].f);      // la fontana fa parte dello sfondo: cosi' la sua acqua puo' muoversi
    const nuovo = p => HD[p.img] ? p.img : HD[base(p.img)] ? base(p.img) : null, T = (m.timbri || []).filter(p => p.stanza === m.nome && !(H && AGENTE.test(p.img))), si = i && pronta(i), firma = [i && i.src, si, W, A, m.foglio, T.length + '/' + (T.length ? T[T.length - 1].x + ':' + T[T.length - 1].fr : ''), m.stanza === cicloDi && cicloFase, vasca ? pronta(qVasca) : '', T.every(p => pronta(img(H && nuovo(p) ? 'hd/' + HD[nuovo(p)].f : 'orig/' + D.immagini[p.img][0])))].join();
    if (firma !== fondoFatto) {                          // lo sfondo si ridisegna solo quando cambia
      fondoFatto = firma; if (si) { gf.imageSmoothingEnabled = !!H; gf.imageSmoothingQuality = 'high'; gf.drawImage(i, 0, 0, W, A); } else { gf.fillStyle = '#17121c'; gf.fillRect(0, 0, W, A); }
      if (!H) coloriVivi(); if (m.foglio !== null) foglio(H);
      if (vasca) hdCella(gf, nVasca, 0, vasca.r[0], vasca.r[1], k);
      for (const p of T) { if (p.maschera && /titledesk$/.test(m.nome)) continue; const q = D.immagini[p.img]; if (H && nuovo(p) && hdCella(gf, nuovo(p), p.fr, p.x, p.y, k)) continue; pixel(gf, p.img, p.fr, p.x * k, p.y * k, q[1] * k, q[2] * k); }
    }
    if (window.Vivo) Vivo.sfondo(H && S.disk + '/' + (vasca ? S.bg === 'parco2' ? 'fontana2' : 'fontana' : S.bg), W, A, oraVivo / 1000);
    if (m.segni.length) matita(H, T.find(p => p.maschera), nuovo);
    g.clearRect(0, 0, W, A);
    if (H) pattuglia();
    // prima porte e contenitori, poi gli oggetti da prendere, che cosi' non restano nascosti (accendino nel cubo)
    const chiuse = m.zone.filter(z => z.t === 'DOOR' && z.f.CLOSED && !z.f.REMOVE && z.k === 'Z' && z.stanza === m.nome && z.r && z.chiave), coperto = z => z.t === 'GET' && chiuse.some(p => { const a = Math.min(z.r[2], p.r[2]) - Math.max(z.r[0], p.r[0]), b = Math.min(z.r[3], p.r[3]) - Math.max(z.r[1], p.r[1]); return a > 0 && b > 0 && a * b > .7 * (z.r[2] - z.r[0]) * (z.r[3] - z.r[1]) && m.zone.indexOf(p) > m.zone.indexOf(z); });      // dietro una tenda o porta chiusa: nell'originale la porta era disegnata dopo
    for (const tipo of ['DOOR', 'GET']) for (const z of m.zone) if (z.t === tipo && z !== vasca && z.k === 'Z' && z.stanza === m.nome && (z.chiave || H && HD[nomeHD(z)]) && z.r && !z.f.REMOVE && (z.t === 'DOOR' || z.t === 'GET') && !coperto(z)) {
      const fr = z.t === 'DOOR' ? (z.f.CLOSED ? 0 : 1) : 0; if (z.chiave && fr >= z.quanti) continue;
      if (H) sotto(nomeHD(z, z.chiave, z.img), fr, z.r[0], z.r[1]);
      if (!(H && hdCella(g, nomeHD(z, z.chiave, z.img), fr, z.r[0], z.r[1], k))) pixel(g, z.chiave, fr, z.r[0] * k, z.r[1] * k, z.w * k, z.h * k);
    }
    if (H) dipinti(); plastico(H, t); if (onAir) spiaRadio(); if (H && S.bg === 'pacinko') Palline.sala(g, k, m.nome, m.modale || calmo ? 0 : prossimoDt / 1000, suonaPalline); if (S.bg !== 'pacinkoexa') Palline.esci();
    const L = m.animazioni().filter(a => m.visibile(a) && a.chiave && !sostituita(a) && !(H && H.nascondi && H.nascondi[a.n] && m.animazioni().some(b => b.n === H.nascondi[a.n] && m.visibile(b)))); if (m.visibile(m.pg)) L.push(m.pg);
    const prof = S.bg !== 'metro' ? a => a.z : a => a.n === 'barra' ? 159 : a.yourself && a.z > 100 ? a.y + a.h : a.z;      // tornello: chi e' sulla banchina sta dietro la sbarra, chi e' uscito le passa davanti
    let fila = apertura(L, H).sort((p, q) => prof(p) - prof(q)); if (H && S.bg === 'plaza2' && !calmo && window.MEZZI3D) fila = Traffico.scena(g, k, prossimoDt / 1000, fila, a => [a.x + (a.w >> 1), a.y + a.h], suonaTraffico);      // Subo: auto e furgoni, ognuno al suo posto davanti o dietro alle persone
    for (const a of fila) if (a.mezzo) Traffico.mezzo(g, k, a.mezzo); else figura(a, a.yourself ? a.chiave || 'disk0/' + a.img : a.chiave, a.img, t, H);
    if (H && S.bg === 'night' && window.Vivo) luceBar(L, W, A); if (H && S.bg === 'hotsushi' && window.Vivo) luceChan();
    if (H && S.bg === 'pacinkoexa' && L.some(a => a.n === 'pallina')) { const F = m.flagLocali(); Palline.vicino(g, k, S, m.modale ? 0 : prossimoDt / 1000, !F.has('VINTO') || F.has('VINCI'), 4.7, suonaPalline); }
    grandi(L); effetti(W, A);
  }
  /* nel locale la luce cade anche su chi c'e': penombra viola, calore delle lampade sui tavoli e riflessi della palla, con la stessa sala in tre dimensioni di vivo.js (BAR).
     "source-atop" colora solo le figure gia' disegnate, mai lo sfondo */
  let chiazza = null; const trito = (x, y) => { const f = v => v - Math.floor(v); let a = f(x * 127.1), b = f(y * 311.7); const d = a * (a + 34.23) + b * (b + 34.23); a += d; b += d; return f(a * b); };
  function luceBar(L, W, A) {
    if (!chiazza) { chiazza = document.createElement('canvas'); chiazza.width = chiazza.height = 64; const c = chiazza.getContext('2d'), q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,246,255,1)'); q.addColorStop(.45, 'rgba(240,220,255,.75)'); q.addColorStop(1, 'rgba(210,180,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }
    const t = oraVivo / 1000 % 3600, giro = t * .13, F = 280, U = .2417; g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(24,6,48,.20)'; g.fillRect(0, 0, W, A);
    for (const [x, y, r, c, a] of [[52, 158, 46, '255,178,92', .24], [168, 179, 46, '255,178,92', .24], [40, 60, 150, '150,96,255', .10 + .05 * Math.sin(t * .5)], [285, 60, 130, '190,90,255', .10 + .05 * Math.sin(t * .43 + 2)]]) { const q = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); q.addColorStop(0, 'rgba(' + c + ',' + a + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect((x - r) * k, (y - r) * k, 2 * r * k, 2 * r * k); }
    for (const a of L) { if ((a.n === 'donna' || a.n === 'balla') && ballo.W && ballo.W.vivo > .3) continue;      // chi balla ha le sue luci
                                                          // ogni figura e' un piano dritto alla profondita' dei suoi piedi
      const io = a.yourself && vita.chi === a.img, x0 = io ? vita.x : a.x, y0 = io ? vita.y : a.y, piede = Math.min(215, y0 + a.h), z = piede > 119 ? F / (piede - 20) : 2.83, dz = z - 2.35, v = Math.sign(dz) || 1; if (Math.abs(dz) < .02) continue;
      g.save(); g.beginPath(); g.rect((x0 - 4) * k, (y0 - 6) * k, (a.w + 8) * k, (a.h + (ballo.W && ballo.W.stanza === m.nome && ballo.W.vivo > .02 ? 5 : 12)) * k); g.clip();      // durante il numero le luci del sipario non sbordano su chi balla
      for (let r = -5; r <= 4; r++) { const n = Math.max(4, Math.floor(26 * Math.cos(r * U) + .5)); for (let id = 0; id < n; id++) { const h = trito(id + 2, r + 11); if (h < .3) continue; const lo = id / n * 2 * Math.PI + giro, c = Math.cos(r * U), dx = Math.sin(lo) * c, dy = Math.sin(r * U), d = Math.cos(lo) * c; if (d * v < .08) continue;
        const l = dz / d, X = 160 + (.634 + dx * l) * F / z, Y = 20 - (-.0755 + dy * l) * F / z, R = Math.min(9, Math.max(1.3, .24 * U * l * F / z * 1.5)); if (X < x0 - 8 || X > x0 + a.w + 8 || Y < y0 - 8 || Y > piede + 8) continue;
        g.globalAlpha = Math.min(.62, .62 * (.55 + .45 * Math.sin(t * .9 + h * 40)) / (.6 + l * .5)); g.drawImage(chiazza, (X - R) * k, (Y - R) * k, 2 * R * k, 2 * R * k); } }
      g.restore();
    }
    g.restore();
  }
  /* le tre lampade sopra la bottega scaldano anche Chan, la saracinesca e chi si ferma davanti al banco (le stesse di vivo.js, CHAN) */
  function luceChan() {
    const t = oraVivo / 1000; g.save(); g.globalCompositeOperation = 'source-atop'; g.beginPath(); g.rect(0, 40 * k, 76 * k, 105 * k); g.clip();
    const o = g.createLinearGradient(0, 88 * k, 0, 123 * k); o.addColorStop(0, 'rgba(34,14,6,.10)'); o.addColorStop(1, 'rgba(34,14,6,0)'); g.fillStyle = o; g.fillRect(13 * k, 64 * k, 43 * k, 59 * k);
    g.globalCompositeOperation = 'source-atop'; [[6.8, 0], [31.1, 7], [55.2, 14]].forEach(([x, s]) => { const f = .95 + .05 * Math.sin(t * 1.7 + s) * Math.sin(t * .6 + s), q = g.createRadialGradient(x * k, 46 * k, 4 * k, x * k, 58 * k, 74 * k); q.addColorStop(0, 'rgba(255,196,104,' + (.26 * f).toFixed(3) + ')'); q.addColorStop(.45, 'rgba(255,178,84,' + (.075 * f).toFixed(3) + ')'); q.addColorStop(1, 'rgba(255,160,70,0)'); g.fillStyle = q; g.beginPath(); g.moveTo((x - 6) * k, 44 * k); g.lineTo((x + 6) * k, 44 * k); g.lineTo((x + 62) * k, 145 * k); g.lineTo((x - 62) * k, 145 * k); g.fill(); });
    g.restore();
  }
  /* la luce calda della scala parlante, che batte appena a tempo */
  function spiaRadio() { const z = m.zone.find(z => z.n === 'radio' && z.stanza === m.nome && !z.f.REMOVE); if (!z || m.zone.some(q => q.n === 'dispensa' && q.f.CLOSED && !q.f.REMOVE)) return; const x = (z.r[0] + 12) * k, y = (z.r[1] + 13) * k, t = orologio / 1000, r = 9 * k, a = .30 + .07 * Math.sin(t * 8.4) * Math.sin(t * 2.1), G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, 'rgba(255,206,110,' + a.toFixed(3) + ')'); G.addColorStop(1, 'rgba(255,170,60,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  /* l'esplosivo messo nel buco resta in vista, con la spia accesa, finche' non scoppia (nel 1992 spariva dalla borsa e basta) */
  function plastico(H, t) {
    const F = m.flagLocali(), c = n => m.zone.find(z => z.n === n && z.stanza === m.nome); let X0, Y0;
    if (/doughit\/fogne$/.test(m.nome)) { const b = c('buco'); if (!F.has('PUTPLASTIC') || !b || !b.f.REMOVE) return; X0 = 212.2; Y0 = 79.9; }
    else if (/doughit\/fognecelle$/.test(m.nome)) { const e = m.animazioni().find(q => q.n === 'explo'); if (!F.has('PUTEXPLO') || F.has('ESPLOSO') || e && m.visibile(e)) return; X0 = 201; Y0 = 150; } else return;
    if (!H) { pixel(g, 'disk1/plastic', 0, (X0 - 6) * k, (Y0 - 3) * k, 16 * k, 8 * k); return; }
    const i = img('hd/' + HD['disk1/plastic'].f), x = X0 * k, y = Y0 * k, u = k; if (!pronta(i)) return; g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(.7 * u, 1.1 * u, 5.6 * u, 4.5 * u, 0, 0, 7); g.fill(); g.rotate(-.07); g.imageSmoothingQuality = 'high'; g.drawImage(i, -5.6 * u, -4.3 * u, 11.2 * u, 8.6 * u);
    if (t % 900 < 450) { const X = -3.3 * u, Y = -2.35 * u, q = g.createRadialGradient(X, Y, 0, X, Y, 3.2 * u); q.addColorStop(0, 'rgba(255,120,90,.95)'); q.addColorStop(.25, 'rgba(255,40,20,.55)'); q.addColorStop(1, 'rgba(255,30,10,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(X - 3.2 * u, Y - 3.2 * u, 6.4 * u, 6.4 * u); }
    g.restore();
  }
  // ---------- effetti nuovi: scoppi, spruzzi e scossoni (vivo.js) al posto dei pochi disegni dell'originale
  const SCOPPI = { boom: [32, 34, 62, 1], boomino: [16, 18, 34, .55], explosion: [32, 32, 50, .8] };      // centro, distanza del pavimento, grandezza
  const calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; let prossimoDt = 16, oraVivo = 0, mosso = false;
  const sostituita = a => !!(hdStanza() && alMuseo() && a.img === 'police' || hdStanza() && window.Vivo && SCOPPI[a.img] && !(a.img === 'explosion' && a.fr === 5));
  function grandi(L) {
    if (!window.Vivo) return; const S = m.stanza, H = hdStanza();
    for (const a of m.animazioni()) {
      const q = SCOPPI[a.img] || a.img === 'tuffo'; if (!q) continue; const su = m.visibile(a) && a.stanza === m.nome;
      if (su && !a._scoppiato && H) { a._scoppiato = true; if (a.img === 'tuffo') Vivo.spruzzo(a.x + a.w / 2, a.y + a.h * .7, 1); else if (!(a.img === 'explosion' && (a.fr === 5 || Vivo.attivi))) Vivo.scoppio(a.x + q[0], a.y + q[1], a.y + q[2] + 14, q[3]); } else if (!su) a._scoppiato = false;
    }
    if (grandi.dove !== m.nome) { grandi.dove = m.nome; Vivo.ferma(); }
    const x = Vivo.effetti(g, k, prossimoDt); if (x > .05 && !calmo) { const t = performance.now() / 1000, d = 'translate(' + (Math.sin(t * 71) * x * k * tela.clientWidth / tela.width).toFixed(1) + 'px,' + (Math.cos(t * 59) * x * .7 * k * tela.clientWidth / tela.width).toFixed(1) + 'px) scale(1.035)'; for (const c of [tela, fondo, $('vivo')]) c.style.transform = d; mosso = true; } else if (mosso) { for (const c of [tela, fondo, $('vivo')]) c.style.transform = ''; mosso = false; }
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
      const e = ombraBuio.getContext('2d'); e.globalCompositeOperation = 'copy'; const B = ballo.W, segue = hdStanza() && B && B.stanza === m.nome && orologio - B.t < 60 && !(m.pausa && m.pausa.tipo === 'faro'); e.fillStyle = 'rgba(4,0,10,' + (.5 + (segue ? .16 * B.vivo : 0)) + ')'; e.fillRect(0, 0, W, A);
      if (m.faro || segue) { const z = m.cerca('police'), w = z && z.w || 48, h = z && z.h || 64, H = hdStanza(), [x, y] = segue ? [B.x - w / 2, B.y - 34 - h / 2] : m.faro; e.globalCompositeOperation = 'destination-out'; if (H || !z || !z.chiave) { e.save(); if (!m.faro) e.globalAlpha = B.vivo; e.translate((x + w / 2) * k, (y + h / 2) * k); e.scale(w / 2 * k * (segue ? 1.45 : 1), h / 2 * k * (segue ? 1.32 : 1)); const q = e.createRadialGradient(0, 0, 0, 0, 0, 1.12); q.addColorStop(0, '#000'); q.addColorStop(segue ? .62 : .82, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = q; e.beginPath(); e.arc(0, 0, 1.12, 0, 7); e.fill(); e.restore(); } else pixel(e, z.chiave, 0, x * k, y * k, w * k, h * k); }
      g.drawImage(ombraBuio, 0, 0);
    }
    luciPalco();
    if (m.esito) { g.textAlign = 'center'; g.lineJoin = 'round'; g.font = '700 ' + 11 * k + 'px "Trebuchet MS",sans-serif'; g.lineWidth = 2.4 * k; g.strokeStyle = '#17121c'; g.fillStyle = '#fff4d9'; m.esito.slice(0, 2).forEach((s, i) => { s = s.trim(); g.strokeText(s, 160 * k, (38 + 20 * i) * k, 312 * k); g.fillText(s, 160 * k, (38 + 20 * i) * k, 312 * k); }); }
    if (p && p.tipo === 'dissolve') { g.fillStyle = 'rgba(0,0,0,' + (1 - p.n / p.durata) + ')'; g.fillRect(0, 0, W, A); }
    if (p && p.tipo === 'scossa') { g.fillStyle = 'rgba(210,20,10,' + (.55 * Math.abs(Math.sin(p.n / p.durata * Math.PI * 3))) + ')'; g.globalCompositeOperation = 'multiply'; g.fillRect(0, 0, W, A); g.globalCompositeOperation = 'source-over'; }   // l'originale lampeggia a ogni fotogramma: qui tre onde lente, per non dare fastidio agli occhi
  }

  // le scritte fisse della pagina
  if (LINGUA.cod !== 'it') { document.title = tr(document.title); for (const e of document.querySelectorAll('#borsa,#borsa h2,#tasti button,#tasti span,#comandi button')) { for (const a of ['title', 'aria-label']) if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a))); if (!e.children.length) e.textContent = tr(e.textContent); } }

  // ---------- testi: accenti e apostrofi della tastiera Amiga
  const RESTA = new Set(['po', 'mo', 'va', 'fa', 'da', 'di', 'sta', 'to', 'be', 'cos', 'ca']);
  function bello(s) {
    if (LINGUA.cod !== 'it') return LINGUA.bello(s, m ? m.punti : 0);
    s = s.replace(/@@/g, '…').replace(/%s/g, m ? m.punti : 0).replace(/\s*\/\s*/g, '\n').replace(/([a-zàèéìòù])' +(?=[aeiouhàèéìòù])/gi, (t, a, p, q) => { const w = q.slice(0, p + 1).match(/[a-zàèéìòù]+$/i)[0].toLowerCase(); return /[bcdfglmnrstvz]$/.test(w) ? a + "'" : t; });
    s = s.replace(/([a-zàèéìòù]*)([aeiou])'(?![a-z])/gi, (t, a, v) => { const w = (a + v).toLowerCase(); if (RESTA.has(w)) return t; const acuto = /(ch|^n|^s|ventitr|tr)e$/.test(w); return a + ({ a: 'à', e: acuto ? 'é' : 'è', i: 'ì', o: 'ò', u: 'ù', A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' })[v]; });
    s = s.replace(/([a-zàèéìòù"][!?.] +)([a-zàèéìòù])/g, (t, p, l) => p + l.toUpperCase());
    s = s.trim(); const i = s.search(/[a-zàèéìòù]/i); return i >= 0 && i < 3 ? s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1) : s;
  }
  const etichetteOgg = {}; for (const q in D.stanze) for (const z of D.stanze[q].z) if (z.ic && z.l && !etichetteOgg[z.ic]) etichetteOgg[z.ic] = z.l;
  const nomeOgg = o => { const n = window.NOMI[o] || etichetteOgg[o] || o.toLowerCase(); return n[0].toUpperCase() + n.slice(1); };

  // ---------- suoni
  const canali = {}; let musica = null, bassa = 1;            // bassa: quanto resta di musica e ambienti mentre qualcuno parla
  const N = window.AUDIO_NUOVO || { musiche: {}, effetti: {}, stanze: {}, giro: 32 }, vive = new Set(); let sfumatura = 0;
  /* dal sito (http) i suoni passano dal mescolatore del browser: volumi che valgono anche su iPhone, posizione da sinistra a destra, eco del luogo e colpi precisi.
     Aprendo il gioco dal disco quella strada resta muta, quindi si usano i lettori normali */
  const CX = dalSito && (window.AudioContext || window.webkitAudioContext); let cx = null, uscita = null, stanzaEco = null, ecoDi = '';
  function sveglia() { if (!CX) return; if (!cx) { try { cx = new CX({ latencyHint: 'interactive' }); } catch (e) { return; } uscita = cx.createDynamicsCompressor(); uscita.threshold.value = -10; uscita.ratio.value = 4; uscita.connect(cx.destination); stanzaEco = cx.createConvolver(); stanzaEco.connect(uscita); const mio = cx; cx.onstatechange = () => { if (cx === mio && cx.state === 'running') { guasti.clear(); riprova(); } }; for (const n of ['tocco', 'niente', 'preso', 'moneta', 'carta']) prepara('nuovo_' + n + '.wav'); } if (cx.state !== 'running') cx.resume().catch(() => {}); }
  for (const q of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) document.addEventListener(q, () => { sveglia(); if (q !== 'pointerdown') { sblocca(); riprova(); if (tornato) controlla(); } }, true);
  /* iPhone: con la levetta del silenzioso il mescolatore tacerebbe e i lettori normali no; cosi' il gioco si sente sempre, come un video */
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* non si puo' scegliere */ }
  /* iPhone fa partire da solo soltanto un lettore gia' avviato con un tocco. Percio' musiche, ambienti ed effetti usano sempre gli stessi lettori: il primo tocco li avvia in silenzio, poi si cambia solo il file.
     Ognuno resta collegato al mescolatore una volta per tutte */
  const LETTORI = 16, lettori = [], SILENZIO = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  function lettoreNuovo() { const a = new Audio(); a.src = SILENZIO; collega(a); if (a._g) lettori.push(a); return a; }
  function sblocca() { if (!cx) return; while (lettori.length < LETTORI) if (!lettoreNuovo()._g) return; for (const a of lettori) if (!a._pronto && !a._T && !a._prova) { a._prova = true; const p = a.play(); if (p) p.then(() => { a._pronto = true; }, () => {}).then(() => { a._prova = false; }); } }
  const prendiLettore = () => cx && (lettori.find(a => !a._T && a._pronto) || lettori.find(a => !a._T)) || lettoreNuovo();
  function rendiLettore(a) { a._T = null; if (a.basta) { a.basta(); return; } a.onended = a.onerror = null; a.pause(); if (a._g) { a._g.gain.value = 0; a.loop = false; a.src = SILENZIO; } else a.src = ''; }
  /* cio' che dovrebbe suonare ed e' fermo (tocco mancante, telefonata, altra app) riparte; un effetto breve ormai passato si lascia perdere */
  function riprova() {
    if (document.hidden) return; if (onAir && onAir.a.paused) onAir.a.play().catch(() => {});
    for (const T of [...vive]) for (const a of T.el.slice()) if (a.paused && !a.ended && !a.error && !T.fermo) { if (T.lungo || performance.now() - T.nato < 800) a.play().then(() => { a._pronto = true; }, () => {}); else spegni(T); }
  }
  /* telefono: uscendo (altra scheda, notifica, chiamata) si mette tutto in pausa; al ritorno riparte, da solo se il telefono lo permette, altrimenti al primo tocco.
     Safari a volte dice che il mescolatore e' attivo ma il suo orologio e' fermo: allora si rifa' da capo */
  let tornato = false, controllo = 0;
  function esci() { if (!cx || !(navigator.maxTouchPoints > 0)) return; tornato = true; clearTimeout(controllo); controllo = 0; for (const T of vive) for (const a of T.el) a.pause(); if (onAir) onAir.a.pause(); cx.suspend().catch(() => {}); }
  function rientra() { if (document.hidden || !cx) return; sveglia(); riprova(); if (tornato) controlla(); }
  function controlla() {
    if (controllo) return; const c = cx; let da = 0; controllo = setTimeout(() => { da = c.currentTime; controllo = setTimeout(() => { controllo = 0; if (document.hidden || c !== cx) return;
      if (c.state === 'running' && c.currentTime > da) { tornato = false; riprova(); } else if (c.state === 'running' || navigator.userActivation && navigator.userActivation.isActive) rifaiAudio(); }, 350); }, 350);      // ne' fermo ne' attivo: si aspetta un tocco
  }
  function rifaiAudio() {
    const vecchio = cx, sec = ecoDi, accesa = !!onAir, lunghi = [...vive].filter(T => T.lungo && !T.fermo); Voce.zitta(); modaleVista = undefined; spegniRadio();
    for (const T of [...vive]) if (lunghi.includes(T)) { T.vita++; for (const a of T.el.concat(T.pronti)) if (a._T === T) rendiLettore(a); T.el = []; T.pronti = []; } else spegni(T);
    lettori.length = 0; cx = null; ecoDi = ''; vecchio.close().catch(() => {}); sveglia(); if (!cx) return; if (sec) eco(sec); sblocca(); for (const T of lunghi) T.riparti(); if (accesa) radio();
  }
  /* lo stesso guasto puo' capitare anche senza uscire dal gioco: ogni secondo si guarda se l'orologio dell'audio cammina */
  let orologioAudio = [null, -1, 0]; setInterval(() => {
    if (!cx || !gioca || document.hidden) { orologioAudio = [null, -1, 0]; return; } if (cx.state !== 'running') { cx.resume().catch(() => {}); riprova(); orologioAudio = [null, -1, 0]; return; }
    const [c, t, n] = orologioAudio, muto = c === cx && cx.currentTime === t; orologioAudio = [cx, cx.currentTime, muto ? n + 1 : 0]; if (muto && n >= 1) { orologioAudio = [null, -1, 0]; tornato = true; controlla(); }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) esci(); else rientra(); }); window.addEventListener('pagehide', esci); window.addEventListener('pageshow', rientra); window.addEventListener('focus', rientra);
  function metti(a, v) { if (a._g) a._g.gain.value = v; else a.volume = Math.min(1, v); }
  function collega(a) { if (!cx) return; try { a._g = cx.createGain(); a._g.gain.value = 0; cx.createMediaElementSource(a).connect(a._g).connect(uscita); a.volume = 1; } catch (e) { a._g = null; } }
  function eco(sec) { if (!cx || ecoDi === sec) return; ecoDi = sec; const n = Math.max(1, Math.round(cx.sampleRate * sec)), b = cx.createBuffer(2, n, cx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += ((Math.random() * 2 - 1) - y) * (.62 - .45 * u); d[i] = i < n * .004 ? 0 : y * Math.pow(1 - u, 2.6); } } stanzaEco.buffer = b; }
  /* colpi brevi (passi, gocce, uccelli, auto): gia' caricati prima di servire, cosi' partono nell'istante giusto */
  const colpi = {}, inCoda = []; let codaViva = false;
  /* aprendo il gioco dal disco i colpi si caricano in fila, e mentre una voce sta per partire la fila aspetta */
  function unoAllaVolta() { codaViva = true; if (Voce.attende) { setTimeout(unoAllaVolta, 120); return; } const a = inCoda.shift(); if (!a) { codaViva = false; return; } if (a.readyState > 2 || !a.paused) { unoAllaVolta(); return; } let fatto = false; const poi = () => { if (fatto) return; fatto = true; setTimeout(unoAllaVolta, 15); }; a.addEventListener('canplaythrough', poi, { once: true }); a.addEventListener('error', poi, { once: true }); setTimeout(poi, 1500); a.preload = 'auto'; a.load(); }
  function prepara(f) { if (colpi[f]) return colpi[f]; const c = colpi[f] = { b: null, l: [] }; if (cx) fetch('audio/' + f).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((si, no) => cx.decodeAudioData(b, si, no))).then(b => { c.b = b; }).catch(() => { delete colpi[f]; }); else if (!CX) for (let i = 0; i < 2; i++) { const a = new Audio(); a.preload = 'none'; a.src = 'audio/' + f; c.l.push(a); inCoda.push(a); if (!codaViva) unoAllaVolta(); } else delete colpi[f]; return c; }
  function colpo(f, vol, o) {                              // o: ritmo, lato (-1 sinistra, 1 destra), verso (lato d'arrivo), eco (quanta)
    o = o || {}; if (!(imp.volume > 0)) return null; const c = prepara(f), v = vol * imp.volume * bassa; if (c.b && cx && cx.state === 'running') {
      const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = c.b; s.playbackRate.value = o.ritmo || 1; g.gain.value = v; let u = g; s.connect(g); if (cx.createStereoPanner && o.lato !== undefined) { const p = cx.createStereoPanner(); p.pan.value = o.lato; if (o.verso !== undefined) { const t = cx.currentTime, d = c.b.duration / (o.ritmo || 1); p.pan.setValueAtTime(o.lato, t); if (o.centro) { const q = o.centro / (o.ritmo || 1); p.pan.linearRampToValueAtTime(0, t + q); p.pan.linearRampToValueAtTime(o.verso, t + 2 * q); } else p.pan.linearRampToValueAtTime(o.verso, t + d); } g.connect(p); u = p; } u.connect(uscita); if (o.eco && stanzaEco.buffer) { const e = cx.createGain(); e.gain.value = o.eco; u.connect(e).connect(stanzaEco); }
      s.start(); return { ferma() { g.gain.setTargetAtTime(0, cx.currentTime, .15); s.stop(cx.currentTime + 1); } };
    }
    const a = c.l.find(q => q.paused || q.ended); if (!a) return null; a.currentTime = 0; a.preservesPitch = false; a.playbackRate = o.ritmo || 1; a.volume = Math.min(1, v); a.play().catch(() => {}); return { ferma() { let n = 8; const t = setInterval(() => { a.volume *= .6; if (!--n) { clearInterval(t); a.pause(); } }, 50); } };
  }
  /* una variante a caso, mai la stessa due volte di seguito */
  const ultima = {}; function variante(g) { const n = N.colpi && N.colpi[g] || 0; if (!n) return null; let i = Math.random() * n | 0; if (n > 1 && i === ultima[g]) i = (i + 1 + (Math.random() * (n - 1) | 0)) % n; ultima[g] = i; return g + '_' + i + '.ogg'; }
  const tra = (a, b) => a + Math.random() * (b - a);
  /* una traccia: suono singolo, oppure giro senza stacchi (o.giro = secondi: il file ha una coda che si sovrappone all'inizio del giro dopo), con entrata e uscita sfumate */
  function audio(f, vol, o) {
    o = o || {}; const T = { f, _v: vol, livello: o.entra ? 0 : 1, meta: 1, passo: o.entra ? 1 / o.entra : 0, el: [], fermo: false, lungo: !!(o.loop || o.giro), nato: performance.now(), pronti: [], vita: 0 };
    const via = a => { T.el = T.el.filter(x => x !== a); if (!T.el.length) vive.delete(T); if (a._T === T) rendiLettore(a); };
    const crea = () => { const a = prendiLettore(); let guai = 0; a._T = T; T.pronti.push(a);
      const carica = () => { a.src = 'audio/' + f; a.loop = !!o.loop && !o.giro; a.preservesPitch = !o.ritmo; if (o.ritmo) a.playbackRate = Math.min(8, Math.max(.1, o.ritmo)); metti(a, regola(T)); };
      a.onended = () => via(a); a.onerror = () => { if (a._T !== T) return; if (++guai > 3 || !T.lungo && guai > 1) { a._rotto = true; via(a); return; } setTimeout(() => { if (a._T !== T || T.fermo) return; carica(); if (T.el.includes(a)) a.play().catch(() => {}); }, 500 * guai); };      // la rete puo' mancare un momento
      a._rotto = false; carica(); return a; };
    const parti = a => { if (T.fermo) return; const vita = T.vita; vive.add(T); T.pronti = T.pronti.filter(x => x !== a); T.el.push(a); metti(a, regola(T)); a.play().catch(() => {}); if (!o.giro) return; const dopo = crea(); let fatto = false; const cambio = () => { if (!fatto) { fatto = true; parti(dopo); } };
      const guarda = () => { if (fatto || T.fermo || T.vita !== vita) return; if (a._T !== T || a.ended) return cambio(); if (a.error) { setTimeout(guarda, 300); return; } const manca = (o.giro - a.currentTime) / a.playbackRate; if (manca < .012) return cambio(); setTimeout(guarda, a.paused ? 400 : manca > 1 ? Math.min(1500, manca * 500) : Math.max(4, manca * 600)); }; guarda(); };
    /* gli effetti della stanza sono gia' in memoria: partono nell'istante giusto, senza aspettare la rete ne' il lettore del telefono */
    const subito = () => { const b = colpi[f] && colpi[f].b; if (!b || !cx || cx.state !== 'running') return false; const c = cx, g = c.createGain(), r = o.ritmo ? Math.min(8, Math.max(.1, o.ritmo)) : 1, giro = o.giro / r, S = new Set(); let quando = c.currentTime, timer = 0;
      const a = { _g: g, _T: T, paused: false, ended: false, error: null, pause() {}, play() { return Promise.resolve(); }, basta() { clearInterval(timer); for (const s of S) try { s.stop(); } catch (e) { /* gia' finito */ } S.clear(); g.disconnect(); } };
      const uno = () => { const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = r; s.loop = !!o.loop && !o.giro; s.connect(g); s.onended = () => { S.delete(s); if (!o.loop && !o.giro) via(a); }; S.add(s); s.start(quando); };
      metti(a, regola(T)); g.connect(uscita); vive.add(T); T.el.push(a); if (o.giro) { const avanti = () => { if (quando < c.currentTime) quando = c.currentTime; while (quando < c.currentTime + 2.5) { uno(); quando += giro; } }; avanti(); timer = setInterval(avanti, 500); } else uno(); return true; };
    T.riparti = () => { if (!subito()) parti(crea()); }; T.riparti(); if (o.entra) anima(); return T;
  }
  const regola = T => Math.max(0, Math.min(1, T._v * T.livello * (T.piano || 1) * (T.onda || 1) * (T.ciclo && !gioca ? .12 : 1) * imp.volume * bassa));
  function anima() { if (sfumatura) return; let prima = performance.now(); sfumatura = setInterval(() => { const ora = performance.now(), dt = Math.min(200, ora - prima); prima = ora; let resta = false; { const p = Voce.chi ? .5 : 1; if (bassa !== p) { bassa = Math.abs(p - bassa) < .01 ? p : bassa + (p - bassa) * Math.min(1, dt / (p < bassa ? 160 : 500)); resta = true; } } const voglio = musica && !musica.fermo ? .42 : 1;
    for (const T of vive) { if (T.livello !== T.meta) { T.livello = T.meta > T.livello ? Math.min(T.meta, T.livello + dt * T.passo) : Math.max(T.meta, T.livello - dt * T.passo); resta = true; } const p = T.amb ? voglio : T.piano || 1; if ((T.piano || 1) !== p) { const q = T.piano || 1; T.piano = Math.abs(p - q) < .02 ? p : q + (p - q) * Math.min(1, dt / 500); resta = true; } for (const a of T.el) metti(a, regola(T)); if (T.meta === 0 && T.livello === 0) spegni(T); }
    if (!resta) { clearInterval(sfumatura); sfumatura = 0; } }, 40); }
  function spegni(T) { T.fermo = true; vive.delete(T); for (const a of T.el.concat(T.pronti)) if (a._T === T) rendiLettore(a); T.el = []; T.pronti = []; }
  /* motore che passa (da un lato all'altro come il mezzo) e clacson di chi trova qualcuno in mezzo alla strada */
  function suonaTraffico(che, q, c) { const f = variante(che === 'passa' ? 'ev_autolontana' : 'ev_clacson'), da = (c.s ? -1 : 1) * c.d; if (f) colpo(f, che === 'passa' ? .15 : .13, { ritmo: (q.n === 'camioncino' ? .80 : q.n === 'furgoncino' ? .92 : 1.04) * tra(.95, 1.05), lato: che === 'passa' ? -.7 * da : 0, verso: che === 'passa' ? .7 * da : undefined }); }
  const suonaPalline = (n, v, o) => colpo(n + '.ogg', v, o);
  function breve(n, v) { if (!(imp.volume > 0)) return; const f = 'nuovo_' + n + '.wav'; v = v === undefined ? .6 : v; if (!cx || !colpo(f, v)) audio(f, v); }
  function zitto(T, ms) { if (!T || T.fermo) return; if (!ms) return spegni(T); T.meta = 0; T.passo = 1 / ms; anima(); }
  /* la radio di casa di Doug: prima il fruscio della sintonia, poi la canzone, sentita da un altoparlante piccolo. Con la tenda tirata arriva ovattata */
  let onAir = null; const RADIO = N.radio || { f: 'rifatta_jazzsushi.ogg', vol: .9 };
  function regolaRadio() { const R = onAir; if (!R) return; const v = imp.volume * bassa, tenda = m && m.zone.some(z => z.n === 'dispensa' && z.r && z.f.CLOSED && !z.f.REMOVE), u = performance.now() / 1000 - R.t0, s = u < 1.5 ? mezzo((u - .7) / .8) : 1, q = u < 1.5 ? 1 - .9 * s : .10 + .05 * Math.sin(u * .7) * Math.sin(u * .23);
    if (R.canto) { const t = cx.currentTime; R.canto.gain.setTargetAtTime(v * RADIO.vol * s * (tenda ? .45 : .8), t, .06); R.fruscio.gain.setTargetAtTime(v * .16 * q * (tenda ? .4 : 1), t, .04); R.alto.frequency.setTargetAtTime(tenda ? 850 : 3600, t, .08); } else R.a.volume = Math.min(1, v * .45 * s * (tenda ? .5 : 1)); }
  function spegniRadio() { const R = onAir; if (!R) return; onAir = null; clearInterval(R.giro); if (R.a._g) { R.a._g.disconnect(); if (cx) R.a._g.connect(uscita); } rendiLettore(R.a); if (R.n) { try { R.n.stop(); } catch (e) { /* gia' ferma */ } R.canto.disconnect(); R.fruscio.disconnect(); } }
  function radio(smontata) {
    if (onAir) { breve('tocco', .5); spegniRadio(); return; } if (smontata) { nonSuona(); return; } sveglia(); breve('tocco', .5); const a = cx ? prendiLettore() : new Audio(), R = onAir = { a, t0: performance.now() / 1000 }; a._T = R; a.src = 'audio/' + RADIO.f; a.loop = true; /* un lettore gia' sbloccato: iPhone non ne fa partire uno nuovo senza un altro tocco */ if (RADIO.giro) a.addEventListener('loadedmetadata', () => { a.currentTime = Math.random() * RADIO.giro; }, { once: true });
    if (cx && a._g) { const B = (t, f, q) => { const b = cx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, basso = B('highpass', 330, .8), naso = B('peaking', 1300, 1); naso.gain.value = 5; R.alto = B('lowpass', 3600, .7); R.canto = cx.createGain(); R.canto.gain.value = 0; R.fruscio = cx.createGain(); R.fruscio.gain.value = 0;
      a._g.disconnect(); a._g.gain.value = 1; a._g.connect(basso).connect(naso).connect(R.alto).connect(R.canto).connect(uscita); const l = cx.sampleRate * 3, b = cx.createBuffer(1, l, cx.sampleRate), d = b.getChannelData(0); let y = 0; for (let i = 0; i < l; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * (.7 + .3 * Math.sin(i / l * 6.283 * 5)) + (Math.random() < .00025 ? (Math.random() - .5) * 2.2 : 0); }
      R.n = cx.createBufferSource(); R.n.buffer = b; R.n.loop = true; R.n.connect(R.fruscio).connect(uscita); R.n.start(); }
    a.play().catch(() => {}); R.giro = setInterval(regolaRadio, 60); regolaRadio();
  }
  const nonSuona = () => { breve('niente'); avviso(tr('Senza quel pezzo non si accende più.')); };
  function fermaSuoni(tutto) { for (const c in canali) { zitto(canali[c], 120); delete canali[c]; } if (tutto) { chiudiAmbiente(); spegniRadio(); } }
  function volumi() { regolaRadio(); Voce.volume(volumeVoce()); for (const T of vive) for (const a of T.el) metti(a, regola(T)); }
  /* le voci passano dallo stesso mescolatore, con meta' dell'eco dei passi: di piu' e non si capiscono le parole. Con la grafica del 1992 tacciono */
  const volumeVoce = () => 1.35 * imp.volume * (imp.voci === undefined ? 1 : imp.voci), conVoci = () => Voce.lingua && imp.hd && volumeVoce() > 0;
  Voce.banco({ cx: () => { sveglia(); return cx; }, uscita: () => uscita, eco: () => cx && stanzaEco.buffer && luogoSonoro && luogoSonoro.L.eco ? [stanzaEco, luogoSonoro.L.eco[1] * .5] : null, volume: volumeVoce, fermo: () => { tornato = true; controlla(); } });
  /* l'ambiente del luogo: uno o piu' letti lunghi, di durate diverse e con un respiro lento, piu' colpi singoli sparsi a caso. Non si ripete mai uguale.
     Se il luogo e' lo stesso di prima continua, altrimenti i due si danno il cambio */
  const sonoro = () => { const S = m && m.stanza; return S && imp.hd && (N.luoghi && N.luoghi.fontana && S.z.some(z => z.img === 'fontana') ? 'fontana' : N.stanze[S.disk + '/' + S.bg]); };
  /* quanto si sente una cosa che sta in un punto della scena, da dove si trova il personaggio */
  const daQui = q => { const p = m && m.pg; if (!p || !m.visibile(p)) return .6; const d = Math.hypot(p.x + p.w / 2 - q[0], (p.y + p.h - q[1]) * 1.6) / q[2]; return .22 + .78 * Math.pow(Math.max(0, 1 - d), 1.4); };
  let luogoSonoro = null;
  function ambientazione(n) {
    const L = N.luoghi && N.luoghi[n] || { letti: [['amb_' + n + '.ogg', N.giro, .5]] }; if (luogoSonoro && luogoSonoro.n === n && !luogoSonoro.chiuso) return; chiudiAmbiente();
    const A = luogoSonoro = { n, L, letti: [], timer: [], chiuso: false }; if (L.eco) eco(L.eco[0]);
    for (const [f, giro, v, dove] of L.letti) { const T = audio(f, dove ? v * daQui(dove) : v, { entra: 900, giro }); T.amb = true; T.onda = 1; if (dove) { T.dove = dove; T.pieno = v; } A.letti.push(T); }
    for (const e of L.eventi || []) { for (let i = 0; i < (N.colpi[e.g] || 0); i++) setTimeout(() => { if (!A.chiuso) prepara(e.g + '_' + i + '.ogg'); }, 600 + i * 90); const dopo = primo => { A.timer.push(setTimeout(() => { if (A.chiuso) return; if (gioca && !document.hidden) evento(e, A); if (A.timer.length > 40) A.timer.splice(0, 20); dopo(); }, 1000 * (primo ? tra(.2, .8) * e.ogni[0] : tra(e.ogni[0], e.ogni[1])))); }; dopo(true); }
    A.respiro = setInterval(() => { if (document.hidden) return; for (const T of A.letti) { if (T.dove) T._v += (T.pieno * daQui(T.dove) - T._v) * .22; if (T.verso === undefined || Math.abs(T.verso - T.onda) < .02) T.verso = tra(L.letti.length > 1 ? .55 : .75, 1.1); T.onda += (T.verso - T.onda) * .035; if (!sfumatura) for (const a of T.el) metti(a, regola(T)); } }, 160); anima();
  }
  function evento(e, A) { const f = variante(e.g); if (!f) return; const giu = musica && !musica.fermo ? .5 : 1, l = tra(-.85, .85), v = tra(e.vol[0], e.vol[1]) * giu, o = { ritmo: tra(e.ritmo ? e.ritmo[0] : .92, e.ritmo ? e.ritmo[1] : 1.08), lato: l, eco: A.L.eco ? A.L.eco[1] * 1.4 : 0 }; if (e.passa) { o.lato = Math.random() < .5 ? -.8 : .8; o.verso = -o.lato; } colpo(f, v, o); if (e.gruppo && Math.random() < e.gruppo) A.timer.push(setTimeout(() => { if (!A.chiuso) evento(Object.assign({}, e, { gruppo: e.gruppo * .6 }), A); }, tra(120, 700))); }
  function chiudiAmbiente() { const A = luogoSonoro; if (!A) return; luogoSonoro = null; A.chiuso = true; clearInterval(A.respiro); A.timer.forEach(clearTimeout); for (const T of A.letti) zitto(T, 900); }
  /* passi: il suono parte quando il tallone tocca terra (fase intera o mezza della camminata), con un anticipo pari al tempo che il computer impiega a farlo sentire */
  let passoFatto = null, camminava = false; const SUOLO = { interno: 'legno', museo: 'tappeto', candele: 'legno', parco: 'ghiaia', fontana: 'ghiaia', montagna: 'pietra' };
  function suolo() { const S = m.stanza, k = S.disk + '/' + S.bg; return N.suolo && N.suolo[k] || SUOLO[sonoro()] || 'pietra'; }
  function unPasso(chi, X, lontano, forza) {
    let g = suolo(); const donna = /donna/.test(chi); if (donna) g = g === 'pietra' ? 'tacchi' : g === 'legno' ? 'tacchilegno' : g; const f = variante('passo_' + g), L = luogoSonoro && luogoSonoro.L; if (!f) return;
    const x = (X - 160) / 160, v = (g === 'ghiaia' ? .5 : g === 'tappeto' ? .75 : .62) * forza * (.55 + .45 * lontano) * (chi === 'dino' ? 1.15 : 1) * tra(.82, 1.05);
    colpo(f, v, { ritmo: (chi === 'dino' ? .87 : chi === 'drki' ? .95 : 1) * tra(.95, 1.05), lato: Math.max(-.7, Math.min(.7, x * .7)), eco: L && L.eco ? L.eco[1] : .04 });
  }
  /* i passi di chi passa: piu' piano dei tuoi, secondo quanto e' vicino; mai due nello stesso istante, e chi corre in gruppo non diventa un crepitio */
  let ultimoAltri = 0;
  function passoDiAltri(n, X, Y, z) {
    if (!gioca || document.hidden || !N.colpi || orologio - ultimoAltri < (/^pazza/.test(n) ? 260 : 130) || X < -14 || X > 334) return; const f = variante('passo_' + suolo()), L = luogoSonoro && luogoSonoro.L; if (!f) return; ultimoAltri = orologio;
    const leggero = /^(passa2|pazza|monaco)/.test(n); colpo(f, .32 * daQui([X, Y, 230]) * (.5 + .5 * Math.min(1, z)) * (leggero ? .7 : 1) * tra(.8, 1.1), { ritmo: (leggero ? 1.14 : 1) * tra(.92, 1.08), lato: Math.max(-.8, Math.min(.8, (X - 160) / 180)), eco: L && L.eco ? L.eco[1] * 1.2 : .06 });
  }
  /* gli effetti che la stanza usera' (calci, porte, allarmi): si caricano entrando */
  const fileEffetto = n => imp.hd && n in N.effetti ? 'fx_' + n + '.ogg' : D.suoni[n] && D.suoni[n][0];
  function preparaEffetti() { if (imp.hd) for (const f of RUMORI.file(m)) if (f.endsWith('*')) { const g = f.slice(0, -1); for (let i = 0; i < (N.colpi && N.colpi[g] || 0); i++) prepara(g + '_' + i + '.ogg'); } else prepara(f + (/^nuovo_/.test(f) ? '.wav' : '.ogg')); if (!cx) return; for (const z of m.stanza.z) if (z.t === 'HEAR' && z.so) { const n = z.so[0].toLowerCase().replace('.snd', ''), f = !(imp.hd && (N.vari && N.vari[n] || N.taciuti && N.taciuti.includes(n))) && fileEffetto(n); if (f) prepara(f); } }
  function preparaVari() { preparaEffetti(); for (const n in N.vari || {}) if (m.stanza.z.some(z => z.so && z.so[0] === n)) for (let i = 0; i < (N.colpi && N.colpi[N.vari[n][0]] || 0); i++) prepara(N.vari[n][0] + '_' + i + '.ogg'); }
  function preparaPassi() { const g = suolo(); for (const q of [g, 'tacchi', 'tacchilegno']) if (q === g || /^(pietra|legno)$/.test(g) && /donna/.test(m.pg.img || '')) for (let i = 0; i < (N.colpi && N.colpi['passo_' + q] || 0); i++) prepara('passo_' + q + '_' + i + '.ogg'); }
  function passi() {
    const p = m.pg; if (!p || !N.colpi) return; const via = rientro && orologio - rientro.t < 60 ? rientro : null, A = via ? via.a : vita.chi === p.img ? vita.a : null; let anda, ritmo, fase;
    const chi = via ? via.a.n : (CORPO[p.img] || [''])[0], X = via ? via.X : (vita.chi === p.img ? vita.x : p.x) + p.w / 2, z = via ? via.z : (CORPO[p.img] || [0, 1])[1];
    if (A) { fase = A.fase * 2; ritmo = 2 * A.v / A.lungo; anda = A.v > 7; if (!A.w) { passoFatto = null; camminava = false; return; } if (passi.di !== A) { passi.di = A; passoFatto = null; } }
    else { if (!m.cammino || !p._mov) { passoFatto = null; return; } const C = imp.hd && HD.cammina && HD.cammina[p.img], q = (C ? C.lungo : 52.8) / 2; fase = p._d / q + .5; ritmo = 0; anda = true; }
    const anticipo = cx && cx.state === 'running' ? Math.min(.09, (cx.outputLatency || 0) + (cx.baseLatency || .01)) : .045, n = Math.floor(fase + ritmo * anticipo + .02);
    if (passoFatto === null) passoFatto = n; else if (n > passoFatto) { passoFatto = n; if (anda) unPasso(chi, X, z, svelto ? 1.05 : 1); } else if (n < passoFatto) passoFatto = n;
    if (camminava && !anda && A && !via) { const v = m.nome; setTimeout(() => { if (m && m.nome === v && !m.cammino && m.visibile(p)) unPasso(chi, X, z, .55); }, 110); } camminava = anda;      // chi si ferma accosta l'altro piede
  }

  /* i rumori aggiunti (rumori.js). ferma = quello da interrompere; continuo = non si accavalla con se stesso */
  const inCorso2 = {}; function rumore(f, vol, ferma, continuo) {
    if (ferma && inCorso2[ferma]) { inCorso2[ferma].h.ferma(); delete inCorso2[ferma]; } if (!f || !imp.hd || !gioca) return; if (f.endsWith('*')) f = variante(f.slice(0, -1)); else f += /^nuovo_/.test(f) ? '.wav' : '.ogg'; if (!f) return;
    const k = f.replace('.ogg', ''), ora = performance.now(), qui = m.nome, prova = () => { const h = colpo(f, vol, { eco: luogoSonoro && luogoSonoro.L.eco ? luogoSonoro.L.eco[1] * .6 : 0 }); if (h) inCorso2[k] = { h, t: performance.now() }; return h; };
    if (continuo && inCorso2[k] && ora - inCorso2[k].t < 950) return; if (prova() || !cx) return; const t = setInterval(() => { if (!m || m.nome !== qui || performance.now() - ora > 450) clearInterval(t); else if (colpi[f] && colpi[f].b) { clearInterval(t); prova(); } }, 40); }
  function effetto(n, c, loop, freq) { const s = D.suoni[n], q = imp.hd && n in N.effetti; zitto(canali[c], 60); canali[c] = audio(fileEffetto(n), q ? .7 : .55, { loop, giro: loop && q ? N.effetti[n] : 0, ritmo: freq && Math.abs(freq / s[1] - 1) > .01 ? freq / s[1] : 0 }); canali[c].ciclo = !!loop; }

  // ---------- collegamento con la logica
  const ui = {
    suono(n, c, loop, freq) {
      const s = D.suoni[n]; if (!s) return; if (imp.hd && N.taciuti && N.taciuti.includes(n) && luogoSonoro) return;      // gocciolii di due secondi ripetuti senza fine: ora ci pensa l'ambiente
      if (imp.hd && N.colpi && N.vari && N.vari[n]) {      // mai il rumore del 1992: se la registrazione scelta non e' ancora arrivata se ne usa una pronta, altrimenti si aspetta quella
        const q = N.vari[n]; let f = variante(q[0]); const pronto = f => colpi[f] && (colpi[f].b || colpi[f].l.length); if (f && cx && !pronto(f)) for (let i = 0; i < N.colpi[q[0]]; i++) if (pronto(q[0] + '_' + i + '.ogg')) { f = q[0] + '_' + i + '.ogg'; break; }
        const io = m.animazioni().filter(z => /^auto|^taxi|^furg/.test(z.n || '') && m.visibile(z)).sort((p, q) => Math.abs(q.x + q.w / 2 - 160) - Math.abs(p.x + p.w / 2 - 160))[0], d = q[3] && io ? io.x + io.w / 2 > 160 ? .85 : -.85 : undefined, o = { ritmo: tra(1 - q[2], 1 + q[2]), lato: d, verso: d === undefined ? undefined : -d, centro: .95, eco: luogoSonoro && luogoSonoro.L.eco ? luogoSonoro.L.eco[1] : 0 }, qui = m.nome, da = performance.now();
        if (f && !colpo(f, q[1], o) && cx) { const t = setInterval(() => { if (!m || m.nome !== qui || performance.now() - da > 500) clearInterval(t); else if (pronto(f)) { clearInterval(t); colpo(f, q[1], o); } }, 40); } return; }
      if (imp.hd && RUMORI.invece(m, n, rumore)) return;      // suoni che in quella scena erano sbagliati o fuori tempo
      effetto(n, c, loop, freq); },
    fermaSuoni, radio, piena() { breve('niente'); avviso(tr('La borsa è piena: usa qualcosa prima di prendere altro.')); }, chiuso() { breve('niente'); avviso(tr('Il ristorante è ancora chiuso.')); }, autostop() { avviso(tr('Il cartello è in vista: aspetta che passi un\'auto.')); }, cieca() { avviso(tr('Di qua c\'è solo asfalto: la strada è dall\'altra parte.')); }, muto(z) { const g = VIE.gesto(z, z.t, LINGUA.italiano(m.nome, z) || '', false), chiuso = z.t === 'DOOR' || andare({ z, t: z.t }); breve('niente'); avviso(tr(chiuso ? 'Qui è chiuso.' : z.t === 'GET' && g === 'Prendi' ? 'Non si riesce a prendere.' : 'Non succede niente.')); },
    strada(da, a) { return m.stanza.bg === 'plaza2' && Traffico.aspetta(da, a, () => { breve('niente'); avviso(tr('È rosso per i pedoni: aspetta che si fermino le auto.')); }); },
    tornello() { breve('niente'); avviso(tr('Il tornello è chiuso: ci vuole il biglietto.')); },
    ambiente(n) { const s = D.suoni[n.replace('.snd', '')]; if (!s || sonoro()) return; zitto(canali.amb, 60); canali.amb = audio(s[0], .35, { loop: true }); },
    musica(n) { zitto(musica, 700); const q = imp.hd && N.musiche[n]; musica = D.musiche[n] && !(imp.hd && (N.taciute || []).includes(n)) ? audio(q ? q[0] : D.musiche[n], q ? .62 : .5, q ? { giro: q[1] } : { loop: true }) : null; anima(); }, fermaMusica() { zitto(musica, 700); musica = null; anima(); },
    cambioStanza() { stanzeViste++; sfoltisci(true); const n = sonoro(); if (n) ambientazione(n); else chiudiAmbiente(); preparaPassi(); preparaVari(); guasti.clear(); chiudiScelte(); lascia(); svelto = false; salvaDopo = 3; const qui = m.nome; setTimeout(() => { if (m && m.nome === qui && conVoci() && cx) for (const z of m.stanza.z.filter(z => z.dg && z.dg[0] && z.dg[0].t !== 'NULL').slice(0, 7)) Voce.prepara(battuta(z.n + '|' + z.dg[0].n + '|d')); }, 1500); },      // le prime parole di chi e' qui si caricano prima: partono anche con la rete lenta
    oggetto(o, preso) { if (preso) { nuovo = o; if (!borsaAperta()) $('b_borsa').classList.add('chiama'); breve(/^\d{1,3}Y$|^MONETA$/.test(o) ? 'moneta' : /\dY$|SPORT|DIVA|KINZA|SUBU|TOZAIKU|AUTOGRAFO|PRISON|TIOKO|VOLA|LETTER|MANDATO|GIORNALE|FUMETTO|SEXY|BUONO|BIGLIETTO/.test(o) ? 'carta' : 'preso'); } else if (/\dY$|^MONETA$/.test(o)) breve(/^\d{1,3}Y$|^MONETA$/.test(o) ? 'moneta' : 'carta', .4); if (mano === o && m && !m.ha(o)) lascia(); borsaDaRifare = true; },
    speciale(n) { console.info('effetto originale non ancora rifatto:', n); },
    finita(c) { tempi.finita(c); if (seduta) contaInvia(true); seduta = null; const l = new Set(finiti()); l.add(c); scrivi('ns_finiti', [...l]); scrivi('ns_auto_' + c, null); scrivi('ns_riserva_' + c, null); scrivi('ns_prima_' + c, null); },
    fine(c) { ferma(); if (c === 'intro') { scrivi('ns_prologo', 1); for (const n of ['auto', 'riserva', 'prima']) scrivi('ns_' + n + '_prologo', null); } if (!c) for (const n of ['auto', 'riserva', 'prima']) scrivi('ns_' + n + '_drki', null); apriMenu(c === 'intro' ? tr('Scegli con chi iniziare l\'avventura.') : c ? tr('Hai concluso la storia di {0}!', CHI[c][0]) : tr('Fine. Grazie per aver giocato!')); if (c === 'intro') scegliChi(); }
  };
  let nuovo = null, borsaDaRifare = true, salvaDopo = 0;

  const vista = { W: 1, H: 1, k: 1, s: 1, x: 160, y: 100, X: 0, Y: 0, vx: 0, vy: 0, quando: 0, solo: 0, libera: false, modo: '', t: '', nome: '', cammino: null };      // la telecamera: vedi misura() e inquadra()
  // ---------- borsa
  const borsaAperta = () => $('gioco').classList.contains('aperta'); function apriBorsa(si) { $('gioco').classList.toggle('aperta', si); if (si) $('b_borsa').classList.remove('chiama'); }
  function icona(c, o, lato) {
    c.width = c.height = lato; const q = c.getContext('2d'), A = Object.keys(HD).find(q => /^icone/.test(q) && HD[q].nomi.includes(o)), n = A ? HD[A].nomi.indexOf(o) : -1, dis = () => {
      q.clearRect(0, 0, lato, lato); if (imp.hd && n >= 0 && hdCella(q, A, n, 0, 0, lato / 24)) return;
      const car = m.car + (m.car === 'donna' && m.travestita ? 'tras' : ''), d = D.immagini['disk0/' + car + '.objs'], f = 5 + D.oggetti[m.car].indexOf(o), i = img('orig/' + d[0]); if (f < 5 || !pronta(i)) return;
      q.imageSmoothingEnabled = false; q.drawImage(i, (f % d[4]) * d[1], Math.floor(f / d[4]) * d[2], 24, 24, 0, 0, lato, lato);
    }; dis(); for (const p of [A ? 'hd/' + HD[A].f : 0, 'orig/' + (D.immagini['disk0/' + m.car + '.objs'] || [])[0]]) { if (!p) continue; const i = img(p); if (!pronta(i)) i.addEventListener('load', dis, { once: true }); }
  }
  function rifaiBorsa() {
    borsaDaRifare = false; const e = $('oggetti'), sx = e.scrollLeft, su = e.scrollTop; let fresco = null; e.textContent = '';
    for (const o of m.inv) {
      const b = document.createElement('button'); b.className = 'ogg' + (o === mano ? ' scelto' : '') + (o === nuovo ? ' nuovo' : ''); b.dataset.o = o; b.setAttribute('aria-label', nomeOgg(o)); const c = document.createElement('canvas'); b.append(c); icona(c, o, 112);
      b.onpointerdown = v => { if (v.button === 2) return; v.preventDefault(); if (mano && mano !== o) { unisci(mano, o); return; } trascino = { o, x: v.clientX, y: v.clientY, mosso: false, gia: mano === o }; if (v.pointerType !== 'mouse') { const t = trascino; t.timer = setTimeout(() => { if (trascino !== t || t.mosso) return; t.lungo = 1; if (navigator.vibrate) navigator.vibrate(12); lascia(); if (!m.esaminaOggetto(o)) avviso(nomeOgg(o)); else apriBorsa(false); }, 430); } };
      b.oncontextmenu = v => { v.preventDefault(); if (conDito) return; lascia(); if (!m.esaminaOggetto(o)) avviso(nomeOgg(o)); };
      b.onclick = v => { if (v.detail === 0) mano === o ? lascia() : mano ? unisci(mano, o) : prendiInMano(o); };
      b.onmouseenter = b.onfocus = () => { $('nomeogg').textContent = mano ? (conDito ? nomeOgg(mano) : '') : nomeOgg(o); }; b.onmouseleave = b.onblur = () => { $('nomeogg').textContent = mano && conDito ? nomeOgg(mano) : ''; };
      e.append(b); if (o === nuovo) fresco = b;
    } nuovo = null; e.scrollLeft = sx; e.scrollTop = su;
    if (fresco) { const u = e.firstChild, x = fresco.offsetLeft - u.offsetLeft, y = fresco.offsetTop - u.offsetTop; e.scrollLeft = Math.max(Math.min(e.scrollLeft, x), x + fresco.offsetWidth + 12 - e.clientWidth); e.scrollTop = Math.max(Math.min(e.scrollTop, y), y + fresco.offsetHeight + 12 - e.clientHeight); }      // la cosa appena presa si deve vedere
    bordiBorsa();
  }
  function prendiInMano(o) { mano = o; const e = $('mano'); e.textContent = ''; const c = document.createElement('canvas'); e.append(c); icona(c, o, 128); e.style.display = 'block'; if (punta) sposta(punta.cx, punta.cy); palco.classList.add('preso'); document.querySelectorAll('.ogg').forEach(b => b.classList.toggle('scelto', b.dataset.o === o)); $('nomeogg').textContent = ''; breve('tocco', .4); }
  /* la borsa continua oltre il bordo: da quella parte sfuma */
  function bordiBorsa() { const e = $('oggetti'), x = e.scrollLeft, y = e.scrollTop, X = e.scrollWidth - e.clientWidth, Y = e.scrollHeight - e.clientHeight, largo = X > 4; e.dataset.oltre = largo ? (x > 4 ? 'sx' : '') + (x < X - 4 ? 'dx' : '') : Y > 4 ? (y > 4 ? 'su' : '') + (y < Y - 4 ? 'giu' : '') : ''; }
  $('oggetti').addEventListener('scroll', bordiBorsa, { passive: true }); addEventListener('resize', () => setTimeout(bordiBorsa, 60));
  function lascia() { mano = null; $('usacon').style.display = 'none'; $('mano').style.display = 'none'; palco.classList.remove('preso'); document.querySelectorAll('.ogg.scelto').forEach(b => b.classList.remove('scelto')); $('nomeogg').textContent = ''; }
  function sposta(x, y) { const e = $('mano'); e.style.left = x + 'px'; e.style.top = y + 'px'; }
  function nonVa(o) { breve('niente'); aVuoto++; const b = document.querySelector('.ogg[data-o="' + CSS.escape(o) + '"]'); if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } avviso(tr('Non succede niente.')); }
  function unisci(a, b) { if (!m.pronto()) return; if (!m.unisci(a, b)) nonVa(a); lascia(); }
  function usaQui(o, x, y) { if (!m.pronto()) return; if (!m.usa(o, x, y)) nonVa(o); lascia(); }
  let tAvviso; function avviso(t, almeno) { const e = $('avviso'); e.textContent = t; e.classList.add('si'); clearTimeout(tAvviso); tAvviso = setTimeout(() => e.classList.remove('si'), Math.max(almeno || 1700, t.length * 75)); }

  // ---------- clic sulla scena
  const andare = a => a && a.z ? VIE.uscita(m.nome, a.z, LINGUA.italiano(m.nome, a.z), n => m.cerca(n), LINGUA.cod) : null;
  /* [verbo, resto]: "Vai" + "in piazza", "Prendi" + "chiave" */
  function frase(a) {
    const u = andare(a); if (u) return [u.v, u.d]; const z = a.z; if (z.n === 'radio' && a.t === 'GET') return [tr(onAir ? 'Spegni' : 'Accendi'), tr('la radio')]; const l = z.l && !z.f.NONAME ? bello(z.l) : '', it = LINGUA.italiano(m.nome, z) || '', g = VIE.gesto(z, a.t, it, a.t === 'DOOR' && !z.f.CLOSED && !z.f.LOCKED && z.k === 'Z' && z.r && !z.f.NOWALK && !!m.puntoDentro(z, 160, 150));
    if (!g) return ['', l]; const q = LINGUA.minimo(bello(LINGUA.nudo(l))); if (g !== 'Parla con') return [tr(g), q];      // "Examine" + "examine Jewel": il verbo si dice una volta sola
    const p = VIE.persona(q, it, LINGUA.cod); return [/^(au|aux|à) /.test(p) || /^à l'/.test(p) ? 'Parle' : tr(g), p];
  }
  function inScena(v) { const r = tela.getBoundingClientRect(); return [(v.clientX - r.left) / r.width * 320, (v.clientY - r.top) / r.height * 200]; }
  const dentro = (x, y) => x >= 0 && x < 320 && y >= 0 && y < 200;
  function chiudiScelte() { document.querySelectorAll('.scelte').forEach(e => e.remove()); }
  function agisci(a, x, y) { chiudiScelte(); if (a.t === 'SCALE') { m.vai(a.meta[0], a.meta[1]); return; } if (m.fai(a.z, x, y)) breve('tocco', .25); }
  /* la presentazione dopo il prologo: un tocco la ferma e chiede se passare alla scelta del personaggio. Il doppio tocco (o Invio tenuto premuto) non risponde al posto del giocatore */
  function saltaTitoli() {
    const qui = m; apriFinestra(tr('Vuoi interrompere la presentazione e iniziare l\'avventura?'), '', [[tr('Sì, inizia l\'avventura'), () => { if (m === qui) m.salta(); }, 1], [tr('No, continua a guardare')]]);
  }
  function clic(x, y, destro, doppio) {
    if (document.querySelector('.scelte')) { chiudiScelte(); return; }
    if (m.saltabile()) { saltaTitoli(); return; }
    if (conDito && !mano && !destro) usciteFino = performance.now() + 1800;
    if (m.cammino) { if (doppio) svelto = true; return; }
    if (!m.pronto() || palco.classList.contains('carica')) return; svelto = doppio;
    if (mano) { if (destro) lascia(); else usaQui(mano, x, y); return; }
    if (!destro && cassettaAperta() && x > CASSETTA.r[0] && x < CASSETTA.r[2] && y > CASSETTA.r[1] && y < CASSETTA.r[3]) { guardaDentro(); breve('tocco', .25); return; }
    if (!destro) { const L = lente(x, y); if (L) { apriLente(L); return; } const p = piccola(x, y, conDito ? 14 : 6); if (p) [x, y] = p; }
    const A = m.azioni(x, y);
    if (destro) { const e = A.find(a => a.t === 'EXAMINE'); if (e) agisci(e, x, y); else { const l = m.etichetta(null, x, y); if (l) avviso(bello(l)); } return; }
    const { prima, altre } = m.naturale(x, y);
    if (altre.length) {
      const e = document.createElement('div'); e.className = 'scelte'; for (const a of [prima, ...altre]) { const b = document.createElement('button'); { const [v, l] = frase(a); b.textContent = [v || (l ? '' : tr('Usa')), l].join(' ').trim(); } b.onclick = v => { v.stopPropagation(); agisci(a, x, y); }; e.append(b); }
      const [X, Y] = sulPalco(x, y); e.style.left = Math.max(vista.W * .15, Math.min(vista.W * .85, X)) + 'px'; e.style.top = Math.max(vista.H * .1, Math.min(vista.H * .9, Y)) + 'px'; palco.append(e); e.firstChild.focus(); return;
    }
    const F = conDito && (!prima || prima.t === 'DOOR' && prima.z.loc) && VIE.fermo(m, x, y);      // in tangenziale e fuori dal carcere i passaggi sono invisibili in mezzo alla strada: col dito si usano le frecce
    if (F) { m.vai(...F); const e = $('uscite'); e.classList.remove('guarda'); void e.offsetWidth; e.classList.add('guarda'); return; }
    if (prima) agisci(prima, x, y); else m.vai(x, y);
  }
  /* con un oggetto in mano: "Usa accendino con termometro", sulla scena e nella borsa */
  const minimo = LINGUA.minimo;
  function aggiornaUsa() {
    const e = $('usacon'); if (!mano || !punta || !gioca || !m || m.modale || aiutoAperto()) { e.style.display = 'none'; return; }
    const s = document.elementFromPoint(punta.cx, punta.cy), b = s && s.closest && s.closest('.ogg'); let t = null;
    if (b) { if (b.dataset.o !== mano) t = nomeOgg(b.dataset.o); } else if (s === tela && dentro(punta.x, punta.y) && !m.bloccato) t = AIUTI.bersaglio(m, mano, punta.x, punta.y);
    const dai = !!t && !b && AIUTI.persona(m, mano, punta.x, punta.y), testo = mano + '|' + t + dai; if (e._t !== testo) { e._t = testo; e.textContent = ''; e.append(tr(dai ? 'Dai ' : 'Usa ')); el('b', '', e).textContent = minimo(nomeOgg(mano)); e.append(tr(dai ? ' a ' : ' con ')); if (t) el('b', '', e).textContent = minimo(bello(t)); else e.append('…'); e.classList.toggle('pronto', !!t); }
    e.style.display = 'block'; const w = e.offsetWidth / 2 + 6; e.style.left = Math.max(w, Math.min(innerWidth - w, punta.cx)) + 'px'; e.style.top = Math.max(e.offsetHeight + 4, punta.cy - 36) + 'px';
  }
  // ---------- aiuti graduali (i testi e i passi sono in aiuti.js)
  let aVuoto = 0, passoVisto = null, secondi = 0, invitato = false; const aiutoAperto = () => document.getElementById('aiuto');
  function chiudiAiuto() { const e = aiutoAperto(); if (e) e.remove(); }
  /* aiuti liberi nel prologo, dove chi e' nuovo si ferma piu' spesso, e contati nelle storie: due, poi uno ogni mezz'ora di gioco vero. Non si accumulano: la mezz'ora parte quando sono finiti. Un aiuto = un indizio nuovo; rileggere quelli gia' visti non costa niente.
     Il conto sta sul dispositivo, fuori dai salvataggi: ricaricare una partita non lo azzera, ricominciare la storia si' */
  const AIUTI_SUBITO = 2, AIUTI_ATTESA = 1800, storiaOra = () => Motore.delPrologo({ stanza: m.nome, locali: m.locali }) ? 'prologo' : m.car;
  const scorta = () => { if (storiaOra() === 'prologo') return { restano: Infinity, secondi: 0 }; const q = (leggi('ns_scorta') || {})[storiaOra()]; return q && q.restano >= 0 && q.secondi >= 0 ? q : { restano: AIUTI_SUBITO, secondi: 0 }; };
  function segnaScorta(q) { const t = leggi('ns_scorta') || {}; t[storiaOra()] = q; scrivi('ns_scorta', t); $('b_aiuto').classList.toggle('finito', !q.restano); if (!q.restano) $('b_aiuto').classList.remove('chiama'); }
  const spendi = () => { const q = scorta(); if (q.restano === Infinity) return true; if (!q.restano) return false; q.restano--; q.secondi = 0; segnaScorta(q); return true; };
  function scordaAiuti(storia) { const t = leggi('ns_scorta') || {}, v = leggi('ns_aiuti') || {}; delete t[storia]; for (const k in v) if (k.split('/')[0] === storia) delete v[k]; scrivi('ns_scorta', t); scrivi('ns_aiuti', v); }
  function passaScorta() {
    if (!m || !gioca || document.hidden || !m.stanza || m.strada || m.finita) return; const q = scorta(); $('b_aiuto').classList.toggle('finito', !q.restano); if (q.restano || performance.now() - toccato > 120000) return;
    if (++q.secondi >= AIUTI_ATTESA) { segnaScorta({ restano: 1, secondi: 0 }); if (!aiutoAperto()) { $('b_aiuto').classList.add('chiama'); avviso(tr('Hai di nuovo un aiuto.'), 4000); } } else segnaScorta(q);
  }
  function apriAiuto() {
    if (!m || !gioca) return; if (seduta) seduta.aiuti++; chiudiAiuto(); lascia(); chiudiScelte(); $('b_aiuto').classList.remove('chiama'); aVuoto = 0; secondi = 0;
    const p = m.strada ? null : AIUTI.passo(m), visti = leggi('ns_aiuti') || {}, v = el('div', '', palco); v.id = 'aiuto'; v.onclick = q => { if (q.target === v) chiudiAiuto(); };
    const f = el('div', 'foglio', v), rifai = () => {
      f.textContent = ''; el('h3', '', f).textContent = tr('Aiuto'); const n = p ? Math.min(p.testi.length, visti[p.id] || (spendi() ? 1 : 0)) : 0; if (n && visti[p.id] !== n) { visti[p.id] = n; scrivi('ns_aiuti', visti); }
      const q = p && scorta(), altri = n && n < p.testi.length && q.restano > 0;
      if (p) for (const t of p.testi.slice(0, n)) el('p', '', f).textContent = t; else el('p', '', f).textContent = m.strada ? tr('Questa è solo una prova della strada: gli aiuti ci sono nelle storie complete.') : tr('Qui non c\'è niente da risolvere: goditi la scena.');
      if (p && q.restano !== Infinity) el('div', 'scorta', f).textContent = q.restano ? tr('Aiuti rimasti: {0}', q.restano) : tr('Aiuti finiti. Il prossimo arriva fra circa {0} min di gioco.', Math.max(1, Math.ceil((AIUTI_ATTESA - q.secondi) / 60)));
      const r = el('div', 'bottoni', f), ok = el('button', altri ? '' : 'si', r); ok.textContent = tr('Chiudi'); ok.onclick = chiudiAiuto;
      if (altri) { const b = el('button', 'si', null); r.prepend(b); b.textContent = n === p.testi.length - 1 ? tr('Un ultimo indizio') : tr('Dimmi di più'); b.onclick = () => { if (!spendi()) return rifai(); breve('tocco', .4); visti[p.id] = n + 1; scrivi('ns_aiuti', visti); rifai(); }; b.focus({ focusVisible: false }); } else ok.focus({ focusVisible: false });
    }; rifai(); breve('tocco', .4);
  }
  $('b_aiuto').onclick = () => aiutoAperto() ? chiudiAiuto() : apriAiuto();
  setInterval(passaScorta, 1000);
  setInterval(() => {                                      // fermi da un po' sullo stesso passo, o tanti tentativi a vuoto: il pulsante si fa notare, senza svelare niente
    if (!m || !gioca || document.hidden || aiutoAperto() || m.strada) return; const p = AIUTI.passo(m), id = p && p.id; if (id !== passoVisto) { passoVisto = id; secondi = 0; aVuoto = 0; $('b_aiuto').classList.remove('chiama'); return; }
    /* nella prima stanza chi e' nuovo non sa ancora che l'Aiuto c'e', e molti chiudevano dopo un minuto: li' l'invito arriva presto (contando solo il tempo in cui si puo' giocare) */
    const prima = m.nome === 'doughit/fogne' && /^prologo/.test(id); if (prima && (m.modale || finestra()) || !scorta().restano) return;      // con gli aiuti finiti non si invita a premere
    if (id && (++secondi === (prima ? invitato ? 60 : 30 : 240) || aVuoto >= 4) && !$('b_aiuto').classList.contains('chiama')) { aVuoto = 0; if (prima) invitato = true; $('b_aiuto').classList.add('chiama'); $('b_borsa').classList.add('chiama'); avviso(tr('Bloccato? Premi Aiuto.'), prima ? 6000 : 0); }
  }, 1000);
  /* la freccia che indica da che parte si va: sta sul bordo dell'uscita e spinge in quella direzione */
  function puntaFreccia(F, u, z) {
    const r = u && z && z.r; if (!r) { if (F._v) { F._v = ''; F.className = F._d || ''; } return; } const [x1, y1, x2, y2] = r, d = u.verso, h = Math.min(y2, 200) - Math.max(0, y1);
    const x = d === 'sx' ? Math.max(12, x1 + 2) : d === 'dx' ? Math.min(308, x2 - 2) : Math.max(14, Math.min(306, (x1 + x2) / 2)), y = d === 'giu' ? Math.min(184, y2 - 12) : d === 'su' ? Math.max(24, Math.min(170, y1 + h * .5)) : Math.max(24, Math.min(176, (y1 + y2) / 2)), v = d + x + y;
    const [X, Y] = sulPalco(x, y), q = v + X.toFixed(0) + '|' + Y.toFixed(0); if (F._v !== q) { F._v = q; F.style.left = Math.max(18, Math.min(vista.W - 18, X)) + 'px'; F.style.top = Math.max(18, Math.min(vista.H - 18, Y)) + 'px'; F._d = d; F.className = 'si ' + d; }
  }
  /* telefono: non c'e' un puntatore che passa sopra le cose, quindi quando si tocca la scena per camminare in tangenziale e fuori dal carcere compaiono le frecce delle uscite, da toccare (VIE.frecce); poco dopo spariscono. Se l'uscita e' fuori vista la freccia sta sul bordo e indica da che parte cercarla */
  let uscite = [], usciteViste = '', usciteOra = 0, usciteFino = 0, scelta1 = null;      // scelta1: freccia toccata mentre si cammina, parte appena ci si ferma
  function mostraUscite() {
    if (scelta1 && scelta1.dove !== m.nome) scelta1 = null; if (scelta1 && m.pronto()) { const q = scelta1; scelta1 = null; agisci({ t: q.z.t, z: q.z }, q.x, q.y); }
    const E = $('uscite'), si = conDito && performance.now() < usciteFino && gioca && m.stanza && !m.modale && !m.bloccato && !m.pausa && !m.cambio && !m.finita && !mano && !dentroAperto() && !borsaAperta() && m.visibile(m.pg) && !palco.classList.contains('carica');
    E.classList.toggle('si', !!si); if (!si) return;
    if (performance.now() - usciteOra > 200 || usciteViste.split('|')[0] !== m.nome) {
      usciteOra = performance.now(); const L = VIE.frecce(m, LINGUA.italiano, LINGUA.cod), c = m.nome + '|' + L.map(q => q.z.n).join();
      if (c !== usciteViste) {
        usciteViste = c; E.textContent = ''; uscite = L; for (const q of L) {
          const b = q.b = document.createElement('button'); q.dove = m.nome; b.className = 'via'; b.setAttribute('aria-label', q.frase); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 21.500 12.500H16V21H8v-8.500H2.500z"/></svg>';
          b.onclick = v => { v.stopPropagation(); if (!m.modale && !m.bloccato) { scelta1 = q; svelto = !!m.cammino; } }; E.append(b); q.w = b.offsetWidth; q.h = b.offsetHeight;
        }
      }
    }
    const messi = []; for (const q of uscite) {
      const [X, Y] = sulPalco(q.px, q.py), d = X < 0 ? 'sx' : X > vista.W ? 'dx' : Y < 0 ? 'su' : Y > vista.H ? 'giu' : q.d, w = q.w / 2 + 4, h = q.h / 2 + 2, x = Math.max(w, Math.min(vista.W - w, X)); let y = Math.max(x > vista.W - 110 ? 64 + h : h, Math.min(vista.H - h, Y));
      for (const o of messi) if (Math.abs(o.x - x) < (o.w + q.w) / 2 && Math.abs(o.y - y) < o.h) y = o.y - o.h; messi.push({ x, y, w: q.w, h: q.h });
      if (q.d1 !== d) { q.d1 = d; q.b.className = 'via ' + d; } const t = 'translate(' + (x - q.w / 2).toFixed(1) + 'px,' + (y - q.h / 2).toFixed(1) + 'px)'; if (q.t !== t) { q.t = t; q.b.style.transform = t; }
    }
  }
  function aggiornaEtichetta() {
    aggiornaUsa();
    const e = $('etichetta'), F = $('freccia'); let l = null, v = '', c = false, u = null, Z = null;
    if (punta && dentro(punta.x, punta.y) && punta.sopra && m && gioca && !m.modale && !m.bloccato && !document.querySelector('.scelte')) {
      const { x, y } = punta;
      if (!mano) { const i = m.indica(x, y); if (i) { l = i.l; if (i.a) { [v, l] = frase(i.a); u = andare(i.a); Z = i.a.z; c = true; } } else { const a = m.naturale(x, y).prima; u = andare(a); if (u) { v = u.v; l = u.d; Z = a.z; c = true; } } }
    }
    palco.classList.toggle('mano', c); puntaFreccia(F, u, Z); if (!l && !v) { e.style.display = 'none'; return; }
    e.textContent = ''; if (v) { const b = document.createElement('b'); b.textContent = v; e.append(b); } e.append(l || ''); e.style.display = 'block';
    const w = e.offsetWidth / 2 + 4, [X, Y] = sulPalco(punta.x, punta.y); e.style.left = Math.max(w, Math.min(vista.W - w, X)) + 'px'; e.style.top = Math.max(e.offsetHeight * 1.7, Y) + 'px';
  }

  /* con il dito: tocco = clic, tieni premuto = esamina, scorri = leggi i nomi senza agire (con un oggetto in mano, lasciando il dito lo usi li') */
  let conDito = matchMedia('(pointer:coarse)').matches, dito = null, ultimoTocco = 0, viaPunta = 0; const tocco = () => conDito;
  const alDito = v => trascino && trascino.mosso && v.pointerType !== 'mouse' ? { clientX: v.clientX, clientY: v.clientY - 48, target: v.target } : v;       // l'oggetto trascinato sta sopra il dito, e si usa dove lo si vede
  function vicino(x, y) {                                  // le cose piccole si prendono anche toccando appena fuori
    const c = (X, Y) => dentro(X, Y) && (mano ? AIUTI.bersaglio(m, mano, X, Y) : (m.indica(X, Y) || {}).a); if (!m.pronto() || c(x, y)) return [x, y]; const u = 1 / Math.max(.1, vista.k * vista.s);
    for (const d of [7, 14, 20]) for (let i = 0; i < 8; i++) { const X = x + Math.cos(i * Math.PI / 4) * d * u, Y = y + Math.sin(i * Math.PI / 4) * d * u; if (c(X, Y)) return [X, Y]; } return [x, y];
  }
  const senzaPunta = ms => { clearTimeout(viaPunta); viaPunta = setTimeout(() => { if (conDito && !dito && !trascino) punta = null; }, ms); };
  tela.addEventListener('pointerdown', v => {
    if (borsaAperta()) { apriBorsa(false); return; } vista.vx = vista.vy = 0; const [x, y] = inScena(v); if (v.pointerType === 'mouse') { if (v.button === 0 || v.button === 2) clic(x, y, v.button === 2, v.detail > 1); return; }
    if (dito) return; clearTimeout(viaPunta); const d = dito = { id: v.pointerId, x, y, cx: v.clientX, cy: v.clientY, mosso: false, lungo: 0 }; if (mano) { punta = { x, y, cx: v.clientX, cy: v.clientY, sopra: true }; sposta(v.clientX, v.clientY); $('mano').style.display = 'block'; }
    d.timer = setTimeout(() => { if (dito !== d || d.mosso || mano) return; d.lungo = 1; if (navigator.vibrate) navigator.vibrate(12); clic(...vicino(x, y), true); }, 430);
  });
  document.addEventListener('pointerup', v => {
    const d = dito; if (!d || v.pointerId !== d.id) return; dito = null; clearTimeout(d.timer); senzaPunta(d.mosso ? 1100 : 0); if (d.lungo || !gioca) return; const [x, y] = inScena(v);
    if (d.mosso) { if (mano && d.px === undefined) usaQui(mano, ...vicino(x, y)); return; } const ora = performance.now(), doppio = ora - ultimoTocco < 330; ultimoTocco = ora; clic(...vicino(x, y), false, doppio);
  });
  document.addEventListener('pointercancel', v => { if (dito && dito.id === v.pointerId) { clearTimeout(dito.timer); dito = null; } if (trascino) { clearTimeout(trascino.timer); const mosso = trascino.mosso; trascino = null; if (mosso) lascia(); } senzaPunta(0); });
  let primo = 0; tela.addEventListener('dblclick', () => { svelto = true; });
  document.addEventListener('contextmenu', v => { if (gioca) v.preventDefault(); });
  document.addEventListener('pointermove', v => {
    if (v.pointerType) conDito = v.pointerType !== 'mouse'; if (dito && v.pointerId === dito.id && !dito.mosso) { if (Math.hypot(v.clientX - dito.cx, v.clientY - dito.cy) < 11) return; dito.mosso = true; clearTimeout(dito.timer); }
    if (dito && v.pointerId === dito.id && dito.mosso && !trascino && scorre()) { trascinaVista(v); punta = null; if (mano) $('mano').style.display = 'none'; return; }      // anche con un oggetto scelto: si cerca dove usarlo, poi si tocca
    if (trascino && !trascino.mosso && !trascino.lungo && Math.hypot(v.clientX - trascino.x, v.clientY - trascino.y) > 7) { trascino.mosso = true; clearTimeout(trascino.timer); prendiInMano(trascino.o); }
    if (trascino && trascino.mosso && borsaAperta() && v.clientX < $('borsa').getBoundingClientRect().left) apriBorsa(false);
    const w = alDito(v), [x, y] = inScena(w); punta = { x, y, cx: w.clientX, cy: w.clientY, sopra: v.target === tela || !!trascino }; if (mano) sposta(w.clientX, w.clientY);
  });
  document.addEventListener('pointerup', v => {
    const t = trascino, w = alDito(v); trascino = null; if (!t) return; clearTimeout(t.timer); if (!gioca || t.lungo) return;
    if (!t.mosso) { t.gia ? lascia() : prendiInMano(t.o); if (conDito) { $('mano').style.display = 'none'; punta = null; if (mano) { $('nomeogg').textContent = nomeOgg(t.o); apriBorsa(false); avviso(nomeOgg(t.o) + '. ' + tr('Tocca dove vuoi usarlo.')); } } else sposta(v.clientX, v.clientY); return; }
    v = w; senzaPunta(0);
    const s = document.elementFromPoint(v.clientX, v.clientY), b = s && s.closest && s.closest('.ogg');
    if (b && b.dataset.o !== t.o) unisci(t.o, b.dataset.o); else if (s === tela) { const [x, y] = inScena(v); usaQui(t.o, x, y); } else lascia();
  });
  document.addEventListener('keydown', v => {
    if (dentroAperto() && !finestra() && v.key === 'Escape') { v.preventDefault(); chiudiDentro(); return; }
    if (finestra()) { if (v.key === 'Escape') { v.preventDefault(); chiudiFinestra(); } return; }
    if (!gioca) { if (v.key === 'Escape' && m && m.stanza && !m.finita) riprendi(); return; }
    if (aiutoAperto()) { if (v.key === 'Escape' || /^h$/i.test(v.key)) { v.preventDefault(); chiudiAiuto(); } return; }
    if (/^h$/i.test(v.key)) { v.preventDefault(); apriAiuto(); return; }
    if (v.key === 'Escape') { if (mano) lascia(); else if (document.querySelector('.scelte')) chiudiScelte(); else chiediMenu(); }
    else if ((v.key === ' ' || v.key === 'Enter') && m.saltabile()) { v.preventDefault(); if (!v.repeat) saltaTitoli(); }
    else if ((v.key === ' ' || v.key === 'Enter') && m.modale && Voce.chi) { v.preventDefault(); if (!v.repeat) salta(); }
    else if (v.key === ' ' && !(m.modale && m.modale.fase === 'risposte')) { v.preventDefault(); if (m.modale) avanza(); }
    else if (v.key === 'Enter' && m.modale && m.modale.fase !== 'risposte') { v.preventDefault(); avanza(); }
    else if (/^[1-5]$/.test(v.key) && m.modale && m.modale.fase === 'risposte') { if (m.modale.risposte[+v.key - 1]) scelta(+v.key - 1); }
    else if (v.key === 'F1') { v.preventDefault(); cambiaGrafica(); }
  });
  $('b_salva').onclick = () => conSalvataggio(s => apriSalva(s)); $('b_carica').onclick = () => apriCarica(); $('b_menu').onclick = () => chiediMenu();

  // ---------- riquadri: dialoghi, esame, commento, cartelli
  const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  const mioVolto = () => m.trova(m.car + (m.car === 'donna' && m.travestita ? 'tras' : '') + '.talk', 'disk0');
  function voltoZona(z) { const n = z.tf || z.img; return !n || n === 'yourself' ? null : m.trova(n) || m.trova(n + '.talk'); }
  /* un ritratto resta lo stesso elemento da una battuta all'altra: la faccia cambia con dolcezza invece di sparire e riapparire */
  const facce = {};
  function volto(v, lato, chiave, umore) {
    const n = chiave && (HD[chiave] ? chiave : base(chiave)), H = imp.hd && HD[n], f = umore & 15; let F = facce[lato];
    if (!F || F.chiave !== chiave || F.hd !== !!H || F.m !== m) { const e = el('div', 'volto ' + lato), c = el('canvas', H ? 'vivo' : '', e); c.width = c.height = 420; F = facce[lato] = { e, q: c.getContext('2d'), chiave, nome: n, hd: !!H, m, V: H ? new Voce.Volto(lato) : null }; }
    F.fr = H ? Math.min(f, H.c.length - 1) : f; v.append(F.e); const d = D.immagini[chiave];
    if (!H && d) { const e = F.e, dis = () => { F.q.clearRect(0, 0, 420, 420); pixel(F.q, chiave, F.fr, 0, 0, 420, 420 * d[2] / d[1]); }; e.style.border = '0'; e.style.boxShadow = 'none'; e.style.background = 'none'; e.style.borderRadius = '0'; dis(); const i = img('orig/' + d[0]); if (!pronta(i)) i.addEventListener('load', dis, { once: true }); }
    return F.e;
  }
  const foto = p => { const i = img(p); return pronta(i) ? i : null; };
  function volti(s) { if (bassa !== (Voce.chi ? .5 : 1)) anima(); for (const l in facce) { const F = facce[l]; if (F.V && F.e.isConnected) F.V.dipingi(F.q, HD, foto, F.nome, F.fr, s, Voce.chi === l); } }

  /* ---- le voci. Si vede il testo solo se lo si chiede, o se la battuta non ha una voce che si possa sentire */
  const guasti = new Set(); let pausa = 0, iniziata = 0;
  function battuta(resto) { if (!conVoci()) return null; const c = Voce.codice(m, resto); return c && !guasti.has(c) ? c : null; }
  function dopo(f, ms) { const q = m.modale; clearTimeout(pausa); pausa = setTimeout(() => { pausa = 0; if (m && m.modale === q) f(); }, ms); }
  function dice(c, lato, poi, seManca) {
    const f = m.modale; f.voce = true; iniziata = performance.now(); const via = q => () => { if (m && m.modale === f) q(); };
    Voce.parla(c, /^narratore/.test(c) ? 'fuori' : lato, via(poi), () => { guasti.add(c); f.voce = false; via(seManca || (() => { modaleVista = undefined; }))(); }); anima();
  }
  /* menu, finestre, scheda nascosta: la voce si ferma, e al ritorno la battuta ricomincia */
  function taci() { if (!Voce.chi && !pausa) return; clearTimeout(pausa); pausa = 0; Voce.zitta(); modaleVista = undefined; anima(); }
  function detta() { const f = m.modale, i = f.detta; if (i === undefined) return; delete f.detta; m.scegli(i); }
  let saltata = -1e9;      // il secondo tocco di un doppio tocco non deve rispondere al posto di chi gioca
  function scelta(i) { const f = m.modale; if (!f || f.fase !== 'risposte' || f.detta !== undefined || performance.now() - saltata < 400) return; breve('tocco', .4); Voce.zitta(); f.sentita = f.q; if (codiceRisposta(f, i)) f.detta = i; else m.scegli(i); }
  const nodo = f => f.zona.n + '|' + (f.q.n || '-') + '|', codiceRisposta = (f, i) => battuta(nodo(f) + 'r' + f.q.r.indexOf(f.risposte[i]));
  /* un clic salta la battuta (non quello, doppio per sbaglio, che l'ha appena fatta partire) */
  function salta() {
    const f = m.modale; if (!f || palco.classList.contains('carica') || performance.now() - iniziata < 180) return; if (f.tipo !== 'dialogo') return avanza(); saltata = performance.now(); breve('tocco', .3); clearTimeout(pausa); pausa = 0; Voce.zitta();
    if (f.detta !== undefined) detta(); else { f.sentita = f.q; if (f.fase === 'domanda') m.avanti(); else modaleVista = f.risposte.length === 1 ? undefined : modaleVista; }
  }
  function avanza() { const f = m.modale; if (!f || palco.classList.contains('carica')) return; breve('tocco', .3); Voce.zitta(); m.avanti(); }
  /* le battute che possono arrivare subito dopo si caricano in anticipo */
  function preparaVoci(f) { for (const [i, a] of f.q.r.slice(0, 5).entries()) if (m.vale(a.i)) { if (a.t !== 'NULL') Voce.prepara(battuta(nodo(f) + 'r' + i)); if (a.nx) Voce.prepara(battuta(f.zona.n + '|' + a.nx + '|d')); } }
  /* la voce che racconta si legge sempre, nel prologo e nelle storie: chi ha il volume a zero deve capire dove si trova (chiesto dal proprietario) */
  const racconto = f => (f.tipo === 'commento' || f.tipo === 'slide') && !!f.testo;
  const codiceRiquadro = f => f.tipo === 'esame' ? f.zona && battuta(f.zona.n + '|esame') : f.tipo === 'commento' ? battuta(f.testo === m.stanza.fine ? '|fine' : '|com') : f.tipo === 'slide' && f.testo ? battuta('slide|vignetta') : null;

  /* la cassetta degli attrezzi del prologo si guarda da vicino: esplosivo e telecomando si toccano li' dentro, grandi, invece di cercarli in pochi punti della scena.
     Le mosse sono quelle di sempre (m.fai sulle stesse zone): cambia solo dove si tocca */
  const CASSETTA = { stanza: 'doughit/fogne', r: [242, 84, 288, 118], cose: [['plastico', 'disk1/plastic', 12.2, 27, 34.5, -4], ['telecomando', 'disk1/tele', 56, 21, 31, 5]] };
  let cassettaPrima = null; const dentroAperto = () => document.getElementById('dentro');
  const restano = () => CASSETTA.cose.filter(([n]) => { const z = m.cerca(n); return z && !z.f.REMOVE; }), cassettaAperta = () => !!m && imp.hd && m.nome === CASSETTA.stanza && m.flagLocali().has('TOOLBOXOPEN') && restano().length > 0;
  function chiudiDentro() { const e = dentroAperto(); if (e) e.remove(); }
  function disegnaDentro(dove, chiudi, via) {
    const f = el('div', 'fondo', dove), i = el('img', '', f); i.src = 'hd/cassetta_dentro.webp' + (HD.v ? '?' + HD.v : ''); i.alt = ''; i.draggable = false;
    for (const [n, h, x, y, w, giro] of CASSETTA.cose) {
      const z = m.cerca(n), va = via === n; if (!z || z.f.REMOVE && !va) continue; const H = HD[h].c[0], b = el('button', 'cosa' + (va ? ' preso' : ''), f), c = el('canvas', '', b); c.width = H[2]; c.height = H[3]; const g = img('hd/' + HD[h].f), fa = () => c.getContext('2d').drawImage(g, H[0], H[1], H[2], H[3], 0, 0, H[2], H[3]); pronta(g) ? fa() : g.addEventListener('load', fa, { once: true });
      b.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + '%'; c.style.setProperty('--giro', giro + 'deg'); const l = bello(z.l); el('span', '', b).textContent = l; b.setAttribute('aria-label', tr('Prendi') + ' ' + l); b.onclick = q => { q.stopPropagation(); if (!va) prendiDentro(n); };
    }
    const x = el('button', 'chiudi', f); x.textContent = '×'; x.title = tr('Chiudi'); x.setAttribute('aria-label', tr('Chiudi')); x.onclick = q => { q.stopPropagation(); chiudi(); }; return f;
  }
  function apriDentro(via) { chiudiDentro(); const v = el('div', 'velo scuro', palco); v.id = 'dentro'; const nato = performance.now(); v.onclick = q => { q.stopPropagation(); if (performance.now() - nato > 400) chiudiDentro(); }; disegnaDentro(v, chiudiDentro, via); if (via) v.classList.add('gia'); return v; }
  function prendiDentro(n) {
    if (m.modale) { Voce.zitta(); m.avanti(); } const v = apriDentro(n), z = m.cerca(n), da = performance.now();      // il gesto parte appena il personaggio e' libero
    (function prova() { if (!v.isConnected || !m || z.f.REMOVE) return; if (m.fai(z, (z.r[0] + z.r[2]) / 2, (z.r[1] + z.r[3]) / 2)) { const t = setInterval(() => { if (v.isConnected && m && !z.f.REMOVE && performance.now() - da < 6000) return; clearInterval(t); if (!v.isConnected) return; if (restano().length && z.f.REMOVE) apriDentro().classList.add('gia'); else setTimeout(() => { if (v.isConnected) chiudiDentro(); }, z.f.REMOVE ? 450 : 0); }, 60); } else if (performance.now() - da < 3000) setTimeout(prova, 60); else chiudiDentro(); })();
  }
  /* la lente: le cose minuscole (nel 1992 bastavano tre punti sullo schermo) si guardano da vicino, come la cassetta. Lo sfondo e' la scena vera ingrandita; le mosse sono quelle di sempre (m.fai).
     tocca = dove si apre, r = che cosa si vede, cose = zone da toccare ([nome] dove sono; con p e w si disegna la figura della borsa), sola = si apre da se' appena c'e' qualcosa, resta = resta aperta */
  const DISCHI = (a, r, tocca) => ({ st: 'dinoit/salatest', r, tocca, cose: [0, 1, 2].map(i => { const x = (a < 7 ? 102.6 : 218) + i * 3.8, y = a % 6 === 1 ? 102.4 : 124.4; return { n: 'disk' + (a + i), a: [x, y, x + 3.3, y + 11.2] }; }), sola: true, vuoti: true });
  const LENTI = [
    { st: 'donnait/tgz5', r: [163, 90, 203, 120], tocca: [160, 70, 220, 120], cose: [{ n: 'mostarda', p: [183, 112.4], w: 5.5 }], guarda: 'lastex' },
    { st: 'doughit/tgz5', r: [99.5, 106.5, 116.5, 118.5], tocca: [98, 106, 122, 121], cose: [{ n: 'lattina', p: [106.6, 114.1], w: 4, giro: -14, fino: 115.7 }, { n: 'linguetta', p: [110, 114.9], w: 2.3, giro: 24, fino: 115.8 }], sola: true },
    DISCHI(1, [80, 96, 124, 122], [84, 98, 120, 120]), DISCHI(4, [80, 118, 124, 144], [85, 120, 120, 140]), DISCHI(7, [208, 96, 252, 122], [212, 99, 235, 120]), DISCHI(10, [208, 118, 252, 144], [212, 121, 250, 140]),
    { st: 'dinoit/museo', r: [6, 138, 39, 162], tocca: [14, 142, 31, 160], cose: [1, 2, 3, 4].map(n => ({ n: 'int' + n + 'n' })), resta: true, se: () => m.cerca('pannello').f.REMOVE && !ce('esti') && !m.globali.has('LETTOLETTERA') },
    { st: 'dinoit/labo1', r: [81, 76, 121, 104], tocca: [95, 85, 110, 100], cose: [{ n: 'interruttore' }] },
    { st: 'dinoit/parco25', r: [126, 142, 166, 170], tocca: [134, 148, 154, 166], cose: [{ n: 'moneta', p: [148.5, 155], w: 4.6, acqua: true }], sola: true }
  ], DIPINTI = { 'donnait/tgz5': ['mostarda', 183, 112.4, 5.5], 'dinoit/parco25': ['moneta', 148.5, 155, 3.6, true] };      // DIPINTI: cose senza figura, che non si vedevano nemmeno sulla scena
  const ce = n => { const z = m.cerca(n); return z && !z.f.REMOVE ? z : null; }, inLente = L => L.cose.filter(c => ce(c.n)), lentiQui = () => !m || !hdStanza() ? [] : LENTI.filter(L => L.st === m.nome && (!L.se || L.se()));
  const lente = (x, y) => lentiQui().find(L => x > L.tocca[0] && x < L.tocca[2] && y > L.tocca[1] && y < L.tocca[3] && inLente(L).length);
  const figure = new Map(), figura1 = o => { let c = figure.get(o); if (!c) { c = document.createElement('canvas'); icona(c, o, 220); figure.set(o, c); } return c; };
  function dipinti() { const p = DIPINTI[m.nome], z = p && ce(p[0]); if (!z) return; const f = figura1(z.ic), w = p[3] * k, h = w * f.height / f.width * (p[4] ? .5 : 1); g.save(); if (p[4]) g.globalAlpha = .72; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(f, p[1] * k - w / 2, p[2] * k - h / 2, w, h); g.restore(); }
  function disegnaLente(c, L) {
    const [a, b, d, e] = L.r, s = c.width / (d - a), q = c.getContext('2d'), i = img('hd/' + hdStanza().bg); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; if (pronta(i)) q.drawImage(i, a / 320 * i.naturalWidth, b / 200 * i.naturalHeight, (d - a) / 320 * i.naturalWidth, (e - b) / 200 * i.naturalHeight, 0, 0, c.width, c.height);
    for (const t of ['vasca', 'DOOR', 'GET']) for (const z of m.zone) if ((z.img === 'fontana' ? 'vasca' : z.t) === t && z.k === 'Z' && z.stanza === m.nome && z.r && !z.f.REMOVE && z.r[0] < d && z.r[1] < e) { const fr = t === 'DOOR' && !z.f.CLOSED ? 1 : 0; if (z.chiave && fr >= z.quanti) continue; hdCella(q, nomeHD(z, z.chiave, z.img), fr, z.r[0] - a, z.r[1] - b, s); }
    if (L.vuoti) for (const o of L.cose) if (!ce(o.n)) { q.fillStyle = '#17181c'; q.fillRect((o.a[0] - .2 - a) * s, (o.a[1] - .2 - b) * s, 3.7 * s, 11.5 * s); }
  }
  function apriLente(L, gia) {
    chiudiDentro(); const v = el('div', 'velo scuro' + (gia ? ' gia' : ''), palco), nato = performance.now(), [a, b, d, e] = L.r, W = d - a, A = e - b; v.id = 'dentro'; v.lente = L; v.onclick = q => { q.stopPropagation(); if (performance.now() - nato > 400) chiudiDentro(); };
    const f = el('div', 'fondo lente', v), c = el('canvas', 'vetrino', f); f.style.aspectRatio = W + '/' + A; f.style.setProperty('--forma', W / A); c.width = 1200; c.height = Math.round(1200 * A / W); disegnaLente(c, L); f.onclick = q => q.stopPropagation(); rumore('rm_scatto', .25);
    const metti = (x1, y1, x2, y2, nome, fa) => { const u = el('button', 'cosa', f); u.style.cssText = 'left:' + (x1 - a) / W * 100 + '%;top:' + (y1 - b) / A * 100 + '%;width:' + (x2 - x1) / W * 100 + '%;height:' + (y2 - y1) / A * 100 + '%'; u.setAttribute('aria-label', nome); u.onclick = q => { q.stopPropagation(); if (performance.now() - nato > (gia ? 0 : 250)) fa(u); }; return u; };
    const g0 = L.guarda && ce(L.guarda); if (g0) metti(a + W * .12, b + A * .05, d - W * .1, b + A * .42, bello(g0.l), () => { chiudiDentro(); m.fai(g0, (g0.r[0] + g0.r[2]) / 2, (g0.r[1] + g0.r[3]) / 2); });
    inLente(L).forEach((o, i, T) => { const z = m.cerca(o.n), l = bello(z.l), nome = (o.p ? tr('Prendi') + ' ' : '') + l + (T.length > 1 && !o.p ? ' ' + (i + 1) : ''); if (!o.p) { const [p, q, r, t] = o.a || z.r; metti(p - .3, q - .4, r + .3, t + .4, nome, () => muoviLente(L, z)); return; }
      const F = figura1(z.ic), h = o.w * F.height / F.width, u = metti(o.p[0] - o.w / 2, o.p[1] - h / 2, o.p[0] + o.w / 2, o.p[1] + h / 2, nome, b1 => { b1.classList.add('preso'); muoviLente(L, z); }), t1 = el('div', o.acqua ? 'acqua' : '', u), k1 = el('canvas', '', t1); icona(k1, z.ic, 220); k1.style.setProperty('--giro', (o.giro || 0) + 'deg'); if (o.fino) t1.style.clipPath = 'inset(-30% -30% ' + (1 - (o.fino - o.p[1] + h / 2) / h) * 100 + '% -30%)'; el('span', '', u).textContent = l; });
    const x = el('button', 'chiudi', f); x.textContent = '×'; x.title = tr('Chiudi'); x.setAttribute('aria-label', tr('Chiudi')); x.onclick = q => { q.stopPropagation(); chiudiDentro(); }; return v;
  }
  function muoviLente(L, z) {
    const v = dentroAperto(), da = performance.now(); if (!v || v.occupata) return; v.occupata = true; const via = () => { if (v.isConnected) chiudiDentro(); };
    (function prova() { if (!v.isConnected || !m) return; if (!m.fai(z, (z.r[0] + z.r[2]) / 2, (z.r[1] + z.r[3]) / 2)) { if (!m.pronto() && performance.now() - da < 3000) setTimeout(prova, 60); else via(); return; }
      const t = setInterval(() => { if (!v.isConnected || !m) { clearInterval(t); return; } const fermo = m.pronto() && vita.attesa <= 0; if (!fermo && !m.modale && performance.now() - da < 7000) return; clearInterval(t); if (!fermo || !lentiQui().includes(L) || !inLente(L).length || !L.resta && !z.f.REMOVE) setTimeout(via, 350); else apriLente(L, true); }, 60); })();
  }
  let lentePrima = null, lenteStanza = '';
  function guardaLente() {
    const v = dentroAperto(); if (v && v.lente && (!gioca || !m || m.nome !== v.lente.st || !hdStanza())) chiudiDentro(); if (!m || !m.stanza || !gioca) return; if (lenteStanza !== m.nome) { lenteStanza = m.nome; lentePrima = null; }
    const S = lentiQui().filter(L => L.sola), ora = S.filter(L => inLente(L).length); if (!S.length) return; const nuova = lentePrima && ora.find(L => !lentePrima.includes(L)); if (nuova) { if (!m.pronto() || dentroAperto()) return; apriLente(nuova); } lentePrima = ora;
  }
  /* una cosa piccola vince su quella grande che le sta dietro, se si tocca li' accanto; toccandola in pieno non cambia niente */
  function piccola(x, y, raggio) {
    if (!m.pronto() || mano) return null; const u = raggio / Math.max(.1, vista.k * vista.s), min = z => Math.min(z.r[2] - z.r[0], z.r[3] - z.r[1]) <= 10 && (z.r[2] - z.r[0]) * (z.r[3] - z.r[1]) <= 180; const qui = m.naturale(x, y).prima; if (qui && qui.z.r && min(qui.z)) return null; let v = null, e = u;
    for (const z of m.zone) { if (z.k !== 'Z' || z.stanza !== m.nome || z.f.REMOVE || z.o || !z.l || z.t !== 'GET' && z.t !== 'COMMAND' || z.f.FIXED || !z.r || z.r[0] < 0 || !min(z)) continue; const X = (z.r[0] + z.r[2]) / 2, Y = (z.r[1] + z.r[3]) / 2, d = Math.hypot(Math.max(z.r[0] - x, 0, x - z.r[2]), Math.max(z.r[1] - y, 0, y - z.r[3])); if (d >= e) continue; const p = m.naturale(X, Y).prima; if (p && p.z === z) { e = d; v = [X, Y]; } } return v;
  }
  /* appena il coperchio si alza si guarda dentro */
  function guardaCassetta() {
    if (dentroAperto() && !dentroAperto().lente && (!gioca || !m || m.nome !== CASSETTA.stanza || !imp.hd)) chiudiDentro(); if (!m || m.nome !== CASSETTA.stanza) { cassettaPrima = null; return; }
    const ora = m.flagLocali().has('TOOLBOXOPEN'); if (cassettaPrima === false && ora && cassettaAperta()) { if (!m.pronto()) return; guardaDentro(); } cassettaPrima = ora;
  }
  /* il computer di Doug si accende davvero (pc.js, scaricato solo quando serve): nel 1992 dice che "per giocare a tetris va bene". Non tocca la partita */
  const STANZA_PC = 'doughit/casadough'; let pc = null;
  const pcAcceso = () => document.getElementById('pc'), eIlPc = f => f.tipo === 'esame' && f.zona && f.zona.n === 'computer' && m.nome === STANZA_PC;
  function accendiPc() {
    if (m.modale) { Voce.zitta(); m.avanti(); } const apri = () => { if (pcAcceso() || !gioca || !m || m.nome !== STANZA_PC || m.modale) return; pc = PC.apri({ dove: palco, tr, contesto: () => cx, uscita: () => uscita, volume: () => imp.volume, coperto: () => !!finestra() || aiutoAperto() || !gioca, record: () => leggi('ns_blocchi'), salva: n => scrivi('ns_blocchi', n) }); };
    if (window.PC) apri(); else { const s = document.createElement('script'); s.src = 'pc.js' + FRESCO; s.onload = apri; s.onerror = () => { s.remove(); avviso(tr('Non riesco a caricare il gioco. Controlla la rete.')); }; document.body.append(s); }
  }
  function guardaPc() { if (pcAcceso() && (!gioca || !m || m.nome !== STANZA_PC || m.modale)) pc.chiudi(true); }
  function guardaDentro() { const e = m.cerca('cassettaexa'); if (e && !e.f.REMOVE) m.fai(e, 264, 104); else apriDentro(); }

  /* il televisore di casa di Doug: il telegiornale si guarda dentro lo schermo. 'neve' appena acceso, 'quiz' dopo la notizia, 'tg' con l'annunciatore (ritratto, voce e labbra sono quelli di sempre) */
  const eLaTv = f => imp.hd && m.nome === 'doughit/casadough' && f.zona && f.zona.n === 'tv'; let tivu = null;
  function televisore(v, f, cosa) {
    if (!tivu || tivu.f !== f) {
      const e = el('div', 'tivu accende'), s = el('div', 'schermo', e), c = el('canvas', '', s), dentro = el('div', 'studio', s), l = el('div', 'comandi-tv', e); c.width = 320; c.height = 240; for (let i = 0; i < 6; i++) el('i', '', l); el('i', 'altoparlante', l); el('i', 'rosso', l); tivu = { f, e, q: c.getContext('2d'), dentro, cosa: '' }; rumore('rm_scatto', .7); setTimeout(() => e.classList.remove('accende'), 600);
      const T = tivu, fermo = matchMedia('(prefers-reduced-motion:reduce)').matches; let ultima = 0; (function giro(o) { if (T !== tivu || !m || m.modale !== f) return; if (o - ultima > 45 && T.e.isConnected) { ultima = o; dipingiTv(T, fermo ? 1 : o / 1000); } requestAnimationFrame(giro); })(performance.now());
    }
    const T = tivu; v.classList.add('contv'); v.append(T.e); if (T.cosa !== cosa) { T.cosa = cosa; guardaTv(f, cosa); T.dentro.textContent = ''; T.dentro.className = 'studio ' + cosa; if (cosa === 'tg') { const r = el('div', 'diretta', T.dentro), i = el('img', '', r); i.src = 'hd/towertop.webp'; i.alt = ''; el('b', '', r).textContent = tr('In diretta'); const b = el('div', 'fascia', T.dentro); el('b', '', b).textContent = 'TV TIOKO'; const t = tr('Edizione straordinaria').toUpperCase(); el('span', '', el('div', '', b)).textContent = Array(8).fill(t).join('  •  ') + '  •  '; } } return T.dentro;
  }
  function dipingiTv({ q, cosa }, t) {
    if (cosa === 'neve') { const d = q.createImageData(320, 240), b = d.data; for (let y = 0; y < 240; y += 2) { const riga = Math.abs((t * 90) % 260 - y) < 14 ? 60 : 0; for (let x = 0; x < 320; x += 2) { const c = Math.random() * 190 + riga; for (const p of [y * 320 + x, y * 320 + x + 1, y * 320 + x + 320, y * 320 + x + 321]) { b[p * 4] = c; b[p * 4 + 1] = c + 6; b[p * 4 + 2] = c + 14; b[p * 4 + 3] = 255; } } } q.putImageData(d, 0, 0); return; }
    if (cosa === 'quiz') {
      for (let i = 0; i < 18; i++) { q.fillStyle = i % 2 ? '#d8362f' : '#f2b335'; q.beginPath(); q.moveTo(160, 120); q.arc(160, 120, 230, (i + t * .7) * Math.PI / 9, (i + 1 + t * .7) * Math.PI / 9); q.fill(); } q.fillStyle = '#241a63'; q.beginPath(); q.ellipse(160, 120, 128, 74, 0, 0, 7); q.fill(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; q.fillStyle = (i + Math.floor(t * 5)) % 2 ? '#fff6c9' : '#b8791c'; q.beginPath(); q.arc(160 + Math.cos(a) * 118, 120 + Math.sin(a) * 65, 5, 0, 7); q.fill(); }
      q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.save(); q.translate(160, 121); q.scale(1 + Math.sin(t * 4) * .04, 1 + Math.sin(t * 4) * .04); q.font = 'italic 700 40px Impact,"Arial Narrow",sans-serif'; q.lineWidth = 9; q.strokeStyle = '#17121c'; q.strokeText('TELEQUIZ', 0, 0); q.fillStyle = '#ffe14d'; q.fillText('TELEQUIZ', 0, 0); q.restore(); return;
    }
    const g = q.createLinearGradient(0, 0, 0, 240); g.addColorStop(0, '#0c1f57'); g.addColorStop(.65, '#2d62a8'); g.addColorStop(1, '#7fb0d8'); q.fillStyle = g; q.fillRect(0, 0, 320, 240); q.strokeStyle = '#ffffff16'; q.lineWidth = 1; q.beginPath(); for (let i = 0; i < 9; i++) { const x = (i * 40 + t * 9) % 360 - 20; q.moveTo(x, 0); q.lineTo(x - 30, 240); } q.stroke();
    let x = 0, n = 7; while (x < 320) { n = (n * 73 + 41) % 997; const w = 16 + n % 20, h = 46 + n * 7 % 78; q.fillStyle = '#0d1a42'; q.fillRect(x, 240 - h, w, h); for (let a = 4; a < w - 4; a += 6) for (let b = 6; b < h - 4; b += 8) { const k = (n + a * 13 + b * 7 + Math.floor(t * .5 + a + b)) % 11; if (k < 4) { q.fillStyle = k ? '#f6cf6a' : '#fff1bd'; q.fillRect(x + a, 240 - h + b, 3, 4); } } x += w + 2; }
  }

  /* la voce del televisore: fruscio, sigla del quiz o del telegiornale; spegnendolo, lo schiocco del tubo. Quando qualcuno parla si abbassa come tutto il resto */
  let suonoTv = null, cosaTv = '';
  function guardaTv(f, cosa) {
    const si = !!f && eLaTv(f); if (!si) { if (cosaTv) { cosaTv = ''; if (suonoTv) zitto(suonoTv, 120); suonoTv = null; rumore(null, 0, 'rm_tvquiz'); rumore(null, 0, 'rm_tvsigla'); if (m && m.nome === 'doughit/casadough') rumore('rm_tvspenta', .5); } return; }
    if (!cosa || cosa === cosaTv) return; if (suonoTv) { zitto(suonoTv, 200); suonoTv = null; } cosaTv = cosa;
    if (cosa === 'neve') suonoTv = audio('rm_tvneve.ogg', .3, { giro: 6, entra: 250 }); else rumore(cosa === 'quiz' ? 'rm_tvquiz' : 'rm_tvsigla', .5);
  }

  /* la vignetta di Dino portato via: motore, scossoni e sirena della camionetta finche' resta aperta */
  let camionetta = null;
  function guardaCamionetta(f) { const si = !!f && f.tipo === 'slide' && /prologob$/.test(f.img || ''); if (si && !(camionetta && !camionetta.fermo)) camionetta = audio('amb_furgone.ogg', .75, { giro: N.giro, entra: 500 }); else if (!si && camionetta) { zitto(camionetta, 900); camionetta = null; } }

  function vistaModale() {
    const f = m && m.modale, dia = f && f.tipo === 'dialogo', domanda = dia && f.q.t !== 'NULL' && f.sentita !== f.q ? battuta(nodo(f) + 'd') : null;
    if (dia && f.fase === 'domanda' && (imp.testi || !domanda) && f.q.r.length && f.q.r[0].t !== 'NULL' && f.q.r.slice(0, 5).some(a => m.vale(a.i))) { f.insieme = f.q; m.mostraRisposte(); }   // domanda e risposte insieme: un clic in meno
    const rispondo = dia && f.fase === 'risposte', sola = rispondo && f.risposte.length === 1;
    if (rispondo && f.detta !== undefined && !codiceRisposta(f, f.detta)) { const i = f.detta; delete f.detta; if (!sola) { m.scegli(i); return; } }      // la voce della risposta non c'e': se era stata scelta si va avanti, altrimenti la si fa leggere
    if (sola && f.detta === undefined && (f.q.t === 'NULL' || f.sentita === f.q) && codiceRisposta(f, 0)) f.detta = 0;      // niente da scegliere: il protagonista risponde da solo
    const chi = f && (dia ? f.q.n + '|' + f.fase + '|' + f.q.t + '|' + f.detta : f.tipo + (f.img || '')); if (f === modaleVista && chi === modaleFase) return; modaleVista = f; modaleFase = chi;
    const F = $('fumetti'); F.textContent = ''; clearTimeout(pausa); pausa = 0; Voce.zitta(); guardaCamionetta(f); if (!f || !eLaTv(f)) guardaTv(null); if (!f) return; lascia(); chiudiScelte(); apriBorsa(false);
    const v = el('div', 'velo', F), cod = dia ? null : codiceRiquadro(f);
    if (dia) {
      const tv = eLaTv(f), vetro = tv ? televisore(v, f, f.q.n ? 'tg' : rispondo && f.risposte[0].nx === 'end' ? 'quiz' : 'neve') : v, lui = tv && !f.q.n ? null : voltoZona(f.zona), t = f.insieme === f.q || f.fase === 'domanda' && (imp.testi || !domanda) ? f.q.t : null;
      if (lui) volto(vetro, 'lui', lui, f.q.m); else if (!tv && (t || f.fase === 'domanda')) volto(v, 'lui', mioVolto(), f.q.m);
      if (t) { const n = el('div', 'nuvola lui', v); n.textContent = bello(t); n.style.whiteSpace = 'pre-line'; }
      if (rispondo && f.detta !== undefined) {
        const a = f.risposte[f.detta]; volto(v, 'lei', mioVolto(), a.m); if (imp.testi) { const n = el('div', 'nuvola lei detta', v); n.textContent = bello(a.t); }
        v.onclick = salta; dice(codiceRisposta(f, f.detta), 'lei', () => dopo(detta, 130));
      } else if (rispondo) {
        const n = el('div', 'nuvola lei', v); volto(v, 'lei', mioVolto(), f.risposte[0].m);
        f.risposte.forEach((a, i) => { const b = el('button', '', n); if (!sola) el('i', '', b).textContent = i + 1; el('span', '', b).textContent = bello(a.t); b.onclick = q => { q.stopPropagation(); scelta(i); }; b.onmouseenter = b.onfocus = () => volto(v, 'lei', mioVolto(), a.m); });
        if (sola) v.onclick = () => scelta(0); else { v.onclick = () => { if (Voce.chi) salta(); }; v.style.cursor = 'default'; }      // una sola risposta: vale un clic ovunque
        n.firstChild.focus({ focusVisible: false });
      } else v.onclick = domanda ? salta : avanza;
      if (domanda && f.detta === undefined && (f.fase === 'domanda' || f.insieme === f.q)) dice(domanda, 'lui', () => { if (f.fase === 'domanda') dopo(() => { f.sentita = f.q; m.avanti(); }, f.q.r.length ? 130 : 420); else { f.sentita = f.q; if (sola) dopo(() => { modaleVista = undefined; }, 130); } });
      if (conVoci()) preparaVoci(f);
    } else if (f.tipo === 'titoli') {
      const s = el('div', '', v); s.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:.5em;text-align:center;font:700 calc(var(--k)*13px)/1.25 Impact,"Trebuchet MS",sans-serif;letter-spacing:.03em;color:#fff4d9;text-shadow:0 .08em 0 #17121c,0 0 .4em #17121c,0 0 .15em #17121c'; if (!f.tempo) v.classList.add('scuro');
      let n = -1; const altra = () => { if (m.modale !== f || !s.isConnected) return; if (++n >= f.pagine.length) return; s.textContent = ''; for (const r of f.pagine[n]) if (r) el('div', '', s).textContent = tr(r); if (f.tempo) setTimeout(altra, f.tempo); }; altra(); v.onclick = avanza;
    } else if (f.tipo === 'slide') {
      const s = el('div', 'slide', v), c = el('canvas', '', s); c.width = 1280; c.height = 800; const q = c.getContext('2d'), nv = imp.hd && f.img && HD.vignette && HD.vignette[base(f.img)], iv = nv && img('hd/' + nv), dis = () => { if (iv && pronta(iv)) { q.imageSmoothingQuality = 'high'; q.drawImage(iv, 0, 0, 1280, 800); } else if (!iv || iv._rotta) pixel(q, f.img, 0, 0, 0, 1280, 800); }; dis(); if (iv) { iv.addEventListener('load', dis, { once: true }); iv.addEventListener('error', () => { iv._rotta = true; dis(); }, { once: true }); } if (f.img) img('orig/' + D.immagini[f.img][0]).addEventListener('load', dis, { once: true });
      if (f.testo && (!cod || imp.testi || racconto(f))) el('p', '', s).textContent = [].concat(f.testo).join(' ').replace(/\\n/g, ' ').replace(/@@+/g, '…'); v.onclick = avanza; if (cod) dice(cod, 'fuori', () => {});
    } else if (f.tipo === 'esame' && f.zona && f.zona.n === 'cassettaexa' && cassettaAperta()) {
      chiudiDentro(); v.classList.add('scuro', 'guarda'); disegnaDentro(v, avanza); if (!cod || imp.testi) { const n = el('div', 'nuvola lei detta', v); n.textContent = bello(f.testo.map(r => r.trim()).join(' ')); } v.onclick = avanza; if (cod) dice(cod, 'lei', () => {});
    } else {
      if (f.tipo === 'commento') v.classList.add('scuro'); const d = f.img && D.immagini[f.img], rac = racconto(f), s = d || !cod || imp.testi || rac ? el('div', rac ? 'scheda racconto' : 'scheda', v) : null, da = performance.now(); if (cod && f.tipo === 'esame') volto(v, 'lei', mioVolto(), 0);
      if (d) { const c = el('canvas', '', s); c.width = d[1] * 6; c.height = d[2] * 6; const q = c.getContext('2d'), dis = () => { q.clearRect(0, 0, c.width, c.height); if (!(imp.hd && hdCella(q, f.img, 0, 0, 0, 6))) pixel(q, f.img, 0, 0, 0, c.width, c.height); }; dis(); for (const p of [HD[f.img] && 'hd/' + HD[f.img].f, 'orig/' + d[0]]) if (p) img(p).addEventListener('load', dis, { once: true }); }
      const t0 = f.testo.map(r => r.trim()).join(' ').replace(/ {2,}/g, ' ').replace(/\b(tioko|tyoko|dough|nuts|einstein)\b/g, p => p[0].toUpperCase() + p.slice(1)), t = LINGUA.cod === 'it' ? t0.replace(/Tyoko/g, 'Tioko').replace("un'isolotto", 'un isolotto').replace(/^L "/, 'L\'"') : t0;      // nomi propri minuscoli e sviste del 1992
      if (!cod || imp.testi || rac) el('span', '', s).textContent = t ? bello(t) : bello(f.zona && f.zona.l || ''); v.onclick = avanza; if (eIlPc(f)) { const b = el('button', 'accendi', v); b.textContent = tr('Accendi il computer'); b.onclick = q => { q.stopPropagation(); accendiPc(); }; }
      if (rac && !cod) dopo(() => m.avanti(), 2500 + t.length * 80);      // lingue senza voce: il tempo di leggere
      if (cod) dice(cod, f.tipo === 'esame' ? 'lei' : 'fuori', () => { if (!d && !imp.testi && !eIlPc(f)) dopo(() => m.avanti(), rac ? Math.max(1500, t.length * 65 - (performance.now() - da)) : 450); });      // con una figura o con il testo acceso si chiude col clic, come prima
    }
  }

  // ---------- salvataggi: uno automatico per personaggio e quattro posti a scelta. Ognuno: { s: partita, quando, dove }
  const LUOGHI = { ufficio: tr('Ufficio del direttore'), museo: tr('Museo'), caveau: tr('Caveau del museo'), estmuseo: tr('Davanti al museo'), plaza3: tr('Davanti al museo'), endtgz: tr('Davanti al museo'), plaza1: tr('Piazza dell\'Hot Sushi'), intsushi: 'Hot Sushi', hotsushi: 'Hot Sushi', via1: tr('Via dell\'edicola'), via2: tr('Via dei Grandi Magazzini'), vicolo: tr('Vicolo'), market: tr('Grandi Magazzini'), resest: tr('Residenza imperiale'), resint: tr('Dentro la residenza'), salone: tr('Salone della residenza'), stanzaimp: tr('Stanza dell\'imperatore'), metro: tr('Metrò'), metrolab1: tr('Tunnel del metrò'), metrolab2: tr('Tunnel del metrò'), kinza: tr('Stazione di Kinza'), subu: tr('Stazione di Subu'), tozaiku: tr('Stazione di Tozaiku'), plaza2: tr('Piazza di Subu'), plaza4: tr('Piazza di Kinza'), tvtower: tr('Torre TV'), towertop: tr('Cima della torre TV'), arenasumo: tr('Arena del sumo'), sento: tr('Bagni Sento'), sentoantic: tr('Bagni Sento'), ristoint: tr('Ristorante'), punks: tr('Parco, i punk'), pacinko: tr('Sala Pacinko'), pacinkoexa: tr('Sala Pacinko'), salonbeaute: tr('Salone di bellezza'), hotelest: tr('Hotel'), corrihotel: tr('Hotel'), hotel: tr('Hotel'), corpohall: 'Mitsushita', salatest: 'Mitsushita', labo1: tr('Laboratorio'), labo2: tr('Laboratorio'), casadough: tr('Casa di Doug'), estcarcere: tr('Fuori dal carcere'), taxint: 'Taxi', basemon: tr('Ai piedi del monastero'), piazzale1: tr('Monastero'), piazzale2: tr('Giardino del monastero'), guru: tr('Monastero'), cucina: tr('Monastero'), corridoio: tr('Monastero'), salabudda: tr('Monastero'), estgrotta: tr('Grotta'), intgrotta: tr('Grotta'), fornace: tr('Grotta'), night: tr('Notte a Tioko') };
  const luogo = n => LUOGHI[n] || (/^parco/.test(n) ? tr('Parco') : /^fogne/.test(n) ? tr('Fogne') : /^tgz/.test(n) ? tr('Tangenziale') : /^cella/.test(n) ? tr('Monastero') : tr('In viaggio')), POSTI_S = [1, 2, 3, 4];
  const quando = t => { if (!t) return tr('prima di oggi'); const d = new Date(t), o = d.toLocaleTimeString(LINGUA.PAESE, { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? tr('oggi alle {0}', o) : tr('{0} alle {1}', d.toLocaleDateString(LINGUA.PAESE, { day: 'numeric', month: 'long' }), o); };
  const incarta = s => { const x = { s, quando: Date.now(), dove: luogo(s.stanza) }, g = !Motore.delPrologo(s) && tempi.segno(s.car); if (g) x.corsa = g; return x; }, inCorso = () => m && m.stanza && !m.finita && !m.strada && !m.prova && /^(dino|donna|dough|drki)$/.test(m.car) ? m : null;
  { const v = leggi('ns_partita'); if (v && v.car && (leggi('ns_auto_' + v.car) || scrivi('ns_auto_' + v.car, { s: v, quando: 0, dove: luogo(v.stanza) }))) scrivi('ns_partita', null); }     // la partita salvata dalle versioni precedenti
  /* il prologo ha il suo salvataggio automatico: prima finiva in quello di Doug, Dino e Dr. Ki, che risultavano gia' cominciati (o perdevano la loro partita) */
  const chiaveAuto = s => 'ns_auto_' + (Motore.delPrologo(s) ? 'prologo' : s.car);
  for (const c of ['dino', 'donna', 'dough', 'drki']) { const x = leggi('ns_auto_' + c); if (!x || !x.s || !Motore.delPrologo(x.s)) continue; const y = leggi('ns_auto_prologo'); if (!leggi('ns_prologo') && !(y && y.quando > x.quando)) scrivi('ns_auto_prologo', x); scrivi('ns_auto_' + c, null); }
  const automatici = () => ['dino', 'donna', 'dough', 'drki', 'prologo'].map(c => leggi('ns_auto_' + c)).filter(x => x && x.s).sort((a, b) => b.quando - a.quando);
  /* prima di caricare un punto piu' vecchio o di ricominciare, la partita di adesso si mette da parte: si ritrova in "Carica una partita" */
  const tieni = c => { const a = leggi('ns_auto_' + c); if (a && a.s) scrivi('ns_prima_' + c, a); };
  let ultimoAuto = '', memoriaDetta = false; function salvaDaSolo() { if (!inCorso()) return; const s = m.salva(); if (!s) return; const t = JSON.stringify([s.suona, s.inv, s.globali, s.locali, s.stanza, s.sarc, Math.round(s.x / 20), s.scena && s.scena.zone.map(z => [z.f.REMOVE, z.f.CLOSED])]); if (t === ultimoAuto) return; ultimoAuto = t; const c = chiaveAuto(s), x = leggi(c); if (x && x.s && x.s.stanza !== s.stanza) scrivi(c.replace('auto', 'riserva'), x); if (!scrivi(c, incarta(s)) && !memoriaDetta) { memoriaDetta = true; avviso(tr('Non riesco a salvare: la memoria del browser è bloccata.')); } /* la riserva e' il punto prima di entrare in questa stanza */ }
  setInterval(() => { if (gioca && !finestra()) salvaDaSolo(); }, 4000);
  addEventListener('pagehide', () => { if (gioca && !finestra()) salvaDaSolo(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && gioca && !finestra()) salvaDaSolo(); });      // chi chiude la pagina non perde gli ultimi secondi
  const finestra = () => document.getElementById('finestra'); function chiudiFinestra() { const e = finestra(); if (e) e.remove(); $('menu').inert = $('gioco').inert = false; }
  /* una finestra con titolo, testo e pulsanti [scritta, funzione, principale] */
  function apriFinestra(titolo, testo, bottoni) {
    chiudiFinestra(); chiudiAiuto(); lascia(); chiudiScelte(); const v = el('div', '', document.body); v.id = 'finestra'; const nata = performance.now(); v.addEventListener('click', q => { if (performance.now() - nata < 450) { q.stopPropagation(); q.preventDefault(); } }, true);      /* il secondo colpo di un doppio tocco non sceglie al posto del giocatore */
    $('menu').inert = $('gioco').inert = true; const f = el('div', 'foglio', v); f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', titolo); const x = el('button', 'chiudi', f); x.textContent = '×'; x.title = tr('Chiudi'); x.setAttribute('aria-label', tr('Chiudi')); x.onclick = chiudiFinestra; el('h3', '', f).textContent = titolo; if (testo) el('p', '', f).textContent = testo; const L = el('div', 'elenco', f), r = el('div', 'bottoni', f); let primo = null;
    for (const [t, fa, si] of bottoni) { const b = el('button', si ? 'si' : '', r); b.textContent = t; b.onclick = () => { chiudiFinestra(); if (fa) fa(); }; if (si && !primo) primo = b; } (primo || r.lastChild || x).focus({ focusVisible: false, preventScroll: true }); breve('tocco', .4); return L;
  }
  function conSalvataggio(f) {                             // mentre si cammina aspetta che il personaggio si fermi
    if (!m || !gioca) return; if (!inCorso()) { avviso(tr('Questa è solo una prova: non si salva.')); return; } let n = 0;
    (function prova() { const s = m.salva(); if (s) { f(s); return; } if (m.cammino && n++ < 40) { setTimeout(prova, 150); return; } avviso(tr('Adesso non si può salvare: lascia finire la scena.')); })();
  }
  const voce = (p, x, sopra) => { const b = el('button', 'posto', p); el('b', '', b).textContent = sopra; el('span', '', b).textContent = x ? diChi(x.s) + ', ' + luogo(x.s.stanza) : tr('Vuoto'); el('small', '', b).textContent = x ? quando(x.quando) : ''; return b; }, diChi = s => Motore.delPrologo(s) ? tr('Prologo') : CHI_NOME[s.car], CHI_NOME = { dino: 'Dino', donna: 'Donna', dough: 'Doug', drki: 'Dr. Ki' };
  function apriSalva(s, dopo) {
    const L = apriFinestra(tr('Salva la partita'), tr('Scegli dove salvare.'), [[tr('Annulla')]]);
    for (const n of POSTI_S) { const x = leggi('ns_posto_' + n), fatto = () => { chiudiFinestra(); const ok = scrivi('ns_posto_' + n, incarta(s)); scrivi(chiaveAuto(s), incarta(s)); if (ok) avviso(tr('Partita salvata.')); else avviso(tr('Non riesco a salvare: la memoria del browser è bloccata.')); if (dopo) dopo(); };
      voce(L, x && x.s ? x : null, tr('Posto {0}', n)).onclick = () => x && x.s ? apriFinestra(tr('Sovrascrivere?'), tr('Nel posto {0} c\'è già {1}, {2}, {3}.', n, diChi(x.s), luogo(x.s.stanza), quando(x.quando)), [[tr('Scegli un altro posto'), () => apriSalva(s, dopo), 1], [tr('Sovrascrivi'), fatto]]) : fatto(); }
  }
  function riparti(x) {
    try { const q = new Motore(D); q.carica(x.s); if (!q.stanza || q.errore) throw new Error(q.errore || 'senza stanza'); } catch (e) { console.warn('salvataggio', e.message); apriFinestra(tr('Carica una partita'), tr('Questo salvataggio è rovinato e non si può aprire. Provane un altro.'), [[tr('Chiudi'), null, 1]]); return; }
    const c = chiaveAuto(x.s).slice(8), a = leggi('ns_auto_' + c), indietro = !a || a.quando !== x.quando; if (gioca && inCorso()) { const s = m.salva(); if (s) scrivi(chiaveAuto(s), incarta(s)); } if (indietro) tieni(c); ultimoAuto = '';
    if (!Motore.delPrologo(x.s)) tempi.riprende(x.s.car, x.corsa); avvia(q => { q.carica(x.s); q.ripresa = true; });
  }
  function apriCarica() {
    const A = automatici(), R = ['dino', 'donna', 'dough', 'drki', 'prologo'].map(c => leggi('ns_riserva_' + c)).filter(x => x && x.s), V = ['dino', 'donna', 'dough', 'drki', 'prologo'].map(c => leggi('ns_prima_' + c)).filter(x => x && x.s), P = POSTI_S.map(n => [n, leggi('ns_posto_' + n)]).filter(([, x]) => x && x.s), L = apriFinestra(tr('Carica una partita'), A.length || P.length || R.length || V.length ? tr('Scegli da dove riprendere.') : tr('Non c\'è ancora nessuna partita salvata.'), [[tr('Annulla')]]);
    const scegli = x => { if (!gioca || !inCorso()) { chiudiFinestra(); riparti(x); return; } apriFinestra(tr('Caricare questa partita?'), tr('Lasci la partita di adesso e riprendi {0}, {1}, {2}.', diChi(x.s), luogo(x.s.stanza), quando(x.quando)), [[tr('Resta nel gioco'), null, 1], [tr('Carica'), () => riparti(x)]]); };
    for (const [n, x] of P) voce(L, x, tr('Posto {0}', n)).onclick = () => scegli(x); for (const x of A) voce(L, x, tr('Automatico')).onclick = () => scegli(x); for (const x of R) voce(L, x, tr('Automatico, stanza prima')).onclick = () => scegli(x); for (const x of V) voce(L, x, tr('Automatico, partita messa da parte')).onclick = () => scegli(x);
  }
  function chiediMenu() {
    if (!m || !gioca) return; if (!inCorso()) { apriMenu(); return; } const s = m.salva(), ok = s && scrivi(chiaveAuto(s), incarta(s));
    apriFinestra(tr('Vuoi andare al menu?'), s && !ok ? tr('Non riesco a salvare: la memoria del browser è bloccata.') : s ? tr('Il gioco ha appena salvato da solo questo punto: lo ritrovi con Continua. Se vuoi, tienilo anche in uno dei quattro posti.') : tr('C\'è una scena in corso: se esci adesso riprendi dall\'ultimo salvataggio automatico.'), [[tr('Resta nel gioco'), null, 1], ...(s ? [[tr('Salva e vai al menu'), () => apriSalva(s, () => apriMenu())]] : []), [tr('Vai al menu'), () => apriMenu()]]); tastiVoce((t, c, f) => { const e = document.querySelector('#finestra .foglio'), r = e.querySelector('.opzioni') || el('div', 'bottoni opzioni', e), b = el('button', '', r); b.onclick = f; return b; });
  }

  // ---------- menu
  const CHI = { donna: ['Donna Fatale', tr('Intrigante, vanitosa, senza scrupoli: un tipo sexy.')], dough: ['Dough Nuts', tr('Geniale, intraprendente, opportunista: un tipo smart.')], dino: ['Dino Fagioli', tr('Altruista, ingenuo, pasticcione: un tipo sucker.')] };
  /* la prima volta si comincia dal prologo, come nell'originale: niente scelta del personaggio e niente salti finche' non e' finito */
  const posti = () => POSTI_S.map(n => leggi('ns_posto_' + n)).filter(x => x && x.s);
  const prologoVisto = () => !!leggi('ns_prologo') || finiti().length > 0 || automatici().some(x => !Motore.delPrologo(x.s)) || posti().some(x => !Motore.delPrologo(x.s));
  /* i tasti del menu stanno in quattro gruppi. Sul computer i gruppi non si vedono (display:contents: una fila sola); sul telefono diventano tasto grande, partite, griglia con le icone e "Impostazioni" da aprire (stile.css, "menu sul telefono") */
  const ICONE = {
    gioca: '<path fill="currentColor" stroke="none" d="M7 4.500v15l13-7.500z"/>', guida: '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.300a2.800 2.800 0 1 1 3.900 2.700c-.8.400-1.200.9-1.200 1.900M12 17v.1"/>', trama: '<path d="M12 6.500C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.2 8.500 1.800 2-1.600 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
    albo: '<path d="M7.500 4h9v5a4.500 4.500 0 0 1-9 0zM7.500 5.500H4c0 3 1.200 4.500 3.700 5M16.500 5.500H20c0 3-1.200 4.500-3.700 5M12 13.500V17M8 20h8M9.500 17h5v3h-5z"/>', perche: '<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19zM14 6.500 17.500 10"/>', condividi: '<circle cx="18" cy="5.500" r="2.500"/><circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="18.500" r="2.500"/><path d="M8.200 10.800l7.600-4.100M8.200 13.200l7.600 4.100"/>',
    cuore: '<path d="M12 20S3.500 14.800 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 5.800-8.500 11-8.500 11z"/>', regola: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  function tasti(r) {
    const G = {}; for (const g of ['primo', 'partite', 'scopri', 'regole']) { if (g === 'regole') { const a = G.apre = el('button', 'piano apre', r); a.innerHTML = segno('regola'); el('span', '', a).textContent = tr('Impostazioni'); a.setAttribute('aria-expanded', 'false'); a.onclick = () => a.setAttribute('aria-expanded', String(G.regole.classList.toggle('aperte'))); } G[g] = el('div', 'gruppo ' + g, r); }
    return (t, c, f, g, i) => { const b = el('button', c, G[c === 'grosso' ? 'primo' : g || 'partite']); if (c === 'grosso') i = 'gioca'; if (i) { b.innerHTML = segno(i); el('span', '', b).textContent = t; } else b.textContent = t; b.onclick = f; return b; };
  }
  const segno = i => '<svg class="segno" viewBox="0 0 24 24" aria-hidden="true">' + ICONE[i] + '</svg>';
  function primaVolta() {
    gioca = false; chiudiAiuto(); lascia(); const M = $('menu'); M.className = 'aperto prima'; M.textContent = ''; const d = el('div', 'dentro', M), T = el('div', 'tre', el('div', 'logo', d)), P = el('div', 'pannello', d); el('h1', '', T).textContent = 'Nippon Safes Inc.';
    const r = el('div', 'riga', P), B = tasti(r), aperta = m && m.stanza && !m.finita, x = leggi('ns_auto_prologo'), da = () => { tieni('prologo'); avvia(q => q.nuova('prologo')); }; B(aperta || x ? tr('Riprendi il prologo') : tr('Comincia'), 'grosso', () => { if (aperta) riprendi(); else if (x) riparti(x); else da(); });
    if (aperta || x) B(tr('Ricomincia da capo'), 'piano', da); if (posti().length) B(tr('Carica una partita'), 'piano', () => apriCarica());
    B(tr('Come si gioca'), 'piano', () => comeSiGioca(), 'scopri', 'guida'); B(tr('La trama'), 'piano', trama, 'scopri', 'trama'); tastiComuni(B); lingue(P); invitoProgrammi(P); el('p', 'dice', P).textContent = tr('Si parte dal prologo. Poi scegli con chi giocare: Dough, Donna o Dino.'); piede(P); if (!x) anticipa();
  }
  /* donazioni libere: il gioco resta gratis (la licenza vieta di farlo pagare). La pagina PayPal si apre nella lingua del gioco */
  const DONA = { conto: 'https://www.paypal.com/paypalme/faraonetrip', paese: { it: 'it_IT', en: 'en_GB', fr: 'fr_FR', de: 'de_DE' }, codice: 'https://github.com/secur-hub/Open-Nippon-Safes-Inc' };
  function sostieni() {
    const E = apriFinestra(tr('Sostieni il progetto'), tr('Il gioco è gratis e resta gratis: si gioca qui e si scarica liberamente da GitHub.'), [[tr('Chiudi')]]), r = E.nextSibling; E.className = 'dona';
    el('p', '', E).textContent = tr('Se ti piace, chiunque può aiutarci con una donazione libera. Serve a:'); const L = el('ul', '', E); for (const t of [tr('portare avanti la riscrittura del gioco'), tr('tradurre i dialoghi nelle altre lingue, anche con le voci'), tr('migliorare grafica, suoni e comandi')]) el('li', '', L).textContent = t;
    el('p', 'nota', E).textContent = tr('La donazione è volontaria: non compra il gioco e non sblocca niente. Il progetto non è ufficiale; il gioco originale e i suoi contenuti restano © 1992 Dynabyte Software.');
    const via = (t, u, c) => { const a = document.createElement('a'); a.className = c; a.textContent = t; a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; r.insertBefore(a, r.lastChild); };
    via(tr('Dona con PayPal'), DONA.conto + '?locale.x=' + DONA.paese[LINGUA.cod], 'si'); via(tr('Scarica da GitHub'), DONA.codice, '');
  }
  /* il setup sta fra le "Releases" di GitHub: ogni pubblicazione usa lo stesso nome, cosi' il collegamento porta sempre all'ultima (strumenti/windows) */
  /* i programmi, scaricati da GitHub. Windows e Mac: i nomi dei file non cambiano mai. Amiga: release a parte (amiga-1), mai segnata come ultima */
  const PROGRAMMI = {
    windows: { tasto: 'Per Windows', titolo: 'Versione per Windows', file: [['Scarica il setup', 'latest/download/NipponSafes-setup.exe']], che: 'Il gioco come programma: si apre a schermo intero e funziona anche senza internet. È gratis, come qui.', chi: ['Per Windows 10 e 11, circa 215 MB. Durante l\'installazione scegli se tenere le voci in italiano, in inglese o tutte e due.', 'Le partite salvate nel browser non passano al programma: lì si ricomincia.'], nota: 'Il setup non è firmato. Se compare "PC protetto da Windows", premi "Ulteriori informazioni" e poi "Esegui comunque".', segno: '<path fill="currentColor" d="M0 0h7.5v7.5H0zM8.5 0H16v7.5H8.5zM0 8.5h7.5V16H0zM8.5 8.5H16V16H8.5z"/>' },
    mac: { tasto: 'Per Mac', titolo: 'Versione per Mac', file: [['Scarica l\'installer', 'latest/download/NipponSafes.pkg']], che: 'Il gioco come programma: si apre a schermo intero e funziona anche senza internet. È gratis, come qui.', chi: ['Per Mac con chip Apple o Intel, da macOS 13 in poi, circa 255 MB. Per toglierlo basta trascinarlo nel Cestino.', 'Le partite salvate nel browser non passano al programma: lì si ricomincia.'], nota: 'L\'installer non è firmato e il Mac lo blocca la prima volta. Aprilo, chiudi l\'avviso, poi vai in Impostazioni di Sistema, Privacy e sicurezza, e premi "Apri comunque".', segno: '<path fill="currentColor" d="M2.500 2h11A1.500 1.500 0 0 1 15 3.500V11H1V3.500A1.500 1.500 0 0 1 2.500 2zM0 12.500h16v.5a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 0 13z"/>' },
    amiga: { tasto: 'Per Amiga', titolo: 'Versione per Amiga', file: [['Installer (LHA, 117 MB)', 'download/amiga-1/NipponSafes-Amiga.lha'], ['Disco pronto (HDF, 123 MB)', 'download/amiga-1/NipponSafes-Amiga.hdf']], che: 'Il gioco ridisegnato torna sul computer dov\'è nato, con suoni e voci. È gratis, come qui.', chi: ['Serve AmigaOS 3.0, un 68020 e un disco rigido. Disegni piccoli: chip AGA e 4 MB di memoria Fast. Disegni grandi: scheda grafica o AGA veloce, circa 8 MB.', 'L\'installer si usa dal Workbench. Il disco pronto è per gli emulatori: parte da solo, ma il Kickstart lo metti tu.'], nota: 'Provata finora solo con un emulatore, non ancora su un Amiga vero.', segno: '<path fill="currentColor" fill-rule="evenodd" d="M1 2.500A1.500 1.500 0 0 1 2.500 1H12l3 3v9.500a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 1 13.500zM4.500 1v4.500h6V1H9.300v3H7.700V1zM4 9v4.500h8V9z"/>' }
  };
  function programma(q) {
    const E = apriFinestra(tr(q.titolo), tr(q.che), [[tr('Chiudi')]]), r = E.nextSibling; E.className = 'dona'; for (const t of q.chi) el('p', '', E).textContent = tr(t); el('p', 'nota', E).textContent = tr(q.nota);
    q.file.forEach(([t, u], i) => { const a = document.createElement('a'); a.className = i ? '' : 'si'; a.textContent = tr(t); a.href = DONA.codice + '/releases/' + u; a.rel = 'noopener noreferrer'; r.insertBefore(a, r.lastChild); });
  }
  /* accanto alle bandiere, in evidenza: fra i tasti del menu non li vedeva nessuno */
  function invitoProgrammi(P) {
    if (app) return; const L = P.querySelector('.lingue'), R = el('div', 'fila', L.parentNode), D = el('div', 'programmi', R); L.replaceWith(R); R.prepend(L);
    for (const n in PROGRAMMI) { const q = PROGRAMMI[n], b = el('button', 'finestre', D); b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + q.segno + '</svg>'; const [per, ...nome] = tr(q.tasto).split(' '); const s = el('span', '', b); el('span', 'per', s).textContent = per + ' '; s.append(nome.join(' ')); b.title = tr(q.titolo); b.setAttribute('aria-label', tr(q.titolo)); b.onclick = () => programma(q); }
  }
  /* la storia della riedizione, raccontata dal proprietario. Autori: manuale del 1992, Hall of Light, ScummVM. Numeri: voci/it.js e voci/en.js */
  const POSTA = 'faraone82@gmail.com';
  /* il modulo spedisce al servizio strumenti/contatto. L'antibot vale solo per l'indirizzo del sito: altrove (gioco scaricato) resta il collegamento alla posta */
  const CHIAVE = '0x4AAAAAAHBCBifekdXAViH5', SCRIVI = CHIAVE && ['nipponsafes.app', 'nippon-safes.faraone-fabrizio.workers.dev'].includes(location.hostname) && { dove: 'https://nippon-contatto.faraone-fabrizio.workers.dev', chiave: CHIAVE };
  function scrivici() {
    const E = apriFinestra(tr('Scrivici'), tr('Un suggerimento, un errore, un ricordo: leggiamo tutto.'), [[tr('Annulla')]]), r = E.nextSibling; E.className = 'modulo'; const campo = (t, k, n, tipo) => { const l = el('label', '', E); el('span', '', l).textContent = t; const c = el(k, '', l); c.maxLength = n; if (tipo) c.type = tipo; return c; };
    const nome = campo(tr('Il tuo nome (facoltativo)'), 'input', 60, 'text'), posta = campo(tr('La tua email, se vuoi una risposta'), 'input', 120, 'email'), testo = campo(tr('Il messaggio'), 'textarea', 4000); nome.autocomplete = 'name'; posta.autocomplete = 'email'; testo.rows = 5; const trappola = el('input', 'trappola', E); trappola.tabIndex = -1; trappola.autocomplete = 'off'; trappola.setAttribute('aria-hidden', 'true');
    const qui = el('div', 'antibot', E), dico = el('p', 'esito', E); dico.setAttribute('role', 'status'); el('p', 'nota', E).textContent = tr('Nome ed email servono solo per risponderti: il gioco non li conserva.') + ' '; linkPrivacy(E.lastChild); const via = document.createElement('button'); via.className = 'si'; via.textContent = tr('Invia'); r.append(via); let prova = '', w = null, manca = false; const guasto = () => { dico.textContent = tr('Non sono riuscito a inviare. Riprova fra un minuto, oppure scrivi a {0}.', POSTA); };
    const monta = () => { if (qui.isConnected && w === null) w = turnstile.render(qui, { sitekey: SCRIVI.chiave, language: LINGUA.cod, size: 'flexible', theme: 'light', callback: t => { prova = t; }, 'expired-callback': () => { prova = ''; }, 'error-callback': () => { prova = ''; manca = true; return true; } }); };
    if (window.turnstile) monta(); else { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = monta; s.onerror = () => { manca = true; s.remove(); }; document.head.append(s); }
    via.onclick = async () => {
      if (testo.value.trim().length < 3) { dico.textContent = tr('Scrivi prima il messaggio.'); testo.focus(); return; } if (posta.value.trim() && !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(posta.value.trim())) { dico.textContent = tr('L\'indirizzo email non sembra giusto.'); posta.focus(); return; }
      if (!prova) { if (manca) guasto(); else dico.textContent = tr('Aspetta un attimo: il controllo antibot non ha ancora finito.'); return; } via.disabled = true; dico.textContent = tr('Invio in corso...'); let ok = false;
      try { ok = (await fetch(SCRIVI.dove, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: nome.value, email: posta.value.trim(), testo: testo.value, lingua: LINGUA.cod, sito: trappola.value, prova }) })).ok; } catch { }
      if (!E.isConnected) return; if (ok) { apriFinestra(tr('Messaggio inviato. Grazie!'), '', [[tr('Chiudi'), null, 1]]); return; } prova = ''; if (w !== null) turnstile.reset(w); via.disabled = false; guasto();
    };
  }
  /* le versioni: giorno di dicembre 2026 (ora italiana) e cambiamenti principali. La prossima si aggiunge in fondo: il numero attuale, qui e nel menu, si aggiorna da solo */
  const versioni = () => [
    [23, tr('Le tre storie complete, con gli enigmi del 1992'), tr('Sfondi, personaggi e oggetti ridisegnati'), tr('Comandi con un clic, aiuti e salvataggi')],
    [23, tr('Logo e menu nuovi, con i tre personaggi'), tr('Parchi, piazza, taxi, pacinko e casa di Doug ridisegnati'), tr('Salvataggi corretti')],
    [23, tr('Personaggi con movimenti e gesti naturali'), tr('Una luce diversa in ogni stanza'), tr('Tutte le storie si completano, con prove automatiche')],
    [24, tr('Musiche ed effetti rifatti'), tr('Acqua, fiamme, insegne ed esplosione animate'), tr('Vignette a tutto schermo ridisegnate')],
    [24, tr('Suoni veri e ambienti che non si ripetono'), tr('Passi a tempo, diversi secondo il pavimento'), tr('Comandi per il telefono')],
    [24, tr('Inglese, francese e tedesco, dalle traduzioni originali'), tr('Il gioco parte nella lingua del tuo dispositivo')],
    [24, tr('Uscite con la freccia e le parole giuste'), tr('Fontana e alberi in movimento, Max e Kos che conversano'), tr('Il disco del 1925 alla radio di Doug')],
    [24, tr('Metro, passanti e cieli più naturali'), tr('Quattro musiche nuove'), tr('Donna balla a tempo con la musica')],
    [24, tr('Traffico nelle strade di Subo'), tr('Palline vere al pacinko'), tr('Luce viva nel bar e nelle lampade')],
    [24, tr('I personaggi parlano, con voci italiane'), tr('Le labbra seguono le parole'), tr('Sul telefono, scena a tutto schermo e borsa a scomparsa')],
    [24, tr('Suono affidabile su iPhone, anche tornando nel gioco'), tr('Una X per chiudere ogni finestra')],
    [24, tr('La cassetta degli attrezzi vista da vicino'), tr('Il nuovo spettacolo di Donna, con le luci di scena'), tr('Caricando una partita la musica riparte')],
    [24, tr('Titoli dopo il prologo più svelti'), tr('Un salvataggio tutto per il prologo'), tr('Il pulsante per le donazioni libere')],
    [25, tr('Grande giro di controllo: via i punti in cui ci si bloccava'), tr('Avvio più rapido e salvataggi più sicuri'), tr('Traduzioni e aiuti corretti')],
    [25, tr('Sul telefono, frecce in tangenziale e fuori dal carcere'), tr('Niente più uscite per sbaglio toccando la strada')],
    [25, tr('La storia di questa riedizione, con il prima e dopo'), tr('La trama e i personaggi in un pulsante a parte'), tr('Il modulo per scriverci e questa cronistoria')],
    [25, tr('In casa di Doug il televisore trasmette davvero il telegiornale'), tr('E c\'è una sorpresa nascosta: prova a guardare bene i suoi scaffali'), tr('Tende, cassetti e armadi, una volta aperti, restano aperti: si toccano subito le cose che ci sono dentro'), tr('Un indirizzo nuovo, nipponsafes.app, e un pulsante per condividere il gioco'), tr('Sistemata la scena dell\'arresto di Dino, con il motore e la sirena della camionetta')],
    [26, tr('I personaggi parlano anche in inglese'), tr('Le labbra seguono le parole inglesi')],
    [26, tr('Effetti sonori a tempo con le scene, anche con la rete lenta')],
    [26, tr('Più di cento azioni mute ora si sentono: porte, tende, cassetti, metropolitana, cadute, tuffi, paracadute'), tr('Oggetti, monete e vignette hanno il loro suono')],
    [26, tr('La presentazione dopo il prologo si può interrompere con un tocco, per scegliere subito il personaggio')],
    [26, tr('Il televisore di Doug e i manganelli dei poliziotti ora si sentono')],
    [26, tr('Il numero di Donna al night è rifatto: movimenti continui, passi veri e nessuna deformazione')],
    [26, tr('Nel prologo non si entra più all\'Hot Sushi senza cravatta')],
    [26, tr('Corretti i punti in cui la partita si poteva bloccare o non finire: robot, scienziati, Pacinko, taxi, monastero, casa di Doug'), tr('Un doppio tocco non cancella più una partita, e quella di prima si ritrova sempre in Carica'), tr('Kos dice a voce il tuo punteggio; aiuti e testi corretti')],
    [26, tr('Nella prima stanza un invito a premere Aiuto se non si va avanti; gli aiuti del prologo ora sono quelli giusti'), tr('Nel prologo il racconto si legge anche, oltre a sentirsi')],
    [26, tr('Il racconto del narratore si legge sempre, anche nelle storie')],
    [26, tr('Le cose piccole si guardano da vicino, e l\'asfalto si vede una volta sola')],
    [26, tr('Chiedere un passaggio in tangenziale è più facile')],
    [26, tr('Il ballo di Donna al night è tutto disegnato: movimenti, giravolte e passi nuovi')],
    [26, tr('Personaggi che camminano meglio verso il fondo e verso chi guarda, e non si chinano più davanti alle uscite')],
    [26, tr('Sul telefono la prima scena arriva prima, si vede quanto manca e il primo consiglio si legge bene')],
    [26, tr('Gli aiuti sono liberi nel prologo e contati nelle storie: due, poi uno nuovo ogni mezz\'ora di gioco')],
    [26, tr('La Hall of Fame: chi finisce le tre storie nel minor tempo entra in classifica, con nome, bandiera e personaggio')],
    [26, tr('Una pagina chiara su privacy e cookie: che cosa si salva, dove e come cancellarlo')],
    [27, tr('Chi finisce le tre storie trova sempre la Hall of Fame, anche se ha chiuso il gioco durante il finale'), tr('L\'elenco di chi ha finito il gioco, anche senza i tempi per la classifica')],
    [27, tr('Nelle voci italiane citofoni, radio, nastri e spioncino suonano come tali'), tr('Il Dr. Ki dice a voce anche la battuta che mancava')],
    [27, tr('La versione per Windows: si installa, si apre a schermo intero e funziona anche senza internet')],
    [27, tr('Menu nuovo sul telefono: un tasto grande per giocare, gli altri in ordine e le impostazioni raccolte in uno solo')],
    [28, tr('Anche per Mac: un programma da installare, che funziona senza internet'), tr('Il gioco ridisegnato torna anche su Amiga, con installer e disco pronto'), tr('Cambiando la misura della finestra la scena non resta più nera per un attimo')]
  ], giorno = g => new Date(2026, 11, g).toLocaleDateString(LINGUA.cod, { day: 'numeric', month: 'long', year: 'numeric' });
  function cronistoria() {
    const L = versioni(), E = apriFinestra(tr('Cronistoria delle versioni'), tr('Versione attuale: {0}', L.length) + ' (' + giorno(L[L.length - 1][0]) + ')', [[tr('Indietro'), perche], [tr('Chiudi'), null, 1]]); E.className = 'racconto versioni'; E.parentNode.querySelector('.chiudi').focus({ focusVisible: false, preventScroll: true });
    L.forEach(([g, ...novita], i) => { el('h4', '', E).textContent = tr('Versione {0}', i + 1); el('small', '', E).textContent = giorno(g); const u = el('ul', '', E); for (const t of novita) el('li', '', u).textContent = t; });
  }
  function perche() {
    const E = apriFinestra(tr('Perché questa riedizione'), '', [['♥ ' + tr('Sostieni il progetto'), sostieni], [tr('Chiudi'), null, 1]]), h = t => { el('h4', '', E).textContent = t; }, p = t => { const e = el('p', '', E); e.textContent = t; return e; }, righe = (c, R) => { const L = el('div', c, E); for (const [a, b] of R) { el('b', '', L).textContent = a; el('span', '', L).textContent = b; } }, num = n => n.toLocaleString(LINGUA.cod, { useGrouping: 'always' });
    E.className = 'racconto'; E.parentNode.querySelector('.chiudi').focus({ focusVisible: false, preventScroll: true });
    h(tr('Una scatola piena di dischetti')); p(tr('Mi chiamo Fabrizio e negli anni \'90 ero un appassionato di avventure grafiche. Una bella mattina dell\'Epifania arrivò una bella scatola con tanti dischetti: era Nippon Safes Inc. per Amiga.')); p(tr('Ci ha fatto perdere ore e ore, a me e al mio amico Andrea, appassionati in quegli anni di giochi come Monkey Island. Ci è rimasto nel cuore.'));
    h(tr('Gli stessi enigmi, la stessa atmosfera')); p(tr('Così abbiamo pensato di usare le ultime tecnologie di intelligenza artificiale per una riedizione da gustare ai giorni nostri, senza togliere nulla al lavoro degli autori originali: stessi enigmi, stesse ambientazioni, stessa storia.')); p(tr('Tutte le scene e i personaggi sono passati prima da Claude Fable, sincronizzato con Codex di OpenAI, e sono stati restaurati scena per scena restando il più vicino possibile all\'originale, per non perdere l\'atmosfera del gioco del 1992.')); p(tr('Il motore del gioco è stato riscritto in JavaScript da Claude Fable.')); p(tr('L\'intelligenza artificiale ha reso il lavoro più facile, ma non lo ha fatto da sola: ci sono volute ore e ore di lavoro e di correzioni a strati, un passaggio dopo l\'altro, aggiungendo novità e togliendo errori.'));
    const cr = el('button', 'scrivi', E); cr.textContent = tr('Cronistoria delle versioni'); cr.onclick = cronistoria; p(tr('Abbiamo anche corretto alcuni piccoli errori dell\'originale, migliorato le animazioni, come lo spettacolo all\'Hot Sushi, e dato vita ai fondali, con le nuvole che si muovono nel cielo.'));
    h(tr('Prima e dopo')); p(tr('Trascina il cursore: a sinistra il disegno del 1992, a destra quello di oggi.')); for (const f of ['resest', 'via1', 'casadough']) {
      const c = el('div', 'confronto', E), g = (u, k) => { const i = el('img', k, c); i.alt = ''; i.loading = 'lazy'; i.src = u; }; g('hd/' + f + '.webp', 'oggi'); g('orig/sfondi_' + f + '.png', 'ieri'); el('b', 'ieri', c).textContent = '1992'; el('b', 'oggi', c).textContent = tr('Oggi'); el('i', '', c); const r = el('input', '', c); r.type = 'range'; r.min = 0; r.max = 100; r.step = .5; r.value = 50; r.setAttribute('aria-label', tr('Prima e dopo')); r.oninput = () => c.style.setProperty('--qui', r.value + '%');
    }
    h(tr('Le voci')); p(tr('Abbiamo scritto un profilo per la voce di ogni personaggio, le abbiamo generate con ElevenLabs e abbiamo scelto le migliori. Parlano in italiano e in inglese. In numeri:')); righe('comandi', [[num(2297), tr('battute recitate')], [num(185), tr('minuti di voce')], [num(142000) + '+', tr('caratteri di testo recitati')]]);
    h(tr('Musiche e suoni')); p(tr('Le musiche sono state rifatte seguendo le melodie originali del 1992, con strumenti nuovi.')); p(tr('I rumori e gli ambienti registrati vengono da raccolte di pubblico dominio o a uso libero: l\'elenco completo, con i ringraziamenti, è nella pagina del progetto su GitHub.'));
    p(tr('Una chicca: alla radio di Doug suona un vero disco giapponese del 1925, «Kōjō no Tsuki» (La luna sul castello in rovina), cantato da Yoshie Fujiwara e conservato su archive.org.'));
    h(tr('Grazie agli autori')); p(tr('Nippon Safes Inc. è tutto italiano, nato alla Dynabyte di Genova: giocabilità altissima, simpatia e qualità che non avevano nulla da invidiare ai giochi stranieri. In quegli anni questi autori erano un\'eccellenza italiana, e lo sono ancora per chi ci gioca oggi.')); righe('comandi', [['Paolo Costabel', tr('programmazione Amiga')], ['Massimo Magnasciutti', tr('grafica e animazioni')], ['Marco Caprelli', tr('musica ed effetti sonori')], ['Riccardo Ballarino, Sandro Carrara', tr('programmazione PC')], ['Bruno Boz', tr('produzione')]]); p(tr('E un grazie all\'Amiga: un computer all\'avanguardia, che all\'epoca permetteva una grafica, un suono e una giocabilità unici.'));
    h(tr('Prossimi passi')); const L = el('ul', '', E); for (const t of [tr('tradurre il gioco in altre lingue, anche in quelle che nell\'originale non c\'erano'), tr('far parlare i personaggi anche in francese e in tedesco'), tr('eliminare gli errori che restano'), tr('migliorare ancora l\'esperienza di gioco, su computer e telefono'), tr('magari un\'app negli store, sempre gratuita')]) el('li', '', L).textContent = t; p(tr('Traduzioni e voci consumano token, che si pagano: se ti va, una piccola donazione ci aiuta. Il gioco resta gratis.'));
    const g = el('a', '', p(tr('Il progetto è aperto a tutti su GitHub:') + ' ')); g.href = DONA.codice; g.target = '_blank'; g.rel = 'noopener noreferrer'; g.textContent = DONA.codice.replace('https://', ''); g.style.cssText = 'color:inherit;overflow-wrap:anywhere';
    if (SCRIVI) { p(tr('Speriamo di far rivivere a tutti ricordi vecchi e nuovi. Per qualsiasi suggerimento o richiesta scrivici:')); const w = el('button', 'scrivi', E); w.textContent = '✉ ' + tr('Scrivici'); w.onclick = scrivici; } else { const s = p(tr('Speriamo di far rivivere a tutti ricordi vecchi e nuovi. Per qualsiasi suggerimento o richiesta scrivici:') + ' '), a = el('a', '', s); a.href = 'mailto:' + POSTA; a.textContent = POSTA; a.style.color = 'inherit'; } p(tr('Fabrizio e Andrea')).style.fontWeight = '700';
  }
  /* condividere: sul telefono il foglio del sistema, sul computer una finestra. L'indirizzo porta la lingua, cosi' l'anteprima e' quella giusta */
  const SITO = 'https://nipponsafes.app/', NELLA_LINGUA = { it: '', en: 'en/', fr: 'fr/', de: 'de/' }[LINGUA.cod], SCOPRI = { it: 'scopri/', en: 'en/discover/', fr: 'fr/decouvrir/', de: 'de/entdecken/' }[LINGUA.cod], PRIVACY = { it: 'privacy/', en: 'en/privacy/', fr: 'fr/confidentialite/', de: 'de/datenschutz/' }[LINGUA.cod];
  /* il testo sta in strumenti/privacy.js; si apre in un'altra scheda per non lasciare la partita */
  const linkPrivacy = p => { const a = el('a', '', p); a.href = PRIVACY + (/^http/.test(location.protocol) ? '' : 'index.html'); a.target = '_blank'; a.rel = 'noopener'; a.style.color = 'inherit'; a.textContent = tr('Privacy e cookie'); return a; };
  function condividi() {
    const url = SITO + NELLA_LINGUA, testo = tr('Nippon Safes Inc., l\'avventura del 1992 con tre ladri e tre storie: si gioca gratis nel browser!'); if (navigator.share && conDito) { navigator.share({ title: 'Nippon Safes Inc.', text: testo, url }).catch(e => { if (e && e.name !== 'AbortError') finestraCondividi(url, testo); }); return; } finestraCondividi(url, testo);
  }
  function finestraCondividi(url, testo) {
    const E = apriFinestra(tr('Condividi il gioco'), tr('Fai provare Nippon Safes Inc. a un amico: è gratis e si gioca nel browser.'), [[tr('Chiudi')]]), r = E.nextSibling; E.className = 'dona'; const q = encodeURIComponent, dove = el('p', '', E); dove.style.cssText = 'font-weight:700;user-select:all;overflow-wrap:anywhere'; dove.textContent = url;
    const R = el('div', 'reti', E); for (const [n, u] of [['WhatsApp', 'https://wa.me/?text=' + q(testo + ' ' + url)], ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + q(url)], ['X', 'https://twitter.com/intent/tweet?text=' + q(testo) + '&url=' + q(url)], ['Telegram', 'https://t.me/share/url?url=' + q(url) + '&text=' + q(testo)], ['Email', 'mailto:?subject=' + q('Nippon Safes Inc.') + '&body=' + q(testo + '\n' + url)]]) { const a = el('a', '', R); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = n; }
    const c = document.createElement('button'); c.className = 'si'; c.textContent = tr('Copia il link'); r.prepend(c); c.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { const s = getSelection(); s.selectAllChildren(dove); try { ok = document.execCommand('copy'); } catch (f) { } } if (ok) c.textContent = tr('Link copiato.'); };
  }
  /* Hall of Fame: i tempi si contano qui (gloria.js), la classifica sta nel servizio Cloudflare nippon-gloria (strumenti/gloria). Senza rete o dal disco si vedono solo i propri tempi */
  const ALBO = 'https://nippon-gloria.faraone-fabrizio.workers.dev', tempi = GLORIA.Tempi(leggi, scrivi); let tempoDa = 0; const mioAlbo = () => leggi('ns_gloria' + (diProva ? '_prova' : '')) || {}, tieniAlbo = x => scrivi('ns_gloria' + (diProva ? '_prova' : ''), x), finiteTutte = () => GLORIA.STORIE.every(c => finiti().includes(c));
  /* finite le tre storie la finestra si apre da sola una volta per ogni risultato nuovo, con o senza i tempi. Si guarda la memoria a ogni menu: vale anche se il gioco e' stato chiuso durante il finale */
  function invitaGloria() {
    if (!finiteTutte()) return; const t = tempi.completi(), x = mioAlbo(), ora = t ? GLORIA.totale(t) : 'finito'; if (x.invitato === ora || (t ? x.totale <= ora : x.finito)) return;
    setTimeout(() => { if (gioca || finestra() || $('menu').hidden) return; tieniAlbo({ ...mioAlbo(), invitato: ora }); gloria(); }, 600);
  }
  setInterval(() => {                                     // stesse regole del resto: solo gioco vero, e dopo due minuti senza toccare niente l'orologio si ferma
    const t = performance.now(), s = Math.min(2, (t - tempoDa) / 1000); tempoDa = t; if (!gioca || document.hidden || !inCorso() || t - toccato > 120000) return; const c = storiaOra(); if (GLORIA.STORIE.includes(c)) tempi.passa(c, s);
  }, 1000);
  async function chiediAlbo(dove, d) { const r = await fetch(ALBO + '/' + dove, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, credentials: 'omit', body: JSON.stringify({ ...d, prova: diProva }) }); if (r.status === 422) return { errore: (await r.json()).errore }; if (!r.ok) throw new Error(r.status); return r.json(); }
  function gloria() {
    const E = apriFinestra('Hall of Fame', '', [[tr('Chiudi'), null, 1]]), foglio = E.parentNode, dalWeb = dalSito && !app, ritratti = img('hd/menu.webp'), mio = mioAlbo, tieniMio = x => tieniAlbo({ invitato: mio().invitato, ...x }); E.className = 'racconto gloria'; foglio.querySelector('.chiudi').focus({ focusVisible: false, preventScroll: true });
    const volto = (p, c, muto) => { const t = el('canvas', 'volto_' + c, p), [x, w] = { dough: [.511, .137], donna: [.660, .143], dino: [.814, .143] }[c]; t.width = 150; t.height = 170; t.setAttribute('role', 'img'); t.setAttribute('aria-label', muto ? CHI_NOME[c] : tr('La storia più veloce: {0}', CHI_NOME[c])); const f = () => { const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(ritratti, x * ritratti.naturalWidth, .397 * ritratti.naturalHeight, w * ritratti.naturalWidth, .278 * ritratti.naturalHeight, 0, 0, 150, 170); }; pronta(ritratti) ? f() : ritratti.addEventListener('load', f, { once: true }); };
    let nazioni = null; try { nazioni = new Intl.DisplayNames([LINGUA.cod], { type: 'region' }); } catch (e) { /* resta la sigla */ }
    el('p', '', E).textContent = tr('Chi finisce le tre storie nel minor tempo. Si contano solo i minuti di gioco vero, senza il prologo e il finale.'); if (diProva) el('p', 'nota', E).textContent = tr('Qui sei nella prova: questa classifica è separata da quella vera.');
    const io = el('div', 'miei', E), lista = el('div', 'albo', E); lista.setAttribute('aria-live', 'polite');
    const nome = (p, r) => { const s = el('b', '', p), b = el('span', 'bandiera', s); b.textContent = GLORIA.bandiera(r.paese); if (r.paese) { b.setAttribute('role', 'img'); try { b.title = nazioni ? nazioni.of(r.paese) : r.paese; } catch (e) { b.title = r.paese; } b.setAttribute('aria-label', b.title); } else b.setAttribute('aria-hidden', 'true'); el('span', '', s).textContent = r.nome; };
    const riga = (p, r) => { const d = el('div', 'riga_albo' + (r.mio ? ' mio' : '') + (r.posto < 4 ? ' podio' : ''), p); el('b', 'posto_albo', d).textContent = r.posto; volto(d, GLORIA.migliore(r)); const n = el('div', 'chi_albo', d); nome(n, r); el('small', '', n).textContent = GLORIA.STORIE.map(c => CHI_NOME[c] + '\u00a0' + GLORIA.orologio(r[c])).join(' · '); el('b', 'tempo', d).textContent = GLORIA.orologio(r.totale); };
    const mostra = d => {
      lista.textContent = ''; if (!d.elenco.length) el('p', '', lista).textContent = tr('Ancora nessuno: il primo posto è libero.'); for (const r of d.elenco) riga(lista, r); if (d.mio && d.mio.posto > d.elenco.length) { el('p', 'salto', lista).textContent = '…'; riga(lista, d.mio); }
      const F = d.finiti || []; if (!F.length) return; el('h4', '', lista).textContent = tr('Hanno finito il gioco'); const G = el('div', 'finitori', lista); for (const r of F) { const q = el('div', 'finitore' + (r.mio ? ' mio' : ''), G); volto(q, r.ritratto, true); nome(q, r); }
    };
    const miei = () => {
      io.textContent = ''; el('h4', '', io).textContent = tr('I tuoi tempi'); const f = tempi.fatti(), tutti = tempi.completi(), t = el('div', 'tre_tempi', io), x = mio(); let vecchie = false;
      for (const c of GLORIA.STORIE) { const d = el('div', '', t), ora = tempi.inCorso(c); if (!f[c] && ora === null && (finiti().includes(c) || (leggi('ns_auto_' + c) || {}).s)) vecchie = true; volto(d, c, true); el('b', '', d).textContent = f[c] ? GLORIA.orologio(f[c]) : '–'; if (!f[c] || ora !== null) el('small', '', d).textContent = ora !== null ? tr('in corso: {0}', GLORIA.orologio(ora)) : finiti().includes(c) ? tr('✓ Finita') : tr('da finire'); }
      if (vecchie) el('p', 'nota', io).textContent = tr('Le storie finite o cominciate prima di questa novità non hanno il tempo: per entrare in classifica vanno rigiocate dall\'inizio.'); if (!dalWeb) return;
      const togli = () => { const b = el('button', 'togli', io); b.textContent = tr('Togli il mio nome'); b.onclick = async () => { b.disabled = true; try { const d = await chiediAlbo('togli', { id: x.id }); tieniMio({ id: x.id }); if (E.isConnected) { mostra(d); miei(); } } catch (e) { b.disabled = false; avvisa(); } }; };
      const dico = el('p', 'esito'); dico.setAttribute('role', 'status'); const avvisa = () => { dico.textContent = tr('Non riesco a raggiungere la classifica. Riprova fra un minuto.'); if (!dico.isConnected) io.append(dico); };
      if (tutti || finiteTutte()) {
        const T = tutti && GLORIA.totale(tutti), gia = tutti ? x.totale > 0 : x.finito; el('p', 'evviva', io).textContent = tutti ? tr('Hai finito le tre storie in {0}!', GLORIA.orologio(T)) : tr('Hai finito tutte e tre le storie! Per la classifica manca qualche tempo, ma puoi già comparire tra chi ha finito il gioco.'); const F = el('form', 'iscrizione', io); let scelto = x.ritratto || 'dough';
        if (!tutti) { const S = el('fieldset', 'ritratti', F); el('legend', '', S).textContent = tr('Il tuo ritratto'); for (const c of GLORIA.STORIE) { const l = el('label', '', S), i = el('input', '', l); i.type = 'radio'; i.name = 'ritratto'; i.checked = c === scelto; i.setAttribute('aria-label', CHI_NOME[c]); i.onchange = () => { scelto = c; }; volto(l, c, true); el('span', '', l).textContent = CHI_NOME[c]; } }
        const L = el('label', 'nome', F); el('span', '', L).textContent = tr('Il nome da mostrare'); const n = el('input', '', L); n.maxLength = 16; n.required = true; n.autocomplete = 'nickname'; n.value = x.nome || ''; const b = el('button', 'si', F); b.type = 'submit'; b.textContent = tutti ? gia ? tr('Aggiorna la classifica') : tr('Entra in classifica') : gia ? tr('Aggiorna') : tr('Aggiungi il mio nome'); io.append(dico); el('p', 'nota', io).textContent = (tutti ? tr('In classifica tutti vedranno questo nome, i tuoi tempi e la bandiera del paese da cui ti colleghi. L\'indirizzo di rete non si conserva, e puoi toglierti quando vuoi.') : tr('Tutti vedranno il nome, il ritratto e la bandiera del paese da cui ti colleghi. L\'indirizzo di rete non si conserva, e puoi toglierti quando vuoi.')) + ' '; linkPrivacy(io.lastChild);
        F.onkeydown = v => v.stopPropagation(); F.onsubmit = async v => {
          v.preventDefault(); b.disabled = true; dico.textContent = tr('Invio in corso...'); const id = x.id || (crypto.randomUUID ? crypto.randomUUID() : ''), scritto = n.value.trim(), segna = nome => tieniMio({ id, nome, ...(tutti ? { totale: T } : { finito: true, ritratto: scelto }) });
          try {
            const d = await chiediAlbo('iscrivi', tutti ? { id, nome: scritto, tempi: tutti } : { id, nome: scritto, ritratto: scelto }); if (!d.errore) segna(scritto); if (!E.isConnected) return; if (d.errore) { b.disabled = false; dico.textContent = d.errore === 'nome' ? tr('Questo nome non va bene: usa da 2 a 16 lettere, senza indirizzi o parolacce.') : tr('Non riesco a raggiungere la classifica. Riprova fra un minuto.'); return; }
            mostra(d); miei(); const q = lista.querySelector('.mio'); if (q) q.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
          } catch (e) { b.disabled = false; avvisa(); }
        };
      }
      if (x.totale > 0 || x.finito) togli();
    };
    miei(); el('p', '', lista).textContent = dalWeb ? tr('Carico la classifica…') : tr('La classifica si vede solo sul sito, con la rete accesa.'); if (dalWeb) chiediAlbo('classifica', { id: mio().id }).then(d => { if (E.isConnected) mostra(d); }, () => { if (E.isConnected) { lista.textContent = ''; el('p', '', lista).textContent = tr('Non riesco a raggiungere la classifica. Riprova fra un minuto.'); } });
    foglio.scrollTop = 0; requestAnimationFrame(() => { foglio.scrollTop = 0; });
  }
  function tastiComuni(B) {
    B('Hall of Fame', 'piano coppa', gloria, 'scopri', 'albo');
    B(tr('Perché questa riedizione'), 'piano', perche, 'scopri', 'perche');
    B(tr('Condividi'), 'piano', condividi, 'scopri', 'condividi'); B(tr('Sostieni il progetto'), 'piano cuore', sostieni, 'scopri', 'cuore');
    const bv = B('', 'piano', () => { imp.volume = imp.volume > .6 ? .35 : imp.volume > 0 ? 0 : .7; scrivi('ns_impostazioni', imp); volumi(); tv(); }, 'regole'), tv = () => { bv.textContent = imp.volume > .6 ? tr('Volume: alto') : imp.volume > 0 ? tr('Volume: basso') : tr('Volume: muto'); }; tv();
    tastiVoce(B);
    if (app) { B(tr('Schermo intero'), 'piano', () => app('schermo'), 'regole').title = app.tasti || 'F11'; B(tr('Esci'), 'piano', () => app('esci'), 'regole'); }
    else if (document.fullscreenEnabled) B(tr('Schermo intero'), 'piano', () => { document.fullscreenElement ? document.exitFullscreen() : aSchermoIntero(); }, 'regole');
  }
  /* voci e testo dei dialoghi: solo nelle lingue registrate; nelle altre il testo c'e' sempre */
  function tastiVoce(B) {
    if (!Voce.lingua) return; const nota = () => { scrivi('ns_impostazioni', imp); Voce.volume(volumeVoce()); modaleVista = undefined; tv(); tt(); };
    const bv = B('', 'piano', () => { const v = imp.voci === undefined ? 1 : imp.voci; imp.voci = v > .6 ? .5 : v > 0 ? 0 : 1; nota(); }, 'regole'), tv = () => { bv.textContent = imp.voci === 0 ? tr('Voci: spente') : imp.voci < .6 ? tr('Voci: basse') : tr('Voci: alte'); };
    const bt = B('', 'piano', () => { imp.testi = !imp.testi; nota(); }, 'regole'), tt = () => { bt.textContent = imp.testi ? tr('Testo dei dialoghi: sì') : tr('Testo dei dialoghi: no'); }; tv(); tt();
  }
  /* la lingua cambia ricaricando la pagina: prima si mette al sicuro la partita aperta */
  const BANDIERE = { it: '<path fill="#fff" d="M0 0h36v24H0z"/><path fill="#009246" d="M0 0h12v24H0z"/><path fill="#ce2b37" d="M24 0h12v24H24z"/>', fr: '<path fill="#fff" d="M0 0h36v24H0z"/><path fill="#0b3d91" d="M0 0h12v24H0z"/><path fill="#e1202c" d="M24 0h12v24H24z"/>', de: '<path fill="#1a1a1a" d="M0 0h36v8H0z"/><path fill="#d8141c" d="M0 8h36v8H0z"/><path fill="#ffce00" d="M0 16h36v8H0z"/>',
    en: '<path fill="#1f2f6e" d="M0 0h36v24H0z"/><path stroke="#fff" stroke-width="4.8" d="M0 0l36 24M36 0L0 24"/><path stroke="#cf142b" stroke-width="1.800" d="M0 0l36 24M36 0L0 24"/><path stroke="#fff" stroke-width="8" d="M18 0v24M0 12h36"/><path stroke="#cf142b" stroke-width="4.800" d="M18 0v24M0 12h36"/>' };
  function lingue(P) {
    const F = el('div', 'lingue', P); F.setAttribute('role', 'group'); F.setAttribute('aria-label', tr('Lingua'));
    for (const c in LINGUA.LINGUE) { const b = el('button', c === LINGUA.cod ? 'scelta' : '', F); b.innerHTML = '<svg viewBox="0 0 36 24" aria-hidden="true">' + BANDIERE[c] + '</svg>'; b.title = LINGUA.LINGUE[c]; b.setAttribute('aria-label', LINGUA.LINGUE[c]); b.lang = c; if (c === LINGUA.cod) b.setAttribute('aria-current', 'true'); b.onclick = () => cambiaLingua(c); }
  }
  function cambiaLingua(c) {
    if (c === LINGUA.cod) return; const via = () => { try { localStorage.setItem('ns_lingua', c); location.reload(); } catch (e) { const u = new URL(location.href); u.searchParams.set('lingua', c); location.replace(u); } };   // memoria bloccata: la lingua viaggia nell\'indirizzo
    if (m && m.stanza && inCorso()) { const s = m.salva(); if (!s) { apriFinestra(LINGUA.LINGUE[c], tr('C\'è una scena in corso: se esci adesso riprendi dall\'ultimo salvataggio automatico.'), [[tr('Resta nel gioco'), null, 1], [LINGUA.LINGUE[c], via]]); return; } if (!scrivi(chiaveAuto(s), incarta(s))) { apriFinestra(LINGUA.LINGUE[c], tr('Non riesco a salvare: la memoria del browser è bloccata.'), [[tr('Resta nel gioco'), null, 1], [LINGUA.LINGUE[c], via]]); return; } }
    via();
  }
  function aSchermoIntero() { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.then(() => tocco() && screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : 0).catch(() => {}); }
  /* quanto si gioca: ogni pochi minuti e quando si esce il gioco manda minuti, personaggio, lingua, tipo di schermo e stanza (strumenti/numeri). Niente cookie, nomi o codici che restano sul dispositivo.
     Solo dal sito; si spegne dal menu, ed e' gia' spento per chi ha chiesto al browser di non essere seguito */
  const CONTA = ['nipponsafes.app', 'nippon-safes.faraone-fabrizio.workers.dev'].includes(location.hostname) && 'https://nippon-numeri.faraone-fabrizio.workers.dev/';
  /* ?prove : il gioco intero, con i salvataggi di sempre, ma fuori dalle statistiche finche' la scheda resta aperta (anche cambiando lingua) */
  const diProva = (() => { const c = /[?&]prove\b/.test(location.search); try { if (c) sessionStorage.setItem('ns_prove', '1'); return c || !!sessionStorage.getItem('ns_prove'); } catch (e) { return c; } })();
  const contaSi = () => diProva ? false : imp.numeri !== undefined ? imp.numeri : !(navigator.globalPrivacyControl || navigator.doNotTrack === '1'); let seduta = null, toccato = 0;
  function contaInvia(fine) {
    const q = seduta; if (!q || !CONTA || !contaSi() || q.secondi < 5 || q.secondi === q.inviati && !fine) return; q.inviati = q.secondi;
    try { fetch(CONTA, { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ id: q.id, chi: q.chi, prologo: q.prologo, lingua: LINGUA.cod, telefono: conDito, secondi: q.secondi, stanza: q.stanza, passo: q.passo, aiuti: q.aiuti, ripresa: q.ripresa, versione: q.versione, fine: !!fine || q.finito }) }).catch(() => {}); } catch (e) { /* il gioco va avanti lo stesso */ }
  }
  function contaPasso() {
    if (!CONTA || !contaSi() || !gioca || document.hidden || !m || !m.stanza || m.prova || m.strada || m.finita || performance.now() - toccato > 120000) return;
    const stanza = m.nome.split('/').pop().toLowerCase(), prologo = !!Motore.delPrologo({ stanza: m.nome, locali: m.locali }), chi = m.car; if (!/^[a-z0-9_]{1,24}$/.test(stanza) || !/^(dino|donna|dough|drki)$/.test(chi)) return;
    if (!seduta || seduta.prologo !== prologo || !prologo && seduta.chi !== chi) { contaInvia(); if (!crypto.randomUUID) return; seduta = { id: crypto.randomUUID(), chi, prologo, secondi: 0, inviati: 0, stanza, aiuti: 0, ripresa: !!m.ripresa, versione: versioni().length, finito: false }; }
    seduta.secondi += 5; if (prologo && /^(title|intro)/.test(stanza)) { if (!seduta.finito) { seduta.finito = true; contaInvia(true); } } else { const p = AIUTI.passo(m); seduta.stanza = stanza; seduta.passo = p ? p.id.split('/')[1] : ''; }      // arrivati ai titoli il prologo e' finito
    if (seduta.secondi - seduta.inviati >= 60) contaInvia();
  }
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => { toccato = performance.now(); }, true);      // serve anche agli aiuti e ai tempi, pure dal disco
  if (CONTA) { setInterval(contaPasso, 5000); document.addEventListener('visibilitychange', () => { if (document.hidden) contaInvia(); }); window.addEventListener('pagehide', () => contaInvia()); }
  function numeri() {
    const si = contaSi(); apriFinestra(tr('Statistiche anonime'), tr('Per capire se il gioco piace e dove ci si blocca contiamo i minuti di gioco, il personaggio, la lingua, il tipo di schermo, l\'ultima stanza, l\'ultimo enigma, quante volte si apre l\'Aiuto e se la partita è nuova o ripresa. Niente nomi, niente cookie, niente che dica chi sei.') + ' ' + (si ? tr('Adesso sono attive.') : tr('Adesso sono spente.')), [[si ? tr('Disattiva') : tr('Attiva'), () => { imp.numeri = !si; if (si) seduta = null; scrivi('ns_impostazioni', imp); numeri(); }], [tr('Chiudi'), null, 1]]);
  }
  function piede(P) { const F = el('footer', '', P); F.append(tr('VERSIONE MODIFICATA, non ufficiale. Gioco originale e contenuti © 1992 Dynabyte Software, distribuito gratuitamente: ')); const L = el('a', '', F); L.href = 'LICENZA-ORIGINALE.txt'; L.target = '_blank'; L.rel = 'noopener'; L.style.color = 'inherit'; L.textContent = tr('licenza originale'); F.append(' · '); const Q = el('a', '', F); Q.href = SCOPRI + (/^http/.test(location.protocol) ? '' : 'index.html'); Q.style.color = 'inherit'; Q.textContent = tr('Scopri il gioco'); F.append(' · '); linkPrivacy(F); if (CONTA) { const N = el('div', '', F); N.append(tr('Contiamo i minuti di gioco in modo anonimo:') + ' '); const a = el('a', '', N); a.href = '#'; a.style.color = 'inherit'; a.textContent = tr('che cosa e come disattivarlo'); a.onclick = e => { e.preventDefault(); numeri(); }; } const V = versioni(); el('div', 'versione', F).textContent = tr('Versione {0}', V.length) + ' · ' + giorno(V[V.length - 1][0]); }
  function apriMenu(titolo) {
    if (!prologoVisto()) { primaVolta(); return; }
    gioca = false; volumi(); chiudiAiuto(); lascia(); const M = $('menu'); M.className = 'aperto'; M.textContent = ''; const d = el('div', 'dentro', M), T = el('div', 'tre', el('div', 'logo', d)), P = el('div', 'pannello', d);
    el('h1', '', T).textContent = 'Nippon Safes Inc.'; const F = finiti(), frase = titolo || tr('Scegli un personaggio per cominciare la sua storia.');
    const r = el('div', 'riga', P), ultime = automatici(), s = ultime[0], B = tasti(r);
    const aperta = m && m.stanza && !m.finita && !m.strada; if (aperta) B(tr('Riprendi'), 'grosso', riprendi); else if (s) B(tr('Continua: {0}, {1}', diChi(s.s), luogo(s.s.stanza)), 'grosso', () => riparti(s));
    if (['dino', 'donna', 'dough'].every(p => F.includes(p))) B(tr('Il gran finale'), 'grosso', () => { tieni('drki'); avvia(q => q.nuova('drki')); });
    B(tr('Carica una partita'), 'piano', () => apriCarica()); B(tr('Prologo'), 'piano', () => { tieni('prologo'); avvia(q => q.nuova('prologo')); }).title = tr('Prologo e introduzione'); B(tr('Come si gioca'), 'piano', () => comeSiGioca(), 'scopri', 'guida'); B(tr('La trama'), 'piano', trama, 'scopri', 'trama');
    const bg = B('', 'piano', () => { cambiaGrafica(); tg(); }, 'regole'), tg = () => { bg.textContent = imp.hd ? tr('Grafica: nuova') : tr('Grafica: 1992'); }; tg();
    tastiComuni(B); lingue(P); invitoProgrammi(P);
    const dice = el('p', 'dice', P); dice.textContent = frase;
    for (const p of ['dough', 'donna', 'dino']) {                 // i tre ritratti del logo sono i pulsanti dei personaggi
      const b = el('button', 'chi ' + p, T); b.setAttribute('aria-label', CHI[p][0] + '. ' + CHI[p][1]); if (F.includes(p)) el('span', 'fatto', b).textContent = tr('✓ Finita');
      b.onpointerenter = b.onfocus = () => { dice.textContent = CHI[p][0] + ': ' + LINGUA.minimo(CHI[p][1]); }; b.onpointerleave = b.onblur = () => { dice.textContent = frase; };
      b.onclick = () => {
        const x = leggi('ns_auto_' + p), da = () => { tieni(p); scordaAiuti(p); tempi.nuova(p); avvia(q => q.nuova(p)); }; if (!x || !x.s) { da(); return; }
        apriFinestra(tr('Hai già una partita con {0}', CHI_NOME[p]), luogo(x.s.stanza) + ', ' + quando(x.quando) + tr('. Se ricominci, il salvataggio automatico si perde; i quattro posti restano.'), [[tr('Continua'), () => riparti(x), 1], [tr('Ricomincia da capo'), da], [tr('Annulla')]]); };
    }
    piede(P); invitaGloria();
  }
  /* dopo la presentazione: i tre ritratti in una finestra (sul telefono la scritta del menu resta sotto, fuori vista) */
  function scegliChi() {
    const L = apriFinestra(tr('Scegli con chi iniziare l\'avventura.').replace(/\.$/, ''), '', []), i = img('hd/menu.webp'); L.className = 'scegli';
    for (const [p, x, w] of [['dough', .511, .137], ['donna', .660, .143], ['dino', .814, .143]]) {
      const b = el('button', p, L), t = el('canvas', '', b), q = t.getContext('2d'); t.width = 300; t.height = 340; el('b', '', b).textContent = CHI[p][0]; const fa = () => q.drawImage(i, x * i.naturalWidth, .397 * i.naturalHeight, w * i.naturalWidth, .278 * i.naturalHeight, 0, 0, 300, 340); pronta(i) ? fa() : i.addEventListener('load', fa, { once: true });
      b.onclick = () => { chiudiFinestra(); document.querySelector('#menu .chi.' + p).click(); };
    }
  }
  function comeSiGioca() {
    const E = apriFinestra(tr('Come si gioca'), '', [[tr('Chiudi'), null, 1]]), foglio = E.parentNode; E.className = 'racconto'; foglio.querySelector('.chiudi').focus({ focusVisible: false, preventScroll: true });      // il fuoco sta in cima: con il pulsante in fondo iPhone scorreva fino in fondo
    el('h4', '', E).textContent = tr('I comandi'); const L = el('div', 'comandi', E);
    for (const [a, b] of conDito ? [[tr('Tocca'), tr('cammina o agisci; due tocchi per fare in fretta')], [tr('Tieni premuto'), tr('esamina una cosa o un oggetto della borsa')], [tr('Scorri il dito'), tr('sulla scena: sposti la vista, oppure leggi i nomi delle cose se la vedi intera')], [tr('Frecce'), tr('in tangenziale e fuori dal carcere, quando cammini: toccale per andare da quella parte')], [tr('Trascina'), tr('un oggetto dalla borsa sulla scena o su un altro oggetto, per usarlo')], [tr('Aiuto'), tr('un indizio; nel prologo sono liberi, nelle storie ne hai due, poi uno ogni mezz\'ora di gioco')], [tr('Salva'), tr('quattro posti a tua scelta; il gioco salva anche da solo')]] : [[tr('Clic'), tr('cammina o agisci; doppio clic per fare in fretta')], [tr('Clic destro'), tr('esamina')], [tr('Trascina'), tr('un oggetto dalla borsa sulla scena o su un altro oggetto, per usarlo')], ['H', tr('un indizio; nel prologo sono liberi, nelle storie ne hai due, poi uno ogni mezz\'ora di gioco')], ['F1', tr('grafica nuova o del 1992')], [tr('Salva'), tr('quattro posti a tua scelta; il gioco salva anche da solo')]]) { el('b', '', L).textContent = a; el('span', '', L).textContent = b; }
    el('p', '', E).textContent = tr('Lo scopo: guida ognuno dei tre fino in fondo alla sua storia. Si svolgono nella stessa città e negli stessi giorni, perciò si incrociano di continuo. Puoi giocarle nell\'ordine che vuoi; quando le hai finite tutte e tre, si apre il gran finale. Parla con tutti, raccogli quello che puoi e prova a combinarlo.');
    foglio.scrollTop = 0; requestAnimationFrame(() => { foglio.scrollTop = 0; });
  }
  function trama() {
    const E = apriFinestra(tr('La trama'), '', [[tr('Chiudi'), null, 1]]), foglio = E.parentNode; E.className = 'racconto'; foglio.querySelector('.chiudi').focus({ focusVisible: false, preventScroll: true });
    const figura = (c, w, h, dis) => { const t = el('canvas', c, E.ultimo || E); t.width = w; t.height = h; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; return dis(q); }, foto = (q, f, sx, sy, sw, sh) => { const i = img('hd/' + f), fa = () => q.drawImage(i, sx * i.naturalWidth, sy * i.naturalHeight, sw * i.naturalWidth, sh * i.naturalHeight, 0, 0, q.canvas.width, q.canvas.height); pronta(i) ? fa() : i.addEventListener('load', fa, { once: true }); };
    figura('veduta', 1280, 430, q => foto(q, 'resest.webp', 0, .1, .93, .5));
    el('p', '', E).textContent = tr('Siamo a Tioko, metropoli giapponese piena di luci, sushi bar, monasteri e guai. Tre ladruncoli sfortunati si ritrovano fuori dal carcere quasi nello stesso momento, con pochi spiccioli in tasca e un solo indirizzo che conta: l\'Hot Sushi, il locale dove si trovano gli affari sbagliati.');
    const chi = (nome, testo, f, ...r) => { const c = el('div', 'tipo', E); E.ultimo = c; figura('', 300, 340, q => foto(q, f, ...r)); E.ultimo = null; const d = el('div', '', c); el('b', '', d).textContent = nome; el('span', '', d).textContent = testo; };
    chi('Doug Nuts', tr('Lo scassinatore. Occhiali tondi, gran cervello e un arresto dietro l\'altro: per lui il carcere è la casa delle vacanze. Appena uscito gli propongono un colpo da maestro, un Buddha di giada custodito in un monastero.'), 'menu.webp', .511, .397, .137, .278);
    chi('Donna Fatale', tr('La ballerina. Sogna i grandi teatri e per ora finisce dentro per il suo numero della bottiglia. Le promettono un provino vero, ma prima serve una katana che appartiene nientemeno che all\'imperatore.'), 'menu.webp', .660, .397, .143, .278);
    chi('Dino Fagioli', tr('L\'ex pugile. Buono come il pane, forte come un toro e non proprio una volpe. Vorrebbe solo un lavoro onesto, ma è convinto di aiutare chi in realtà lo mette nei pasticci.'), 'menu.webp', .814, .397, .143, .278);
    chi(tr('Il dottor Ki'), tr('Occhiali scuri, impermeabile e poche spiegazioni. Che cosa vuole davvero? Lo scopri strada facendo.'), 'drki_talk.webp', .02, .0, .86, .96);
    foglio.scrollTop = 0; requestAnimationFrame(() => { foglio.scrollTop = 0; });
  }
  function riprendi() { $('menu').className = ''; gioca = true; ultimo = 0; volumi(); }
  function ferma() { taci(); fermaSuoni(true); ui.fermaMusica(); }
  function avvia(f) { ferma(); if (dentroAperto()) chiudiDentro(); cassettaPrima = null; for (const T of [...vive]) spegni(T); m = new Motore(D, ui); m.finiti = new Set(finiti()); modaleVista = undefined; f(m); borsaDaRifare = true; if (conDito && !schermoChiesto && document.fullscreenEnabled && !document.fullscreenElement && Math.min(screen.width, screen.height) < 620) { schermoChiesto = true; aSchermoIntero(); } riprendi(); }
  let schermoChiesto = false;
  function provaStrada() {
    avvia(q => { q.strada = true; q.impostaPg('donna'); for (const f of ['RISTORANTE', 'LETTOLETTERA', 'PICCHIADOPO']) q.globali.add(f); q.inv = ['50Y', '50Y', '100Y', '500Y']; q.cambiaStanza('via1'); });
  }
  function cambiaGrafica() { imp.hd = !imp.hd; scrivi('ns_impostazioni', imp); borsaDaRifare = true; modaleVista = undefined; }

  // ---------- misure della finestra e telecamera
  /* la scena (mondo) puo' essere piu' grande della finestra che la mostra (palco): sul telefono in verticale riempie lo spazio e segue il protagonista, il dito la sposta.
     W H = palco; k = punti schermo per punto del gioco; s = ingrandimento del momento; x y = punto del gioco al centro; libera = la muove il giocatore */
  const mondo = $('mondo'), DITA = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0; let ultimoDt = 0;
  function sulPalco(x, y) { return [vista.X + x * vista.k * vista.s, vista.Y + y * vista.k * vista.s]; }
  const scorre = () => 320 * vista.k * vista.s > vista.W + 2 || 200 * vista.k * vista.s > vista.H + 2;
  function applica() {
    const z = vista.k * vista.s, asse = (c, tutto, spazio) => { const m = spazio / z / 2; return m * 2 >= tutto ? tutto / 2 : Math.max(m, Math.min(tutto - m, c)); }, p = q => Math.round(q * 4) / 4;
    vista.x = asse(vista.x, 320, vista.W); vista.y = asse(vista.y, 200, vista.H); vista.X = p(vista.W / 2 - vista.x * z); vista.Y = p(vista.H / 2 - vista.y * z);
    const t = 'translate(' + vista.X + 'px,' + vista.Y + 'px)' + (Math.abs(vista.s - 1) > .0005 ? ' scale(' + vista.s.toFixed(4) + ')' : ''); if (t !== vista.t) { vista.t = t; mondo.style.transform = t; }
  }
  let invito = 0; const AVVIO = { 'doughit/fogne': 284 };      // la prima stanza in verticale: fin dove deve vedersi a destra
  const basta = () => { invito = 0; if ($('avviso').textContent === tr('Scorri il dito sulla scena per guardarti intorno.')) $('avviso').classList.remove('si'); };
  function trascinaVista(v) {
    if (invito) basta();
    const d = dito, z = vista.k * vista.s, x = d.px === undefined ? d.cx : d.px, y = d.px === undefined ? d.cy : d.py, ora = performance.now(), dt = Math.max(4, ora - (d.po || ora - 16)), a = (x - v.clientX) / z, b = (y - v.clientY) / z;
    vista.x += a; vista.y += b; vista.vx = vista.vx * .5 + a / dt * .5; vista.vy = vista.vy * .5 + b / dt * .5; vista.quando = ora; d.px = v.clientX; d.py = v.clientY; d.po = ora; vista.libera = true; applica();
  }
  function inquadra(dt) {
    const p = m.pg, c = m.visibile(p) && p.x < 320 && p.y < 200 && p.x + p.w > 0 && p.y + p.h > 0 && m.nome !== 'dinoit/plaza3' && !(window.Vivo && Vivo.attivi), nuova = vista.nome !== m.nome, piano = calmo ? 1 : 1 - Math.exp(-dt / 240); if (!m.stanza) return;
    if (m.cammino && m.cammino !== vista.cammino) vista.libera = false; vista.cammino = m.cammino;
    /* senza protagonista (primi piani, scene di racconto; a volte e' solo parcheggiato fuori scena), durante uno scoppio e davanti al museo nel prologo si vede tutta la scena */
    vista.solo = nuova ? (c && !m.bloccato ? 0 : 9e3) : c && !m.bloccato ? 0 : vista.solo + dt; const intera = Math.min(1, vista.W / (320 * vista.k), vista.H / (200 * vista.k)), S = vista.solo > 500 ? intera : 1;
    if (nuova) { vista.nome = m.nome; vista.libera = false; vista.vx = vista.vy = 0; vista.s = S; vista.x = p.x + p.w / 2; vista.y = p.y + p.h / 2; if (AVVIO[m.nome] && S === 1 && !m.cammino) { const mezza = vista.W / vista.k / 2; vista.x = Math.max(vista.x, Math.min(AVVIO[m.nome] - mezza, vista.x - 18 + mezza)); vista.libera = true; }
      applica(); invito = S === 1 && scorre() && conDito && !leggi('ns_vista') ? 1 : 0; return; }
    /* a chi gioca la prima volta col telefono in verticale: il consiglio esce quando il narratore ha finito e resta finche' non si scorre o si cammina */
    if (invito === 1 && m.pronto() && !finestra()) { invito = 2; scrivi('ns_vista', 1); avviso(tr('Scorri il dito sulla scena per guardarti intorno.'), 6e5); } else if (invito === 2 && (m.cammino || !scorre())) basta();
    vista.s = Math.abs(S - vista.s) < .002 ? S : vista.s + (S - vista.s) * piano;
    if (!m.modale) {
      const q = punta && punta.sopra && !m.bloccato && scorre() && (trascino ? trascino.mosso : dito ? dito.mosso && mano : !conDito) ? palco.getBoundingClientRect() : null;     // con un oggetto in mano, o col mouse: vicino al bordo la vista scorre
      if (q) { const f = (a, l) => { const b = Math.min(56, l * .13); return a < b ? Math.max(-1, a / b - 1) : a > l - b ? Math.min(1, (a - l + b) / b) : 0; }, a = f(punta.cx - q.left, q.width), b = f(punta.cy - q.top, q.height); if (a || b) { vista.x += a * dt * .16; vista.y += b * dt * .16; vista.libera = true; [punta.x, punta.y] = inScena({ clientX: punta.cx, clientY: punta.cy }); } }
      const B = ballo.W, vivoB = B && B.stanza === m.nome && orologio - B.t < 60, chi = m.stanza.bg === 'night' && m.buio && !vivoB && ['donna', 'balla'].map(n => m.cerca(n)).find(z => z && m.visibile(z)), scena = m.buio && (vivoB || chi), bx = vivoB ? B.x : chi ? chi.x + chi.w / 2 : 0, by = vivoB ? B.y : chi ? chi.y + chi.h : 0;      // durante lo spettacolo si guarda il palco
      if (!vista.libera) { vista.x += ((scena ? 160 + (bx - 160) * .6 : p.x + p.w / 2) - vista.x) * piano; vista.y += ((scena ? by - 30 : p.y + p.h / 2) - vista.y) * piano; }
      else if (!dito && Math.abs(vista.vx) + Math.abs(vista.vy) > .003 && performance.now() - vista.quando < 1500) { vista.x += vista.vx * dt; vista.y += vista.vy * dt; const r = Math.exp(-dt / 200); vista.vx *= r; vista.vy *= r; }
    }
    applica();
  }
  /* telefono in orizzontale: borsa e comandi stanno in un cassetto */
  $('b_borsa').onclick = () => apriBorsa(!borsaAperta()); $('tasti').addEventListener('click', () => apriBorsa(false));
  $('b_vista').onclick = () => { const q = vista.modo === 'largo' ? 'grande' : 'intera', prima = vista.k * vista.s; imp[q] = !imp[q]; scrivi('ns_impostazioni', imp); breve('tocco', .3); misura(); vista.s = calmo ? 1 : prima / vista.k; vista.libera = false; applica(); };
  function misura() {
    const c = getComputedStyle($('gioco')), n = q => parseFloat(c[q]) || 0, W = innerWidth - n('paddingLeft') - n('paddingRight'), H = innerHeight - n('paddingTop') - n('paddingBottom'), basso = H < 520, P = basso ? Math.max(124, Math.min(230, W - 1.6 * H)) : Math.max(132, Math.min(210, W * .11)), Q = 92, a = Math.min((W - P) / 320, H / 200), b = Math.min(W / 320, (H - Q) / 200), lato = a >= b * .97; k = lato ? a : b;
    const ritto = !lato && H - 200 * k > 190, largo = lato && basso && DITA, G = $('gioco').classList, B = $('borsa'), SOTTO = 126;
    vista.modo = ritto ? 'ritto' : largo ? 'largo' : ''; if (ritto) { vista.W = W; vista.H = Math.floor(Math.min(H - SOTTO, W / .38 / 1.6)); k = imp.intera ? Math.min(W / 320, vista.H / 200) : vista.H / 200; } else if (largo) { vista.W = W; vista.H = H; k = (imp.grande ? Math.max : Math.min)(W / 320, H / 200); }
    const w = Math.floor(320 * k), h = Math.floor(200 * k); if (!vista.modo) { vista.W = w; vista.H = h; } vista.k = w / 320;
    G.toggle('sotto', !lato); G.toggle('ritto', ritto); G.toggle('largo', largo); G.toggle('basso', lato && basso); G.toggle('ingrandita', w > vista.W + 2 || h > vista.H + 2); if (!largo) apriBorsa(false);
    palco.style.width = vista.W + 'px'; palco.style.height = vista.H + 'px'; palco.style.setProperty('--alto', vista.H + 'px'); mondo.style.width = w + 'px'; mondo.style.height = h + 'px'; palco.style.setProperty('--k', ritto ? Math.min(vista.H / 200, W / 170) : largo ? Math.min(W / 320, H / 200) : k);
    B.style.width = largo ? '' : (lato ? P : ritto ? W : w) + 'px'; B.style.height = largo ? '' : (lato ? h : ritto ? H - vista.H : Q) + 'px';
    const r = conDito ? Math.min(devicePixelRatio || 1, 2, 1600 / w) : Math.min(devicePixelRatio || 1, 2560 / w); tela.width = appoggio.width = Math.round(w * r); tela.height = appoggio.height = Math.round(h * r); fondo.width = tela.width; fondo.height = tela.height; fondoFatto = null; scaldate = ''; ridotte.clear(); k = tela.width / 320; vista.t = ''; applica();
    if (m && gioca && m.stanza && mostrata === m.nome + '|' + imp.hd + '|' + m.pg.img) disegna(1);      // cambiare misura svuota le tele: si ridisegna subito, perche' il fotogramma dopo puo' tardare (schermo intero su Mac)
  }
  addEventListener('resize', misura); addEventListener('orientationchange', () => setTimeout(misura, 250)); misura();

  // ---------- ciclo
  function giro(ora) {
    requestAnimationFrame(giro); if (!m || !gioca) { taci(); return; } if (finestra()) { taci(); ultimo = 0; return; }
    let dt = ultimo ? Math.min(150, ora - ultimo) : 0; ultimo = ora; ultimoDt = dt; if (!m.cammino && !m.evento) svelto = false; if (svelto) dt *= 2.6;
    if (m.stanza && !stanzaPronta(ora)) { resto = 0; if (borsaDaRifare) rifaiBorsa(); return; }
    const tocca = () => m.evento && !m.cammino && !m.bloccato && !m.pausa && !m.modale && m.evento !== vita.fatto;      // arrivato davanti alla cosa: prima il gesto, poi l'effetto
    if (tocca()) { vita.fatto = m.evento; vita.attesa = Math.max(gesto(m.evento), imp.hd ? RUMORI.attesa(m.evento, rumore) : 0); } if (!m.evento) vita.fatto = null;
    if (vita.attesa > 0) { vita.attesa -= dt; resto = 0; } else resto += dt;
    while (resto >= BATTITO) {
      const prima = m.stanza; if (tocca()) break; resto -= BATTITO; m.passoGioco(); RUMORI.guarda(m, rumore); if (m.stanza !== prima) { resto = 0; if (!stanzaPronta(ora)) return; } if (m.stanza) { for (const a of m.animazioni()) ricorda(a); ricorda(m.pg); }
      if (m.stanza) avanzaColori();
      if (salvaDopo && m.pronto() && !--salvaDopo) salvaDaSolo();
    }
    if (borsaDaRifare) rifaiBorsa(); vistaModale(); guardaCassetta(); guardaLente(); guardaPc(); volti(dt / 1000); { const t = m.modale || vita.attesa > 0 ? 1 : Math.min(1, resto / BATTITO); prossimoDt = dt; oraVivo = ora; animaVita(dt, t); if (m.stanza) passi(); disegna(t); } inquadra(ultimoDt); mostraUscite(); aggiornaEtichetta(); scalda();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) taci(); }); requestAnimationFrame(giro); corpiArrivati(); apriMenu();
  /* ?prova=doug: la stanza di Doug con la tenda aperta, per provare televisore e computer. Non salva nulla, quindi le partite vere restano come sono */
  function provaDoug() { avvia(q => { q.prova = true; q.impostaPg('dough'); q.inv = ['KCASA']; q.cambiaStanza('casadough'); const T = q.cerca('dispensa'); if (T && T.f.CLOSED) { delete T.f.CLOSED; q.esegui(T.c, T); } }); }
  if (/[?&]prova=doug/.test(location.search)) apriFinestra(luogo('casadough'), tr('Una partita di prova: i tuoi salvataggi non cambiano.'), [[tr('Comincia'), provaDoug, true]]);
  if (/[?&]misura/.test(location.search)) {              // prova di fluidita': il risultato finisce nel registro del server
    provaStrada(); let n = 0, a = 0, peggio = 0, t0 = 0; setTimeout(() => { t0 = a = performance.now(); m.vai(60, 180); requestAnimationFrame(function f(t) { n++; peggio = Math.max(peggio, t - a); a = t; if (t - t0 < 6000) requestAnimationFrame(f); else fetch('risultato?fps=' + (n / (t - t0) * 1000).toFixed(1) + '&peggiore_ms=' + peggio.toFixed(0) + '&tela=' + tela.width + 'x' + tela.height); }); }, 2500);
  }
  window.GIOCO = { get suoni() { return [...vive].map(T => [T.f, T.el.length, +T.livello.toFixed(2), +(T.piano || 1).toFixed(2), T.el[0] && +T.el[0].currentTime.toFixed(1), +regola(T).toFixed(3)]); }, get m() { return m; }, vita, bello, imp, provaStrada, disegna, giro, tela, get radio() { return onAir && { t: +onAir.a.currentTime.toFixed(1), v: onAir.canto ? +onAir.canto.gain.value.toFixed(3) : onAir.a.volume, f: onAir.a.src.split('/').pop() }; } };
})();
