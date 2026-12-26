/* I rumori aggiunti: gioca tutte le storie e controlla che i suoni scattino, che i file esistano e che entrando in una stanza o caricando una partita non parta una raffica.   node prove/rumori.js */
'use strict'; const P = require('path').join(__dirname, '..') + '/', fs = require('fs'); require(P + 'dati.js'); const Motore = require(P + 'motore.js'), G = require(P + 'prove/giocatore.js'), T = require(P + 'prove/soluzioni.js'), R = require(P + 'rumori.js');
let errori = 0; const no = t => { errori++; console.log('NO', t); };
for (const f of R.tutti()) if (!fs.existsSync(P + 'audio/' + (f.endsWith('*') ? f.slice(0, -1) + '_0.ogg' : f + (/^nuovo_/.test(f) ? '.wav' : '.ogg')))) no('manca il file ' + f);
for (const k in R.REGOLE) { const S = Object.keys(DATI.stanze).filter(s => s.split('/')[1] === k); for (const q of R.REGOLE[k]) if (!S.some(s => DATI.stanze[s].z.some(z => z.n === q[0]))) no(k + ': la zona ' + q[0] + ' non esiste'); }
const salvate = new Map(), sentiti = new Set(); let totale = 0, passi = 0;
for (const c of ['prologo', 'dough', 'donna', 'dino', 'drki']) {
  let m, n = 0, qui = [], entrata = 0, stanza = ''; const suona = f => { if (!f) return; sentiti.add(f); totale++; qui.push(f); if (!R.file(m).includes(f) && !/^(fx_porta|rm_scorre|rm_portone)$/.test(f)) no(m.nome + ': ' + f + ' non e\' tra i suoni preparati'); };
  m = new Motore(DATI, { suono: f => R.invece(m, f, suona) }); const passo = m.passoGioco.bind(m); m.passoGioco = () => { if (m.evento && !m.cammino && !m.bloccato && !m.pausa && !m.modale) R.attesa(m.evento, suona); passo(); n++; if (m.nome !== stanza) { stanza = m.nome; entrata = n; qui = []; } R.guarda(m, suona); if (n % 7 === 0 && R.REGOLE[m.nome.split('/')[1]]) { const t = m.salva(); if (t) salvate.set(m.nome, JSON.stringify(t)); } if (n - entrata === 2 && qui.length > 3) no(m.nome + ': raffica entrando: ' + qui.join(' ')); };
  m.nuova(c); G.gioca(m, T[c].righe, () => {}); if (!m.finita) no(c + ' non arriva alla fine'); passi += n;
}
/* caricando: dopo il primo sguardo la stanza ferma non fa rumore */
for (const [s, x] of salvate) { const F = [], b = new Motore(DATI, {}), t = JSON.parse(x); b.carica(t); const suona = f => f && F.push(f); for (let i = 0; i < 3; i++) { R.guarda(b, suona); while (b.modale) b.avanti(); b.passoGioco(); } if (F.length > 1) no('caricando ' + s + ': ' + F.join(' ')); }
if (sentiti.size < 45) no('troppo pochi suoni diversi: ' + sentiti.size);
console.log(errori ? errori + ' errori' : 'rumori a posto: ' + totale + ' suoni in ' + passi + ' passi, ' + sentiti.size + ' diversi, ' + salvate.size + ' partite caricate'); process.exit(errori ? 1 : 0);
