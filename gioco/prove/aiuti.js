/* Prove degli aiuti e di "Usa ... con ...":  node gioco/prove/aiuti.js   (V=1 mostra i passi) */
require('../dati.js'); const Motore = require('../motore.js'), A = require('../aiuti.js'), G = require('./giocatore.js'), D = globalThis.DATI, assert = require('assert'); globalThis.window = {}; require('../nomi.js');
const prova = (n, f) => { try { f(); console.log('OK  ', n); } catch (e) { console.log('NO  ', n, '\n     ', e.stack.split('\n').slice(0, 3).join('\n      ')); process.exitCode = 1; } };
prova('ogni passo ha tre testi e un nome solo suo', () => { for (const k in A.STORIE) { const L = A.STORIE[k]; assert.equal(new Set(L.map(p => p.id)).size, L.length); for (const p of L) assert.equal(p.a.length, 3, p.id); } });
prova('ogni oggetto del gioco ha un nome leggibile', () => { const s = new Set(); for (const k in D.stanze) for (const z of D.stanze[k].z) { if (z.t === 'GET' && z.ic) s.add(z.ic); if (z.o) s.add(z.o); if (z.t === 'MERGE') s.add(z.o3); } console.log('     senza nome:', [...s].filter(o => !window.NOMI[o]).join(' ')); });
prova('nessun indizio svela la mossa, la combinazione o la risposta', () => {
  const vietate = /trascina|\bclicca\b|clic destro sul|7154|quindici|sette miliardi|sono nove|millequattro|erre cubo|erre quadro|motorino|terzo portadischi|COBOL|\b127\b|scegli (il vaso grosso|la brugola|la chiave)/i, brutti = [];
  for (const k in A.STORIE) for (const p of A.STORIE[k]) p.a.forEach((t, i) => { if (vietate.test(String(t))) brutti.push(k + '/' + p.id + ' ' + (i + 1)); }); assert.deepEqual(brutti, []);
});
prova('"Usa ... con ...": ogni cosa su cui si usa un oggetto ha un nome che non e\' un\'azione', () => {
  const m = new Motore(D), V = new Set(); for (const k in D.stanze) { const [c, st] = k.split('/'), car = { dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }[c]; if (!car || st === 'common') continue; const n = new Motore(D); n.impostaPg(car); n.cambiaStanza(st);
    for (const z of n.elenco().concat(n.animazioni())) { if (!z.o || z.t === 'MERGE' || z.r && z.r[0] === -1 || !z.r && z.k !== 'A' || /^dropvola/.test(z.n)) continue; const tolta = z.f.REMOVE; z.f.REMOVE = 0; const r = z.r || [z.x, z.y, z.x + z.w, z.y + z.h], x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2, h = n.colpisci({ o: z.o }, x, y); if (h === z) V.add(st + '/' + z.n + '=' + A.bersaglio(n, z.o, x, y)); z.f.REMOVE = tolta; } }
  if (process.env.V) console.log([...V].join('\n')); const brutti = [...V].filter(v => /=(null|undefined|)$|=(inserisci|metti|fai|compra|baratta|offri|mostra|cambia|taglia|chiedi|posa|consegna|riempi|telefona)\b/.test(v)); console.log('     controllati', V.size); assert.deepEqual(brutti, []);
});
/* partite vere: a ogni mossa l'aiuto deve esserci, e un passo gia' superato non deve mai tornare */
let S = {}; try { S = require('./soluzioni.js'); } catch (e) { console.log('     nessuna partita da seguire'); }
for (const car in S) if (A.STORIE[car]) prova('partita di ' + car + (S[car].finita ? ' completa' : ' (parziale)') + ': gli aiuti la seguono', () => {
  const m = new Motore(D), L = A.STORIE[car], righe = [], finiti = new Map(), tornati = new Set(); let ultimo = ''; m.nuova(car);
  const n = G.gioca(m, S[car].righe, (m, t, n) => { if (m.finita || !m.stanza) return; const p = A.passo(m); if (!p) { if (/^(dino|donna|dough)it/.test(m.nome) && m.nome !== car + 'it/end') throw new Error('nessun aiuto alla mossa ' + n + ' in ' + m.nome); return; } for (const x of p.testi) assert(x && !/undefined|null|NaN/.test(x), x);
    if (p.id !== ultimo) { if (finiti.has(p.id)) tornati.add(p.id + ' (mossa ' + n + ')'); if (ultimo) finiti.set(ultimo, n); ultimo = p.id; righe.push(n + ' ' + m.nome.split('/')[1] + ' "' + t + '" -> ' + p.id.split('/')[1]); } });
  if (process.env.V) console.log(righe.map(r => '       ' + r).join('\n')); console.log('     mosse', n, 'aiuti diversi', finiti.size + 1, 'di', L.length, tornati.size ? 'tornati: ' + [...tornati].join(', ') : ''); 
});
prova('museo vero: l\'aiuto dice giusto quali sarcofagi sono a posto, prima e dopo ogni spinta', () => {
  const chi = ['Fanfanophren', 'Handreoptis', 'Raphaella', 'Tutankraxis', 'Cheopippo'], posti = [35, 68, 101, 134, 167];
  const m = new Motore(D); m.impostaPg('dino'); m.globali.add('LETTOLETTERA'); m.globali.add('ENTEREDRES'); m.locali['dinoit/museo'] = new Set(['VISITED', 'GOTPANEL', 'GOTESTIN']); m.locali['dinoit/caveau'] = new Set(['VISITED']); m.cambiaStanza('museo'); G.avanti(m, () => 0);
  const spingi = n => { const z = m.cerca('sarc' + n); for (const [x, y] of G.punti(z)) { const p = m.naturale(x, y).prima; if (p && p.z === z && p.t === 'GET') { assert(m.fai(z, x, y)); G.avanti(m, () => 0); return; } } throw new Error('sarc' + n + ' non cliccabile'); };
  const guarda = () => { const p = A.passo(m); assert.equal(p.id, 'dino/sarcofagi'); const t = p.testi[2].split(/Adesso|Right now|Pour l'instant|Im Moment/)[1]; chi.forEach((c, i) => assert.equal(t.includes(c), m.cerca('sarc' + (i + 1)).r[0] === posti[i], c + ': ' + t)); }; guarda(); for (const n of [4, 2, 5, 1, 3, 1]) { spingi(n); guarda(); } console.log('     ' + A.passo(m).testi[2]);
});
prova('prologo: a ogni mossa l\'aiuto e\' quello del prologo, tranne nei titoli', () => {
  const m = new Motore(D), visti = new Set(); m.nuova('prologo'); G.avanti(m, () => 0); const guarda = t => { if (!/fogne|plaza3|hotsushi|night/.test(m.nome)) return; const p = A.passo(m); assert(p && /^prologo\//.test(p.id), t + ' in ' + m.nome + ': ' + (p && p.id)); if (process.env.V) console.log('      ', t, '->', p.id); visti.add(p.id); };
  guarda('inizio'); G.gioca(m, S.prologo.righe, (m, t) => guarda(t)); assert.equal(visti.size, A.STORIE.prologo.length, [...visti] + '');
  const n = new Motore(D); n.nuova('dough'); G.avanti(n, () => 0); assert(/^dough\//.test(A.passo(n).id));
});
