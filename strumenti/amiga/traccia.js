/* Registra una partita giocata dal motore JavaScript, perche' prova_motore (il motore in C, dentro l'emulatore) la rifaccia e confronti ogni mossa.
   node strumenti/amiga/traccia.js CARTELLA dough|donna|dino|drki|prologo [caso N]     "caso N": dopo la prima meta' della storia, N mosse a sorte (seme fisso) */
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '../../gioco/'); require(G + 'dati.js'); const Motore = require(G + 'motore.js'), Gi = require(G + 'prove/giocatore.js'), T = require(G + 'prove/soluzioni.js'), D = globalThis.DATI;
const [U, chi, come, quante] = process.argv.slice(2), N = JSON.parse(fs.readFileSync(U + '/nomi.json', 'utf8')), pos = {}; for (const e in N) pos[e] = new Map(N[e].map((n, i) => [n, i])); const id = (e, n) => { const i = pos[e].get(n); return i === undefined ? -1 : i; };
const SEGNI = ['REMOVE', 'ACTIVE', 'LOOPING', 'NONAME', 'FIXED', 'NOWALK', 'CLOSED', 'LOCKED', 'ACTING', 'NOMASKED', 'CHARACTER'], TIPI = ['NONE', 'DOOR', 'GET', 'SPEAK', 'HEAR', 'EXAMINE', 'MERGE', 'COMMAND', 'TRAP', 'SCALE', 'YOU'], CAR = ['dino', 'donna', 'dough', 'drki'];
let b = Buffer.alloc(1 << 20), p = 0; const w = v => { if (p + 4 > b.length) b = Buffer.concat([b, Buffer.alloc(b.length)]); b.writeUInt16BE(v & 65535, p); p += 2; }, l = v => { w(v >> 16); w(v); };
/* avvisi: un'impronta di quello che il motore ha chiesto a chi lo mostra */
let av = 0; const segna = (c, a) => { av = (Math.imul(av, 31) + c * 257 + (a & 65535)) & 65535; }, s = n => id('S', n.toLowerCase().replace('.snd', ''));
const ui = { suono: (n, c) => { segna(1, s(n)); segna(2, c); }, fermaSuoni: t => segna(3, t ? 1 : 0), ambiente: n => segna(4, s(n)), musica: n => segna(5, n ? id('M', n) : -1), fermaMusica: () => segna(6, 0), cambioStanza: () => segna(7, 0), oggetto: (o, si) => segna(si ? 8 : 9, id('O', o)), piena: () => segna(10, 0), punti: v => segna(11, v), fine: c => segna(12, c === 'intro' ? -2 : c ? CAR.indexOf(c) : -1), finita: c => segna(13, CAR.indexOf(c)), muto: z => segna(14, id('Z', z.n)), cieca: () => segna(15, 0), tornello: () => segna(16, 0), autostop: () => segna(17, 0), radio: m => segna(18, m ? 1 : 0), chiuso: () => segna(19, 0) };
const f = z => SEGNI.reduce((a, n, i) => a | (z.f[n] ? 1 << i : 0), 0), fix = v => Math.round(v * 65536) | 0, tondo = v => Math.floor(v + .5);
const impronta = q => { let h = 0; for (const n of q || []) { const i = id('F', n); h = (h + (i + 1) * (i + 7) * 13) & 65535; } return h; };
let passi = 0, dentro = 0, muto = false, controlli = 0;
class Registra extends Motore {
  stato(tutto) {
    const m = this, d = m.modale, TM = { commento: 1, esame: 2, dialogo: 3, slide: 4, titoli: 5 }; w(tutto ? 21 : 20); w(id('R', m.nome)); w(tondo(m.pg.x)); w(tondo(m.pg.y)); w(tondo(m.pg.fr)); w(d ? TM[d.tipo] || 99 : 0); w((m.bloccato ? 1 : 0) | (m.finita ? 2 : 0) | (m.pronto() ? 4 : 0) | (m.evento ? 8 : 0) | (m.attesa ? 16 : 0) | (m.cammino ? 32 : 0) | (m.pausa ? 64 : 0) | (m.buio ? 128 : 0)); w(m.inv.length); w(m.punti); w(av); controlli++;
    if (!tutto) return; w(impronta(m.globali)); w(impronta(m.locali[m.nome])); w(m.inv.reduce((h, o, i) => (h + (id('O', o) + 3) * (i + 1) * 7) & 65535, 0)); w(d && d.tipo === 'dialogo' && d.fase === 'risposte' ? d.risposte.length : 0); w((m.timbri || []).length); w(m.zone.length);
    for (const z of m.zone) { w(id('Z', z.n)); w(f(z)); if (z.k === 'A') { l(fix(z.x)); l(fix(z.y)); l(fix(z.z)); l(fix(z.fr)); } else { const r = z.r || [-32768, 0, 0, 0]; for (let i = 0; i < 4; i++) w(r[i] === undefined ? -32768 : r[i]); w(0); w(0); w(0); w(0); } } w(m.comuni.length); for (const z of m.comuni) w(f(z));
  }
  fuori(op, arg, fa) { if (dentro) return fa(); w(op); arg.forEach(w); dentro++; const r = fa(); dentro--; this.stato(true); return r; }
  passoGioco() { if (dentro) return super.passoGioco(); dentro++; super.passoGioco(); dentro--; passi++; w(2); this.stato(passi % 40 === 0); }
  avanti() { this.fuori(3, [], () => super.avanti()); } scegli(n) { this.fuori(4, [n], () => super.scegli(n)); }
  fai(z, x, y) { const n = this.zone.indexOf(z), c = this.comuni.indexOf(z); return this.fuori(5, [n >= 0 ? n : 1000 + c, Math.floor(x), Math.floor(y)], () => super.fai(z, x, y)); }
  usa(o, x, y) { return this.fuori(6, [id('O', o), x, y], () => super.usa(o, x, y)); } esaminaOggetto(o) { return this.fuori(7, [id('O', o)], () => super.esaminaOggetto(o)); }
  unisci(a, c) { return this.fuori(8, [id('O', a), id('O', c)], () => super.unisci(a, c)); } vai(x, y) { return this.fuori(9, [x, y], () => super.vai(x, y)); }
}
/* clic qui e la': che cosa farebbe il clic semplice, e che nome c'e' sotto */
let seme = 7; const caso = n => { seme = (Math.imul(seme, 1103515245) + 12345) & 0x7fffffff; return (seme >> 8) % n; };
const guarda = m => { if (!m.pronto()) return; for (let i = 0; i < 24; i++) { const x = caso(320), y = caso(200), { prima, altre } = m.naturale(x, y), n = m.indica(x, y); w(10); w(x); w(y); if (!prima || !prima.z) { w(0); w(-1); } else { w(TIPI.indexOf(prima.t)); w(id('Z', prima.z.n)); } w(altre.length); w(n && n.l ? 1 : 0); w(prima && prima.t === 'SCALE' ? prima.meta[0] : 0); w(prima && prima.t === 'SCALE' ? prima.meta[1] : 0); } };
const m = new Registra(D, ui), INIZI = Motore.INIZI; w(1); w(id('mete', INIZI[chi])); dentro++; m.nuova(chi); dentro--; m.stato(true);
let righe = T[chi].righe; if (come === 'caso') { const q = righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim()).filter(Boolean)); righe = q.slice(0, q.length >> 1).map(x => 'x: ' + x); }
let mosse = Gi.gioca(m, righe, () => guarda(m));
if (come === 'caso') for (let n = 0; n < +quante && !m.finita; n++) { const M = m.pronto() ? Gi.mosse(m, true) : []; if (!M.length) { Gi.avanti(m, () => 0); continue; } M[caso(M.length)][1](); Gi.avanti(m, () => caso(3)); guarda(m); mosse++; }
w(0); const nome = U + '/' + chi + (come === 'caso' ? '-caso' : '') + '.tra'; fs.writeFileSync(nome, b.subarray(0, p)); console.log(nome, p >> 10, 'KB, mosse', mosse, 'passi', passi, m.finita ? 'finita' : '', m.nome);
