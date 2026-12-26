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
  /* ---------- il numero di Donna. Nessun dipinto viene piegato o stirato: testa, busto, gonna, omero, avambraccio e gambe sono pezzi rigidi che ruotano sulle articolazioni, come i pupazzi dell'animazione a ritagli.
     Le gambe tengono il piede fermo a terra e scorrono sotto la gonna quando lei scende. Nella giravolta si passa dai dipinti di fronte, di tre quarti e di spalle.
     La coreografia e' scritta a frasi di otto tempi (quattro tempi = una battuta della musica): ogni tempo dice dove va il corpo, e ci arriva una catena di molle: anche, petto, testa, omero, avambraccio.
     Angoli delle braccia [omero, avambraccio]: 0 = in basso, positivi = verso l'esterno, 180 = in alto, oltre = verso il centro */
  const FIGURE = { giu: [13, 5], fianco: [50, -36], alto: [150, 193], cielo: [140, 170], capelli: [124, 212], platea: [64, 94], onda: [102, 66], alza: [64, 118], arco: [116, 158], basso: [36, 58] };
  /* un tempo: [anca (-1 sinistra, 1 destra), quanto scende, braccio sinistro, braccio destro, viso (-1..1), piede sinistro, piede destro, 'gira'] */
  const FRASI = {
    ancheggio: [[1, .1, 'fianco', 'platea', .7], [-.9, .1, 'fianco', 'platea', .5], [1, .1, 'fianco', 'cielo', .7], [1.1, .3, 'fianco', 'cielo', .9], [-1, .1, 'platea', 'fianco', -.7], [.9, .1, 'platea', 'fianco', -.5], [-1, .1, 'cielo', 'fianco', -.7], [-1.1, .3, 'cielo', 'fianco', -.9]],
    onde: [[1, .1, 'basso', 'onda', .5], [.4, .35, 'alza', 'platea', .1], [-1, .1, 'onda', 'basso', -.5], [-.4, .35, 'platea', 'alza', -.1], [.9, .1, 'arco', 'platea', .5], [.3, .3, 'alto', 'onda', .1], [-.9, .1, 'platea', 'arco', -.5], [-.3, .3, 'onda', 'alto', -.1]],
    passi: [[.6, .2, 'basso', 'cielo', .6, -2, 4.4], [1, 0, 'fianco', 'alto', .7, -.2, 5.2], [-.6, .2, 'cielo', 'basso', -.6, -4.4, 2], [-1, 0, 'alto', 'fianco', -.7, -5.2, .2], [.6, .2, 'platea', 'alza', .5, -2, 4.4], [1, 0, 'arco', 'fianco', .7, -.2, 5.2], [-.6, .2, 'alza', 'platea', -.5, -4.4, 2], [-1, 0, 'fianco', 'arco', -.7, -5.2, .2]],
    discesa: [[.8, .25, 'basso', 'alza', .5], [-.8, .5, 'fianco', 'arco', .7], [1, .75, 'fianco', 'alto', .8], [-.9, .9, 'capelli', 'alto', .4], [.9, .6, 'capelli', 'capelli', -.5], [-1, .3, 'capelli', 'capelli', -.8], [.4, 0, 'arco', 'arco', .2], [1.1, .15, 'fianco', 'cielo', .9]],
    giro: [[-.7, .3, 'platea', 'basso', -.6], [-.4, .5, 'basso', 'giu', -.8], [0, 0, 'giu', 'giu', 0, , , 'gira'], [0, 0, 'platea', 'platea', 0], [.4, .1, 'alto', 'alto', .2], [1.1, .3, 'fianco', 'cielo', .9], [1, .2, 'fianco', 'cielo', .9], [-.7, .2, 'fianco', 'platea', .4]],
    saluto: [[.8, .1, 'fianco', 'alza', .3], [-.8, .15, 'fianco', 'arco', .1], [1, .2, 'fianco', 'cielo', .4], [-.6, .05, 'fianco', 'platea', .6], [.8, .1, 'platea', 'platea', .3], [-.9, .1, 'arco', 'arco', -.4], [.7, .15, 'alto', 'alto', .1], [1, .3, 'platea', 'fianco', -.6]]
  };
  const NUMERI = { palco: ['ancheggio', 'onde', 'giro', 'passi', 'discesa', 'saluto'], finale: ['onde', 'ancheggio', 'discesa'] }, RIPOSO = [.45, 0, 'fianco', 'giu', .2];
  const ANCA = 32.75, VITA = 7.6, SUOLA = 30.3;           // altezza dell'anca, dall'anca alla vita, dall'attaccatura della gamba alla suola
  class Ballo {
    constructor() {
      this.n = 'ballo'; this.a = new Attore('donna'); this.t = 0; this.battuta = 1.92; this.e = 0; this.phi = 0; this.giro = null; this.dietro = false; this.tempo = -1; this.molle = {}; this.parla = 0; this.colpo = 0;
    }
    /* molla: insegue la meta superandola appena. w = prontezza, z = smorzamento */
    m(n, meta, w, z, dt) { const q = this.molle[n] || (this.molle[n] = [meta, 0]), N = Math.max(1, Math.ceil(dt * 120)), h = dt / N; for (let i = 0; i < N; i++) { q[1] += ((meta - q[0]) * w * w - 2 * z * w * q[1]) * h; q[0] += q[1] * h; } return q[0]; }
    v(n) { return this.molle[n] ? this.molle[n][0] : 0; }
    volta(meta, dura) { this.giro = { da: this.phi, a: meta, t: 0, dura }; }
    piroetta() { if (!this.giro && this.e > .5) this.volta(this.phi + 2 * PI, this.battuta * .42); }
    /* dove si vede il piede i (0, 1), girando insieme al corpo */
    orma(i) { const a = this.v('pl'), b = this.v('pr'), c = (a + b) / 2; return c + ((i ? b : a) - c) * Math.cos(this.phi); }
    /* arriva camminando di profilo: il corpo si apre verso la sala da quella parte */
    apri(lato) { this.phi = this.dietro ? PI - lato * PI * .5 : lato * PI * .5; this.volta(this.dietro ? PI : 0, .3); }
    muovi(dt, avanzo, S) {
      S = S || {}; dt = Math.min(dt, .1); this.t += dt; if (S.musica > 0) { const B = this.battuta, fuori = (((S.musica - this.t) % B) + 1.5 * B) % B - B / 2; this.t = Math.max(0, this.t + fuori * (1 - Math.exp(-dt / .8))); }      // si rimette a tempo con la musica che si sente, piano piano
      this.a.ozio = 0; this.a.muovi(dt, avanzo, S); this.e = verso(this.e, S.ferma ? .12 : S.lato ? .5 : 1, .3, dt); const T = this.battuta / 4, c = Math.floor((this.t + .15) / T), L = NUMERI[S.numero || 'palco'], P = S.ferma ? RIPOSO : FRASI[L[Math.floor(c / 8) % L.length]][c % 8], e = this.e;
      if (c !== this.tempo) { this.tempo = c; this.colpo = 1; if (P[7] && !S.lato) this.piroetta(); } this.colpo *= Math.exp(-dt / .16);
      if (!!S.dietro !== this.dietro) { this.dietro = !!S.dietro; this.volta(Math.round((this.phi + (this.dietro ? PI : -PI)) / PI) * PI, this.battuta * .25); }
      if (this.giro) { const g = this.giro; g.t += dt; const u = clamp(g.t / g.dura, 0, 1); this.phi = misto(g.da, g.a, liscio(u) * .5 + u * .5); if (u >= 1) { this.phi = this.dietro ? PI : 0; this.giro = null; } }
      const h = P[0], t = this.t * 2 * PI / T; this.m('pl', P[5] === undefined ? -2.7 : P[5], 15, .9, dt); this.m('pr', P[6] === undefined ? 2.7 : P[6], 15, .9, dt); const mezzo = (this.v('pl') + this.v('pr')) / 2;
      this.m('x', mezzo + h * 2.5 * e, 11.5, .68, dt); this.m('giu', (P[1] * 3.2 + .3 + .3 * Math.cos(t)) * e, 12, .75, dt); this.m('spalle', h * .085 * e, 9, .62, dt); this.m('capo', (-h * .05 + (P[4] || 0) * -.05) * e, 7, .55, dt);
      const via = S.lato || this.giro;      // di profilo e nella giravolta le braccia scendono: cosi' combaciano con quei dipinti
      [P[2], P[3]].forEach((n, i) => FIGURE[via ? 'giu' : n].forEach((a, j) => this.m('b' + i + j, a + Math.sin(this.t * PI / T - j * .7 + i * 2) * [2, 4][j] * e, via ? 17 : [9.5, 8][j], via ? 1 : [.76, .66][j], dt)));
    }
    /* quale dipinto si vede: di fronte, di tre quarti verso destra (D) o verso sinistra (S), di spalle */
    posa() { const a = ((this.phi / PI * 180) % 360 + 360) % 360; return a < 32 || a >= 328 ? 'F' : a < 118 ? 'D' : a < 242 ? 'B' : 'S'; }
    disegna(s, luce, scala, vista) {
      const C = vista === 'fronte' || vista === 'spalle' ? corpo('ballo') : null; if (!C || !C.parti.sopraF) return this.a.disegna(s, luce, scala, vista);
      const z = scala || 1, W = Math.ceil(88 * s * z), H = Math.ceil(90 * s * z); if (tela.width < W || tela.height < H) { tela.width = Math.max(W, tela.width); tela.height = Math.max(H, tela.height); }
      const v = n => this.v(n), posa = this.posa(), hx = v('x'), mezzo = (v('pl') + v('pr')) / 2, hy = ANCA - Math.max(-.2, v('giu')), as = -Math.atan((hx - mezzo) / ANCA), au = v('spalle'); vertici.length = 0;
      const su = (x, y, a, dx, dy) => [x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)], rigido = (nome, x, y, a, largo) => pelle(C, nome, t => [x + t * Math.sin(a), y - t * Math.cos(a), a], largo, largo ? 22 : 1, 1);
      if (posa === 'D' || posa === 'S') rigido(posa === 'D' ? 'trequartiD' : 'trequartiS', mezzo, 0, as * .5);
      else {
        const K = posa === 'B' ? 'S' : 'F', d = K === 'S', [vx, vy] = su(hx, hy, as, 0, VITA), libero = clamp((hx - mezzo) / 2.5, -1, 1) * this.e;
        [0, 1].forEach(i => { const lato = i ? 1 : -1, fx = v(i ? 'pr' : 'pl'), corre = Math.min(1, Math.abs(this.molle[i ? 'pr' : 'pl'] ? this.molle[i ? 'pr' : 'pl'][1] : 0) / 26), fy = Math.max(0, -libero * lato) * .7 + corre * 1.1, [ax, ay] = su(hx, hy, as, lato * 2.9, -2.4), a = Math.atan2(fx - ax, ay - fy);
          rigido('gamba' + (d ? 2 - i : i + 1) + K, fx - SUOLA * Math.sin(a), fy + SUOLA * Math.cos(a), a, (o, t) => o * misto(.6, 1, liscio((t - 3) / 4))); });
        // le braccia stanno dietro le spalle dipinte sul busto: l'attaccatura non si vede mai
        [0, 1].forEach(i => { const lato = i ? 1 : -1, q = d ? 2 - i : i + 1, M = C.misure, a = au + lato * v('b' + i + 0) * G, b = au + lato * v('b' + i + 1) * G, [sx, sy] = su(vx, vy, au, lato * 4.15, 15.35 - VITA), g = M.gomiti[q + K]; rigido('omero' + q + K, sx, sy, a); rigido('avam' + q + K, sx + M.omero * Math.sin(a) + g * Math.cos(a), sy - M.omero * Math.cos(a) + g * Math.sin(a), b); });
        rigido('gonna' + K, vx, vy, as); rigido('sopra' + K, vx, vy, au); const [tx, ty] = su(vx, vy, au, 0, 16.6 - VITA); rigido('testa' + (d ? 'S' : 'F'), tx, ty, au * .5 + v('capo'));
      }
      const E = s * z; gl.viewport(0, 0, W, H); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, C.tex); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertici), gl.DYNAMIC_DRAW);
      gl.uniform4f(dove.v, 2 * E / W, 2 * E / H, 0, -1 + 2 * 3 * E / H); gl.uniform3fv(dove.a, luce.a); gl.uniform3fv(dove.b, luce.b); gl.uniform4f(dove.l, 62, luce.piedi, luce.forza, 0); gl.drawArrays(gl.TRIANGLES, 0, vertici.length / 4);
      return { tela, sx: 0, sy: tela.height - H, w: W, h: H, piedi: H - 3 * E, centro: W / 2 };
    }
  }
  const scalda = () => { for (const n in window.OSSA || {}) corpo(n); }; setTimeout(scalda, 50); if (typeof addEventListener === 'function') addEventListener('ossa', () => setTimeout(scalda, 50));      // le figure si preparano mentre c'e' il menu
  window.Scheletro = { Attore, Ballo, corpo, STILI, pronto: n => !!corpo(n) };
})();
