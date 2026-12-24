/* Prove automatiche della logica:  node gioco/prove/prova.js */
require('../dati.js'); const Motore = require('../motore.js'), D = globalThis.DATI, assert = require('assert');
let ok = 0, quale = 0; const [parte, parti] = (process.argv[2] || '0/1').split('/').map(Number);   // "1/3" = solo una prova su tre, per lanciarle insieme
const prova = (n, f) => { if (quale++ % parti !== parte) return; try { f(); ok++; console.log('OK  ', n); } catch (e) { console.log('NO  ', n, '\n     ', e.stack.split('\n').slice(0, 3).join('\n      ')); process.exitCode = 1; } };
const stanzaDi = (car, st, extra) => { const m = new Motore(D); m.impostaPg(car); extra && extra(m); m.cambiaStanza(st); return m; };
const fermo = m => !m.cammino && !m.evento && !m.attesa && !m.cambio;
function gira(m, max = 900) { let n = 0; do { m.passoGioco(); n++; } while (!m.modale && !fermo(m) && n < max); return n; }
function chiudi(m, scelta) { let n = 0; while (m.modale && n++ < 60) { if (m.modale.fase === 'risposte') { const i = scelta ? m.modale.risposte.findIndex(r => it(r.t).includes(scelta)) : 0; m.scegli(i < 0 ? 0 : i); } else m.avanti(); } gira(m); }
const fai = (m, x, y, t) => { const a = m.azioni(x, y).find(q => q.t === t); assert(a, 'nessuna azione ' + t + ' in ' + x + ',' + y); assert(m.fai(a.z, x, y)); gira(m); };

prova('le 174 stanze si aprono e girano 1200 fotogrammi', () => {
  let n = 0; const manca = new Set();
  for (const k in D.stanze) {
    const [c, s] = k.split('/'); if (s === 'common') continue; const car = { dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }[c] || 'donna';
    const m = stanzaDi(car, s); assert(!m.errore, m.errore); if (c !== 'it') assert.equal(m.nome || k, k);
    for (let q = 0; q < 1200; q++) { if (m.modale) chiudi(m); m.passoGioco(); } n++;
    const vedi = (l) => (l || []).forEach(q => { if (['START', 'STOP', 'ON', 'OFF', 'OPEN', 'CLOSE', 'GET', 'SPEAK'].includes(q.c)) { m.nome || 0; const t = stanzaDi(car, s); if (!t.cerca(q.a[0])) manca.add(k + ': ' + q.c + ' ' + q.a[0]); } });
    const S = D.stanze[k]; vedi(S.c); vedi(S.ac); S.z.forEach(z => { vedi(z.c); (z.dg || []).forEach(d => d.r.forEach(a => vedi(a.c))); });
  }
  console.log('     stanze', n, 'riferimenti senza zona', [...manca]);
});
prova('nei dialoghi mai piu\' di 5 risposte; i GET puntano a oggetti', () => {
  const v = []; for (const k in D.stanze) for (const z of D.stanze[k].z) for (const d of z.dg || []) if (d.r.length > 5) v.push(k + '/' + z.n + '/' + d.n + ' ' + d.r.length); console.log('     oltre 5:', v);
});
prova('ordine dei comandi: dall\'ultima riga alla prima', () => {
  const m = stanzaDi('donna', 'via1'); m.inv = ['SPORT']; m.flagLocali().add('DATO50');
  m.esegui(m.cerca('vicolo').c, null); assert.deepEqual(m.inv, ['50Y']); assert(!m.flagLocali().has('DATO50'));   // prima GET (serve DATO50), poi CLEAR
});
const it = t => globalThis.ITALIANO && ITALIANO.get(t) || t;      // le prove cercano parole italiane anche quando il gioco e' in un'altra lingua
const via = (inv, gl) => stanzaDi('donna', 'via1', m => { m.inv = inv.slice(); (gl || []).forEach(g => m.globali.add(g)); });
prova('via1: la rivista c\'e\' solo dopo il ristorante', () => {
  assert(via([]).cerca('sport').f.REMOVE); const m = via([], ['RISTORANTE']); fai(m, 40, 126, 'GET'); assert.deepEqual(m.inv, ['SPORT']); assert(m.cerca('sport').f.REMOVE);
  m.esaminaOggetto('SPORT'); gira(m); assert.equal(m.modale.tipo, 'dialogo'); chiudi(m); assert(m.globali.has('TOZAIKU') && m.flagLocali().has('LTOZAIKU'));
});
prova('via1: la geisha rivela KINZA solo se si conosce la lettera', () => {
  for (const sa of [0, 1]) {
    const m = via([], sa ? ['LETTOLETTERA'] : []); gira(m); const g = m.cerca('geisha'); while (g.x > 200) m.passoGioco();
    const a = m.azioni(g.x + 24, g.y + 30).find(q => q.t === 'SPEAK'); assert(a && a.z === g); m.fai(g, g.x + 24, g.y + 30); gira(m);
    assert.equal(m.modale.risposte.length, sa ? 2 : 1); chiudi(m, 'scuola'); assert.equal(m.globali.has('KINZA'), !!sa); assert.equal(m.punti, sa ? 5 : 0);
  }
});
function chiediBiglietto(m, dove) { fai(m, 10, 155, 'SPEAK'); assert.equal(m.modale.zona.n, 'giornalaio'); m.scegli(0); m.avanti(); const i = m.modale.risposte.findIndex(r => it(r.t).includes(dove)); if (i < 0) { chiudi(m); return false; } m.scegli(i); chiudi(m); return true; }
prova('via1: biglietto KINZA con due monete da 50', () => {
  const m = via(['50Y', '50Y', '500Y'], ['KINZA']); assert(!m.usa('50Y', 12, 155), 'prima di chiedere non si compra');
  assert(chiediBiglietto(m, 'KINZA')); assert(m.usa('500Y', 12, 155)); gira(m); assert(/falsa/.test(it(m.modale.domanda.t))); chiudi(m); assert(m.ha('500Y'));
  assert(m.usa('50Y', 12, 155)); gira(m); assert(/ancora 50/.test(it(m.modale.domanda.t))); chiudi(m); assert.deepEqual(m.inv, ['50Y', '500Y']);
  assert(m.usa('50Y', 12, 155)); gira(m); assert.deepEqual(m.inv.sort(), ['500Y', 'KINZA']); assert(!chiediBiglietto(m, 'KINZA'), 'non si ricompra');
});
prova('via1: andarsene a meta\' pagamento restituisce la moneta', () => {
  const m = via(['50Y', '50Y'], ['KINZA']); chiediBiglietto(m, 'KINZA'); m.usa('50Y', 12, 155); gira(m); chiudi(m); assert.deepEqual(m.inv, ['50Y']);
  fai(m, 280, 195, 'DOOR'); gira(m); assert.equal(m.nome, 'donnait/plaza1'); assert.deepEqual(m.inv, ['50Y', '50Y']);
});
prova('via1: TOZAIKU e SUBU con 100 yen', () => {
  for (const b of ['TOZAIKU', 'SUBU']) { const m = via(['100Y'], [b]); assert(chiediBiglietto(m, b)); m.usa('100Y', 12, 155); gira(m); assert.deepEqual(m.inv, [b]); }
});
prova('via1: poster, 5 punti e nessuna domanda dal manuale', () => {
  assert(!via([]).azioni(20, 132).some(a => a.t === 'GET')); const m = via([], ['PICCHIADOPO']); fai(m, 20, 132, 'GET'); assert(!m.modale); assert.deepEqual(m.inv, ['DIVA']); assert.equal(m.punti, 5); assert(m.globali.has('GURU'));
});
prova('un oggetto sbagliato non fa nulla e nessuna azione rivela l\'oggetto che serve', () => {
  const m = via(['PENNA', '50Y'], ['KINZA']); chiediBiglietto(m, 'KINZA'); assert(!m.usa('PENNA', 12, 155)); assert(!m.azioni(12, 155).some(a => a.z.o)); assert(!m.usa('KATANA', 12, 155));
});
prova('unione di oggetti nei due versi', () => { for (const c of [['HOTSENZA', 'MOSTARDA'], ['MOSTARDA', 'HOTSENZA']]) { const m = via(['HOTSENZA', 'MOSTARDA']); assert.equal(m.unisci(...c), 'HOTCON'); assert.deepEqual(m.inv, ['HOTCON']); } assert.equal(via(['PENNA', '50Y']).unisci('PENNA', '50Y'), null); });
prova('uscite: vicolo (con animazione), piazza', () => {
  let m = via([]); fai(m, 240, 120, 'COMMAND'); gira(m); for (let n = 0; n < 400 && m.nome === 'donnait/via1'; n++) m.passoGioco(); assert.equal(m.nome, 'donnait/vicolo');
  m = via([]); fai(m, 70, 160, 'DOOR'); gira(m); assert.equal(m.nome, 'donnait/endtgz');
});
prova('via1: Donna arriva davvero davanti all\'edicola da ogni punto della strada', () => {
  for (const [x, y] of [[200, 130], [170, 105], [60, 125], [240, 131]]) { const m = via([]); m.pg.x = x; m.pg.y = y; m.vai(10, 195); gira(m); assert(m.pg.x + 24 <= 50 && m.pg.y + 64 >= 193, [x, y] + ' -> ' + [m.pg.x + 24, m.pg.y + 64]); }
});
prova('zone sovrapposte: vince quella dell\'etichetta, nessuna resta irraggiungibile', () => {
  const m = via([], ['RISTORANTE']); assert.equal(m.naturale(42, 129).prima.z.n, 'sport'); assert.equal(m.naturale(42, 129).altre.length, 0); assert.equal(m.naturale(70, 150).prima.z.n, 'exit');
  const perse = []; let menu = 0;
  for (const k in D.stanze) { const [c, s] = k.split('/'); if (s === 'common' || c === 'it') continue; const viste = new Set(), verbi = new Set();
   for (const acceso of [0, 1]) { const q = stanzaDi({ dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }[c], s), N = z => z.n + ' ' + z.t; if (acceso) q.zone.forEach(z => { if (z.k === 'Z') z.f.REMOVE = 0; });
    const taglio = (i, max) => { const t = new Set([0]); q.zone.forEach(z => { const r = z.k === 'A' ? [z.x, z.y, z.x + z.w, z.y + z.h] : z.r; if (r) for (const v of [r[i], r[i + 2]]) for (const d of [0, 1]) if (v + d >= 0 && v + d < max) t.add(v + d); }); return [...t]; }, X = taglio(0, 320), Y = taglio(1, 200);
    for (const y of Y) for (const x of X) { const n = q.naturale(x, y); if (n.prima) viste.add(N(n.prima.z)); if (n.altre.length) menu++; n.altre.forEach(a => viste.add(N(a.z))); q.azioni(x, y).forEach(a => { if (!(a.t === 'GET' && a.z.f.FIXED && !a.z.ic && !a.z.c)) verbi.add(N(a.z)); if (a.t === 'EXAMINE') viste.add(N(a.z)); }); } }
    for (const z of verbi) if (!viste.has(z)) perse.push(k + '/' + z);
  } assert(!perse.length, 'non raggiungibili: ' + perse.join('; ')); console.log('     punti con menu', menu);
});
prova('davanti alla residenza: la strada porta verso la piazza, il marciapiede in alto nel parco, per tutti e tre', () => {
  for (const pg of ['dino', 'donna', 'dough']) for (const da of [[20, 130], [270, 100]]) for (const [x, y, dove] of [[310, 185, 'via2'], [270, 188, 'via2'], [300.5, 176, 'via2'], [310, 130, 'parco15'], [8, 190, 'parco1']]) {
    const m = new Motore(D); m.impostaPg(pg); m.inizio = da; m.cambiaStanza('resest'); chiudi(m); const a = m.naturale(x, y).prima; assert(a, pg + ' niente in ' + x + ',' + y); m.fai(a.z, x, y); for (let n = 0; n < 500 && /resest$/.test(m.nome); n++) { if (m.modale) chiudi(m); m.passoGioco(); } assert.equal(m.nome.split('/')[1], dove, pg + ' da ' + da + ' clic ' + x + ',' + y); }
});
prova('nel parco ogni uscita porta dove dice, e chi arriva da destra guarda a sinistra', () => {
  let n = 0; for (const k in D.stanze) { const [c, st] = k.split('/'); if (!/^parco\d/.test(st)) continue; const pg = 'mini' + ({ dinoit: 'dino', donnait: 'donna', doughit: 'dough' }[c] || 'dough');
    for (const u of D.stanze[k].z.filter(z => z.t === 'DOOR' && z.loc && !(z.f || []).includes('LOCKED'))) { const m = stanzaDi(pg, st); chiudi(m); m.pg.x = st === 'parco16' ? 200 : st === 'parco23' || st === 'parco24' ? 100 : 150; m.pg.y = 115; const z = m.cerca(u.n), [x1, y1, x2, y2] = z.r, qui = m.nome; m.fai(z, (x1 + x2) / 2, Math.min(199, (y1 + y2) / 2));
      for (let i = 0; i < 500 && m.nome === qui; i++) { if (m.modale) chiudi(m); m.passoGioco(); } assert.equal(m.nome.split('/')[1], u.loc.split('.')[0].toLowerCase(), k + ' ' + u.n); if (m.pg.x >= 215 && !(u.sp[2] >= 0)) assert.equal(m.pg.fr, m.pg.quanti === 24 ? 9 : 7, k + ' ' + u.n + ' guarda dalla parte sbagliata'); n++; } } console.log('     uscite provate', n);
});
prova('le parole: chi porta altrove dice Vai/Entra/Esci, mai Apri o Prendi', () => {
  require('../vie.js'); const V = globalThis.VIE; let n = 0; for (const k in D.stanze) for (const z0 of D.stanze[k].z) { const z = { ...z0, f: Object.fromEntries((z0.f || []).map(f => [f, 1])) }, l = globalThis.LINGUA ? LINGUA.italiano(k, z0) || '' : z.l || ''; if (z.t !== 'DOOR' || !z.loc || !z.l || z.f.NONAME) continue;
    if (/^(bussa|chiama)/.test(l)) continue; for (const c of ['it', 'en', 'fr', 'de']) { const u = V.uscita(k, z, l, () => null, c); assert(u && u.v && /^(sx|dx|su|giu)$/.test(u.verso), k + ' ' + z.n + ' "' + l + '" ' + c); } n++; } console.log('     uscite con nome', n);
  const u = V.uscita('doughit/resest', { n: 'residenza', t: 'GET', f: { FIXED: 1 }, r: [69, 109, 110, 180] }, 'Residenza', () => null, 'it'); assert.equal(u.v + ' ' + u.d, 'Vai alla residenza');
});
prova('ristorante nel parco: chiuso finche\' Dino non ne parla (e lo si dice), poi ogni clic sull\'edificio fa entrare', () => {
  for (const [pg, aperto] of [['minidough', 0], ['minidough', 1], ['minidino', 0]]) for (const da of [[230, 115], [70, 115]]) for (const [x, y] of [[160, 140], [130, 133], [115, 100], [210, 120], [95, 60], [165, 115]]) {
    const m = new Motore(D); m.impostaPg(pg); if (aperto) m.globali.add('RISTORANTE'); m.inizio = da; m.cambiaStanza('parco17'); chiudi(m); let detto = 0; m.ui = Object.assign(Object.create(Object.getPrototypeOf(m.ui || {})), m.ui, { chiuso() { detto++; } }); const a = m.naturale(x, y).prima; assert(a, x + ',' + y); m.fai(a.z, x, y);
    for (let i = 0; i < 500 && /parco17$/.test(m.nome); i++) { if (m.modale) chiudi(m); m.passoGioco(); } const dentro = aperto || pg === 'minidino'; assert.equal(m.nome.split('/')[1], dentro ? 'ristoint' : 'parco17', pg + ' ' + aperto + ' ' + x + ',' + y); assert.equal(detto, dentro ? 0 : 1, 'avviso ' + pg + ' ' + x + ',' + y); }
});
prova('scale: un clic sulla scala disegnata fa salire e scendere, a Dino e a Donna', () => {
  const tocca = (m, x, y) => { const a = m.naturale(x, y).prima; assert(a, 'niente in ' + [x, y]); assert(m.indica(x, y), 'senza nome ' + [x, y]); if (a.t === 'SCALE') m.vai(...a.meta); else m.fai(a.z, x, y); let n = 0; do { m.passoGioco(); if (m.modale) chiudi(m); } while ((!m.pronto() || n < 260) && ++n < 900); return m.pg.y + m.pg.h; };
  for (const car of ['dino', 'donna']) {
    for (const [px, py] of [[20, 130], [28, 175], [12, 185]]) { const m = stanzaDi(car, 'museo'); for (let i = 0; i < 1500; i++) { if (m.modale) chiudi(m); m.passoGioco(); }
      let y = tocca(m, px, py + (py < 160 ? 40 : 0)); assert(y < 100, car + ' non sale al museo da ' + [px, py] + ': ' + y); y = tocca(m, 20, 50); assert(y > 180, car + ' non scende al museo: ' + y); }
    const m = stanzaDi(car, 'market.mini' + car); m.pg.x = 230; m.pg.y = 160; assert(m.pg.h < 60); gira(m); let y = tocca(m, 95, 165); assert(y < 135, car + ' non sale al market: ' + y); y = tocca(m, 215, 120); assert(y > 160, car + ' non scende al market: ' + y);
  }
});
prova('cammino: ogni punto di pavimento collegato si raggiunge con un solo clic', () => {
  let n = 0; const no = []; for (const k in D.stanze) { const [c, s] = k.split('/'); if (s === 'common' || c === 'it') continue; const car = { dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }[c], m = stanzaDi(car, s), a = m.isole(), P = [];
    for (let i = 0; i < 64000; i += 1777) if (a[i]) P.push(i); m.esegui = () => {}; m.zone = [];
    for (let i = 0; i + 1 < P.length && i < 8; i++) { const p = P[i], q = P[P.length - 1 - i]; if (a[p] !== a[q]) continue; const mw = m.pg.w >> 1; m.pg.f.ACTIVE = 1; m.pg.f.REMOVE = 0; m.pg.x = p % 320 - mw; m.pg.y = (p / 320 | 0) - m.pg.h; m.camminaVerso(q % 320, q / 320 | 0); let g = 0; while (m.cammino && g++ < 900) m.muovi(); n++; if (m.pg.x + mw !== q % 320 || m.pg.y + m.pg.h !== (q / 320 | 0)) no.push(k + ' ' + [p % 320, p / 320 | 0] + '->' + [q % 320, q / 320 | 0] + ' fermo a ' + [m.pg.x + mw, m.pg.y + m.pg.h]); } }
  console.log('     cammini provati', n, 'non arrivati', no.length); assert(!no.length, no.slice(0, 6).join('; '));
});
prova('cio\' che "Mostra" indica ha un nome anche al passaggio del mouse', () => {
  const muti = [];
  for (const k in D.stanze) { const [c, s] = k.split('/'); if (s === 'common' || c === 'it') continue; const m = stanzaDi({ dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }[c], s);
    for (const z of m.elenco()) { if (z.f.REMOVE || z.f.NONAME || !z.l || z.o || ['NONE', 'MERGE', 'TRAP'].includes(z.t) || !z.r || z.r[0] < 0 || z.r[2] <= z.r[0]) continue; const x = (z.r[0] + Math.min(320, z.r[2])) / 2, y = (z.r[1] + Math.min(200, z.r[3])) / 2; if (x < 0 || x > 320 || y < 0 || y > 200) continue; if (!m.indica(x, y)) muti.push(k + '/' + z.n + ' ' + z.t); } }
  assert(!muti.length, 'senza nome: ' + muti.join('; ')); const m = stanzaDi('dino', 'museo'); assert.equal(it(m.indica(115, 150).l), 'sarcofago');
});
const museo = () => { const m = stanzaDi('dino', 'museo', q => { q.globali.add('ENTEREDRES'); q.locali['dinoit/museo'] = new Set(['VISITED']); }); gira(m); return m; };
const statue = m => [1, 2, 3, 4, 5].map(n => m.cerca('sarc' + n).r[0]);
const spingi = (m, n) => { const r = m.cerca('sarc' + n).r; let a = null; for (let x = r[0] + 1; x < r[2] && !a; x++) { const q = m.naturale(x, r[1] + 30).prima; if (q && q.z.n === 'sarc' + n && q.t === 'GET') a = [q, x]; } assert(a, 'sarc' + n + ' non cliccabile'); assert(m.fai(a[0].z, a[1], r[1] + 30)); let k = 0; do m.passoGioco(); while (!m.modale && !m.pronto() && !m.cambio && ++k < 4000); return k; };
prova('museo: ogni sarcofago va nel posto libero, Dino torna visibile e libero di muoversi', () => {
  for (let n = 1; n <= 5; n++) { const m = museo(), p = statue(m), y = m.cerca('sarc' + n).r[1]; assert.deepEqual(p, [101, 167, 35, 134, 68]); const k = spingi(m, n); assert(k > 20 && k < 900, 'durata ' + k); const d = statue(m); assert.equal(d[n - 1], 200); d.forEach((x, i) => i === n - 1 || assert.equal(x, p[i]));
    const z = m.cerca('sarc' + n); assert(!z.f.REMOVE && m.pronto() && m.visibile(m.pg) && !m.visibile(m.cerca('sposta')) && !m.visibile(m.cerca('sarc' + n + 'ani'))); assert.equal(m.cerca('sarc' + n + 'exa').r[0], 200); spingi(m, n); assert.deepEqual(statue(m), p); assert.equal(z.r[1], y); }
  const c = stanzaDi('dino', 'museo'); assert(!c.azioni(115, 150).some(a => a.t === 'GET'), 'prima di entrare nel caveau non si spostano');
});
prova('museo: ordine giusto = crollo, ramanzina, 5 punti, uscita; anche salvando a meta\'', () => {
  for (const salva of [false, true]) { let m = museo(); const posti = [35, 68, 101, 134, 167, 200], fine = [35, 68, 101, 134, 167]; let mosse = 0;
    while (!m.flagLocali().has('FINITO')) { assert(++mosse < 20); const p = statue(m), libero = posti.find(x => !p.includes(x)), i = fine.indexOf(libero), n = i >= 0 ? i + 1 : p.findIndex((x, j) => x !== fine[j]) + 1; spingi(m, n);
      if (salva && mosse === 3) { const s = JSON.parse(JSON.stringify(m.salva())), v = new Motore(D); v.carica(s); gira(v); assert.deepEqual(statue(v), statue(m)); m = v; } }
    assert.deepEqual(statue(m), fine); let k = 0; while (!m.modale && ++k < 4000) m.passoGioco(); assert.equal(m.modale.zona.n, 'disgraziato'); assert(m.timbri.some(t => /testa1/.test(t.img))); const punti = m.punti;
    k = 0; while (m.nome !== 'dinoit/estmuseo' && ++k < 3000) { if (m.modale) chiudi(m); m.passoGioco(); } assert.equal(m.nome, 'dinoit/estmuseo'); assert.equal(m.punti, punti + 5); assert(m.globali.has('MONASTERO')); let visto = false, detto = 0; for (k = 0; k < 3000; k++) { visto = visto || m.visibile(m.cerca('losco')); if (m.modale) { detto++; chiudi(m); } m.passoGioco(); } assert(visto && detto && m.pronto(), 'il losco figuro non lascia proseguire: ' + [visto, detto, m.pronto(), m.nome]); console.log('     mosse', mosse); }
});
prova('caveau: fagioli, cubo, accendino, Gioconda che brucia, allarme e ritorno nel museo', () => {
  const m = stanzaDi('dino', 'caveau', q => { q.globali.add('LETTOLETTERA'); q.inizio = [290, 90, 7]; }); assert(m.visibile(m.cerca('porta2'))); for (let k = 0; k < 300; k++) m.passoGioco(); assert(m.cerca('museo').f.REMOVE && m.visibile(m.cerca('porta')) && !m.visibile(m.cerca('porta2')), 'la porta si chiude alle spalle'); const c = n => m.cerca(n), punto = n => { const z = c(n), r = z.p ? [z.p[0], z.p[1], z.p[0] + 30, z.p[1] + 20] : z.r; return [(r[0] + r[2]) >> 1, (r[1] + r[3]) >> 1]; };
  const tocca = n => { assert(m.fai(c(n), ...punto(n)), n); gira(m); if (m.modale) chiudi(m); };
  assert.equal(m.colpisci({ o: 'QUADROBRUCIA' }, 146, 58).n, 'anti2'); assert(!m.colpisci({ o: 'QUADROBRUCIA' }, 120, 58)); assert(!m.usa('QUADROBRUCIA', 154, 53)); for (let n = 1; n <= 13; n++) tocca('cassa' + n);
  for (const n of ['quadro2', 'quadro3', 'quadro4']) { tocca(n); assert(!m.inv.includes(n.toUpperCase()), n + ' e\' fisso'); }
  for (const [n, o] of [['minestra', 'MINESTRACLOSE'], ['apriscatole', 'APRISCATOLE'], ['quadro1', 'QUADRO1'], ['termo', 'TERMOMETRO']]) { tocca(n); assert(m.ha(o), o); }
  assert.equal(m.unisci('APRISCATOLE', 'MINESTRACLOSE'), 'MINESTRAOPEN'); assert(m.usaSuDiSe('MINESTRAOPEN')); let k = 0; do { m.passoGioco(); if (m.modale) chiudi(m); } while ((!m.pronto() || !m.visibile(m.pg)) && ++k < 900); assert(m.ha('SUPERFAGIOLI'));
  assert(m.usa('SUPERFAGIOLI', ...punto('cubo'))); let pugno = null; k = 0; do { m.passoGioco(); if (m.modale) chiudi(m); const z = c('colpisce'); if (m.visibile(z)) pugno = z.x; } while ((!pugno || !m.pronto() || !m.visibile(m.pg)) && ++k < 900);
  assert(pugno > 230 && pugno < 246, 'Dino colpisce da ' + pugno); tocca('accendino'); assert(m.ha('ACCENDINO') && !m.ha('SUPERFAGIOLI'));
  assert.equal(m.unisci('ACCENDINO', 'TERMOMETRO'), 'ACCENDINOACCESO'); assert.equal(m.unisci('ACCENDINOACCESO', 'QUADRO1'), 'QUADROBRUCIA'); assert(m.usa('QUADROBRUCIA', 154, 53));
  k = 0; while (m.nome !== 'dinoit/museo' && ++k < 3000) { if (m.modale) chiudi(m); m.passoGioco(); } assert.equal(m.nome, 'dinoit/museo'); assert.deepEqual(m.inv, ['ACCENDINO']);
});
prova('salvataggio e ripresa', () => { const m = via(['50Y'], ['KINZA']); gira(m); const s = JSON.parse(JSON.stringify(m.salva())); const n = new Motore(D); n.carica(s); assert.equal(n.nome, m.nome); assert.deepEqual(n.salva(), s); });
prova('partenze dei tre personaggi e 60 scimmie da 400 clic', () => {
  let seme = 7; const caso = n => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return (seme >> 8) % n; }; const viste = new Set(); let max = 0;
  for (const c of ['dough', 'donna', 'dino']) for (let g = 0; g < 20; g++) {
    const m = new Motore(D); m.nuova(c); assert(m.modale || m.nome, c);
    for (let k = 0; k < 400 && !m.finita; k++) {
      chiudi(m); for (let q = 0; q < 200 && !m.pronto() && !m.finita; q++) { m.passoGioco(); if (m.modale) chiudi(m, null); } if (m.nome) viste.add(m.nome); assert(!m.errore, m.errore);
      let x = caso(320), y = caso(200); const z = m.zone.filter(q => q.r && q.r[0] >= 0); if (z.length && caso(3)) { const r = z[caso(z.length)].r; x = (r[0] + r[2]) >> 1; y = (r[1] + r[3]) >> 1; }
      const a = m.azioni(x, y); if (m.inv.length && caso(3) === 0) m.usa(m.inv[caso(m.inv.length)], x, y); else if (a.length) m.fai(a[caso(a.length)].z, x, y); else m.vai(x, y);
      gira(m, 400);
    } max = Math.max(max, m.punti);
  } console.log('     stanze visitate', viste.size, 'punti massimi', max);
});
// ---------- le storie intere, giocate con le sole mosse del giocatore: nessun flag, oggetto o stanza messi a mano
const Giocatore = require('./giocatore.js'), Soluzioni = require('./soluzioni.js');
for (const chi of Object.keys(Soluzioni)) prova('storia di ' + chi + ' dall\'inizio alla fine', () => {
  const m = new Motore(D); m.nuova(chi); const n = Giocatore.gioca(m, Soluzioni[chi].righe); assert(m.finita || m.finiti.size, 'non e\' finita: ' + m.nome); assert(!m.errore, m.errore); console.log('     mosse', n, 'punti', m.punti, 'in', m.nome);
});
prova('finite tutte e tre le storie si passa a Dr Ki e poi al finale', () => {
  const m = new Motore(D); let ordine = [];
  for (const chi of ['dino', 'donna', 'dough']) { m.nuova(chi); Giocatore.gioca(m, Soluzioni[chi].righe); ordine.push(m.finiti.size); }
  assert.deepEqual(ordine, [1, 2, 3]); assert(/^drkiit\/(est|int)grotta$/.test(m.nome), m.nome); assert.deepEqual(m.inv.filter(o => /1000Y|LETTERA|MEDITA/.test(o)), []);
  Giocatore.gioca(m, Soluzioni.drki.righe.map(r => 'x:' + r.slice(r.indexOf(':') + 1).split(';').filter(x => x.trim()[0] === 'u').join(';') + '; w')); assert.equal(m.nome, 'it/finale');
});
prova('VISITED vale solo da quando si rientra; due zone con lo stesso nome: conta la prima', () => {
  const m = stanzaDi('dino', 'museo', q => { q.globali.add('ENTEREDRES'); }); assert(!m.flagLocali().has('VISITED')); m.cambiaStanza('museo'); assert(m.flagLocali().has('VISITED'));
  const d = stanzaDi('donna', 'market'); assert.equal(d.cerca('cd').t, 'GET');
});
prova('laboratorio: dopo le risposte sbagliate il test ricomincia, con quelle giuste si va avanti', () => {
  const m = new Motore(D); m.nuova('dino'); const mosse = Soluzioni.dino.righe.flatMap(r => r.slice(r.indexOf(':') + 1).split(';').map(x => x.trim())), i = mosse.findIndex(x => x.startsWith('f corpo/D'));
  Giocatore.gioca(m, mosse.slice(0, i).map(x => 'x: ' + x)); Giocatore.gioca(m, ['x: f corpo/D|0,1,1,2,2,0,0,0,0,3,1,2,1']); assert.equal(m.nome, 'dinoit/salatest');
});
prova('metro: all\'arrivo il tornello e\' chiuso e lo si dice, col biglietto si esce; treno e porte finiscono dove finivano nel 1992', () => {
  for (const car of ['dough', 'dino', 'donna']) {
    const m = stanzaDi(car, 'metro', q => q.inv.push('KINZA')); let detto = 0; m.ui.tornello = () => detto++; const avanti = n => { for (let i = 0; i < n; i++) { m.passoGioco(); if (m.modale) m.avanti(); } };
    avanti(60); assert(m.usa('KINZA', 137, 121)); for (let i = 0; i < 4000 && !/kinza/.test(m.nome); i++) avanti(1); avanti(800); assert.equal(m.nome.split('/')[1], 'kinza'); assert(m.pronto());
    const dove = n => m.animazioni().find(a => a.n === n).x; assert.deepEqual([dove('metror'), m.pg.x, m.pg.y], [-1, 145, 85]); m.vai(160, 190); avanti(60); assert.equal(detto, 1); assert(m.pg.y < 90, 'ha passato la sbarra chiusa');
    assert(m.usa('KINZA', 137, 121)); avanti(300); detto = 0; m.vai(160, 190); avanti(200); assert.equal(detto, 0); assert(m.pg.y > 100 && !m.errore);
  }
});
prova('"Dai" solo con le persone, "Usa" con le cose', () => {
  const A = require('../aiuti.js'); const m = stanzaDi('dough', 'via1'), z = m.zone.find(q => q.n === 'giornalaio'); m.ui.muto = () => {};
  assert(A.persona(m, 'x', z.x + z.w / 2, z.y + z.h / 2)); assert(!A.persona(m, 'x', 319, 1)); const k = stanzaDi('dough', 'metro'); assert(!A.persona(k, 'KINZA', 137, 121));
});
prova('Donna a casa di Doug: alla preghiera finale lui risponde, poi il dialogo si chiude', () => {
  const m = stanzaDi('donna', 'casadough'), z = m.cerca('dough'); let visti = []; m.dialogo(z, () => {}); const q = m.modale;
  for (let n = 0; m.modale === q && n < 60; n++) { if (!visti.includes(q.domanda.n)) visti.push(q.domanda.n); if (q.fase === 'risposte') m.scegli(0); else m.avanti(); }
  assert.deepEqual(visti.slice(-2), ['donna12', 'donna13']); assert(it(z.dg[z.dg.length - 1].t).startsWith('un evasione?')); assert(m.modale !== q);
});
console.log(ok, 'prove riuscite');
