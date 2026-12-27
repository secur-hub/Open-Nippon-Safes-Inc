/* Mette insieme la versione Amiga:  node strumenti/amiga/pacchetto.js   -> amiga-prova/uscita/NipponSafes-Amiga.lha e NipponSafes-Amiga.hdf
   Dentro c'e' solo roba nostra e del gioco: niente ROM, niente Workbench, niente Installer (lo mette il sistema di chi installa). */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), R = path.join(__dirname, '../..'), P = R + '/amiga-prova', U = P + '/uscita', ATT = fs.readFileSync(P + '/attrezzi.txt', 'utf8').trim(), Q = __dirname + '/pacchetto';
const latino = f => Buffer.from(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').replace(/[^\x00-\xff]/g, c => { throw new Error(f + ': carattere che l\'Amiga non ha: ' + c); }), 'latin1'); fs.mkdirSync(U, { recursive: true });
let r = cp.spawnSync('python', [__dirname + '/icone.py', P + '/icone'], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); const I = n => fs.readFileSync(P + '/icone/' + n + '.info');
const A = [['NipponSafes', fs.readFileSync(ATT + '/b/nippon')], ['NipponSafes.info', I('NipponSafes')], ['Installa', latino(Q + '/Installa')], ['Installa.info', I('Installa')], ['Leggimi', latino(Q + '/Leggimi')], ['Leggimi.info', I('Leggimi')], ['Licenza', latino(R + '/LICENZA-ORIGINALE.txt')], ['Licenza.info', I('Licenza')], ['Cassetto.info', I('Cassetto')]];
for (const f of ['gioco.dat', 'testi.it', 'testi.en', 'testi.fr', 'testi.de', 'suoni.dat', 'bassa.dat', 'alta.dat', 'voci.it', 'voci.en']) A.push(['dati/' + f, fs.readFileSync(P + '/dati/' + f)]);
/* LhA, metodo -lh0- (i dati sono gia' compressi), testata di livello 0 */
const TAB = new Uint16Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? c >> 1 ^ 0xA001 : c >> 1; TAB[i] = c; } const crc = b => { let c = 0; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ c >> 8; return c; };
const d = new Date(), quando = ((d.getFullYear() - 1980 << 25 | d.getMonth() + 1 << 21 | d.getDate() << 16 | d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1) >>> 0), pezzi = [];
const metti = (nome, b) => { const n = Buffer.from(nome, 'latin1'), h = Buffer.alloc(22 + n.length + 3); h[0] = h.length - 2; h.write('-lh0-', 2, 'latin1'); h.writeUInt32LE(b.length, 7); h.writeUInt32LE(b.length, 11); h.writeUInt32LE(quando, 15); h[19] = 0; h[20] = 0; h[21] = n.length; n.copy(h, 22); h.writeUInt16LE(crc(b), 22 + n.length); h[24 + n.length] = 65; let s = 0; for (let i = 2; i < h.length; i++) s += h[i]; h[1] = s & 255; pezzi.push(h, b); };
metti('NipponSafes-Installa.info', I('Cassetto')); for (const [n, b] of A) metti('NipponSafes-Installa/' + n, b); pezzi.push(Buffer.alloc(1)); fs.writeFileSync(U + '/NipponSafes-Amiga.lha', Buffer.concat(pezzi));
/* il disco: le stesse cose, piu' il suo avvio e un po' di posto per i salvataggi */
const D = [...A, ['S/startup-sequence', latino(Q + '/startup-sequence')], ['Disk.info', I('Disco')]], byte = D.reduce((s, a) => s + a[1].length, 0);
require('./disco.js').scrivi(U + '/NipponSafes-Amiga.hdf', 'NipponSafes', D, Math.ceil((byte * 1.02 + 3e6) / 1048576) * 1048576);
for (const f of fs.readdirSync(U)) console.log(f, (fs.statSync(U + '/' + f).size / 1048576).toFixed(1) + ' MB');
