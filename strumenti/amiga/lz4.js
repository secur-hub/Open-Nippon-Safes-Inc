/* Compressione LZ4 (formato a blocchi), scritta per i file della versione Amiga: lenta a comprimere, velocissima da aprire su un 68020.
   comprimi(Buffer) -> Buffer ; apri(Buffer, lunghezza) -> Buffer (serve a controllare) */
exports.comprimi = b => {
  const n = b.length, o = Buffer.alloc(n + (n >> 7) + 64); let p = 0, i = 0, da = 0; const T = new Int32Array(1 << 16).fill(-1), C = new Int32Array(n).fill(-1);
  const h = k => (Math.imul(b[k] | b[k + 1] << 8 | b[k + 2] << 16 | b[k + 3] << 24, 2654435761) >>> 16);
  const metti = k => { if (k + 4 <= n) { const q = h(k); C[k] = T[q]; T[q] = k; } };
  const cerca = k => { let m = 0, d = 0; if (k + 12 > n) return [0, 0]; for (let j = T[h(k)], g = 0; j >= 0 && k - j < 65536 && g < 48; j = C[j], g++) { if (m && b[j + m] !== b[k + m]) continue; let l = 0; while (k + l < n - 5 && b[j + l] === b[k + l]) l++; if (l > m) { m = l; d = k - j; if (l > 300) break; } } return m >= 4 ? [m, d] : [0, 0]; };
  const lungo = v => { while (v >= 255) { o[p++] = 255; v -= 255; } o[p++] = v; };
  const scrivi = (fine, m, d) => { const l = fine - da; o[p++] = Math.min(15, l) << 4 | (m ? Math.min(15, m - 4) : 0); if (l >= 15) lungo(l - 15); b.copy(o, p, da, fine); p += l; if (m) { o[p++] = d & 255; o[p++] = d >> 8; if (m >= 19) lungo(m - 19); } };
  while (i < n) {
    let [m, d] = cerca(i); if (!m) { metti(i++); continue; }
    metti(i); const [m2, d2] = cerca(i + 1); if (m2 > m + 1) { i++; [m, d] = [m2, d2]; metti(i); }      // uno sguardo avanti
    scrivi(i, m, d); for (let k = 1; k < m; k++) metti(i + k); i += m; da = i;
  }
  scrivi(n, 0, 0); return o.subarray(0, p);
};
exports.apri = (b, n) => {
  const o = Buffer.alloc(n); let i = 0, p = 0;
  for (;;) { const t = b[i++]; let l = t >> 4; if (l === 15) { let v; do { v = b[i++]; l += v; } while (v === 255); } b.copy(o, p, i, i + l); i += l; p += l; if (i >= b.length) return o; const d = b[i] | b[i + 1] << 8; i += 2; let m = (t & 15) + 4; if (m === 19) { let v; do { v = b[i++]; m += v; } while (v === 255); } for (; m; m--, p++) o[p] = o[p - d]; }
};
/* da riga di comando: node lz4.js elenco.json  -> [[entrata, uscita], ...]; ogni uscita comincia con la lunghezza aperta (4 byte, il primo e' il piu' alto) */
if (require.main === module) { const fs = require('fs'); let a = 0, z = 0; for (const [e, u] of JSON.parse(fs.readFileSync(process.argv[2]))) { const b = fs.readFileSync(e), c = exports.comprimi(b), t = Buffer.alloc(4); t.writeUInt32BE(b.length); if (!exports.apri(c, b.length).equals(b)) throw new Error('LZ4: ' + e); fs.writeFileSync(u, Buffer.concat([t, c])); a += b.length; z += c.length; } console.log('lz4', a >> 10, '->', z >> 10, 'KB'); }
