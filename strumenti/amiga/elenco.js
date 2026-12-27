/* Che cosa va convertito per la grafica Amiga: figure, sfondi, maschere, ritratti e quali servono in ogni stanza.   node strumenti/amiga/elenco.js USCITA/elenco.json   (dopo dati.js) */
const fs = require('fs'), vm = require('vm'), path = require('path'), G = path.join(__dirname, '../../gioco/'), U = process.argv[2], c = {}; c.window = c; vm.createContext(c); const leggi = f => vm.runInContext(fs.readFileSync(G + f, 'utf8'), c);
leggi('dati.js'); for (const f of fs.readdirSync(G + 'hd').filter(f => /^hd(_\d)?\.js$/.test(f)).sort()) leggi('hd/' + f); leggi('hd/luci.js');
const N = JSON.parse(fs.readFileSync(path.dirname(U) + '/nomi.json', 'utf8')), D = c.DATI, HD = c.HD, I = D.immagini, Motore = require(G + 'motore.js'), m = new Motore(D), fogli = [], gia = new Map(), DISCHI = ['disk0', 'disk1', 'disk2', 'disk3', 'disk4'];
const RIQ = { icona: 1 };
function foglio(nome) {                  // nome = chiave di HD oppure di un'immagine del 1992; -1 se non esiste
  if (gia.has(nome)) return gia.get(nome); let q = -1; const a = HD[nome], o = I[nome];
  if (a && a.c) { q = fogli.length; fogli.push({ n: nome, f: 'hd/' + a.f, c: a.c.map(p => p ? p.slice(0, 8) : 0) }); }
  else if (o) { q = fogli.length; fogli.push({ n: nome, f: 'orig/' + o[0], vecchio: 1, c: Array.from({ length: o[3] }, (_, i) => [(i % o[4]) * o[1], Math.floor(i / o[4]) * o[2], o[1], o[2], 0, 0, o[1], o[2]]) }); }
  gia.set(nome, q); return q;
}
const base = k => k.split('/')[1], perChiave = k => k ? foglio(HD[k] && HD[k].c ? k : HD[base(k)] && HD[base(k)].c ? base(k) : k) : -1;
const perVolto = [], perZona = [], maschere = [], stanzaMaschera = [], sfondi = N.SF.map(n => { const H = HD.stanze[n]; return { n, f: H ? 'hd/' + H.bg : 'orig/' + I[n + '.bkgnd'][0], luce: H && c.LUCI && c.LUCI[H.bg] || null, usi: {}, ritratti: {}, nascondi: [], stanze: [] }; });
const usa = (S, id, peso, che) => { if (S && id >= 0) S[che || 'usi'][id] = (S[che || 'usi'][id] || 0) + (peso || 1); }, CAR = { dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' };
for (const k in D.stanze) {
  const S = D.stanze[k], q = S.disk && S.bg ? S.disk + '/' + S.bg : null, F = q && sfondi[N.SF.indexOf(q)], H = q && HD.stanze[q]; m.stanza = S; if (F) F.stanze.push(k); let ma = -1;
  if (H && (D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[q])) { const n = H.maschere && (H.maschere[k] || H.maschere[S.mask] || H.maschere[S.bg]) || H.maschera; if (fs.existsSync(G + 'hd/' + n + '0.webp')) { ma = maschere.indexOf(n); if (ma < 0) { ma = maschere.length; maschere.push(n); } } } stanzaMaschera.push(ma);
  S.z.forEach(z => {
    const r = k + '/' + z.n, s = q + '/' + z.n, ch = z.img && z.img !== 'yourself' ? m.trova(z.img, S.disk) : null; let f = -1;
    if (z.k === 'A' || z.t === 'DOOR' || z.t === 'GET') f = HD[r] && HD[r].c ? foglio(r) : HD[s] && HD[s].c ? foglio(s) : ch ? (HD[ch] && HD[ch].c ? foglio(ch) : HD[z.img] && HD[z.img].c ? foglio(z.img) : foglio(ch)) : -1;
    perZona.push(f); perVolto.push(-1); usa(F, f); if (f < 0 && ch) usa(F, perChiave(ch), .5);
    if (z.t === 'SPEAK') { const n = z.tf || z.img, v = !n || n === 'yourself' ? null : m.trova(n, S.disk) || m.trova(n + '.talk', S.disk); if (v) { usa(F, perChiave(v), 1, 'ritratti'); perVolto[perVolto.length - 1] = perChiave(v); } }
    if (z.t === 'EXAMINE' && ch) usa(F, perChiave(ch), 1, 'ritratti');
  });
  const chi = CAR[k.split('/')[0]] ? [CAR[k.split('/')[0]]] : ['dino', 'donna', 'dough']; if (F) for (const x of ['dino', 'donna', 'dough', 'drki']) for (const t of x === 'donna' ? ['', 'tras'] : ['']) for (const p of ['', 'mini']) { const id = foglio(p + x + t); if (id >= 0) usa(F, id, chi.includes(x) && !p && !t ? 1.5 : .02); if (!p) usa(F, perChiave(m.trova(x + t + '.talk', 'disk0')), chi.includes(x) && !t ? 1 : .05, 'ritratti'); }
  if (H && H.nascondi && F) for (const a in H.nascondi) { const v = [N.Z.indexOf(a), N.Z.indexOf(H.nascondi[a])]; if (!F.nascondi.some(q => q.join() === v.join())) F.nascondi.push(v); }
}
const perImmagine = Object.keys(I).map(k => /\.bkgnd$/.test(k) || I[k][1] >= 320 || /\.(head|objs)$/.test(k) ? -1 : perChiave(k));
const icone = N.O.map(o => { const A = Object.keys(HD).find(q => /^icone/.test(q) && HD[q].nomi.includes(o)); if (A) return ['hd/' + HD[A].f, HD[A].c[HD[A].nomi.indexOf(o)].slice(0, 4)]; for (const c of ['dino', 'donna', 'dough', 'drki']) { const n = D.oggetti[c].indexOf(o), d = I['disk0/' + c + '.objs']; if (n >= 0) return ['orig/' + d[0], [((5 + n) % d[4]) * d[1], Math.floor((5 + n) / d[4]) * d[2], 24, 24]]; } return null; });
const vignette = {}; for (const k in I) if (HD.vignette[base(k)]) vignette[Object.keys(I).indexOf(k)] = 'hd/' + HD.vignette[base(k)];
const cammina = {}, passo = {}, ombre = []; fogli.forEach((f, i) => { if (HD.cammina[f.n]) cammina[i] = HD.cammina[f.n]; if (HD.passo[f.n]) passo[i] = HD.passo[f.n]; if (HD.ombre.includes(f.n)) ombre.push(i); });
fs.writeFileSync(U, JSON.stringify({ fogli, sfondi, maschere, stanzaMaschera, perZona, perVolto, perImmagine, icone, vignette, cammina, passo, ombre }));
console.log('fogli', fogli.length, 'di cui vecchi', fogli.filter(f => f.vecchio).length + ':', fogli.filter(f => f.vecchio).map(f => f.n).join(' ')); console.log('fotogrammi', fogli.reduce((a, f) => a + f.c.length, 0), 'sfondi', sfondi.length, 'maschere', maschere.length, 'vignette', Object.keys(vignette).length, 'icone mancanti', N.O.filter((o, i) => !icone[i]).join(' ')); console.log('fogli per sfondo', sfondi.map(s => Object.keys(s.usi).length + '+' + Object.keys(s.ritratti).length).join(' '));
