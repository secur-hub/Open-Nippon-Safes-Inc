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
  /* ---------- volume: Donna che balla e' un corpo tondo, non una sagoma.
     Le parti sono dipinte di fronte e di spalle (ballo) e di profilo (donna). A ogni altezza il corpo e' un'ellisse: larga quanto il disegno di fronte, profonda quanto quello di profilo.
     Visto da davanti, da dietro e di lato si vede il dipinto com'e'; negli angoli in mezzo i dipinti si fondono sulla superficie secondo dove guarda la pelle */
  const VS3 = 'attribute vec2 p,uf,ub,us;attribute vec3 w;attribute vec3 n;uniform vec4 v;varying vec2 f,b,s;varying vec3 k,m;varying float h;void main(){gl_Position=vec4(p.x*v.x+v.z,p.y*v.y+v.w,0.,1.);f=uf;b=ub;s=us;k=w;m=n;h=p.y;}';
  const FS3 = 'precision mediump float;uniform sampler2D s0,s1;uniform vec3 a,c;uniform vec4 l;varying vec2 f,b,s;varying vec3 k,m;varying float h;void main(){vec3 j=max(k,0.);j/=max(.01,j.x+j.y+j.z);vec4 o=texture2D(s0,f,-.6)*j.x+texture2D(s0,b,-.6)*j.y+texture2D(s1,s,-.6)*j.z;o*=min(1./max(.34,max(j.x,max(j.y,j.z))),1./max(o.a,.01));float t=clamp(h/l.x,0.,1.);vec3 g=mix(c,a,smoothstep(0.,.55,t));g*=mix(l.y,1.,smoothstep(0.,.16,t));'
    + 'float q=clamp(m.x,0.,1.);g*=mix(1.,(.62+.42*q)*mix(.45,1.,smoothstep(.04,.24,q)),m.z);float r=pow(clamp(1.-abs(m.y-.38)*1.9,0.,1.),3.);gl_FragColor=vec4(min(o.rgb*g*l.z*(1.+r*.30*m.z),vec3(o.a)),o.a);}';
  let prog3 = null, dove3 = {}, buf3 = null, gl3 = null; const V3 = [], F3 = 14;
  function prepara3() {
    if (gl3 === gl) return !!prog3; gl3 = gl; prog3 = null; const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS3)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS3)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn('volume', gl.getProgramInfoLog(P)); return false; }
    for (const n of ['v', 'a', 'c', 'l', 's0', 's1']) dove3[n] = gl.getUniformLocation(P, n); for (const n of ['p', 'uf', 'ub', 'us', 'w', 'n']) dove3['_' + n] = gl.getAttribLocation(P, n); buf3 = gl.createBuffer(); prog3 = P; return true;
  }
  /* bordi della sagoma, riga per riga, in pixel della parte */
  const sagome = {}; function sagoma(n, C, parte) {
    const c = n + parte; if (sagome[c]) return sagome[c]; const [X, Y, W, H] = C.parti[parte]; if (!C.foto) { const t = document.createElement('canvas'); t.width = C.w; t.height = C.h; C.foto = t.getContext('2d', { willReadFrequently: true }); C.foto.drawImage(C.i, 0, 0); }
    const D = C.foto.getImageData(X, Y, W, H).data, R = []; for (let j = 0; j < H; j++) { let a = 0, b = W - 1; while (a < W && D[(j * W + a) * 4 + 3] < 110) a++; while (b >= 0 && D[(j * W + b) * 4 + 3] < 110) b--; R.push(a < b ? [a - .6, b + 1.6] : null); }
    for (let j = 1; j < H; j++) if (!R[j]) R[j] = R[j - 1]; for (let j = H - 2; j >= 0; j--) if (!R[j]) R[j] = R[j + 1]; return sagome[c] = R;
  }
  const bordo = (R, j, i) => { j = clamp(j, 0, R.length - 1.001); const a = j | 0; return misto(R[a][i], R[a + 1][i], j - a); };
  /* altezze che si corrispondono fra il disegno di fronte e quello di profilo (petto, vita, fianchi, ginocchio...), in unita' dal perno */
  const PARI = { busto: [[-17.6, -19.8], [-11.4, -15.2], [-6.8, -10.2], [-1, -4], [11.05, 9.3]], gamba: [[-2.7, -3], [9.3, 11.5], [16, 16.9], [24.7, 24.6], [30.3, 30.9]], testa: [[-12.8, -10.1], [-7.5, -5.3], [-3.9, -1.9], [5.85, 8.2]] };
  const pari = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, A] = L[i], [b, B] = L[i + 1]; return misto(A, B, (t - a) / (b - a)); };
  /* tubo: nF, nS = parti di fronte e di spalle, nL = di profilo; gira(t) = angolo proprio a quell'altezza; asse(t) = [x, y, inclinazione, z]; mondo = { phi, centro } */
  function tubo(C, D, nF, nS, nL, L, asse, largo, gira, mondo, righe, col, capo, gonfia) {
    const pF = C.parti[nF], pS = C.parti[nS], pL = D.parti[nL], sF = sagoma('b', C, nF), sL = sagoma('d', D, nL), sS = sagoma('b', C, nS), u = C.u, uL = D.u, G0 = [], cg = Math.cos(mondo.phi), sg = Math.sin(mondo.phi);
    for (let j = 0; j <= righe; j++) {
      const jf = j / righe * (pF[3] - 1), t = (jf - pF[5]) / u, tl = pari(L, t), jl = clamp(tl * uL + pL[5], 0, pL[3] - 1), js = clamp(t * (pS[3] - 1 - pS[5]) / ((pF[3] - 1 - pF[5]) / u) + pS[5], 0, pS[3] - 1), js2 = t < 0 ? clamp(t * u * pS[5] / pF[5] + pS[5], 0, pS[3] - 1) : js;
      const psi = gira ? gira(t) : 0, tot = mondo.phi + psi, c = Math.cos(tot), s = Math.sin(tot), cp = Math.cos(psi), sp = Math.sin(psi), g = gonfia ? gonfia(t) : 1;
      // di sbieco la larghezza e' una via di mezzo fra i due dipinti di fronte e di spalle, cosi' passare dall'uno all'altro non fa scatti
      const f0 = (bordo(sF, jf, 0) - pF[4]) / u, f1 = (bordo(sF, jf, 1) - pF[4]) / u, d0 = -(bordo(sS, js2, 1) - pS[4]) / u, d1 = -(bordo(sS, js2, 0) - pS[4]) / u, q = liscio((.6 - c) / 1.2), x0 = misto(f0, d0, q), x1 = misto(f1, d1, q), z0 = (bordo(sL, jl, 0) - pL[4]) / uL, z1 = (bordo(sL, jl, 1) - pL[4]) / uL;
      const A = Math.max(.05, (x1 - x0) / 2), B = Math.max(.05, (z1 - z0) / 2), xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, [ax, ay, a, az] = asse(t), co = Math.cos(a), se = Math.sin(a);
      const Pf = liscio((c - .84) / .14), Pb = liscio((-c - .84) / .14), Ps = liscio((Math.abs(s) - .86) / .12), Pq = 1 - Pf - Pb - Ps, vf = liscio((c - .52) / .12), vb = liscio((-c - .46) / .12), vs = 1 - vf - vb, riga = [], stringi = capo ? misto(1, .34, vs) : 1, dentroT = capo ? misto(.80, 1, Math.max(Pf, Pb, Ps)) : 1;      // la testa di sbieco pesca un po' piu' all'interno del dipinto: ai bordi fra le ciocche ci sono vuoti
      for (let i = 0; i <= col; i++) {
        const th = i / col * 2 * PI, st = Math.sin(th), ct = Math.cos(th), x = xc + A * st, z = zc + B * ct, xt = xc + A * st * dentroT, zt = zc + B * ct * (capo ? misto(dentroT, 1, clamp(ct, 0, 1)) : 1); let nx = st / A, nz = ct / B; const nn = Math.hypot(nx, nz); nx /= nn; nz /= nn;
        const o = (largo ? largo(x, t) : x) * g, zg = z * g, oS = o * stringi, ox = oS * cp + zg * sp, oz = -oS * sp + zg * cp + (az || 0), px = ax + ox * co, py = ay + ox * se, X = mondo.centro + (px - mondo.centro) * cg + oz * sg;
        let wf, wb, ws; if (capo) { const d = liscio((nz + .5) / .4), r = liscio((nz - .5) / .4); wf = vf * d + vb * r; wb = vf * (1 - d) + vb * (1 - r); ws = vs; }
        else { let a1 = liscio((nz - .42) / .4), b1 = liscio((-nz - .42) / .4), c1 = 1 - Math.max(a1, b1); wf = a1 * Pq + Pf; wb = b1 * Pq + Pb; ws = c1 * Pq + Ps; }
        riga.push([X, py, (pF[0] + clamp(xt * u + pF[4], 0, pF[2])) / C.w, (pF[1] + jf) / C.h, (pS[0] + clamp(-xt * u + pS[4], 0, pS[2])) / C.w, (pS[1] + js2) / C.h, (pL[0] + clamp(zt * uL + pL[4], 0, pL[2])) / D.w, (pL[1] + jl) / D.h, wf, wb, ws, nz * c - nx * s, nx * c + nz * s, .32 + .68 * (capo ? Math.min(1, 4 * vs * (1 - vs) + .25) : Pq)]);
      }
      G0.push(riga);
    }
    for (let j = 0; j < righe; j++) for (let i = 0; i < col; i++) { const a = G0[j][i], b = G0[j][i + 1], d = G0[j + 1][i], e = G0[j + 1][i + 1]; if ((a[11] + b[11] + d[11] + e[11]) < -.02) continue; V3.push(...a, ...b, ...d, ...b, ...e, ...d); }
  }
  /* un braccio: tubo sottile che segue la mano nello spazio; di scorcio si accorcia ma resta tondo */
  function manica(C, nome, dietro, asse, prof, mondo) {
    const [X, Y, W, H, px, py] = C.parti[nome], u = C.u, r = 34, P = [], cg = Math.cos(mondo.phi), sg = Math.sin(mondo.phi), punto = t => { const [x, y] = asse(t); return [mondo.centro + (x - mondo.centro) * cg + prof(t) * sg, y]; }; let ang = null;
    for (let j = 0; j <= r; j++) { const v = j / r, t = (v * H - py) / u, [x, y] = punto(t), A = punto(t - .5), B = punto(t + .5), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); let a = Math.atan2(dx, -dy); if (ang !== null) { while (a - ang > PI) a -= 2 * PI; while (a - ang < -PI) a += 2 * PI; a = misto(ang, a, clamp(l * 1.6 - .15, .04, 1)); } ang = a; const co = Math.cos(a), se = Math.sin(a), riga = [];
      for (let i = 0; i <= 6; i++) { const f = i / 6, o = (f * W - px) / u, n = f * 2 - 1, U = (X + f * W) / C.w, Q = (Y + v * H) / C.h; riga.push([x + o * co, y + o * se, U, Q, U, Q, 0, 0, dietro ? 0 : 1, dietro ? 1 : 0, 0, Math.sqrt(Math.max(.1, 1 - n * n)), n, .3]); } P.push(riga); }
    for (let j = 0; j < r; j++) for (let i = 0; i < 6; i++) V3.push(...P[j][i], ...P[j][i + 1], ...P[j + 1][i], ...P[j][i + 1], ...P[j + 1][i + 1], ...P[j + 1][i]);
  }

  /* il numero di Donna: corpo con volume (vedi sopra), che balla a tempo e puo' girarsi davvero; di profilo cammina con lo scheletro di sempre.
     La coreografia e' scritta a frasi di otto tempi (quattro tempi = una battuta della musica). Ogni tempo dice dove va il corpo; ci arriva una catena di molle: prima le anche, poi il petto, la testa,
     le braccia dalla spalla al polso e per ultimi i capelli. Cosi' ogni gesto parte dal peso e finisce in scioltezza, e il colpo cade sul tempo.
     Angoli delle braccia: 0 = in basso, positivi = verso l'esterno, oltre 180 = sopra la testa e verso il centro */
  const FIGURE = { giu: [15, 24, 10], fianco: [46, -36, -24], alto: [156, 190, 166], incrocio: [166, 206, 188], cielo: [140, 146, 128], capelli: [128, 216, 222], platea: [70, 100, 70], onda: [106, 62, 116], alza: [62, 128, 98], arco: [112, 162, 134], basso: [42, 38, 66], petto: [32, -86, -100], bocca: [60, -132, -138] };
  /* un tempo: [anca (-1 sinistra, 1 destra), quanto scende, braccio sinistro, braccio destro, viso (-1..1), piede sinistro, piede destro] */
  const FRASI = {
    ancheggio: [[1, .1, 'fianco', 'platea', .7], [-.9, .1, 'fianco', 'platea', .5], [1, .1, 'fianco', 'cielo', .7], [1.2, .3, 'fianco', 'cielo', .9], [-1, .1, 'platea', 'fianco', -.7], [.9, .1, 'platea', 'fianco', -.5], [-1, .1, 'cielo', 'fianco', -.7], [-1.2, .3, 'cielo', 'fianco', -.9]],
    onde: [[1, .1, 'basso', 'onda', .5], [.4, .35, 'alza', 'platea', .1], [-1, .1, 'onda', 'basso', -.5], [-.4, .35, 'platea', 'alza', -.1], [.9, .1, 'arco', 'platea', .5], [.3, .3, 'alto', 'onda', .1], [-.9, .1, 'platea', 'arco', -.5], [-.3, .3, 'onda', 'alto', -.1]],
    passi: [[.6, .2, 'basso', 'cielo', .6, -2.2, 5.2], [1, 0, 'fianco', 'alto', .7, 1.4, 5.2], [-.6, .2, 'cielo', 'basso', -.6, -5.2, 2.2], [-1, 0, 'alto', 'fianco', -.7, -5.2, -1.4], [.6, .2, 'petto', 'alza', .5, -2.2, 5.2], [1, 0, 'arco', 'fianco', .7, 1.4, 5.2], [-.6, .2, 'alza', 'petto', -.5, -5.2, 2.2], [-1, 0, 'fianco', 'arco', -.7, -5.2, -1.4]],
    discesa: [[.8, .25, 'basso', 'alza', .5], [1, .55, 'fianco', 'arco', .7], [1.1, .85, 'fianco', 'alto', .8], [1, .9, 'capelli', 'alto', .4], [-.9, .6, 'capelli', 'capelli', -.5], [-1.1, .3, 'capelli', 'capelli', -.8], [.4, 0, 'arco', 'arco', .2], [1.2, .15, 'fianco', 'cielo', .9]],
    giro: [[-.7, .3, 'platea', 'petto', -.6, -3.4, 3], [-.9, .55, 'platea', 'petto', -.8, -3.4, 3], [0, 0, 'alto', 'alto', 0, -1.3, 1.3, 'gira'], [0, -.05, 'incrocio', 'incrocio', 0, -1.3, 1.3], [.4, .1, 'arco', 'arco', .2, -1.6, 1.8], [1.2, .4, 'fianco', 'cielo', .9, -4.2, 2.6], [1.1, .35, 'fianco', 'cielo', .9, -4.2, 2.6], [.7, .2, 'fianco', 'platea', .4, -3.2, 2.6]],
    bacio: [[.8, .1, 'fianco', 'petto', .3], [.9, .15, 'fianco', 'bocca', .1], [1, .2, 'fianco', 'bocca', 0], [.5, .05, 'fianco', 'platea', .6], [-.6, .1, 'fianco', 'platea', .3], [-.9, .1, 'arco', 'platea', -.4], [.7, .15, 'petto', 'alza', .1], [1.1, .3, 'platea', 'fianco', -.6]]
  };
  const NUMERI = { palco: ['ancheggio', 'onde', 'giro', 'passi', 'discesa', 'bacio'], finale: ['onde', 'ancheggio', 'discesa'] }, RIPOSO = [.45, 0, 'fianco', 'giu', .2];
  class Ballo {
    constructor() {
      this.n = 'ballo'; this.a = new Attore('donna'); this.t = 0; this.battuta = 1.92; this.e = 0; this.phi = 0; this.vphi = 0; this.giro = null; this.dietro = false; this.tempo = -1; this.molle = {}; this.parla = 0; this.colpo = 0;
    }
    /* molla: insegue la meta superandola appena. w = prontezza, z = smorzamento */
    m(n, meta, w, z, dt) { const q = this.molle[n] || (this.molle[n] = [meta, 0]), N = Math.max(1, Math.ceil(dt * 120)), h = dt / N; for (let i = 0; i < N; i++) { q[1] += ((meta - q[0]) * w * w - 2 * z * w * q[1]) * h; q[0] += q[1] * h; } return q[0]; }
    v(n) { return this.molle[n] ? this.molle[n][0] : 0; }
    volta(meta, dura) { this.giro = { da: this.phi, a: meta, t: 0, dura }; }
    piroetta() { if (!this.giro && this.e > .5) this.volta(this.phi + 2 * PI, this.battuta * .66); }
    /* dove si vede il piede i (0, 1), girando insieme al corpo */
    orma(i) { const a = this.v('pl'), b = this.v('pr'), c = (a + b) / 2; return c + ((i ? b : a) - c) * Math.cos(this.phi); }
    /* arriva camminando di profilo: il corpo si apre verso la sala da quella parte */
    apri(lato) { this.phi = this.dietro ? PI - lato * PI * .5 : lato * PI * .5; this.volta(this.dietro ? PI : 0, .42); }
    muovi(dt, avanzo, S) {
      S = S || {}; dt = Math.min(dt, .1); this.t += dt; if (S.musica > 0) { const B = this.battuta, fuori = (((S.musica - this.t) % B) + 1.5 * B) % B - B / 2; this.t = Math.max(0, this.t + fuori * (1 - Math.exp(-dt / .8))); }      // si rimette a tempo con la musica che si sente, piano piano
      this.a.muovi(dt, avanzo, S); this.e = verso(this.e, S.ferma ? .12 : S.lato ? .5 : 1, .3, dt); const T = this.battuta / 4, c = Math.floor((this.t + .15) / T), L = NUMERI[S.numero || 'palco'], fr = FRASI[L[Math.floor(c / 8) % L.length]], P = S.ferma ? RIPOSO : fr[c % 8], e = this.e;
      if (c !== this.tempo) { this.tempo = c; this.colpo = 1; if (P[7] && !S.lato && !S.numero) this.piroetta(); if (P[7] && S.numero === 'palco' && !S.lato) this.piroetta(); } this.colpo *= Math.exp(-dt / .16);
      if (!!S.dietro !== this.dietro) { this.dietro = !!S.dietro; this.volta(Math.round((this.phi + (this.dietro ? PI : -PI)) / PI) * PI, this.battuta * .33); }
      const p0 = this.phi; if (this.giro) { const g = this.giro; g.t += dt; const u = clamp(g.t / g.dura, 0, 1); this.phi = misto(g.da, g.a, u * u * (3 - 2 * u) * .75 + u * .25); if (u >= 1) { this.phi = this.dietro ? PI : 0; this.giro = null; } } this.vphi = this.giro && dt > 0 ? (this.phi - p0) / dt : verso(this.vphi, 0, .12, dt);
      const s = Math.cos(this.phi) < 0 ? -1 : 1, pl = P[5] === undefined ? -2.7 : P[5], pr = P[6] === undefined ? 2.7 : P[6], h = P[0], t = this.t * 2 * PI / T;
      this.m('pl', pl, 15, .85, dt); this.m('pr', pr, 15, .85, dt); const mezzo = (this.v('pl') + this.v('pr')) / 2;
      this.m('x', mezzo + h * 3.3 * e, 11.5, .62, dt); this.m('giu', (P[1] * 4.4 + .32 + .32 * Math.cos(t)) * e, 12, .7, dt); this.m('bacino', -h * .19 * e, 12, .6, dt);
      this.m('petto', mezzo * .85 - h * 1.25 * e, 8.5, .62, dt); this.m('spalle', h * .13 * e, 9, .58, dt); this.m('capo', (-h * .13 + (P[4] || 0) * .05) * e, 7, .5, dt); this.m('viso', (P[4] || 0) * (.35 + .65 * e), 8, .7, dt);
      [P[2], P[3]].forEach((n, i) => { const F = FIGURE[n], o = this.t * PI / T; [9.5, 7.6, 6].forEach((w, j) => this.m('b' + i + j, F[j] + Math.sin(o - j * .7 + i * 2) * [2.5, 5, 10][j] * e, w, [.72, .62, .5][j], dt)); });
      this.m('torci', h * 15 * G * e, 8.5, .6, dt); this.m('torcipetto', -h * 13 * G * e, 7, .55, dt);
      const kv = this.molle.petto[1] + this.molle.capo[1] * 14; this.m('ciocche', clamp(-kv * .085, -2.6, 2.6), 7.5, .3, dt); this.m('punte', clamp(this.v('ciocche') * 1.35 - kv * .03, -3.6, 3.6), 5.6, .32, dt); this.m('ruota', Math.min(1, Math.abs(this.vphi) / 7), 9, .45, dt); this.specchio = s;
    }
    disegna(s, luce, scala, vista) {
      if (vista !== 'fronte' && vista !== 'spalle') return this.a.disegna(s, luce, scala, vista);
      const C = corpo('ballo'), D = corpo('donna'); if (!C || !D || !prepara3()) return this.a.disegna(s, luce, scala, vista); const z = scala || 1, W = Math.ceil(88 * s * z), H = Math.ceil(90 * s * z); if (tela.width < W || tela.height < H) { tela.width = Math.max(W, tela.width); tela.height = Math.max(H, tela.height); }
      const v = n => this.v(n), hx = v('x'), hy = 32.75 - Math.max(-.3, v('giu')), pa = v('bacino'), ca = v('spalle'), cx = v('petto'), resp = Math.sin(this.t * 2.1) * .12, ruota = v('ruota'), mondo = { phi: this.phi, centro: (v('pl') + v('pr')) / 2 }, cosp = Math.cos(this.phi), sinp = Math.sin(this.phi), ty0 = v('torci'), ty1 = v('torcipetto'); V3.length = 0;
      const spina = h => { const u = clamp(h / 16.6, 0, 1.15), f = liscio(u); return [misto(hx, cx, f) + (hx - cx) * .16 * Math.sin(PI * Math.min(1, u)), hy + h + resp * f, misto(pa, ca, f)]; };
      // gambe: il ginocchio si piega quanto serve perche' il piede resti dov'e'; chi e' scarico alza il tallone; le ginocchia vanno insieme, dalla parte dell'anca
      const n = 24.55, gambe = [0, 1].map(i => { const lato = i ? 1 : -1, fx = v(i ? 'pr' : 'pl'), corre = Math.min(1, Math.abs(this.molle[i ? 'pr' : 'pl'][1]) / 26), libero = clamp((hx - (v('pl') + v('pr')) / 2) * -lato / 2.7, 0, 1.2) * this.e, fy = 5.6 + libero * .95 + corre * 1.1, ax = hx + lato * 3.3 * Math.cos(pa), ay = hy - 2.5 + lato * 3.3 * Math.sin(pa), d = Math.hypot(fx - ax, fy - ay), piega = Math.sqrt(Math.max(0, n * n - d * d)) / 2;
        const L = clamp((hx - (v('pl') + v('pr')) / 2) / 2.4, -1, 1), k = piega * (lato * .16 * (1 - Math.abs(L)) + .52 * L); return { fx, fy, ax, ay, x: q => misto(ax, fx, q) + k * Math.pow(Math.sin(PI * clamp(q, 0, 1)), 1.15), y: q => misto(ay, fy, q) }; });
      const gamba = i => { const g = gambe[i], pg = Math.sqrt(Math.max(0, n * n - Math.pow(Math.hypot(g.fx - g.ax, g.fy - g.ay), 2))) / 2; tubo(C, D, 'gamba' + (i + 1) + 'F', 'gamba' + (2 - i) + 'S', i ? 'gamba' : 'gamba2', PARI.gamba, t => { const q = t / n; if (q > 1) return [g.fx, g.fy - (t - n), 0, 0]; const a = clamp((g.x(q + .03) - g.x(q - .03)) / .06 / n, -.6, .6); return [g.x(q), g.y(q), a * (1 - liscio((q - .88) / .12)), pg * .45 * Math.sin(PI * clamp(q, 0, 1))]; }, (o, t) => o * misto(.62, 1, liscio((t - 5.5) / 5)) - (i ? 1 : -1) * .9 * (1 - liscio((t - 4) / 6)), t => ty0 * .5 * (1 - liscio((t - 8) / 14)), mondo, 34, 16, false, t => misto(.86, 1, liscio((t - 6) / 5))); };      // sotto la gonna la coscia si stringe: non deve spuntare
      // la gonna segue le cosce
      const coscia = (i, t) => gambe[i].x(t / n) - (gambe[i].ax - hx) - hx;
      const busto = () => tubo(C, D, 'bustoF', 'bustoS', 'busto', PARI.busto, t => { if (t <= 0) return spina(-t); const q = clamp(t / 11, 0, 1); return [hx, hy - t, pa * (1 - q * .8), 0]; }, (o, t) => { if (t < 0) return o; const q = clamp(t / 12, 0, 1), a = coscia(0, Math.max(0, t - 2.5)), b = coscia(1, Math.max(0, t - 2.5)), u = liscio((o + 4.5) / 9); return o + misto(a, b, u) * liscio(q * 1.15); }, t => misto(ty0, ty1, liscio((-t - 1) / 11)) * (1 - .5 * liscio(t / 11)), mondo, 40, 32, false, t => t < 0 ? 1 + resp * .06 * Math.exp(-Math.pow((-t - 11) / 4, 2)) : 1 + ruota * .14 * clamp(t / 12, 0, 1));
      const [tx, ty, ta] = spina(16.6), te = -ta * .55 + v('capo'), cio = v('ciocche'), pun = v('punte'), viso = v('viso') * 20 * G, gg = this.giro && Math.abs(this.giro.a - this.giro.da) > 6 ? this.phi - this.giro.da : 0, scatto = gg ? 2 * PI * liscio((gg - 1.05) / (2 * PI - 2.1)) - gg : 0;      // nella piroetta lo sguardo resta sul pubblico, poi la testa gira di scatto e arriva prima del corpo
      const capo = () => tubo(C, D, 'testaF', 'testaS', 'testa', PARI.testa, t => [tx + Math.sin(-te) * -t, ty - Math.cos(te) * t, -te, -.13], (o, t) => { const giu = liscio((t + 11) / 9), fondo = liscio((t + 4) / 9), fuori = Math.cos(this.phi + scatto) < 0 ? 1 : liscio((Math.abs(o) - 2.6) / 2.2); return o + (cio * giu + pun * fondo) * .55 * fuori; }, t => ty1 * .4 + viso + scatto, mondo, 30, 32, true, t => 1 + ruota * .22 * liscio((t + 3) / 8));
      const dentro = i => clamp((-v('b' + i + 1) - 50) / 40, 0, 1), dietro = i => v('b' + i + 1) > 196;
      const braccio = i => { const lato = i ? 1 : -1, c = spina(15.2), sx = c[0] + lato * 4 * Math.cos(c[2]) * Math.cos(ty1), sy = c[1] + lato * 4 * Math.sin(c[2]) + clamp((v('b' + i + 0) - 90) / 70, 0, 1) * .55, A = [0, 1, 2].map(j => lato * v('b' + i + j) * G), om = 7.5, S1 = cosp < 0, dn = dentro(i), dt = dietro(i) ? -2.2 : 0, z0 = -1.1 - lato * 4 * Math.sin(ty1); manica(C, 'braccio' + (S1 ? 2 - i : i + 1) + (S1 ? 'S' : 'F'), S1, arto(sx, sy, A, [om, om], [2.1, 1.3]), t => z0 + (dn * 5 + dt + .8) * liscio(t / 11), mondo); };
      // chi sta dietro si disegna prima
      const fondoB = i => { const lato = i ? 1 : -1; return -lato * 4 * sinp + dentro(i) * 5 * cosp; }, fuoriCapo = i => Math.abs(cosp) > .5 ? (cosp > 0) !== dietro(i) : fondoB(i) > 0; const G2 = -3.3 * sinp;      // la gamba destra e' piu' lontana quando si gira da quella parte
      [0, 1].forEach(i => { if (fondoB(i) < -1.6) braccio(i); }); if (G2 < 0) { gamba(1); gamba(0); } else { gamba(0); gamba(1); } [0, 1].forEach(i => { if (fondoB(i) >= -1.6 && dietro(i) && cosp > .5) braccio(i); }); busto(); [0, 1].forEach(i => { if (fondoB(i) >= -1.6 && !fuoriCapo(i) && !(dietro(i) && cosp > .5)) braccio(i); }); capo(); [0, 1].forEach(i => { if (fondoB(i) >= -1.6 && fuoriCapo(i)) braccio(i); });
      const l0 = luce, E = s * z, d3 = dove3, B = F3 * 4; gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog3); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, D.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.uniform1i(d3.s0, 0); gl.uniform1i(d3.s1, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf3); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V3), gl.DYNAMIC_DRAW); const att = [['_p', 2, 0], ['_uf', 2, 2], ['_ub', 2, 4], ['_us', 2, 6], ['_w', 3, 8], ['_n', 3, 11]]; for (const [n, q, o] of att) { gl.enableVertexAttribArray(d3[n]); gl.vertexAttribPointer(d3[n], q, gl.FLOAT, false, B, o * 4); }
      gl.uniform4f(d3.v, 2 * E / W, 2 * E / H, 0, -1 + 2 * 3 * E / H); gl.uniform3fv(d3.a, l0.a); gl.uniform3fv(d3.c, l0.b); gl.uniform4f(d3.l, 62, l0.piedi, l0.forza, 0); gl.drawArrays(gl.TRIANGLES, 0, V3.length / F3);
      // si rimette tutto come lo vogliono gli altri personaggi
      for (const [n] of att) gl.disableVertexAttribArray(d3[n]); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(dove.p); gl.enableVertexAttribArray(dove.u); gl.vertexAttribPointer(dove.p, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(dove.u, 2, gl.FLOAT, false, 16, 8);
      return { tela, sx: 0, sy: tela.height - H, w: W, h: H, piedi: H - 3 * E, centro: W / 2 };
    }
  }
  const scalda = () => { for (const n in window.OSSA || {}) corpo(n); }; setTimeout(scalda, 50); if (typeof addEventListener === 'function') addEventListener('ossa', () => setTimeout(scalda, 50));      // le figure si preparano mentre c'e' il menu
  window.Scheletro = { Attore, Ballo, corpo, STILI, pronto: n => !!corpo(n) };
})();
