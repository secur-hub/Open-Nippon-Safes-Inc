/* Cerca da solo la soluzione di una storia, usando solo le mosse del giocatore (gioco/prove/giocatore.js).
   node strumenti/risolvi_storie.js dough 60 [seme] [file con mosse iniziali]   -> stampa le mosse; 60 = secondi */
try { require('os').setPriority(10); } catch (e) { /* lascia il computer a chi gioca */ }
require('../gioco/dati.js'); const Motore = require('../gioco/motore.js'), G = require('../gioco/prove/giocatore.js'), fs = require('fs');
const [chi, sec, seme0, inizio, tappe0] = process.argv.slice(2); let tappe = (tappe0 || '').split(' ').filter(Boolean), tappa = 0; let seme = +(seme0 || 1); const caso = () => { seme = (Math.imul(seme, 1103515245) + 12345) & 0x7fffffff; return (seme >> 8) / 8388608; };
const zone = (l, f) => l.map(z => { const o = Object.assign({}, z, { f: Object.assign({}, z.f) }); if (z.r) o.r = z.r.slice(); if (z.var) { o.var = {}; for (const k in z.var) o.var[k] = z.var[k].slice(); } delete o._h; f.set(z, o); return o; });
function copia(m) {
  const n = Object.create(Motore.prototype); Object.assign(n, m); const f = new Map(); n.zone = zone(m.zone, f); n.comuni = zone(m.comuni, f); n.pg = Object.assign({}, m.pg, { f: Object.assign({}, m.pg.f) });
  n.globali = new Set(m.globali); n.locali = {}; for (const k in m.locali) n.locali[k] = new Set(m.locali[k]); n.inv = m.inv.slice(); n.finiti = new Set(m.finiti); n.timbri = (m.timbri || []).slice(); n._e = null;
  for (const k of ['trappola', 'portaFatta', 'evento', 'attesa']) if (m[k]) n[k] = f.get(m[k]) || m[k]; if (m.sarc) n.sarc = Object.assign({}, m.sarc); if (m.cammino) n.cammino = m.cammino.map(q => q.slice()); return n;
}
const tratti = m => [...[...m.globali].map(g => 'G:' + g), ...m.inv.map(o => 'I:' + o), ...Object.keys(m.locali).flatMap(k => [...m.locali[k]].filter(f => f[0] !== '@' && !/^(GOT)?VOL\d$|^VISITED$|^PASSA|^PUB|^EXA/.test(f)).map(f => k.split('/')[1] + ':' + f))];
const chiave = m => m.nome + '|' + tratti(m).sort() + '|' + m.zone.map(z => (z.f.REMOVE ? 1 : 0) + (z.f.CLOSED ? 2 : 0) + (z.k === 'A' && z.f.ACTIVE ? 4 : 0)).join('') + m.mini;
const m0 = new Motore(DATI); m0.nuova(chi); let via = []; G.avanti(m0, () => 0);
if (inizio) { const r = fs.readFileSync(inizio, 'utf8').split('\n').filter(Boolean); G.gioca(m0, r); via = r.flatMap(q => q.replace(/^([^:]*):/, '').split(';').map(s => [m0.nome, s.trim()])); }
const scrivi = s => { const r = []; for (const [d, t] of s) { const n = d.split('/')[1]; if (r.length && r[r.length - 1][0] === n) r[r.length - 1][1].push(t); else r.push([n, [t]]); } return r.map(([n, l]) => n + ': ' + l.join('; ')).join('\n'); };
const i0 = q => q.t.length / Math.max(1, massimo); let massimo = 1;
let A = [], C = new Map(), F = new Map(), P = new Map(), prima = null;
// tappa raggiunta: tutte le parti unite da & vere; G:FLAG, I:OGGETTO, stanza:FLAG, @stanza, - davanti = assente
const raggiunta = (m, g) => g.split('&').every(q => { const no = q[0] === '-', x = no ? q.slice(1) : q; return (x[0] === '@' ? m.nome.endsWith('/' + x.slice(1)) : tratti(m).includes(x)) !== no; }); let trovata = null, novita = 0;
function nuovo(m, st) { const k = chiave(m); const v = C.get(k); if (v) { if (v.st.length > st.length) { v.st = st; v.m = copia(m); } return v; } const t = tratti(m), e = { m: copia(m), st, v: 0, t }; for (const x of t) { if (!F.has(x)) { F.set(x, 0); novita++; e.nuovo = 1; if (process.env.V) console.error(((Date.now() - t0) / 1000).toFixed(0) + 's', m.nome, 'NUOVO', x, 'mosse', st.length); } F.set(x, F.get(x) + 1); } massimo = Math.max(massimo, t.length); C.set(k, e); A.push(e); return e; }
const t0 = Date.now(); nuovo(m0, via); let giri = 0;
while (Date.now() - t0 < sec * 1000 && !trovata) {
  // sceglie da dove ripartire: poco visitati e con tratti rari
  let e = null, b = -1; for (let i = 0; i < 24; i++) { const q = A[Math.floor((caso() < .4 ? 1 - Math.pow(caso(), 2) * .5 : caso()) * A.length)] || A[0]; let r = 0; for (const x of q.t) r += 1 / Math.sqrt(F.get(x)); const s = (r * r + .05) * (1 + 3 * i0(q)) / (1 + q.v); if (s > b) { b = s; e = q; } }
  e.v++; let m = copia(e.m), st = e.st; giri++;
  for (let p = 0; p < 14; p++) {
    const M = G.mosse(m), pesi = M.map(([t]) => { const n = P.get(m.nome + t) || 0; return (/dropvola/.test(t) ? (m.inv.length > 20 ? .3 : 0) : t === 'w' ? .15 : t[0] === 'e' ? .5 : t[0] === 'u' || t[0] === 'm' ? 3 : 1) / Math.pow(1 + n, .7); }); let s = pesi.reduce((a, c) => a + c, 0) * caso(), i = 0; while (i < M.length - 1 && (s -= pesi[i]) > 0) i++;
    const t = M[i][0], da = m.nome; P.set(da + t, (P.get(da + t) || 0) + 1); if (!M[i][1]()) continue;
    const R = G.avanti(m, d => Math.floor(caso() * d.risposte.length)); if (m.errore) { console.error('ERRORE', m.errore); break; } st = st.concat([[da, t + (R.length ? '|' + R : '')]]);
    if (chi === 'drki' || chi === 'prologo' ? m.finita : m.finiti.size) { trovata = st; break; }
    if (m.pronto() && tappe[tappa] && raggiunta(m, tappe[tappa])) { console.error(((Date.now() - t0) / 1000).toFixed(0) + 's TAPPA', tappe[tappa], 'mosse', st.length, m.nome); while (tappe[tappa] && raggiunta(m, tappe[tappa])) tappa++; prima = st; A = []; C = new Map(); F = new Map(); P = new Map(); massimo = 1; nuovo(m, st); if (process.env.FUORI) fs.writeFileSync(process.env.FUORI, scrivi(st)); break; }
    if (!m.pronto()) { if (process.env.V && !P.has('F' + da + t)) { P.set('F' + da + t, 1); console.error('FERMO dopo', da, t, 'bloccato', m.bloccato, 'inv', m.inv + ''); } break; } const q = nuovo(m, st); if (q.st !== st) { st = q.st; m = copia(q.m); }
  }
}
if (trovata) console.log('TROVATA', trovata.length, 'mosse in', (Date.now() - t0) / 1000, 's\n' + scrivi(trovata));
else { console.log('non trovata; stati', C.size, 'giri', giri, 'tratti', F.size); const r = [...F].sort((a, b) => a[1] - b[1]).slice(0, 12); console.log('tratti rari', r.map(x => x.join('=')).join(' ')); let m = A[0]; for (const a of A) if (a.t.length > m.t.length) m = a; console.log('piu\' avanti:', m.m.nome, m.t.join(' '), '\n' + scrivi(m.st)); if (tappe.length) console.log('tappa mancante', tappe[tappa]); if (process.env.FUORI) fs.writeFileSync(process.env.FUORI, scrivi(prima || m.st)); }
if (trovata && process.env.FUORI) fs.writeFileSync(process.env.FUORI, scrivi(trovata));
