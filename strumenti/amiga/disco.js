/* Scrive un disco Amiga (HDF, un solo volume, filesystem FFS = DOS\1).   scrivi(file, nome, [[percorso, Buffer], ...], byte)
   Blocchi da 512 byte: 0-1 avvio, radice a meta' del disco, dati di seguito dal blocco 2 (cosi' la lettura continua delle voci non salta). */
'use strict';
const fs = require('fs'), B = 512, HT = 72;
exports.scrivi = (file, nome, cose, byte) => {
  const n = Math.floor(byte / B / 32) * 32, d = Buffer.alloc(n * B), radice = n >> 1, per = 127 * 32, nMappa = Math.ceil((n - 2) / per), usati = new Uint8Array(n), meta = []; usati[0] = usati[1] = 1;
  const ora = new Date(), min = Math.floor((ora - new Date(1978, 0, 1)) / 60000 + (new Date(1978, 0, 1).getTimezoneOffset() - ora.getTimezoneOffset())), P = (b, o, v) => d.writeUInt32BE(v >>> 0, b * B + (o < 0 ? B + o : o)), G = (b, o) => d.readUInt32BE(b * B + (o < 0 ? B + o : o));
  const data = (b, o) => { P(b, o, Math.floor(min / 1440)); P(b, o + 4, min % 1440); P(b, o + 8, 0); }, scriviNome = (b, s) => { if (s.length > 30) throw new Error('nome lungo: ' + s); d[b * B + B - 80] = s.length; d.write(s, b * B + B - 79, 'latin1'); };
  let testa = radice; const prendi = () => { while (usati[testa]) testa++; if (testa >= n) throw new Error('disco pieno'); usati[testa] = 1; return testa; };      // testate vicino alla radice
  let coda = 2; const dato = () => { while (usati[coda]) coda++; if (coda >= n) throw new Error('disco pieno'); usati[coda] = 1; return coda; };
  d.write('DOS\x01', 0, 'latin1'); usati[radice] = 1; meta.push(radice); const mappa = Array.from({ length: nMappa }, prendi), ext = Array.from({ length: Math.ceil(Math.max(0, nMappa - 25) / 127) }, prendi);
  P(radice, 0, 2); P(radice, 12, HT); P(radice, -200, 0xFFFFFFFF); mappa.slice(0, 25).forEach((b, i) => P(radice, B - 196 + 4 * i, b)); if (ext.length) P(radice, -96, ext[0]); for (const o of [-92, -40, -28]) data(radice, B + o); scriviNome(radice, nome); P(radice, -4, 1);
  ext.forEach((e, k) => { mappa.slice(25 + k * 127, 25 + (k + 1) * 127).forEach((b, i) => P(e, 4 * i, b)); P(e, -4, ext[k + 1] || 0); });
  const posto = s => { let h = s.length; for (const c of Buffer.from(s.toUpperCase(), 'latin1')) h = h * 13 + c & 0x7FF; return 24 + 4 * (h % HT); };
  const nuovo = (padre, s, tipo) => { const b = prendi(), o = posto(s); P(b, 0, 2); P(b, 4, b); data(b, B - 92); scriviNome(b, s); P(b, -4, tipo); P(b, -12, padre); let p = 0, q = G(padre, o); while (q && q < b) { p = q; q = G(q, -16); } P(b, -16, q); if (p) P(p, -16, b); else P(padre, o, b); meta.push(b); return b; };
  const cassetti = { '': radice }, cassetto = p => cassetti[p] || (cassetti[p] = nuovo(cassetto(p.split('/').slice(0, -1).join('/')), p.split('/').pop(), 2));
  for (const [p, b] of cose) {
    const k = p.split('/'), f = nuovo(cassetto(k.slice(0, -1).join('/')), k[k.length - 1], -3), q = []; for (let i = 0; i < b.length; i += B) { const x = dato(); b.copy(d, x * B, i, Math.min(b.length, i + B)); q.push(x); }
    P(f, 16, q[0] || 0); P(f, -188, b.length); let t = f; for (let i = 0; i === 0 || i < q.length; i += HT) { if (i) { const e = prendi(); P(t, -8, e); P(e, 0, 16); P(e, 4, e); P(e, -12, f); P(e, -4, -3); meta.push(e); t = e; } const parte = q.slice(i, i + HT); parte.forEach((x, j) => P(t, 24 + 4 * (HT - 1 - j), x)); P(t, 8, parte.length); }
  }
  const somma = (b, o) => { P(b, o, 0); let s = 0; for (let i = 0; i < B; i += 4) s = s + G(b, i) | 0; P(b, o, -s); };
  for (const b of meta) somma(b, 20);
  mappa.forEach((m, k) => { for (let j = 0; j < 127; j++) { let v = 0; for (let i = 0; i < 32; i++) { const b = 2 + k * per + j * 32 + i; if (b < n && !usati[b]) v |= 1 << i; } P(m, 4 + 4 * j, v); } somma(m, 0); });
  fs.writeFileSync(file, d); return { liberi: usati.reduce((s, u) => s - u, n) * B };
};
