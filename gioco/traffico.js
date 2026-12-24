/* L'incrocio di Subo: auto e furgoni che arrivano di continuo, si fermano al rosso e ripartono; quando e' rosso per tutti attraversano le persone, anche in diagonale.
   La strada e' misurata sul disegno: orizzonte a 93,4, occhio alto 1, fuoco 310. u = verso il fondo a destra, v = verso il fondo a sinistra (1 metro = 0,256).
   I mezzi sono volumi veri: l'incrocio delle sagome di fianco, dall'alto, di fronte e da dietro (hd/mezzi.js), disegnati dal punto di vista della scena. Si guida a sinistra. */
(function () {
  'use strict';
  const M = .256, A0 = 2.7, A1 = 5.45, R2 = Math.SQRT2, caso = (a, b) => a + Math.random() * (b - a);
  const terra = (x, y) => { const z = 310 / Math.max(.5, y - 93.4), X = (x - 160) * z / 310; return [(X + z) / R2, (z - X) / R2]; };
  const strada = (u, v) => (u > A0 && u < A1) || (v > A0 && v < A1);
  /* corsie: strada (0 = u, 1 = v), verso, posizione di traverso, partenza, riga dello stop, fine, dove comincia e finisce l'incrocio nel verso di marcia */
  const CORSIE = [{ s: 0, d: 1, t: 4.76, da: -5, stop: 1.34, a: 16.5 }, { s: 0, d: -1, t: 3.39, da: 18, stop: 8.02, a: -1.6 }, { s: 1, d: -1, t: 4.76, da: 19, stop: 8.76, a: -1.6 }, { s: 1, d: 1, t: 3.39, da: -5, stop: 1.5, a: 14 }];
  /* [tavola, quanto spesso, colori possibili (null = quello dipinto), velocita'] */
  const TIPI = [['taxi', 3, [null], 1.08], ['berlina', 4, [null, [.50, .13, .15], [.80, .80, .77], [.15, .17, .21], [.70, .58, .34], [.23, .36, .25]], 1], ['utilitaria', 3, [null], 1], ['furgoncino', 3, [null], .92], ['camioncino', 2, [null, [.18, .42, .28], [.66, .20, .15], [.72, .64, .30]], .84]];
  /* specchietti: avanti, di lato, altezza (metri) */
  const SPECCHI = { taxi: [1.47, .82, 1.13], berlina: [1.62, .84, 1.12], utilitaria: [.55, .92, .98], furgoncino: [1.2, .86, 1.3], camioncino: [2.25, 1.03, 1.62] };
  const RAGGIO = { taxi: .32, berlina: .345, utilitaria: .305, furgoncino: .28, camioncino: .36 }, TAGLIO = { camioncino: .84 };
  let auto = [], fase = { n: 0, t: 0 }, orologio = 0, attesa = [0, 0, 0, 0], ultimo = '', chiamata = false, fermoDa = 0, sulla = false, avvisato = 0, suonato = 0, passata = 0, visto = 0;
  /* 0 verde per u, 1 giallo, 2 tutti fermi, 3 verde per v, 4 giallo, 5 tutti fermi, 6 pedoni, 7 pedoni: ultimi secondi */
  const DURATA = [6.5, 1.3, .7, 6.5, 1.3, .7, 6, 1.8], VERDE = { 0: 0, 3: 1 }, GIALLO = { 1: 0, 4: 1 };
  const pedoni = () => fase.n === 6;
  const occupato = () => auto.some(q => { const c = q.c, f = (q.p - (c.d > 0 ? 1.75 : 6.6)) * c.d, r = f - q.l; return f > 0 && r < (c.d > 0 ? 4.8 : 4.9); });
  function semaforo(dt) {
    fase.t += dt; let n = fase.n, fine = DURATA[n]; if (chiamata && (n === 0 || n === 3)) fine = Math.min(fine, 1.6); if (fase.t < fine) return;
    if ((n === 2 || n === 5) && fase.t < 6 && occupato()) return; if (n === 7 && sulla && fermoDa < 5) return;
    fase.prima = n; fase.t = 0;
    if (n === 2) { fase.poi = 3; n = chiamata ? 6 : 3; } else if (n === 5) { fase.poi = 0; n = 6; } else if (n === 7) n = fase.poi === undefined ? 0 : fase.poi; else n++;
    fase.n = n; if (n === 6) chiamata = false;
  }
  function nuova(c) { let q = Math.random() * TIPI.reduce((s, t) => s + t[1], 0), T; for (T of TIPI) if ((q -= T[1]) < 0) break; if (T[0] === ultimo && Math.random() < .7) T = TIPI[(TIPI.indexOf(T) + 1) % TIPI.length]; ultimo = T[0]; const D = MEZZI3D[T[0]]; return { n: T[0], D, c, p: c.da, l: D.l * M, v: 1.9, v0: caso(1.9, 2.5) * T[3], tinta: T[2][Math.random() * T[2].length | 0], giro: Math.random() * 6, freno: 0, sterzo: Math.random() * 9 }; }
  /* chi = persone sulla scena, ai piedi: [u, v, e' il protagonista] */
  function muovi(dt, chi, suona) {
    orologio += dt; semaforo(dt);
    CORSIE.forEach((c, i) => { if ((attesa[i] -= dt) > 0) return; const coda = auto.filter(q => q.c === c), dietro = coda.length ? Math.min(...coda.map(q => (q.p - c.da) * c.d - q.l)) : 99; if (dietro < 1.1 || coda.filter(q => (c.stop - q.p) * c.d > -.2).length > 3) { attesa[i] = .4; return; } auto.push(nuova(c)); attesa[i] = Math.random() < .3 ? caso(.9, 1.6) : caso(2, 5.2); });
    for (const q of auto) {
      const c = q.c; let g = 99, vl = 0;
      for (const o of auto) if (o !== q && o.c === c) { const s = (o.p - q.p) * c.d - o.l; if (s > -o.l && s < g) { g = s; vl = o.v; } }
      const allo = (c.stop - q.p) * c.d, verde = VERDE[fase.n] === c.s, giallo = GIALLO[fase.n] === c.s; if (allo > -.02 && !verde && !(giallo && q.v * q.v / (2 * Math.max(.02, allo)) > 1.5) && allo + .24 < g) { g = allo + .24; vl = 0; }
      let davanti = false; for (const [u, v, io] of chi) { const s = c.s ? v : u, w = c.s ? u : v, a = (s - q.p) * c.d; if (Math.abs(w - c.t) < .42 && a > -.05 && a - .12 < g) { g = Math.max(.01, a - .12); vl = 0; davanti = io; } }
      const meta = .24 + q.v * .62 + Math.max(0, q.v * (q.v - vl) / 1.75); let a = .85 * (1 - Math.pow(q.v / q.v0, 4) - Math.pow(meta / Math.max(.05, g), 2)); a = Math.max(-5, a); const v = Math.max(0, q.v + a * dt); q.p += (q.v + v) / 2 * dt * c.d; q.giro += (q.v + v) / 2 * dt / M / RAGGIO[q.n]; q.v = v; q.freno += ((a < -.35 || v < .04 ? 1 : 0) - q.freno) * Math.min(1, dt * 9); q.becco = (q.becco || 0) + ((Math.max(-1.6, Math.min(1, a))) * .012 - (q.becco || 0)) * Math.min(1, dt * 5);
      if (suona && !q.udita && (q.p - (c.d > 0 ? 1.2 : 8.6)) * c.d > 0 && q.v > .5 && orologio - passata > .9) { q.udita = true; passata = orologio; suona('passa', q, c); }
      if (davanti && q.v < .1 && suona && orologio - suonato > 4.5) { suonato = orologio; suona('clacson', q, c); }
    }
    auto = auto.filter(q => (q.c.a - (q.p - q.l * q.c.d)) * q.c.d > 0);
  }
  /* ---------- disegno */
  const VS = `#version 300 es
in vec2 a; uniform vec4 r; out vec2 p; void main(){ p=mix(r.xy,r.zw,a); gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.); }`;
  const FS = `#version 300 es
precision highp float; in vec2 p; out vec4 esce; uniform sampler2D T,B; uniform vec4 lato,fronte,retro,alto,dim; uniform vec2 olato,ofronte,oretro,oalto,cen,av,ruote; uniform vec4 altro,tinta,specchio; uniform float pix,raggio,taglio;
const float P=118.;
float sd(vec4 g,vec2 q){ vec2 c=clamp(q,vec2(1.),g.zw-1.); return .005*(128.-255.*textureLod(B,(g.xy+c)/dim.xy,0.).r)+length(q-c)/P; }
float specchi(vec3 q){ vec3 g=vec3(q.x,abs(q.y),q.z)-specchio.xyz, b=abs(g)-specchio.w*vec3(.35,.72,.62); float m=length(max(b,0.))+min(0.,max(b.x,max(b.y,b.z)))-specchio.w*.3; vec2 st=vec2(length(g.xz+vec2(0.,specchio.w*.9)),abs(g.y+specchio.w*1.1)-specchio.w*1.1); return min(m,max(st.x-.018,st.y)); }
float volume(vec3 q){ float a=max(sd(lato,vec2(olato.x-q.x*P,olato.y-q.z*P)),sd(alto,vec2(oalto.x-q.x*P,oalto.y+q.y*P))),f;
  if(taglio>0.){ float d=sd(retro,vec2(oretro.x-q.y*P,oretro.y-q.z*P)); f=q.x>taglio?min(sd(fronte,vec2(ofronte.x+q.y*P,ofronte.y-q.z*P)),max(d,q.x-taglio)):d; }
  else f=q.x>0.?sd(fronte,vec2(ofronte.x+q.y*P,ofronte.y-q.z*P)):sd(retro,vec2(oretro.x-q.y*P,oretro.y-q.z*P)); return min(max(a,f),specchi(q)); }
vec3 col(vec4 g,vec2 q,float l){ vec2 c=clamp(q,vec2(2.),g.zw-2.); return textureLod(T,(g.xy+c)/dim.xy,l).rgb; }
void main(){
  vec3 w=vec3((p.x-160.)/310.,-(p.y-93.4)/310.,1.); vec2 sx=vec2(-av.y,av.x); vec3 o=vec3(dot(-cen,av),dot(-cen,sx),1.)/.256, d=vec3(dot(w.xz,av),dot(w.xz,sx),w.y); float md=length(d); d/=md;
  vec3 mz=vec3(altro.x*.5+.06,altro.y*.5+.1,altro.z*.5+.03), ce=vec3(0.,0.,altro.z*.5), t0=(ce-mz-o)/d, t1=(ce+mz-o)/d, a=min(t0,t1), b=max(t0,t1); float t=max(max(a.x,a.y),a.z), fine=min(min(b.x,b.y),b.z), meno=9., tm=t, apx=pix/310./md, cop=0.; vec3 c=vec3(0.);
  if(fine>t){ for(int i=0;i<80;i++){ float h=volume(o+d*t); float q=h/(t*apx); if(q<meno){ meno=q; tm=t; } if(h<.006||t>fine) break; t+=max(h*.96,.008); }
    cop=clamp(1.15-meno,0.,1.); if(cop>0.){ vec3 q=o+d*tm; vec2 e=vec2(max(.032,tm*apx*.9),0.); vec3 n=normalize(vec3(volume(q+e.xyy)-volume(q-e.xyy),volume(q+e.yxy)-volume(q-e.yxy),volume(q+e.yyx)-volume(q-e.yyx))+1e-5), m=vec3(abs(n.x),abs(n.y)+.02,max(n.z,0.)); float l=max(0.,log2(P*tm*apx)-.8);
      /* tre viste sfumate l'una nell'altra sugli spigoli, con un filo di china */
      vec3 pe=pow(m,vec3(9.)); pe/=pe.x+pe.y+pe.z; for(int i=0;i<2;i++) if(abs(q.y)>.5&&length(q.xz-vec2(i==0?ruote.x:ruote.y,raggio))<raggio*1.02&&m.y>.15) pe=vec3(0.,1.,0.); vec3 cl=vec3(0.),ca=vec3(0.),cf=vec3(0.); vec2 qa=q.xy*vec2(.985,.955), qf=vec2(q.y*.965,q.z-.022*step(.5,q.z));      // i colori si prendono appena dentro il bordo
      if(pe.y>.02||(taglio>0.&&n.x>0.&&q.x<taglio+.12)){ vec2 s=vec2(q.x*.988,q.z-.03*step(.6,q.z)); for(int i=0;i<2;i++){ vec2 g=s-vec2(i==0?ruote.x:ruote.y,raggio); if(length(g)<raggio*.64){ float k=altro.w, cs=cos(k), sn=sin(k); s=vec2(i==0?ruote.x:ruote.y,raggio)+vec2(g.x*cs-g.y*sn,g.x*sn+g.y*cs); break; } } cl=col(lato,vec2(olato.x-s.x*P,olato.y-s.y*P),l); }
      if(pe.z>.02) ca=col(alto,vec2(oalto.x-qa.x*P,oalto.y+qa.y*P),l);
      if(pe.x>.02){ if(n.x>0.) cf=taglio>0.&&q.x<taglio+.12&&q.z>1.?col(lato,vec2(olato.x-(taglio-.16)*P,olato.y-q.z*P),l):col(fronte,vec2(ofronte.x+qf.x*P,ofronte.y-qf.y*P),l);
        else { cf=col(retro,vec2(oretro.x-qf.x*P,oretro.y-qf.y*P),l); float rosso=smoothstep(.16,.34,cf.r-max(cf.g,cf.b)*1.25)*step(.45,abs(q.y))*step(q.z,1.25); cf=mix(cf,cf*vec3(1.75,1.25,1.2)+vec3(.16,.01,0.),rosso*tinta.w); } }
      c=cl*pe.y+ca*pe.z+cf*pe.x; float spigolo=1.-max(pe.x,max(pe.y,pe.z)); c*=1.-.55*smoothstep(.12,.45,spigolo);
      if(tinta.x>=0.){ float corpo=smoothstep(.22,.36,(c.g-c.r)/max(c.b,.05)); c=mix(c,tinta.rgb*(dot(c,vec3(.3,.5,.2))/(taglio>0.?.42:.24)),corpo); }
      if(specchi(q)<.012) c=mix(vec3(.10,.11,.13),taglio>0.||specchio.x<1.4?vec3(.30,.31,.33):vec3(.86,.88,.92),clamp(n.z*.6+.45,0.,1.));
      vec3 sole=normalize(vec3(-.45,.80,-.42)); vec3 nw=vec3(n.x*av.x+n.y*sx.x,n.z,n.x*av.y+n.y*sx.y); float lu=.80+.40*max(0.,dot(nw,sole))+.10*max(0.,n.z); c*=lu*mix(.62,1.,smoothstep(0.,.55,q.z)); if(n.z<-.5) c*=.3; } }
  float om=0.; if(d.z<0.){ vec2 q=o.xy+d.xy*(-o.z/d.z); vec2 s=vec2(dot(vec2(.45,.42),av),dot(vec2(.45,.42),sx))/.8; om=.66*smoothstep(.16,-.30,sd(alto,vec2(oalto.x-q.x*P,oalto.y+q.y*P))); q-=s*altro.z*.42; om=max(om,.42*smoothstep(.16,-.34,sd(alto,vec2(oalto.x-q.x*P,oalto.y+q.y*P)))); }
  float al=cop+(1.-cop)*om; esce=vec4(c*cop+vec3(.02,.02,.05)*(1.-cop)*om,al);
}`;
  let gl = null, tela = null, pr = null, U = {}, pronto = false, foto = {}, par = null, avviato = 0;
  function accendi() {
    if (avviato) { if (avviato === 1 && gl) { if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return; avviato = 2; if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('traffico', gl.getProgramInfoLog(pr), gl.getShaderInfoLog(gl.fs)); gl = null; avviato = 3; return; } gl.useProgram(pr); for (const n of ['r', 'T', 'B', 'lato', 'fronte', 'retro', 'alto', 'dim', 'olato', 'ofronte', 'oretro', 'oalto', 'cen', 'av', 'ruote', 'altro', 'tinta', 'pix', 'raggio', 'taglio', 'specchio']) U[n] = gl.getUniformLocation(pr, n); } if (avviato === 2 && Object.keys(foto).length === TIPI.length) pronto = true; return; }
    avviato = 1; tela = document.createElement('canvas'); tela.width = 1024; tela.height = 768; gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false }); if (!gl) { avviato = 3; return; }
    tela.addEventListener('webglcontextlost', () => { gl = null; pronto = false; avviato = 3; foto = {}; setTimeout(() => { avviato = 0; }, 800); });      // poi si riaccende su una tela nuova
    par = gl.getExtension('KHR_parallel_shader_compile'); pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(pr, h); if (t === gl.FRAGMENT_SHADER) gl.fs = h; } gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    TIPI.forEach(([n], i) => setTimeout(() => { const due = []; ['f', 's'].forEach((che, j) => { const im = new Image(); im.onload = () => { if (!gl) return; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (!j) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, j ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); due[j] = t; if (due[0] && due[1]) foto[n] = due; }; im.src = MEZZI3D[n][che]; }); }, 40 * i));
  }
  /* centro del mezzo sul terreno, direzione e riquadro sullo schermo */
  function posa(q) {
    const c = q.c, s = q.p - q.l / 2 * c.d, w = c.t + .025 * Math.sin(s * .5 + q.sterzo), u = c.s ? w : s, v = c.s ? s : w, X = (u - v) / R2, Z = (u + v) / R2, f = c.s ? [-c.d / R2, c.d / R2] : [c.d / R2, c.d / R2], a = q.D.l * M / 2 + .12, b = q.D.p * M / 2 + .14, h = q.D.a * M + .04; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, vicino = 9;
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = X + f[0] * a * i - f[1] * b * j, z = Z + f[1] * a * i + f[0] * b * j; vicino = Math.min(vicino, z); if (z < .7) continue; const e = 160 + 310 * x / z; x0 = Math.min(x0, e); x1 = Math.max(x1, e); y1 = Math.max(y1, 93.4 + 310 / z); y0 = Math.min(y0, 93.4 + 310 * (1 - h) / z); }
    if (vicino < .7) { if (x0 > 330 || x1 < -10 || x0 > x1) return null; if (X < 0) x0 = -5; else x1 = 325; y1 = 201; }
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(320, x1 + 12 / Math.max(1, Z / 4)); y1 = Math.min(200, y1 + 1); return x1 - x0 < 1 || y1 - y0 < 1 ? null : { q, u, v, X, Z, f, r: [x0, y0, x1, y1], du: c.s ? q.D.p * M / 2 : q.l / 2, dv: c.s ? q.l / 2 : q.D.p * M / 2 };
  }
  function dipingi(L, k) {
    const s = Math.min(k, 5); let y = 0, W = 0; for (const e of L) { e.w = Math.ceil((e.r[2] - e.r[0]) * s); e.h = Math.ceil((e.r[3] - e.r[1]) * s); e.y = y; y += e.h + 2; W = Math.max(W, e.w); } if (!y) return; if (W > tela.width) tela.width = Math.ceil(W / 256) * 256; if (y > tela.height) tela.height = Math.min(4096, Math.ceil(y / 256) * 256);
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, tela.width, tela.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
    for (const e of L) { const q = e.q, D = q.D; if (e.y + e.h > tela.height) continue; gl.viewport(0, tela.height - e.y - e.h, e.w, e.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, foto[q.n][1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, foto[q.n][0]); gl.uniform1i(U.T, 0); gl.uniform1i(U.B, 1); gl.uniform4f(U.r, e.r[0], e.r[1], e.r[0] + e.w / s, e.r[1] + e.h / s); for (const n of ['lato', 'fronte', 'retro', 'alto']) { const b = D.v[n]; gl.uniform4f(U[n], b[0], b[1], b[2], b[3]); gl.uniform2f(U['o' + n], b[4], b[5]); } gl.uniform4f(U.dim, D.w, D.h, 0, 0); gl.uniform2f(U.cen, e.X, e.Z); gl.uniform2f(U.av, e.f[0], e.f[1]); gl.uniform2f(U.ruote, D.ruote[0], D.ruote[1]); gl.uniform4f(U.altro, D.l + .2, D.p, D.a, q.giro % 6.2832); const t = q.tinta || [-1, 0, 0]; gl.uniform4f(U.tinta, t[0], t[1], t[2], q.freno); gl.uniform1f(U.pix, 1 / s); gl.uniform1f(U.raggio, RAGGIO[q.n]); const w = SPECCHI[q.n]; gl.uniform4f(U.specchio, w[0], w[1], w[2], q.n === 'camioncino' ? .15 : .095); gl.uniform1f(U.taglio, TAGLIO[q.n] || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /* cio' che nel disegno sta davanti alla strada: per la strada u il chiosco del pacinko e il palo a destra, per la v il muro e il palo a sinistra; l'ingresso della metro copre tutto */
  const METRO = [[58, 200], [111, 182], [128, 181], [128, 176], [192, 176], [208, 181], [264, 200]], palo = (x, y, d) => [[x - 2.6 * d, y], [x + 2.6 * d, y], [x + 2.6 * d, y + 15.5], [x + 1.2, y + 15.5], [x + 1.3, y + 42], [x + 2.6, y + 45], [x - 2.6, y + 45], [x - 1.3, y + 42], [x - 1.2, y + 15.5], [x - 2.6 * d, y + 15.5]];
  const DAVANTI = [[METRO, [[290.6, 97], [321, 92], [321, 141.6], [291.6, 140]], palo(314.9, 107, 1.15).map(([x, y]) => [x + .5, y])], [METRO, [[-1, -1], [39, -1], [39, 76], [48, 86], [9.5, 105], [6.6, 104], [6.6, 201], [-1, 201]], palo(5.9, 102, 1.3)]];
  function mezzo(g, k, e) { const s = Math.min(k, 5); g.save(); g.beginPath(); g.rect(0, 0, 320 * k, 200 * k); g.clip(); for (const P of DAVANTI[e.q.c.s]) { if (!P.some(q => q[0] > e.r[0]) || !P.some(q => q[0] < e.r[2]) || !P.some(q => q[1] > e.r[1]) || !P.some(q => q[1] < e.r[3])) continue; g.beginPath(); g.rect(-9, -9, 320 * k + 18, 200 * k + 18); P.forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.closePath(); g.clip('evenodd'); } g.imageSmoothingQuality = 'high'; g.drawImage(tela, 0, e.y, e.w, e.h, e.r[0] * k, e.r[1] * k, e.w / s * k, e.h / s * k); g.restore(); }
  /* l'omino dei pedoni sui quattro pali */
  function omini(g, k) {
    const va = fase.n === 6 || (fase.n === 7 && fase.t * 5 % 2 < 1), fermo = fase.n !== 6 && fase.n !== 7;
    for (const [x, y, r] of [[103.7, 103.5, .74], [201.7, 104, .74], [5.7, 121, 1], [315.2, 125, 1]]) {
      const X = x * k, Y = y * k, q = r * k; g.fillStyle = '#20252a'; g.strokeStyle = '#0c0e10'; g.lineWidth = .35 * q; g.beginPath(); g.roundRect(X - 2.3 * q, Y, 4.6 * q, 8.6 * q, .7 * q); g.fill(); g.stroke();
      for (const [dy, acceso, c, a] of [[.5, fermo, '#ff4a33', '255,70,45'], [4.5, va, '#4dffb0', '70,255,170']]) {
        g.fillStyle = acceso ? 'rgba(' + a + ',.20)' : '#0d1012'; g.fillRect(X - 1.8 * q, Y + dy * q, 3.6 * q, 3.6 * q); g.fillStyle = g.strokeStyle = acceso ? c : '#2c3236'; g.lineCap = 'round'; const m = (u, v) => [X + u * q, Y + (dy + v) * q]; g.beginPath(); g.arc(...m(0, .75), .42 * q, 0, 7); g.fill(); g.lineWidth = .62 * q; g.beginPath(); g.moveTo(...m(0, 1.35)); g.lineTo(...m(0, 2.2)); g.stroke(); g.lineWidth = .38 * q; g.beginPath(); if (dy < 1) { g.moveTo(...m(-.18, 2.2)); g.lineTo(...m(-.2, 3.2)); g.moveTo(...m(.18, 2.2)); g.lineTo(...m(.2, 3.2)); g.moveTo(...m(-.6, 1.4)); g.lineTo(...m(-.6, 2.2)); g.moveTo(...m(.6, 1.4)); g.lineTo(...m(.6, 2.2)); } else { g.moveTo(...m(0, 2.2)); g.lineTo(...m(-.75, 3.2)); g.moveTo(...m(0, 2.2)); g.lineTo(...m(.7, 3.2)); g.moveTo(...m(-.1, 1.5)); g.lineTo(...m(-.9, 2.1)); g.moveTo(...m(.1, 1.5)); g.lineTo(...m(.85, 1.9)); } g.stroke();
        if (acceso) { const l = g.createRadialGradient(X, Y + (dy + 1.8) * q, 0, X, Y + (dy + 1.8) * q, 6 * q); l.addColorStop(0, 'rgba(' + a + ',.34)'); l.addColorStop(1, 'rgba(' + a + ',0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(X - 6 * q, Y + (dy - 4.2) * q, 12 * q, 12 * q); g.globalCompositeOperation = 'source-over'; } }
    }
  }
  /* un giro di disegno: figure = gia' in ordine; piedi(a) = dove poggia; restituisce la fila con i mezzi al loro posto */
  function scena(g, k, dt, figure, piedi, suona) {
    accendi(); const ora = performance.now(); if (ora - visto > 1500) { auto = []; attesa = [caso(0, 2), caso(0, 2), caso(0, 2), caso(0, 2)]; fase = { n: Math.random() < .5 ? 0 : 3, t: 0 }; chiamata = false; sulla = false; avvisato = 0; if (pronto) for (let i = 0; i < 260; i++) muovi(.05, []); } visto = ora;
    omini(g, k); if (!pronto) return figure;
    const chi = figure.map(a => { const [x, y] = piedi(a), [u, v] = terra(x, y); return { a, u, v, giu: strada(u, v) }; }), io = chi.find(c => c.a.yourself); sulla = !!io && io.giu; if (sulla) { if (io.a.x === muovi.x && io.a.y === muovi.y) fermoDa += dt; else fermoDa = 0; muovi.x = io.a.x; muovi.y = io.a.y; } else fermoDa = 0;
    const via = chi.filter(c => c.giu).map(c => [c.u, c.v, !!c.a.yourself]); for (let r = Math.min(dt, .25); r > 0; r -= .034) muovi(Math.min(r, .034), via, suona);
    const L = auto.map(posa).filter(Boolean).sort((a, b) => b.Z - a.Z); dipingi(L, k); const fila = figure.slice();
    for (const e of L) { let i = fila.findIndex(a => { if (a.mezzo) return false; const c = chi.find(c => c.a === a); return !(c.u > e.u + e.du || c.v > e.v + e.dv); }); if (i < 0) i = fila.length; const dopo = fila.findLastIndex ? fila.findLastIndex(a => a.mezzo) : -1; fila.splice(Math.max(i, dopo + 1), 0, { mezzo: e }); }
    return fila;
  }
  /* chi sta per scendere dal marciapiede: true = aspetta. da, a = piedi adesso e al prossimo passo */
  function aspetta(da, a, dice) {
    if (!pronto || performance.now() - visto > 1500) return false; const p = terra(...da), q = terra(...a); if (strada(...p) || !strada(...q)) return false; if (pedoni() && fase.t < DURATA[6] - .3) { sulla = true; fermoDa = 0; return false; }
    chiamata = true; if (orologio - avvisato > 7 || !avvisato) { avvisato = orologio || .01; dice(); } return true;
  }
  /* 0 rosso, 1 giallo, 2 verde per i quattro semafori disegnati: strada u, v, u, v */
  const luci = () => performance.now() - visto > 1500 || !pronto ? null : [0, 1, 0, 1].map(s => VERDE[fase.n] === s ? 2 : GIALLO[fase.n] === s ? 1 : 0);
  window.Traffico = { scena, mezzo, aspetta, luci, terra, strada, get stato() { return { fase: fase.n, t: fase.t, auto: auto.map(q => [q.n, q.c.s, q.c.d, +q.p.toFixed(2), +q.v.toFixed(2)]), pronto, avviato, sulla, chiamata }; } };
})();
