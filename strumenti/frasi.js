/* Elenca o sostituisce le frasi scritte in un file del gioco. node --expose-internals strumenti/frasi.js <file.js> -> [posizione, testo] */
const fs = require('fs'), A = require('internal/deps/acorn/acorn/dist/acorn');
function frasi(src) {
  const r = [], giro = (n, su) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(x => giro(x, su)); return; } if (!n.type) return;
    if (n.type === 'Literal' && typeof n.value === 'string') { const chiave = su && su.type === 'Property' && su.key === n && !su.computed; if (!chiave) r.push({ da: n.start, a: n.end, t: n.value, tipo: 'frase', su: su && su.type }); }
    else if (n.type === 'TemplateLiteral') r.push({ da: n.start, a: n.end, t: n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? '{' + i + '}' : '')).join(''), tipo: 'modello', dentro: n.expressions.map(e => src.slice(e.start, e.end)) });
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') giro(n[k], n); };
  giro(A.parse(src, { ecmaVersion: 'latest' }), null); return r.sort((a, b) => a.da - b.da);
}
module.exports = { frasi };
if (require.main === module) for (const q of frasi(fs.readFileSync(process.argv[2], 'utf8'))) console.log(JSON.stringify([q.tipo[0], q.t, ...(q.dentro || [])]));
