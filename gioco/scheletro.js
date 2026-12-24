/* Personaggi con lo scheletro: ogni corpo e' fatto di parti dipinte che si piegano sulle articolazioni.
   Il motore del gioco (motore.js) decide dove sta il personaggio; qui si decide solo come si muove il disegno.
   Misure in unita' originali (320x200), origine ai piedi, y verso l'alto, corpo rivolto a destra. Angoli in radianti, 0 = verso il basso, positivo = in avanti. */
(function () {
  'use strict';
  const PI = Math.PI, G = PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, misto = (a, b, t) => a + (b - a) * t, liscio = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const verso = (v, meta, tempo, dt) => meta + (v - meta) * Math.exp(-dt / tempo);                     // avvicinamento morbido
  const VS = 'attribute vec2 p,u;uniform vec4 v;varying vec2 q;varying float h;void main(){gl_Position=vec4(p.x*v.x+v.z,p.y*v.y+v.w,0.,1.);q=u;h=p.y;}';
  const FS = 'precision mediump float;uniform sampler2D s;uniform vec3 a,b;uniform vec4 l;varying vec2 q;varying float h;void main(){vec4 c=texture2D(s,q,-.6);float t=clamp(h/l.x,0.,1.);vec3 m=mix(b,a,smoothstep(0.,.55,t));m*=mix(l.y,1.,smoothstep(0.,.16,t));gl_FragColor=vec4(c.rgb*m*l.z,c.a);}';
  let gl = null, tela = null, prog = null, dove = {}, buf = null, rotto = false;
  function prepara() {
    if (gl || rotto) return !rotto;
    tela = document.createElement('canvas'); gl = tela.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false }); if (!gl) { rotto = true; return false; }
    tela.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; for (const n in CORPI) CORPI[n].tex = null; });
    const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); } catch (e) { console.warn('scheletro', e.message); gl = null; rotto = true; return false; }
    gl.useProgram(prog); for (const n of ['v', 's', 'a', 'b', 'l']) dove[n] = gl.getUniformLocation(prog, n); dove.p = gl.getAttribLocation(prog, 'p'); dove.u = gl.getAttribLocation(prog, 'u');
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(dove.p); gl.enableVertexAttribArray(dove.u); gl.vertexAttribPointer(dove.p, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(dove.u, 2, gl.FLOAT, false, 16, 8);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
  }
  const CORPI = {};                                       // nome -> dati di ossa.js: { immagine, w, h, u (pixel per unita'), parti: { testa: [x,y,w,h, perno x, perno y], ... }, misure }
  function corpo(n) {
    const C = CORPI[n] || (window.OSSA && OSSA[n] && (CORPI[n] = Object.assign({}, OSSA[n]))); if (!C || !prepara()) return null;
    if (!C.i) { C.i = new Image(); C.i.src = C.d; } if (!C.i.complete || !C.i.naturalWidth) return null;
    if (!C.tex) { C.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, C.i); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); }
    return C;
  }

  // ---------- pelle: una parte e' una griglia piegata lungo un asse. asse(t) -> [x, y, angolo] a distanza t dal perno (verso il basso)
  const vertici = [];
  function pelle(C, nome, asse, largo, righe, colonne) {
    const [X, Y, W, H, px, py, uu] = C.parti[nome], u = uu || C.u, r = righe || 22, c = colonne || 5, P = [];
    for (let j = 0; j <= r; j++) { const v = j / r, t = (v * H - py) / u, [ax, ay, a] = asse(t), co = Math.cos(a), se = Math.sin(a);
      for (let i = 0; i <= c; i++) { const f = i / c; let o = (f * W - px) / u; if (largo) o = largo(o, t); P.push([ax + o * co, ay + o * se, (X + f * W) / C.w, (Y + v * H) / C.h]); } }
    for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { const a = j * (c + 1) + i, b = a + 1, d = a + c + 1, e = d + 1; for (const n of [a, b, d, b, e, d]) vertici.push(P[n][0], P[n][1], P[n][2], P[n][3]); }
  }
  // asse di un arto con le giunture a distanza l1, l1+l2: le curve sono morbide, larghe r
  function arto(x, y, angoli, lung, r) {
    const N = 48, tot = lung.reduce((a, b) => a + b, 0) * 1.35, passo = tot / N, T = []; let cx = x, cy = y; const ang = t => { let a = angoli[0], d = 0; for (let i = 1; i < angoli.length; i++) { d += lung[i - 1]; a += (angoli[i] - angoli[i - 1]) * liscio((t - d + r[i - 1]) / (2 * r[i - 1])); } return a; };
    for (let i = 0; i <= N; i++) { T.push([cx, cy, ang(i * passo)]); const a = ang((i + .5) * passo); cx += Math.sin(a) * passo; cy -= Math.cos(a) * passo; }
    return t => { if (t <= 0) return [x + Math.sin(angoli[0]) * t, y - Math.cos(angoli[0]) * t, angoli[0]]; const q = Math.min(N - .001, t / passo), i = q | 0, f = q - i, A = T[i], B = T[i + 1], e = Math.max(0, t - tot); return [misto(A[0], B[0], f) + Math.sin(B[2]) * e, misto(A[1], B[1], f) - Math.cos(B[2]) * e, misto(A[2], B[2], f)]; };
  }
  // due ossa che arrivano a un punto: piega = +1 gomito (avambraccio avanti), -1 ginocchio (stinco indietro)
  function raggiungi(x, y, tx, ty, a, b, piega) {
    let dx = tx - x, dy = y - ty; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + .01, (a + b) * .9995), base = Math.atan2(dx, dy), A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), B = Math.acos(clamp((b * b + d * d - a * a) / (2 * b * d), -1, 1));
    return [base - piega * A, base + piega * B];
  }

  /* il passo: posizione della caviglia e inclinazione del piede a ogni fase del ciclo (0 = tallone a terra davanti).
     In appoggio il piede resta fermo sul terreno: si sposta all'indietro esattamente quanto avanza il corpo. */
  const APPOGGIO = .59;
  function piede(f, lungo, M, S) {
    f -= Math.floor(f); const APP = S.app || APPOGGIO, tr = lungo * APP, av = tr * (S.avanti || .52), punta = M.punta, tacco = M.tacco, hc = M.caviglia; let x, y, a;
    if (f < APP) {
      const g = f / APP; a = g < .14 ? misto(S.tallone || 17, 0, liscio(g / .14)) : g > .62 ? -misto(0, S.spinta || 30, Math.pow((g - .62) / .38, 1.6)) : 0; a *= G; const suolo = av - tr * g;
      if (a > 0) { x = suolo - tacco + Math.cos(a) * tacco - Math.sin(a) * hc; y = Math.cos(a) * hc + Math.sin(a) * tacco; } else if (a < 0) { const b = -a; x = suolo + punta - Math.cos(b) * punta + Math.sin(b) * hc; y = Math.cos(b) * hc + Math.sin(b) * punta; } else { x = suolo; y = hc; }
    } else {
      const g = (f - APP) / (1 - APP), A = piede(APP - .0001, lungo, M, S), B = piede(0, lungo, M, S), e = g * g * (3 - 2 * g) * .72 + g * .28; x = misto(A.x, B.x, e); y = misto(A.y, B.y, liscio(g)) + Math.sin(PI * Math.pow(g, .8)) * M.anca * (S.alza || .055);
      a = g < .7 ? misto(A.a, 6 * G, liscio(g / .7)) : misto(6 * G, B.a, liscio((g - .7) / .3)); if (S.corsa) { a -= Math.sin(PI * g) * (1 - g) * 62 * G; x -= Math.sin(PI * g) * (1 - g) * 4; }
    }
    return { x, y, a };
  }

  // ---------- modo di muoversi di ciascuno
  const STILI = {
    dino: { braccia: 23, gomito: 20, apri: 3, busto: 5, rolla: 2.2, molla: .6, spinta: 27, alza: .05, respiro: .024, ritmo: 3.7, passo: 46, largo: 5, fianchi: 2.4 },
    donna: { braccia: 20, gomito: 11, apri: 0, busto: 3, rolla: 3, molla: .5, spinta: 24, alza: .045, respiro: .016, ritmo: 3.3, passo: 40, largo: 3, fianchi: 1.4 },
    dough: { braccia: 29, gomito: 24, apri: 0, busto: 6, rolla: 1.6, molla: .75, spinta: 33, alza: .07, respiro: .015, ritmo: 2.9, passo: 47, largo: 3.4, fianchi: 1.6 },
    passa2: { braccia: 7, gomito: 10, apri: 0, busto: 2, rolla: .8, molla: .35, spinta: 14, alza: .03, respiro: .012, ritmo: 3.6, passo: 27, largo: 2, fianchi: 1 },      // kimono: passi corti e lisci
    comune: { braccia: 19, gomito: 13, apri: 0, busto: 3, rolla: 1.6, molla: .6, spinta: 26, alza: .05, respiro: .012, ritmo: 3.4, passo: 44, largo: 3.4, fianchi: 1.6 }
  };
  const fatti = {}, stile = n => fatti[n] || (fatti[n] = Object.assign({}, STILI[n] || STILI.comune, OSSA[n] && OSSA[n].stile));
  class Attore {
    constructor(nome) { this.n = nome; this.fase = 0; this.w = 0; this.t = Math.random() * 20; this.lungo = 40; this.v = 0; this.testa = 0; this.capelli = 0; this.vc = 0; this.gesto = null; this.parla = 0; this.peso = 0; this.sguardo = 0; this.ozio = 0; }
    /* dt secondi, avanzo = spazio percorso dal disegno (unita'), scala = 1 per la figura normale */
    muovi(dt, avanzo, S) {
      const C = OSSA[this.n], M = C.misure, vel = dt > 0 ? avanzo / dt : 0; this.t += dt; const vp = this.v; this.v = verso(this.v, vel, .07, dt); this.w = verso(this.w, this.v > 5 ? 1 : 0, this.v > 5 ? .09 : .12, dt); if (this.w < .004) this.w = 0;
      this.lungo = stile(this.n).passo * clamp(misto(.72, 1, this.v / 55), .72, 1.35); this.fase += avanzo / this.lungo; if (!this.w) this.fase = Math.round(this.fase * 2) / 2 + .27;
      const acc = dt > 0 ? (this.v - vp) / dt : 0; this.vc += (-this.capelli * 90 - this.vc * 9 - acc * .010 + Math.sin(this.fase * 4 * PI) * this.w * 1.1) * Math.min(dt, .04); this.capelli = clamp(this.capelli + this.vc * Math.min(dt, .04), -.35, .35);
      this.parla = verso(this.parla, S && S.parla ? 1 : 0, .18, dt); this.sguardo = verso(this.sguardo, this.w > .3 ? 0 : clamp(S && S.sguardo || 0, -1, 1), .22, dt);
      if (this.gesto) { this.gesto.t += dt; if (this.gesto.t >= this.gesto.dura) this.gesto = null; }
      this.ozio = this.w > .05 || this.gesto || S && S.parla ? 0 : this.ozio + dt; if (this.ozio > 9 + (this.n.length * 1.7) % 4) { this.ozio = -4; this.fai('ozio'); }
      this.peso = Math.sin(this.t * .43) * .7 + Math.sin(this.t * .19 + 2) * .5;
    }
    /* tipo: prendi, usa, dai, ozio; punto = [x in avanti, y da terra] in unita' */
    fai(tipo, punto) { const d = { prendi: .95, usa: 1.05, dai: 1.05, ozio: 2.6 }[tipo] || 1; this.gesto = { tipo, t: 0, dura: d, punto: punto || null }; }
    mano() { return this.pm; }
    ossa() {
      const M = OSSA[this.n].misure, S = stile(this.n), w = this.w, f = this.fase, t = this.t, fermo = 1 - w, q = this.gesto, L = M.anca, resp = Math.sin(t * 2 * PI / S.ritmo), k = q ? clamp(q.t / q.dura, 0, 1) : 0, forza = q ? liscio(k / .34) * (1 - liscio((k - .56) / .44)) : 0;
      let giu = 0, pende = 0, mira = null;
      if (q && q.punto) { const [px, py] = q.punto, sp = M.anca + M.spalla; giu = clamp((sp - (M.omero + M.avambraccio) * .95 - py) / L, 0, M.gonna ? .3 : .42) * forza; pende = clamp((px - (M.omero + M.avambraccio) * .9) / 34 + giu * 1.25, -.05, .75) * forza; mira = q.punto; }
      const orme = [0, .5].map(o => piede(f + o, this.lungo, M, S)), LL = (M.coscia + M.stinco) * .998, ax = this.peso * .35 * fermo;
      // l'anca sta dove le gambe la portano: alta quando il corpo passa sopra il piede, bassa a gambe aperte
      const APP = S.app || APPOGGIO, alto = (o, x) => { const q = o - Math.floor(o); return q < APP ? x.y + Math.sqrt(Math.max(1, LL * LL - x.x * x.x)) : 1e3; }, bassa = M.caviglia + Math.sqrt(Math.max(1, LL * LL - Math.pow(this.lungo * APP * .5, 2))), su = Math.min(alto(f, orme[0]), alto(f + .5, orme[1]));
      const inCorsa = M.anca * .955 - Math.cos((f - APP / 2) * 4 * PI) * 1.05, anca = misto(M.anca - .12 + resp * .05, S.corsa ? inCorsa : bassa + (su - bassa) * S.molla - .1, w) - giu * L * .9;
      const piedi = orme.map((a, i) => { const b = { x: (i ? 1 : -1) * S.largo * .5 + (i ? -.5 : .3), y: M.caviglia, a: 0 }; return { x: misto(b.x, a.x, w), y: misto(b.y, a.y, w), a: misto(b.a, a.a, w) }; });     // 0 vicino, 1 lontano
      const gambe = piedi.map((p, i) => { const x = ax + (i ? .5 : -.5) * S.fianchi + Math.sin(f * 2 * PI + (i ? PI : 0)) * .25 * w, [a, b] = raggiungi(x, anca, p.x, p.y, M.coscia, M.stinco, -1); return { x, a, b, c: p.a, px: p.x, py: p.y }; });
      const rolla = Math.sin(f * 4 * PI + .6) * S.rolla * .35 * G * w, busto = (S.busto * w + S.busto * .15 * fermo) * G * (.6 + .4 * clamp(this.v / 60, 0, 1.4)) + (S.curvo || 0) * G + rolla + pende + (this.peso * .55 * G - resp * .35 * G) * fermo + Math.sin(t * 2.3) * .6 * G * this.parla, sp = M.busto;
      // il busto si inclina a partire dall'anca: angolo positivo = in avanti
      const col = (h, o) => { const a = busto * liscio(h / (sp * .9)), m = busto * .55 * liscio(h / (sp * .5)), O = o || 0; return [ax + Math.sin(m) * h + O * Math.cos(a), anca + Math.cos(m) * h - O * Math.sin(a), a]; }, spalla = col(M.spalla, M.spallax), collo = col(sp, M.collox), alzata = resp * .22 * fermo + resp * .1 * w;
      const osc = Math.cos(f * 2 * PI), braccia = [0, 1].map(i => {                                      // il braccio va al contrario della gamba dello stesso lato
        const s = i ? 1 : -1, x = spalla[0] + (i ? 1.6 : 0), y = spalla[1] + alzata; let a = (s * osc * S.braccia * (i ? .92 : 1) + 1) * G * w + (2.5 + resp * .9 + this.peso * 1.1 * s) * G * fermo, g = a + (S.gomito * (.55 + .45 * s * osc) * w + (7 + resp * 1.2) * fermo) * G; let m = g + 4 * G;
        if (this.parla > .01) { const u = t * 1.9 + i * 2.1, su = .5 + .5 * Math.sin(u) * Math.sin(u * .37 + 1), P = this.parla * (i ? .55 : 1) * (1 - forza); a = misto(a, (8 + 14 * su) * G, P * .8); g = misto(g, (48 + 48 * su) * G, P * .8); m = misto(m, (62 + 40 * su + 10 * Math.sin(u * 2.3)) * G, P * .8); }
        if (!i && S.bastone) { const X = ax + 13 + (2.6 * Math.cos(f * 2 * PI + .5)) * w, Y = M.anca * .98 + (.5 * Math.max(0, -Math.sin(f * 2 * PI)) * w), [A, B] = raggiungi(x, y, X, Y, M.omero, M.avambraccio * 1.05, 1); a = A; g = B; m = B + .1; this.appoggio = [X, Y, X + 1 + 2.4 * Math.cos(f * 2 * PI + .5) * w, Math.max(0, -Math.sin(f * 2 * PI + .3)) * 1.6 * w]; }
        if (!i && mira && forza > 0) { const [A, B] = raggiungi(x, y, mira[0], mira[1], M.omero, M.avambraccio, 1); a = misto(a, A, forza); g = misto(g, B, forza); m = misto(m, B + .12, forza); }
        if (!i && q && q.tipo === 'ozio') { const T = this.n === 'donna' ? [collo[0] - .3, collo[1] + 1] : this.n === 'dough' ? [collo[0] + 5.2, collo[1] + M.testa * .52] : [collo[0] - 1, collo[1] + M.testa * .8 + Math.sin(t * 16) * .35], [A, B] = raggiungi(x, y, T[0], T[1], M.omero, M.avambraccio, 1); a = misto(a, A, forza); g = misto(g, B, forza); m = misto(m, B + .25, forza); }
        return { x, y, a, g, m };
      });
      // inclinazione della testa: segue poco il busto, guarda l'oggetto quando la mano ci arriva (positivo = in avanti/giu')
      const testa = (busto - (S.curvo || 0) * G) * .25 - this.sguardo * 9 * G + (Math.sin(t * .8) * .8 * fermo + Math.sin(f * 4 * PI + 1.2) * .8 * w) * G + (q && q.punto ? forza * .2 * clamp((collo[1] - q.punto[1]) / 20, -1, 1.2) : 0) + Math.sin(t * 5.1) * 1.8 * G * this.parla * (.5 + .5 * Math.sin(t * 1.3));
      return { anca, ax, gambe, busto, col, collo, spalla, braccia, testa, resp, alzata };
    }
    /* di fronte e di spalle: la figura intera e' una pelle sola. Il passo si vede da ginocchia che salgono, fianchi che ondeggiano e braccia in controtempo */
    intera(C, vista) {
      const M = C.misure, S = stile(this.n), w = this.w, f = this.fase * 2 * PI, t = this.t, fermo = 1 - w, resp = Math.sin(t * 2 * PI / S.ritmo), P = C.parti[vista], alt = P[3] / P[6], anca = alt * .47, sp = alt * .8, q = this.gesto, k = q ? clamp(q.t / q.dura, 0, 1) : 0, forza = q ? liscio(k / .34) * (1 - liscio((k - .56) / .44)) : 0, giu = q && q.punto ? forza * clamp((sp * .55 - q.punto[1]) / 40, 0, .3) : 0;
      const onda = Math.sin(f) * w, molla = (Math.abs(Math.cos(f)) - .5) * .9 * w, largo = P[2] / P[6] / 2, S2 = vista === 'fronte' ? 1 : -1, parla = this.parla * (.5 + .5 * Math.sin(t * 2.1));
      pelle(C, vista, v => [0, -v, 0], null, 40, 16); const n0 = 0;
      for (let i = n0; i < vertici.length; i += 4) {
        let x = vertici[i], y = vertici[i + 1]; const X = x, Y = y, lato = liscio((x + .9) / 1.8) * 2 - 1, h = Y / alt;
        // gambe: chi avanza si solleva e si accorcia, chi appoggia resta a terra
        const su = Math.max(0, Math.sin(f)) * (1 + lato) / 2 + Math.max(0, -Math.sin(f)) * (1 - lato) / 2, bassa = 1 - liscio(Y / anca); y += su * 3.1 * w * bassa * (1 - .25 * Y / anca); x += su * w * .55 * Math.sin(clamp(Y / anca, 0, 1) * PI) * Math.sign(X || 1);
        const alto = liscio(Y / anca); y += (molla - giu * 30 * .55) * alto; x += (onda * .75 * Math.sin(clamp(h / .75, 0, 1) * PI) - onda * .35 * liscio((h - .7) / .3) + this.peso * .5 * fermo * alto) ;
        // spalle in controtempo coi fianchi, respiro nel petto
        const petto = Math.exp(-Math.pow((h - .7) / .1, 2)); y += -onda * .028 * X * liscio((h - .55) / .25) * (1 - liscio((h - .84) / .06)) + resp * .24 * fermo * liscio((h - .55) / .25); x *= 1 + S.respiro * resp * petto * (1 - w * .5);
        // braccia: la parte esterna, dalla mano alla spalla
        const br = liscio((Math.abs(X) / largo - .52) / .3) * liscio((h - .3) / .08) * (1 - liscio((h - .62) / .2)); y += br * (Math.sign(X) * S2 * Math.cos(f) * 1.9 * w + (X * S2 < 0 ? 1 : .5) * parla * 3 + (X * S2 < 0 ? forza * 5 : 0)); x -= br * Math.sign(X) * (Math.abs(Math.cos(f)) * .35 * w + parla * 1.2);
        // testa e capelli
        const te = liscio((h - .82) / .06), gi = (Math.sin(t * .8) * .012 * fermo + Math.sin(f + .5) * .018 * w + this.sguardo * .02 + Math.sin(t * 5.1) * .02 * this.parla); x += te * (Y - alt * .82) * gi * 1.5; y -= te * X * gi + te * giu * 6; if (M.chioma && Math.abs(X) > 2.6 && h > .6) x += this.capelli * 5 * liscio((.95 - h) / .25) * liscio((Math.abs(X) - 2.6) / 2);
        vertici[i] = x; vertici[i + 1] = y;
      }
    }
    /* disegna la figura in una tela propria e la restituisce con le sue misure. luce: { a, b (colori 0-1 in alto e in basso), piedi, forza } */
    disegna(s, luce, scala, vista) {
      const C = corpo(this.n); if (!C) return null; const M = C.misure, z = scala || 1, W = Math.ceil(M.ingombro[0] * 2 * s * z), H = Math.ceil((M.ingombro[1] + 4) * s * z); if (tela.width < W || tela.height < H) { tela.width = Math.max(W, tela.width); tela.height = Math.max(H, tela.height); }
      const O = this.ossa(), S = stile(this.n); vertici.length = 0; const pezzi = [], fine = () => pezzi.push(vertici.length / 4);
      const gamba = i => { const g = O.gambe[i], q = arto(g.x, O.anca, [g.a, g.b, g.c], [M.coscia, M.stinco], [M.coscia * .2, M.stinco * .1]), N = M.coscia + M.stinco, e = q(N), dx = g.px - e[0], dy = g.py - e[1]; pelle(C, i ? 'gamba2' : 'gamba', t => { const v = q(t), z = clamp(t / N, 0, 1); return [v[0] + dx * z, v[1] + dy * z, v[2]]; }, null, 34, 6); }, braccio = i => { const b = O.braccia[i]; pelle(C, i ? 'braccio2' : 'braccio', arto(b.x, b.y, [b.a, b.g, b.m], [M.omero, M.avambraccio], [M.omero * .26, M.avambraccio * .16]), null, 30, 4); };
      if (vista !== 'fronte' && vista !== 'spalle' || C.parti.gamba && !C.parti[vista]) vista = 'lato'; if (!C.parti.gamba && !C.parti[vista]) vista = Object.keys(C.parti)[0]; if (C.parti[vista]) { this.intera(C, vista); this.pm = [this.pm ? this.pm[0] : 0, M.anca]; } else {
        if (C.parti.braccio2) braccio(1); gamba(1); gamba(0);
        const gonna = M.gonna || 0, ginocchia = O.gambe.map(g => [Math.sin(g.a), g.x]);
        const busto = () => {
        pelle(C, 'busto', t => { if (t <= 0) { const c = O.col(-t); return [c[0], c[1] + O.alzata * liscio(-t / M.busto), -c[2]]; } return [O.ax, O.anca - t, 0]; }, (o, t) => {
          if (t < 0) return o * (1 + S.respiro * O.resp * Math.exp(-Math.pow((-t - M.busto * .62) / (M.busto * .3), 2)) * (1 - this.w * .4));
          if (gonna) { const q = clamp(t / gonna, 0, 1), av = Math.max(ginocchia[0][0], ginocchia[1][0]) * t, di = Math.min(ginocchia[0][0], ginocchia[1][0]) * t; return o > 0 ? o + Math.max(0, av) * q * clamp(o / 4, 0, 1) : o + Math.min(0, di) * q * clamp(-o / 4, 0, 1); } return o;
        }, 26, 8);
        }, capo = () => {
        const te = O.testa, cx = O.collo[0], cy = O.collo[1] + O.alzata, cap = this.capelli; pelle(C, 'testa', t => [cx - Math.sin(te) * t, cy - Math.cos(te) * t, -te], M.chioma ? (o, t) => o + (o < 1 ? cap * clamp((t + M.testa * .5) / M.testa, 0, 1.6) * 9 : 0) : null, 18, 8);
        }; if (S.capodietro) { capo(); busto(); } else { busto(); capo(); } fine();
        if (C.parti.bastone && this.appoggio) { const [X, Y, u, v] = this.appoggio, a = Math.atan2(u - X, Y - v), q = Math.hypot(u - X, Y - v) / (C.parti.bastone[3] / C.u); pelle(C, 'bastone', t => [X + Math.sin(a) * t * q, Y - Math.cos(a) * t * q, a], null, 4, 1); }
        if (C.parti.braccio) braccio(0); const b = O.braccia[0], l = M.omero, l2 = M.avambraccio * 1.12; this.pm = [b.x + Math.sin(b.a) * l + Math.sin(b.g) * l2, b.y - Math.cos(b.a) * l - Math.cos(b.g) * l2];
      }
      const l0 = luce || { a: [1, 1, 1], b: [1, 1, 1], piedi: 1, forza: 1 }; gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertici), gl.DYNAMIC_DRAW);
      const e = s * z; gl.uniform4f(dove.v, 2 * e / W, 2 * e / H, 0, -1 + 2 * 3 * e / H); gl.uniform3fv(dove.a, l0.a); gl.uniform3fv(dove.b, l0.b); gl.uniform4f(dove.l, M.tot || M.anca + M.busto + M.testa, l0.piedi, l0.forza, 0); gl.drawArrays(gl.TRIANGLES, 0, vertici.length / 4);
      return { tela, sx: 0, sy: tela.height - H, w: W, h: H, piedi: H - 3 * e, centro: W / 2 };
    }
  }
  /* il numero di Donna: corpo a pezzi visto di fronte e di spalle, che balla a tempo; di profilo cammina con lo scheletro di sempre.
     Ogni movimento parte dalle anche; spalle, testa, braccia, polsi e capelli arrivano un attimo dopo. Angoli delle braccia: 0 = in basso, positivi = verso l'esterno */
  const FIGURE = { giu: [13, 24, 14], fianco: [44, -36, -24], alto: [152, 188, 168], capelli: [128, 216, 222], platea: [78, 98, 82], arco: [112, 160, 132], petto: [30, -88, -100] };
  const NUMERI = { palco: ['fianco fianco', 'platea fianco', 'arco arco', 'fianco alto', 'alto alto', 'capelli fianco', 'platea platea', 'petto petto', 'alto fianco', 'fianco capelli', 'arco giu', 'platea arco'], finale: ['capelli arco', 'alto alto', 'arco capelli', 'platea platea', 'alto capelli', 'capelli alto'] };
  class Ballo {
    constructor() { this.n = 'ballo'; this.a = new Attore('donna'); this.t = 0; this.battuta = 1.92; this.e = 0; this.br = [0, 1].map(() => FIGURE.fianco.map(q => q * G)); this.cap = 0; this.vc = 0; this.tx = 0; this.vista = 'fronte'; this.parla = 0; }
    muovi(dt, avanzo, S) {
      this.t += dt; if (S && S.musica > 0) { const B = this.battuta, fuori = (((S.musica - this.t) % B) + 1.5 * B) % B - B / 2; this.t = Math.max(0, this.t + fuori * (1 - Math.exp(-dt / .8))); }      // si rimette a tempo con la musica che si sente, piano piano
      this.a.muovi(dt, avanzo, S); this.e = verso(this.e, S && S.lato ? .25 : 1, .35, dt); const L = NUMERI[S && S.numero || 'palco'], q = this.t / this.battuta | 0, F = L[(q * 5 + (q / L.length | 0)) % L.length].split(' '); this.figura = F;
      [0, 1].forEach(i => { const m = FIGURE[F[i]]; [.24, .32, .4].forEach((T, j) => { this.br[i][j] = verso(this.br[i][j], m[j] * G, T, dt); }); });
      const x = this.testax || 0, v = dt > 0 ? (x - this.tx) / dt : 0; this.tx = x; this.vc += (-this.cap * 70 - this.vc * 6 - (v - (this.vp || 0)) * 2.4) * Math.min(dt, .04); this.vp = v; this.cap = clamp(this.cap + this.vc * Math.min(dt, .04), -3, 3);
    }
    disegna(s, luce, scala, vista) {
      if (vista !== 'fronte' && vista !== 'spalle') return this.a.disegna(s, luce, scala, vista);
      const C = corpo('ballo'); if (!C) return this.a.disegna(s, luce, scala, vista); const V = vista === 'fronte' ? 'F' : 'S', z = scala || 1, W = Math.ceil(88 * s * z), H = Math.ceil(90 * s * z); if (tela.width < W || tela.height < H) { tela.width = Math.max(W, tela.width); tela.height = Math.max(H, tela.height); }
      const b = this.t * 2 * PI / this.battuta, e = this.e, on = o => Math.sin(b - o + .22 * Math.sin(2 * (b - o))), hx = 2.5 * e * on(0), hy = 32.6 - (.35 + .35 * Math.cos(2 * b)) * e, pa = -.115 * e * on(.05), ca = .075 * e * on(.55), cx = .9 * e * on(.9), resp = Math.sin(this.t * 2.1) * .12;
      vertici.length = 0; const spina = h => { const u = clamp(h / 16.6, 0, 1.15), f = liscio(u); return [misto(hx, cx, f) - Math.sin(PI * Math.min(1, u)) * hx * .22, hy + h + resp * f, misto(pa, ca, f)]; };
      // gambe: il peso passa da un piede all'altro, il ginocchio libero si piega verso l'interno e il tallone si alza
      [0, 1].forEach(i => { const lato = i ? 1 : -1, peso = clamp(on(.1) * lato, -1, 1), libero = Math.max(0, -peso) * e, fx = lato * (2.5 + .35 * e), fy = 5.6 + libero * .9, ax = hx + lato * 3.3 * Math.cos(pa), ay = hy - 2.5 + lato * 3.3 * Math.sin(pa), n = V === 'F' ? 24.55 : 24.6, k = -lato * libero * 1.7 + lato * .15;
        pelle(C, 'gamba' + (i + 1) + V, t => { const q = t / n; if (q > 1) return [fx, fy - (t - n), 0]; const m = Math.max(0, q), B = Math.sin(PI * m); return [misto(ax, fx, q) + k * B, misto(ay, fy, q), clamp((fx - ax + k * PI * Math.cos(PI * m)) / n, -.5, .5)]; }, null, 30, 6); });
      pelle(C, 'busto' + V, t => { if (t <= 0) { const c = spina(-t); return [c[0], c[1], c[2]]; } const q = clamp(t / 11, 0, 1); return [hx * (1 - t / 30) , hy - t, pa * (1 - q * .75)]; }, (o, t) => t < 0 ? o * (1 + resp * .06 * Math.exp(-Math.pow((-t - 11) / 4, 2))) : o, 34, 10);
      const [tx, ty, ta] = spina(16.6), te = -ta * .6 + .10 * e * on(1.15) + Math.sin(this.t * .9) * .03, cap = this.cap; this.testax = tx + te * 8;
      const capo = () => pelle(C, 'testa' + V, t => [tx + Math.sin(-te) * -t, ty - Math.cos(te) * t, -te], (o, t) => o + cap * liscio((t + 9) / 13) * (V === 'S' ? 1 : liscio((Math.abs(o) - 2.4) / 2.2)), 24, 12);
      const braccio = i => { const lato = i ? 1 : -1, c = spina(15.2), sx = c[0] + lato * 4 * Math.cos(c[2]), sy = c[1] + lato * 4 * Math.sin(c[2]) + e * .35 * on(.7) * lato, on2 = [on(.8 + i), on(1.2 + i), on(1.6 + i)], A = this.br[i].map((a, j) => lato * (a + on2[j] * [4, 7, 12][j] * G * e)), om = V === 'F' ? 7.65 : 7.35; pelle(C, 'braccio' + (i + 1) + V, arto(sx, sy, A, [om, om], [2.1, 1.3]), null, 34, 5); };
      const dietro = i => this.br[i][1] > 200 * G; [0, 1].forEach(i => { if (dietro(i)) braccio(i); }); if (V === 'S') { [0, 1].forEach(i => { if (!dietro(i)) braccio(i); }); capo(); } else { capo(); [0, 1].forEach(i => { if (!dietro(i)) braccio(i); }); }
      const l0 = luce; gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertici), gl.DYNAMIC_DRAW);
      const E = s * z; gl.uniform4f(dove.v, 2 * E / W, 2 * E / H, 0, -1 + 2 * 3 * E / H); gl.uniform3fv(dove.a, l0.a); gl.uniform3fv(dove.b, l0.b); gl.uniform4f(dove.l, 62, l0.piedi, l0.forza, 0); gl.drawArrays(gl.TRIANGLES, 0, vertici.length / 4);
      return { tela, sx: 0, sy: tela.height - H, w: W, h: H, piedi: H - 3 * E, centro: W / 2 };
    }
  }
  setTimeout(() => { for (const n in window.OSSA || {}) corpo(n); }, 50);      // le figure si preparano mentre c'e' il menu
  window.Scheletro = { Attore, Ballo, corpo, STILI, pronto: n => !!corpo(n) };
})();
