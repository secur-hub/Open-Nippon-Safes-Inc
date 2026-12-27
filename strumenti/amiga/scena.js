/* Fotografa una stanza: elenco di cio' che si vede (foglio, ritaglio, posto, maschera), senza browser.
   Uso: node strumenti/amiga/scena.js doughit/fogne [altre stanze]  -> JSON sull'uscita. Serve alle prove di conversione. */
const fs = require('fs'), vm = require('vm'), c = {}; c.window = c; vm.createContext(c);
const leggi = f => vm.runInContext(fs.readFileSync('gioco/' + f, 'utf8'), c);
leggi('dati.js'); for (const f of fs.readdirSync('gioco/hd').filter(f => /^hd(_\d)?\.js$/.test(f)).sort()) leggi('hd/' + f);
const Motore = require('../../gioco/motore.js'), D = c.DATI, HD = c.HD, CAR = { doughit: 'dough', donnait: 'donna', dinoit: 'dino', drkiit: 'drki' }, fuori = {};
for (const q of process.argv.slice(2)) {
  const [d, s] = q.split('/'), m = new Motore(D, {}); m.cambiaStanza(s + '.' + CAR[d]);
  for (let i = 0; i < 400; i++) { if (m.modale) { if (m.modale.fase === 'risposte') m.scegli(0); else m.avanti(); } else m.passoGioco(); if (m.nome !== q) break; }
  if (m.nome !== q) { m.azzera(); m.cambiaStanza(s + '.' + CAR[d]); m.modale = null; }
  const S = m.stanza, H = HD.stanze[S.disk + '/' + S.bg], L = [], M = D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[S.disk + '/' + S.bg];
  const nome = (o, ch, n) => { const r = m.nome + '/' + o.n, k = S.disk + '/' + S.bg + '/' + o.n; return HD[r] ? r : HD[k] ? k : HD[ch] ? ch : n; };
  const livello = z => { if (!M) return 3; for (let i = 0; i < 3; i++) if (M.soglie[i + 1] > z) return i; return 3; };
  const metti = (n, fr, x, y, liv) => { const a = HD[n], p = a && a.c[fr]; if (p) L.push({ n, f: a.f, q: p.slice(0, 4), a: [x + p[4], y + p[5], p[6], p[7]], liv }); else if (p !== 0) console.error('senza disegno nuovo:', q, n, fr); };
  for (const t of ['DOOR', 'GET']) for (const z of m.zone) if (z.t === t && z.k === 'Z' && z.stanza === q && z.r && !z.f.REMOVE && (z.chiave || HD[nome(z)])) metti(nome(z, z.chiave, z.img), t === 'DOOR' ? (z.f.CLOSED ? 0 : 1) : 0, z.r[0], z.r[1], 3);
  const A = m.animazioni().filter(a => m.visibile(a) && a.chiave && !(H.nascondi && H.nascondi[a.n])); if (m.visibile(m.pg)) A.push(m.pg);
  for (const a of A.sort((p, r) => p.z - r.z)) metti(nome(a, a.chiave, a.img), a.fr, a.x, a.y, a.f.NOMASKED ? 3 : livello(a.y + a.h));
  fuori[q] = { bg: H.bg, maschera: H.maschere && (H.maschere[q] || H.maschere[S.mask] || H.maschere[S.bg]) || H.maschera, orig: D.immagini[m.trova(S.bg + '.bkgnd')][0], figure: L };
}
console.log(JSON.stringify(fuori));
