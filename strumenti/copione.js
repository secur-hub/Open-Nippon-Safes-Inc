/* Copione da recitare in inglese: node strumenti/copione.js  ->  strumenti/lingue/copione.en.tsv
   Una riga per registrazione, in ordine di scena: codice (lo stesso della voce italiana), personaggio, scena, testo a schermo, testo da dire, italiano.
   I testi si correggono in strumenti/lingue/parlato.en.txt (poi python -I strumenti/correggi.py e di nuovo questo). */
'use strict';
const fs = require('fs'), path = require('path'), G = path.join(__dirname, '..', 'gioco'); global.window = global;
require(G + '/dati.js'); const it = JSON.parse(JSON.stringify(DATI)); require(G + '/lingue/en.js'); require(G + '/lingua.js'); require(G + '/voci/posti.js'); require(G + '/voci/it.js');
const bello = LINGUA.bello, unito = x => x === undefined || x === null ? undefined : [].concat(x).join(' ').replace(/\\n/g, ' / ');
function testo(D, posto) {
  const [st, z, n, p] = posto.split('|'), S = D.stanze[st]; if (!z) return unito(S[n]);
  if (n === 'vignetta') return unito((S.z.find(q => q.n === 'slide' && q.st) || {}).st);
  const L = S.z.filter(q => q.n === z); if (n === 'esame') return unito((L.find(q => q.d) || {}).d);
  for (const q of L) for (const g of q.dg || []) if ((g.n || '-') === n) return p === 'd' ? g.t : (g.r[+p.slice(1)] || {}).t;
}
/* numeri in lettere */
const U = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), D10 = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const lettere = n => n < 20 ? U[n] : n < 100 ? D10[n / 10 | 0] + (n % 10 ? '-' + U[n % 10] : '') : n < 1000 ? U[n / 100 | 0] + ' hundred' + (n % 100 ? ' and ' + lettere(n % 100) : '') : lettere(n / 1000 | 0) + ' thousand' + (n % 1000 ? (n % 1000 < 100 ? ' and ' : ' ') + lettere(n % 1000) : '');
const cifre = s => [...s].map(c => U[c]).join(' ');
const SIGLE = new Set('IQ TV CD ROM RAM IOU II III VI CP OK COBOL CGA'.split(' ')), PROPRI = new Set(('Tyoko Kinza Subu Tozaiku Mitsushita Mitsushino Nippon Safes Eimin Sento Kaiten Zushi Saku Rambo Katana Shinjuku Buddha Donna Fatale Doug Nuts Dino Fagioli Max Kos Susy Vice Magilla Ninok Dynabyte Hiroshima Einstein Leonardo Vinci Pico Girandola Robin ' +
  'Good Cyrano Bergerac Hayawara Egypt Raphaella Karras Tutankraxis Cheopippo Baudeses Fanfanophren Handreoptis Theban Buta Futotta Shangri La Cray I').split(' ')), COMUNI = new Set(['GOOD', 'LA', 'VICE', 'SAFES', 'MAX']);
const DIRE = { 'STIMUL. DATA #430': 'stimul data, number four three zero ', 'PORNOSHOW #16': 'Pornoshow, number sixteen', '80x25': 'eighty by twenty-five', 'CP/M': 'C P M', 'ZX81': 'Z X eighty-one', '80586': 'eighty-five eighty-six', '100 MHz': 'hundred megahertz', SuperCGA: 'super CGA', "'79": 'seventy-nine', '696969': 'six nine, six nine, six nine',
  '2.718281828459': 'two point ' + cifre('718281828459'), 'a kind of 00...': 'a kind of double-oh...', '29.99¥': 'twenty-nine point nine nine yen', '.95¥': 'point nine five yen', 'Q1 Q2': 'Q one Q two', 'h-bar': 'aitch-bar', 'delta p ': 'delta pee ', 'number 127': 'number one two seven', 'pigeonhole 127': 'pigeonhole one two seven', '1001 ways': 'a thousand and one ways',
  'HAYAWARA II': 'HAYAWARA the Second', 'HANDREOPTIS VI': 'HANDREOPTIS the Sixth', 'BAUDESES III': 'BAUDESES the Third', 'an Oric 1 ': 'an Oric One ', 'IOU': 'I O U', 'Inc. Or rather': 'Incorporated. Or rather', 'Inc.': 'Incorporated', 'INC.': 'Incorporated' };
function daDire(s) {
  for (const a in DIRE) s = s.split(a).join(DIRE[a]);
  s = s.replace(/(\d+)\s*%/g, '$1 percent').replace(/(\d)¥/g, '$1 yen').replace(/\d{1,3}(?:,\d{3})+|\d+/g, n => lettere(+n.replace(/,/g, ''))).replace(/\s*&\s*/g, ' and ').replace(/\bDr\. /g, 'Doctor ').replace(/\bMr\. /g, 'Mister ').replace(/ - /g, ', ').replace(/ \/ /g, '. ');
  // tutto maiuscolo: era il modo di gridare, o un cartello. Nella voce lo decide la recitazione
  s = s.replace(/[A-Z][A-Z']*[A-Z]\b/g, w => { if (SIGLE.has(w) || w === 'Q') return w; const m = w[0] + w.slice(1).toLowerCase(); return PROPRI.has(m) && !(COMUNI.has(w) && !/NIPPON|KOS|ROBIN/i.test(s)) ? m : w.toLowerCase(); }).replace(/\bi('|\b)/g, 'I$1').replace(/\bA(?= [a-z])/g, (q, i) => i && !/[.!?"] $/.test(s.slice(0, i)) ? 'a' : q);
  const s0 = s = s.replace(/ ?\.{2,}/g, '...'); s = s.replace(/(^["(.\s]*|[.!?]\s+["(]?)([a-z])/g, (q, a, b, i) => /\.\.\.["\s]*$/.test(s0.slice(0, i) + a) ? q : a + b.toUpperCase()).replace(/ {2,}/g, ' ');
  for (const n of ['Hot Sushi', 'Eternal Rest', 'Dead Mouse', 'Last Food', 'Lucky Look', 'Little Toner', 'Ape Island', 'Dark Lady', 'Hot Red', 'Vice perfume', 'Mitsushita Technologies', 'Mitsushita Corporation', 'Tyoko Network', 'Shangri-La']) s = s.split(n.toLowerCase()).join(n).split(n[0] + n.slice(1).toLowerCase()).join(n);
  return s;
}
const visti = new Set(), righe = [], SOLO = c => !VOCI.it[c] && c !== 'drki_5aeda9';
for (const posto in VOCI.posti) {
  const c = VOCI.posti[posto]; if (visti.has(c)) continue; visti.add(c);
  const e = bello(testo(DATI, posto), '%s'), i = bello(testo(it, posto), '%s'), chi = c.replace(/_[0-9a-f]{6}$/, ''), scena = posto.split('|')[0], metti = (c, a, b) => righe.push([c, chi, scena, a, daDire(a), b].map(x => x.replace(/\s*\n\s*/g, ' / ').replace(/\t/g, ' ')));
  const punti = Object.keys(VOCI.it).filter(x => x.startsWith(c + '_'));       // Kos: una frase intera per ogni punteggio
  if (punti.length) { for (const p of punti) { const n = String(+p.split('_').pop()); metti(p, e.replace('%s', n), i.replace('%s', n)); } continue; }
  if (SOLO(c)) continue;                                                       // risposte dei quiz e profili del test: solo testo, come in italiano
  metti(c, e, i);
}
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'lingue', 'copione.en.tsv'), 'codice\tpersonaggio\tscena\ttesto\tda dire\titaliano\n' + righe.map(r => r.join('\t')).join('\n') + '\n');
  console.log(righe.length, 'registrazioni,', righe.reduce((n, r) => n + r[4].length, 0), 'caratteri; mancano rispetto alla voce italiana:', Object.keys(VOCI.it).filter(c => !righe.some(r => r[0] === c)).join(' ') || 'nessuna');
}
module.exports = { righe };
