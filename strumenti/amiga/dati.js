/* Dati di gioco per la versione Amiga: da gioco/dati.js e dalle traduzioni a file binari che il programma C legge cosi' come sono (68k: prima il byte alto).
   Uso: node strumenti/amiga/dati.js USCITA
   Scrive  gioco.dat (stanze, zone, comandi, dialoghi, programmi, pavimenti), testi.it .en .fr .de, nomi.h (numeri dei nomi per il C), nomi.json (per le prove e per i convertitori). */
const fs = require('fs'), vm = require('vm'), lz4 = require('./lz4.js'), path = require('path'), U = process.argv[2] || 'amiga-prova/dati', G = path.join(__dirname, '../../gioco/'); fs.mkdirSync(U, { recursive: true });
const Motore = require(G + 'motore.js');
/* un mondo per ogni lingua: gli stessi dati, con le parole tradotte */
function mondo(l) {
  const c = {}; c.window = c; vm.createContext(c); const L = f => vm.runInContext(fs.readFileSync(G + f, 'utf8'), c);
  L('dati.js'); L('nomi.js'); if (l !== 'it') { L('lingue/' + l + '.js'); } L('lingua.js'); L('vie.js'); c.D = c.DATI; c.m = null;
  const s = fs.readFileSync(G + 'schermo.js', 'utf8'), a = s.indexOf('const RESTA'), b = s.indexOf('const etichetteOgg'); vm.runInContext(s.slice(a, b) + ';this.bello=bello', c); return c;
}
const LINGUE = ['it', 'en', 'fr', 'de'], W = LINGUE.map(mondo), D = W[0].DATI, tutti = f => W.map((w, i) => f(w.D, w, i));
/* i caratteri dell'Amiga sono Latin-1 */
const latino = s => s.replace(/…/g, '...').replace(/[’‘]/g, "'").replace(/[“”„]/g, '"').replace(/[–—]/g, '-').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/\u202f/g, '\u00a0').replace(/[^\u0000-\u00ff]/g, q => { console.error('carattere fuori da Latin-1:', q, q.charCodeAt(0).toString(16)); return '?'; });
const T = LINGUE.map(() => []), giaT = new Map(), testo = v => { const k = v.join('\u0001'); if (giaT.has(k)) return giaT.get(k); v.forEach((s, i) => T[i].push(latino(s))); giaT.set(k, T[0].length - 1); return T[0].length - 1; };
const bello = f => testo(W.map((w, i) => { const s = f(w.D, w); vm.runInContext('m={punti:"%s"}', w); return w.bello(s); }));
/* elenchi di nomi: ognuno diventa un numero */
const E = {}, id = (e, n) => { const q = E[e] = E[e] || new Map(); if (!q.has(n)) q.set(n, q.size); return q.get(n); };
const NO = -32768, DISCHI = ['disk0', 'disk1', 'disk2', 'disk3', 'disk4'], TIPI = ['NONE', 'DOOR', 'GET', 'SPEAK', 'HEAR', 'EXAMINE', 'MERGE', 'COMMAND', 'TRAP'], SEGNI = ['REMOVE', 'ACTIVE', 'LOOPING', 'NONAME', 'FIXED', 'NOWALK', 'CLOSED', 'LOCKED', 'ACTING', 'NOMASKED', 'CHARACTER'];
const CMD = ['SET', 'CLEAR', 'TOGGLE', 'START', 'STOP', 'SPEAK', 'GET', 'LOCATION', 'OPEN', 'CLOSE', 'ON', 'OFF', 'CALL', 'DROP', 'MOVE', 'QUIT'], OPS = ['SHOW', 'WAIT', 'ENDSCRIPT', 'ON', 'OFF', 'START', 'SOUND', 'LOOP', 'ENDLOOP', 'CALL', 'MOVE', 'PUT', 'INC', 'DEC', '=', 'ARROT'];
const CAR = ['dino', 'donna', 'dough', 'drki'], CART = CAR.map(c => Motore.CARTELLE[c]), I = D.immagini;
for (const k in D.stanze) id('R', k); for (const k in I) id('I', k); for (const l of CAR) for (const o of D.oggetti[l]) id('O', o);
for (const f of ['@ENTER', '@EXIT', 'VISITED', 'FINITO', 'ASFALTO', 'SFOGLIATO', 'CRAVATTA']) id('F', f);
const parole = [], P = v => { parole.push(v); return parole.length - 1; };       // mucchio di parole da 16 bit
const cond = i => { if (!i) return -1; const a = P(i.g ? 1 : 0); P(i.f.length); for (const [n, s] of i.f) P(id('F', n) | (s ? 0x8000 : 0)); return a; };
const nomeSuono = n => n.toLowerCase().replace('.snd', '');
/* personaggi che si possono "indossare" cambiando stanza, comprese le figure delle schermate (doughr, dinor...) */
const pgs = [], pg = n => { n = n.toLowerCase(); let i = pgs.findIndex(q => q[0] === n); if (i >= 0) return i; const mini = n.startsWith('mini'); let b = mini ? n.slice(4) : n, tras = false; if (b.endsWith('tras')) { b = b.slice(0, -4); tras = true; } const c = CAR.indexOf(b); pgs.push([n, c, mini ? 1 : 0, tras ? 1 : 0, id('G', n)]); return pgs.length - 1; };
for (const n of CAR) { pg(n); pg('mini' + n); } pg('donnatras'); pg('minidonnatras');
const mete = [], meta = d => { d = d.toLowerCase(); let i = mete.findIndex(q => q.n === d); if (i >= 0) return i; const p = d.split('.'), q = { n: d, slide: -1, pg: -1, r: [-1, -1, -1, -1, -1], poi: -1, asfalto: 0 }; mete.push(q); i = mete.length - 1;
  if (p[1] === 'slide') { q.slide = id('G', p[0]); q.asfalto = p[0] === 'endlesstgz' ? 1 : 0; q.poi = meta(p.slice(2).join('.')); return i; }
  if (p[1]) q.pg = pg(p[1]); q.r = [...CART.map(c => D.stanze[c + '/' + p[0]] ? c + '/' + p[0] : 'it/' + p[0]), 'it/' + p[0]].map(k => D.stanze[k] ? id('R', k) : -1); return i; };
for (const k in Motore.INIZI) meta(Motore.INIZI[k]); meta('museo.dino'); meta('estgrotta.drki');
const comandi = [], lista = l => { if (!l) return [0, -1]; const da = comandi.length, L = []; for (const q of l) { const c = CMD.indexOf(q.c), a = q.a; if (c < 0) throw new Error('comando ' + q.c); let x = 0, y = 0; if (c < 3) { x = parole.length; y = a.length; a.forEach(([g, f]) => P(id('F', f) | (g ? 0x8000 : 0))); } else if (q.c === 'LOCATION') x = meta(a[0]); else if (q.c === 'CALL') x = id('C', a[0]); else if (q.c === 'DROP') x = id('O', a[0]); else if (q.c === 'MOVE') { x = a[0]; y = a[1]; } else if (q.c !== 'QUIT') x = id('Z', a[0]); L.push([c, cond(q.i), x, y]); } comandi.push(...L); return [da, L.length]; };
/* programmi delle animazioni, gia' passati per andatura e calma del motore */
const m0 = new Motore(D), prog = [], ops = [], vars = [], giaP = new Map();
function programma(disk, s) {
  const k = disk + '/' + s; if (giaP.has(k)) return giaP.get(k); const p = D.programmi[k]; if (!p) { giaP.set(k, -1); return -1; }
  m0.stanza = { disk, bg: '' }; const z = { k: 'A', s, img: null }; m0.misura(z); const V = Object.keys(p.v), v0 = vars.length; for (const v of V) { const q = p.v[v]; vars.push([id('V', v), q[0], q.length > 2 ? q[1] : NO, q.length > 2 ? q[2] : NO]); }
  const rif = r => { const [c, n] = r.split('.'); const f = { x: 1, y: 2, z: 3, f: 4 }[c]; return f ? [2, f, n ? id('Z', n) : -1, 0] : [0, 0, -1, 0]; };                              // campo di una zona
  const val = v => { v = String(v); if (/^-?\d+(\.\d+)?$/.test(v)) return [0, 0, -1, Math.round(+v * 65536)]; return V.includes(v) ? [1, 0, V.indexOf(v), 0] : rif(v); };
  const o0 = ops.length, O = []; for (const o of z.prog) {
    let c = o[0] === 'SET' ? '=' : o[0], n = OPS.indexOf(c), a = [0, 0, -1, 0], b = a, q = -1; if (n < 0) throw new Error('op ' + o[0]);
    if (['ON', 'OFF', 'START', 'SOUND', 'PUT'].includes(c)) q = id('Z', o[1]); if (c === 'CALL') q = id('C', o[1]); if (c === 'LOOP') a = val(o[1]); if (c === 'MOVE') { a = val(o[1]); b = val(o[2]); } if (c === 'PUT') { a = val(o[2]); b = val(o[3]); }
    if (['INC', 'DEC', '='].includes(c)) { a = V.includes(o[1]) ? [1, 0, V.indexOf(o[1]), 0] : rif(o[1]); b = val(o[2]); }
    O.push([n, (c === 'PUT' ? o[4] : o[3]) ? 1 : 0, q, a, b]); if (c === 'ENDLOOP' && o[1]) for (const r of o[1]) O.push([OPS.indexOf('ARROT'), 0, -1, rif(r), [0, 0, -1, 0]]);
  }
  ops.push(...O); prog.push([o0, O.length, v0, V.length, z.prog.some(o => (o[0] === 'ON' || o[0] === 'OFF') && o[1] === 'yourself') ? 1 : 0]); giaP.set(k, prog.length - 1); return prog.length - 1;
}
const voci = (() => { const c = {}; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(G + 'voci/posti.js', 'utf8'), c); return c.VOCI.posti; })(), voce = (...k) => { const q = k.join('|'), e = ['dino', 'donna', 'doug'].map(c => voci[q + '|' + c]), c = voci[q] || (e[0] && '@' + e.join('@')); return c ? id('VOCE', c) : -1; };      // '@a@b@c' = una voce diversa per ogni protagonista
const CONT = /^(dispensa2?|cassetto\d|cont\d|arma\d|armadietto|cassapanca|cassetta|posta)$/, LUOGHI = /^(residenza|portares|museo|top|radio)$/;
const racconto = s => s.replace(/ {2,}/g, ' ').replace(/\b(tioko|tyoko|dough|nuts|einstein)\b/g, p => p[0].toUpperCase() + p.slice(1));
const zone = [], stanze = [], nodi = [], risposte = [], strade = [], mappe = [], giaM = new Map(), sfondi = [], etichette = {};
for (const k in D.stanze) {
  const S = D.stanze[k], z0 = zone.length;
  S.z.forEach((z, n) => {
    const di = d => d.stanze[k].z[n], r = z.r ? [0, 1, 2, 3].map(i => z.r[i] === undefined ? NO : z.r[i]) : [NO, 0, 0, 0], q = i => i === undefined || i === '' ? -1 : i, o = f => z[f] ? id('O', z[f]) : -1, c = lista(z.c); let g0 = nodi.length, gn = 0;
    if (z.dg) { const N = z.dg.length; gn = N; const R = z.dg.map((d, i) => { const r0 = risposte.length, v = d.n || '-'; d.r.forEach((a, j) => { const c = lista(a.c); risposte.push([a.t === 'NULL' ? -1 : bello(w => di(w).dg[i].r[j].t), typeof a.m === 'number' ? a.m : 0, a.nx ? z.dg.findIndex(q => q.n === a.nx) : -1, cond(a.i), c[0], a.c ? c[1] : -1, voce(k, z.n, v, 'r' + j)]); }); return [r0, d.r.length]; }); z.dg.forEach((d, i) => nodi.push([d.t === 'NULL' ? -1 : bello(w => di(w).dg[i].t), typeof d.m === 'number' ? d.m : 0, R[i][0], R[i][1], voce(k, z.n, d.n || '-', 'd')])); }
    let at = 0; if (CONT.test(z.n)) at |= 1; if (LUOGHI.test(z.n)) at |= 2;
    const l = z.l ? bello(w => di(w).l) : -1; if (z.ic && l >= 0 && etichette[z.ic] === undefined) etichette[z.ic] = l;
    const st = z.st ? testo(W.map(w => [].concat(di(w.D).st).join(' ').replace(/\\n/g, '\n').replace(/@@+/g, '...'))) : -1, p = z.p || [0, 0, 0], s = z.sp, d = z.d && z.d.join('').trim() ? bello(w => racconto(di(w).d.map(r => r.trim()).join(' '))) : -1;
    zone.push([id('Z', z.n), (z.k === 'A' ? 256 : 0) | TIPI.indexOf(z.t), z.f.reduce((a, f) => a | 1 << SEGNI.indexOf(f), 0), at, ...r, l, o('o'), o('ic'), o('o1'), o('o2'), o('o3'), z.m ? z.m[0] : NO, z.m ? z.m[1] : 0, s ? s[0] : NO, s ? s[1] : 0, s && s[2] !== undefined ? s[2] : -1, z.loc ? meta(z.loc) : -1, z.img && z.img !== 'yourself' ? id('G', z.img) : z.img ? -2 : -1, z.tf ? id('G', z.tf) : -1, z.so ? id('S', nomeSuono(z.so[0])) : -1, z.so ? +(z.so[1] || 1) : 0, Array.isArray(z.fr) ? z.fr[0] : 0, c[0], c[1], g0, z.dg ? gn : -1, z.k === 'A' && z.s ? programma(S.disk, z.s) : -1, d, p[0], p[1], p[2] || 0, st, voce(k, z.n, 'esame')]);
  });
  let mp = -1; const b = S.bg && (D.percorsi[S.disk + '/' + (S.mask || S.bg)] || D.percorsi[S.disk + '/' + S.bg]); if (b) { if (!giaM.has(b)) { giaM.set(b, mappe.length); mappe.push(lz4.comprimi(Buffer.from(b, 'base64').subarray(0, 8000))); } mp = giaM.get(b); }
  const n0 = strade.length; for (const n of S.nodi) strade.push([n[0], n[1]]); const c = lista(S.c), a = lista(S.ac), M = S.bg && (D.maschere[S.disk + '/' + (S.mask || S.bg)] || D.maschere[S.disk + '/' + S.bg]), ult = S.z.map((z, i) => z.st ? i : -1).filter(i => i >= 0).pop(), f0 = P((S.f0 || []).length); for (const f of S.f0 || []) P(id('F', f));
  const riga = b => S[b] ? bello(w => racconto([].concat(w.stanze[k][b]).map(r => r.trim()).join(' '))) : -1; if (S.bg) id('G', S.bg + '.bkgnd');
  stanze.push([z0, S.z.length, n0, S.nodi.length, S.disk ? DISCHI.indexOf(S.disk) : -1, S.bg ? id('B', S.bg) : -1, S.start ? S.start[0] : NO, S.start ? S.start[1] : 0, S.start && S.start[2] !== undefined ? S.start[2] : -1, riga('com'), riga('fine'), S.musica ? id('M', S.musica) : -1, S.suono ? id('S', nomeSuono(S.suono)) : -1, f0, c[0], c[1], a[0], a[1], mp, ult === undefined ? -1 : zone[z0 + ult][34], ...(M ? M.soglie : [-1, -1, -1, -1]), M ? M.livelli.reduce((a, q, i) => a | (q ? 1 << i : 0), 0) : 0, voce(k, '', 'com'), voce(k, '', 'fine'), S.bg ? id('SF', S.disk + '/' + S.bg) : -1, voce(k, 'slide', 'vignetta')]);
}
/* che cosa dice il puntatore su ogni zona: "Vai in piazza", "Prendi chiave"... due per zona: normale (porta chiusa, cosa fissa) e aperta o libera */
const frasiZona = [], MM = W.map(w => new Motore(w.D));
for (const k in D.stanze) D.stanze[k].z.forEach((z, n) => { for (const come of [0, 1]) frasiZona.push(testo(W.map((w, i) => {
  const m = MM[i], S = w.D.stanze[k]; if (m.nome !== k) { m.nome = k; m.stanza = S; m.locali = {}; m.zone = S.z.map(q => m.viva(q, k)); m.comuni = []; m.camminabile = null; m.pg.x = 100; m.pg.y = 100; try { m.camminabile = m.percorso(S); } catch (e) {} }
  const q = m.zone[n], L = w.LINGUA, t = q.t === 'TRAP' ? 'SCALE' : q.t; if (q.t === 'DOOR') q.f.CLOSED = come ? 0 : q.f.CLOSED || q.f.LOCKED; if (q.t === 'GET' && come) q.f.FIXED = 0;
  const it = L.italiano(k, q) || '', u = q.k === 'A' && !q.l ? null : w.VIE.uscita(k, q, it, n => m.cerca(n), L.cod); if (u) return (u.v + ' ' + (u.d || '')).trim(); const l = q.l && !q.f.NONAME ? L.bello(q.l) : ''; let d = false; try { d = q.t === 'DOOR' && !q.f.CLOSED && !q.f.LOCKED && q.k === 'Z' && q.r && !q.f.NOWALK && !!m.puntoDentro(q, 160, 150); } catch (e) {}
  const g = w.VIE.gesto(q, t, it, d); if (!g) return l; const o = L.minimo(L.bello(L.nudo(l))); if (g !== 'Parla con') return (L.T(g) + ' ' + o).trim(); const p = w.VIE.persona(o, it, L.cod); return ((/^(au|aux|à) /.test(p) || /^à l'/.test(p) ? 'Parle' : L.T(g)) + ' ' + p).trim();
}))); });
/* nomi che il C usa senza che ci siano nei dati */
for (const n of 'yourself sposta finito righthand labo1snd piazza cassaopen residenza buykinza2 piatta tuffo segretario sgocciola delay autob'.split(' ')) id('Z', n); id('V', 'deltay');
id('G', 'donnatras.talk'); for (const c of ['music', 'action', 'bosco']) id('M', c); for (const m in D.musiche) id('M', m); for (const s in D.suoni) id('S', s);
const nomeO = [...E.O.keys()].map(o => W[0].NOMI[o] ? bello((d, w) => w.NOMI[o]) : etichette[o] !== undefined ? etichette[o] : testo(LINGUE.map(() => o)));
const nomi = LINGUE.map(() => 0);
const trova = [...E.G.keys()].map(n => DISCHI.map(d => { for (const q of [d, ...DISCHI]) if (I[q + '/' + n]) return id('I', q + '/' + n); return -1; }));
const nomePg = (c, mini, tras) => id('G', (mini ? 'mini' : '') + CAR[c] + (c === 1 && tras ? 'tras' : ''));
const uomini = []; for (let c = 0; c < 4; c++) for (let q = 0; q < 2; q++) for (let t = 0; t < 2; t++) uomini.push([nomePg(c, q, t)]);
/* come si chiama ogni posto, per l'elenco dei salvataggi */
const luoghi = (() => { const q = fs.readFileSync(G + 'schermo.js', 'utf8'), a = q.indexOf('const LUOGHI ='), b = q.indexOf(', POSTI_S =', a), f = W.map(w => { vm.runInContext('{const tr = LINGUA.T;' + q.slice(a, b) + ';this.luogo = luogo}', w); return w.luogo; }); return Object.keys(D.stanze).map(k => [testo(f.map(l => l(k.split('/')[1])))]); })();
/* sezioni: numero di pezzi e contenuto */
for (const [n, l, q] of [['zone', zone, 36], ['stanze', stanze, 29], ['nodi', nodi, 5], ['risposte', risposte, 7], ['strade', strade, 2]]) l.forEach((r, i) => { if (r.length !== q) throw new Error(n + ' ' + i + ': ' + r.length + ' parole invece di ' + q + ': ' + r); });
const w16 = l => { const b = Buffer.alloc(l.length * 2); l.forEach((v, i) => { if (v < -32768 || v > 65535 || v !== Math.trunc(v)) throw new Error('valore ' + v + ' in ' + i); b.writeUInt16BE(v & 65535, i * 2); }); return b; }, tab = l => [l.length, w16(l.flat())];
const op = Buffer.alloc(ops.length * 20); ops.forEach(([c, mod, z, a, b], i) => { const p = i * 20; op[p] = c; op[p + 1] = mod; op.writeInt16BE(z, p + 2); [a, b].forEach((q, j) => { const r = p + 4 + j * 8; op[r] = q[0]; op[r + 1] = q[1]; op.writeInt16BE(q[2], r + 2); op.writeInt32BE(q[3], r + 4); }); });
const mb = []; let mo = mappe.length * 4; const mi = Buffer.alloc(mo); mappe.forEach((b, i) => { mi.writeUInt32BE(mo, i * 4); mo += b.length; mb.push(b); });
const SEZ = [tab(Object.values(I).map(q => [q[1], q[2], q[3]])), tab(trova), tab(zone), tab(stanze), tab(comandi), tab(parole), tab(nodi), tab(risposte), tab(prog), [ops.length, op], tab(vars), tab(mete.map(q => [q.slide, q.pg, ...q.r, q.poi, q.asfalto])), tab(pgs.map(q => [q[1], q[2], q[3], q[4]])), tab(strade), tab(nomeO), tab(uomini), tab(frasiZona.map((v, i) => i & 1 ? null : [v, frasiZona[i + 1]]).filter(Boolean)), [mappe.length, Buffer.concat([mi, ...mb])], tab(luoghi)];
const testa = Buffer.alloc(8 + SEZ.length * 8); testa.write('NSA1'); testa.writeUInt32BE(SEZ.length, 4); let off = testa.length; const corpo = []; SEZ.forEach(([n, b], i) => { if (b.length & 3) b = Buffer.concat([b, Buffer.alloc(4 - (b.length & 3))]); testa.writeUInt32BE(n, 8 + i * 8); testa.writeUInt32BE(off, 12 + i * 8); off += b.length; corpo.push(b); });
fs.writeFileSync(U + '/gioco.dat', Buffer.concat([testa, ...corpo]));
/* testi: quanti, posizioni, frasi chiuse da uno zero. In fondo le frasi dei menu, scritte in strumenti/amiga/frasi.txt */
const frasi = fs.existsSync(__dirname + '/frasi.txt') ? fs.readFileSync(__dirname + '/frasi.txt', 'utf8').split(/\r?\n/).filter(r => r && r[0] !== '#').map(r => r.split('|')) : [];
const f0 = T[0].length; frasi.forEach(r => { if (r.length !== 5 && r.length !== 2) throw new Error('frasi.txt: ' + r[0]); id('T', r[0]); LINGUE.forEach((l, i) => { const t = r.length === 5 ? r[i + 1] : W[i].LINGUA.T(r[1]); if (r.length === 2 && i && t === r[1]) console.error('senza traduzione', l, r[1]); T[i].push(latino(t.replace(/\\n/g, '\n'))); }); });
LINGUE.forEach((l, i) => { const b = T[i].map(s => Buffer.from(s + '\0', 'latin1')), q = Buffer.alloc(4 + b.length * 4); q.writeUInt32BE(b.length); let p = q.length; b.forEach((s, j) => { q.writeUInt32BE(p, 4 + j * 4); p += s.length; }); fs.writeFileSync(U + '/testi.' + l, Buffer.concat([q, ...b])); });
const C = n => n.toUpperCase().replace(/[^A-Z0-9]/g, '_'), H = ['/* scritto da strumenti/amiga/dati.js: non modificare a mano */', '#ifndef NOMI_H', '#define NOMI_H'];
for (const e of ['Z', 'F', 'O', 'R', 'B', 'C', 'M', 'S', 'V', 'G']) { const v = new Set(); for (const [n, i] of E[e]) { const q = e + '_' + C(n); if (!v.has(q)) H.push('#define ' + q + ' ' + i); v.add(q); } H.push('#define QUANTI_' + e + ' ' + E[e].size); }
for (const [n, i] of E.T || []) H.push('#define T_' + n + ' ' + (f0 + i)); mete.forEach((q, i) => H.push('#define META_' + C(q.n) + ' ' + i)); H.push('#define QUANTI_SF ' + E.SF.size, '#endif', ''); fs.writeFileSync(U + '/nomi.h', H.join('\n'));
const N = {}; for (const e in E) N[e] = [...E[e].keys()]; N.mete = mete.map(q => q.n); N.pg = pgs.map(q => q[0]); fs.writeFileSync(U + '/nomi.json', JSON.stringify(N));
console.log('gioco.dat', off >> 10, 'KB: zone', zone.length, 'comandi', comandi.length, 'programmi', prog.length, 'passi', ops.length, 'dialoghi', nodi.length, 'risposte', risposte.length, 'segni', E.F.size, 'voci', E.VOCE.size, 'testi', T[0].length, LINGUE.map(l => fs.statSync(U + '/testi.' + l).size >> 10).join('/'), 'KB'); console.log('sezioni KB', SEZ.map(q => (q[1].length / 1024).toFixed(1)).join(' '));
