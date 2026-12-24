/* Le voci: ogni battuta del gioco trova il suo file o mostra il testo.  node gioco/prove/voci.js [lingua] */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), G = path.join(__dirname, '..'), cod = process.argv[2] || 'it';
globalThis.window = globalThis; globalThis.matchMedia = null; require('../dati.js'); if (cod !== 'it') require('../lingue/' + cod + '.js'); require('../lingua.js'); require('../voci/posti.js'); require('../voci/' + cod + '.js'); require('../hd/labbra.js'); require('../voce.js');
const D = globalThis.DATI, I = globalThis.VOCI, E = I[cod], CIFRE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; let male = 0;
const prova = (n, f) => { try { console.log('OK  ', n, f() || ''); } catch (e) { male++; console.log('NO  ', n, '\n     ', e.message.slice(0, 600)); } };
const file = new Set(fs.readdirSync(path.join(G, 'voci', cod)).filter(f => f.endsWith('.ogg')).map(f => f.slice(0, -4)));
prova('ogni codice dell\'indice ha il suo file, e viceversa', () => { assert.deepEqual(Object.keys(E).filter(c => !file.has(c)), []); assert.deepEqual([...file].filter(c => !E[c]), []); return file.size + ' file'; });
prova('durate e bocche a posto', () => { const v = []; for (const c in E) { const [d, b] = E[c]; if (!(d > .15 && d < 60) || b.length % 2 || /[^XMAEOUFLS]/.test(b.replace(/(.)./g, '$1'))) { v.push(c); continue; } let s = 0; for (let i = 1; i < b.length; i += 2) s += CIFRE.indexOf(b[i]) * .02; if (Math.abs(s - d) > .06) v.push(c + ' ' + s.toFixed(2) + '/' + d); } assert.deepEqual(v, []); });
prova('ogni registrazione dura quanto dice l\'indice (nessuna tagliata a meta\')', () => { const v = []; for (const c in E) { const f = path.join(G, 'voci', cod, c + '.ogg'); if (!file.has(c)) continue; const b = fs.readFileSync(f), i = b.lastIndexOf('OggS'), d = Number(b.readBigInt64LE(i + 6)) / 48000; if (Math.abs(d - E[c][0]) > .25) v.push(c + ' ' + d.toFixed(2) + ' invece di ' + E[c][0]); } assert.deepEqual(v, []); });
prova('ogni punto del gioco con una battuta trova il suo posto nell\'indice', () => {
  const manca = [], muti = new Set(); let n = 0, ok = 0; const CAR = { dinoit: 'dino', donnait: 'donna', doughit: 'dough', drkiit: 'drki' }, vuota = t => !/[a-z0-9]/i.test(String(t || ''));
  for (const k in D.stanze) { const [s, st] = k.split('/'); if (st === 'test') continue; for (const car of CAR[s] ? [CAR[s]] : ['dough', 'donna', 'dino']) { const m = { nome: k, car }, S = D.stanze[k];
    const vedi = (r, t) => { if (vuota([].concat(t).join(''))) return; n++; const q = [k + '|' + r, k + '|' + r + '|' + (car === 'dough' ? 'doug' : car)].find(q => q in I.posti); if (!q) { manca.push(k + '|' + r); return; } if (Voce.codice(m, r)) ok++; else muti.add(I.posti[q]); };
    vedi('|com', S.com); vedi('|fine', S.fine); for (const z of S.z) { vedi(z.n + '|esame', z.d); for (const g of z.dg || []) { if (z.n === 'pwd' || z.dg.find(x => x.n === g.n) !== g) continue; const p = z.n + '|' + (g.n || '-') + '|'; if (g.t !== 'NULL') vedi(p + 'd', g.t); g.r.slice(0, 5).forEach((a, i) => { if (a.t !== 'NULL') vedi(p + 'r' + i, a.t); }); } }
  } } assert.deepEqual(manca, []); return n + ' punti, con voce ' + ok + ', con il testo ' + (n - ok) + (muti.size ? ' (' + muti.size + ' battute non registrate)' : '');
});
/* un viso ha le otto bocche (piu' gli occhi chiusi, se si vedono); gli apparecchi e gli spioncini hanno solo le luci o gli occhi; 0 = foglio non ancora disegnato, il ritratto resta fermo */
prova('ogni ritratto con le labbra ha tutte le posizioni', () => {
  const L = globalThis.HD.labbra, v = []; let n = 0, muti = 0, attesa = 0;
  for (const k in L) if (!L[k].come) { if (L[k].f) assert(fs.existsSync(path.join(G, 'hd', L[k].f)), L[k].f); L[k].c.forEach((c, i) => { if (!c) { attesa++; return; } const b = [...'MAEOUFLS'].filter(p => c[p]).length; if (b === 8 && c.b && (!c.c || c.o) && L[k].f) n++; else if (!b && (c.s || c.c)) muti++; else v.push(k + i); }); }
  assert.deepEqual(v, []); return n + ' visi, ' + muti + ' senza bocca' + (attesa ? ', ' + attesa + ' ancora da disegnare' : '');
});
process.exitCode = male ? 1 : 0;
