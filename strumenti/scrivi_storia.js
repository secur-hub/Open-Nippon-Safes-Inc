/* Da un piano a grandi linee a una partita completa, fatta di sole mosse del giocatore (gioco/prove/giocatore.js).
   node strumenti/scrivi_storia.js dough piano.txt uscita.txt
   Righe del piano:  @stanza            ci va passando per porte e passaggi
                     mossa              una mossa precisa (vedi giocatore.js), con |risposte se servono
                     mossa > obiettivo  la mossa, cercando le risposte giuste
                     ? obiettivo        cerca nella stanza dove si trova (e, se serve, nelle vicine) come ottenerlo
   obiettivi: G:FLAG  I:OGGETTO  stanza:FLAG  @stanza  FINE  ; - davanti = assente ; & = tutti */
try { require('os').setPriority(10); } catch (e) { /* lascia il computer a chi gioca */ }
require('../gioco/dati.js'); const Motore = require('../gioco/motore.js'), G = require('../gioco/prove/giocatore.js'), fs = require('fs');
const [chi, piano, uscita] = process.argv.slice(2); let seme = 7; const caso = () => { seme = (Math.imul(seme, 1103515245) + 12345) & 0x7fffffff; return (seme >> 8) / 8388608; };
const zone = (l, f) => l.map(z => { const o = Object.assign({}, z, { f: Object.assign({}, z.f) }); if (z.r) o.r = z.r.slice(); if (z.var) { o.var = {}; for (const k in z.var) o.var[k] = z.var[k].slice(); } delete o._h; f.set(z, o); return o; });
function copia(m) {
  const n = Object.create(Motore.prototype); Object.assign(n, m); const f = new Map(); n.zone = zone(m.zone, f); n.comuni = zone(m.comuni, f); n.pg = Object.assign({}, m.pg, { f: Object.assign({}, m.pg.f) });
  n.globali = new Set(m.globali); n.locali = {}; for (const k in m.locali) n.locali[k] = new Set(m.locali[k]); n.inv = m.inv.slice(); n.finiti = new Set(m.finiti); n.timbri = (m.timbri || []).slice(); n.segni = m.segni.slice(); n._e = null;
  for (const k of ['trappola', 'portaFatta', 'evento', 'attesa']) if (m[k]) n[k] = f.get(m[k]) || m[k]; if (m.sarc) n.sarc = Object.assign({}, m.sarc); if (m.cammino) n.cammino = m.cammino.map(q => q.slice()); return n;
}
const breve = m => m.nome.split('/')[1];
const tratti = m => new Set([...[...m.globali].map(g => 'G:' + g), ...m.inv.map(o => 'I:' + o), ...Object.keys(m.locali).flatMap(k => [...m.locali[k]].map(f => k.split('/')[1] + ':' + f)), '@' + breve(m), ...(m.finita || m.finiti.size ? ['FINE'] : [])]);
const vero = (m, g) => { const T = tratti(m); return g.split('&').every(q => q[0] === '-' ? !T.has(q.slice(1)) : T.has(q)); };
const chiave = m => m.nome + '|' + [...tratti(m)].filter(x => !/VISITED|PUB\d|PASSA\d/.test(x)).sort() + '|' + m.zone.map(z => (z.f.REMOVE ? 1 : 0) + (z.f.CLOSED ? 2 : 0) + (z.k === 'A' && z.f.ACTIVE ? 4 : 0)).join('');
const luogo = m => m.nome + (m.flagLocali().has('ENTERED') ? '+' : '');       // nelle stazioni conta da che parte del tornello si e'
const sceglie = d => Math.floor(caso() * d.risposte.length);
let ultima = '', m = new Motore(DATI), fatte = []; m.nuova(chi); G.avanti(m, () => 0);
// le righe del piano gia' risolte la volta prima (uscita + '.json') si rigiocano senza cercarle di nuovo
let note = [], nuove = [], uguali = true; try { note = JSON.parse(fs.readFileSync(uscita + '.json', 'utf8')); } catch (e) { }
const rifai = st => { let n = m; for (const [, t] of st) { const [q, a] = t.split('|'), A = (a || '').split(',').filter(Boolean).map(Number); let i = 0; const p = prova(n, q, () => A[i++] || 0); if (!p) return null; n = p.m; } return { m: n, st }; };
function prova(m0, t, scegli) { const n = copia(m0), M = G.mosse(n, true, t === 'w' ? () => false : /^m |^[snw] /.test(t) ? null : z => t.includes(' ' + z.n + '/')).find(x => x[0] === t); if (!M || !M[1]()) return null; const R = G.avanti(n, scegli); if (n.errore) throw new Error(t + ': ' + n.errore); return { m: n, passo: [breve(m0), t + (R.length ? '|' + R : '')] }; }
function cerca(m0, g, soloPorte, tempo) {
  const cpu = () => process.cpuUsage().user / 1000, V = new Set([soloPorte ? luogo(m0) : chiave(m0)]), F = [{ m: m0, st: [] }], t0 = cpu();
  for (let i = 0; i < F.length && cpu() - t0 < tempo; i++) {
    const e = F[i]; if (!e.m.pronto() && !e.m.finita) continue;
    let M = G.mosse(e.m, false, soloPorte ? z => (z.t === 'DOOR' || z.t === 'TRAP' || z.t === 'COMMAND') && (!z.o || /^(KINZA|SUBU|TOZAIKU|KRES)$/.test(z.o)) : null); if (!soloPorte) M.sort((a, b) => (a[0][0] === 'u' || a[0][0] === 'm' ? 0 : 1) - (b[0][0] === 'u' || b[0][0] === 'm' ? 0 : 1));
    for (const [t] of M) for (let k = 0; k < (soloPorte ? 1 : 12); k++) {
      const p = prova(e.m, t, soloPorte ? () => 0 : sceglie); if (!p) break; const st = e.st.concat([p.passo]); if (vero(p.m, g)) return { m: p.m, st };
      const c = soloPorte ? luogo(p.m) : chiave(p.m); if (!V.has(c)) { V.add(c); F.push({ m: p.m, st }); } if (!p.passo[1].includes('|')) break;
    }
  }
  ultima = F.length + ' stati: ' + [...new Set(F.map(e => breve(e.m) + (e.m.pronto() ? '' : '!')))].join(' '); return null;
}
const scrivi = s => { const r = []; for (const [n, t] of s) { if (r.length && r[r.length - 1][0] === n) r[r.length - 1][1].push(t); else r.push([n, [t]]); } return r.map(([n, l]) => n + ': ' + l.join('; ')).join('\n'); };
const stato = () => 'in ' + breve(m) + (m.pronto() ? '' : ' NON PRONTO') + '\n  borsa ' + m.inv + '\n  globali ' + [...m.globali] + '\n  qui ' + [...(m.locali[m.nome] || [])] + '\n  mosse: ' + G.mosse(m, true).map(x => x[0]).join('; ');
for (let riga of fs.readFileSync(piano, 'utf8').split('\n')) {
  riga = riga.replace(/#.*/, '').trim(); if (!riga) continue; if (riga === 'FERMA') break; const t0 = Date.now(); let r = null; const v = note[nuove.length]; uguali = uguali && !!v && v[0] === riga; if (uguali) r = rifai(v[1]); if (!r) uguali = false;
  if (r) ; else if (riga[0] === '@') r = vero(m, riga) ? { m, st: [] } : cerca(m, riga, true, 60000);
  else if (riga[0] === '?') { const g = riga.slice(1).trim(); r = vero(m, g) ? { m, st: [] } : cerca(m, g, false, 90000); }
  else if (riga[0] === '*') {                           // "* @via @di_nuovo_qui mossa": esce e rientra finche' la mossa diventa possibile (insegne che girano)
    const [, fuori, qui, mossa] = riga.match(/^\* (@\S+) (@\S+) (.+)$/); let st = [], n = m;
    for (let k = 0; k < 12 && !r; k++) { const p = prova(n, mossa, () => 0); if (p) { r = { m: p.m, st: st.concat([p.passo]) }; break; } for (const g of [fuori, qui]) { const q = cerca(n, g, true, 60); if (!q) break; n = q.m; st = st.concat(q.st); } }
  }
  else { const [t, g] = riga.split('>').map(s => s.trim()), [q, a] = t.split('|'), A = (a || '').split(',').filter(Boolean).map(Number); for (let k = 0; k < (g ? 3000 : 1) && !r; k++) { let i = 0; const p = prova(m, q.trim(), g ? sceglie : () => A[i++] || 0); if (!p) break; if (!g || vero(p.m, g)) r = { m: p.m, st: [p.passo] }; } }
  if (!r) { console.log('BLOCCATO su "' + riga + '" dopo', fatte.length, 'mosse;', ultima + ';', stato()); if (uscita) fs.writeFileSync(uscita, scrivi(fatte)); process.exit(1); }
  nuove.push([riga, r.st]); if (uscita) fs.writeFileSync(uscita + '.json', JSON.stringify(nuove.concat(uguali ? note.slice(nuove.length) : [])));
  m = r.m; fatte = fatte.concat(r.st); if (Date.now() - t0 > 4000 || process.env.V) console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', riga, '->', r.st.map(x => x[1]).join('; '));
}
console.log(m.finita || m.finiti.size ? 'STORIA FINITA in ' + fatte.length + ' mosse' : 'arrivato: ' + fatte.length + ' mosse ' + stato()); if (uscita) fs.writeFileSync(uscita, scrivi(fatte));
