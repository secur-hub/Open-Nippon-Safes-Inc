/* Traduce gioco/aiuti.js: stesse regole, altre parole. node --expose-internals strumenti/lingue_aiuti.js  ->  gioco/lingue/aiuti_{en,fr,de}.js
   strumenti/lingue/aiuti.it.txt e' l'elenco numerato delle frasi; una frase nuova o cambiata in aiuti.js ferma tutto finche' non e' tradotta */
const fs = require('fs'), { frasi } = require('./frasi.js'), Q = __dirname + '/lingue/', src = fs.readFileSync(__dirname + '/../gioco/aiuti.js', 'utf8');
const leggi = l => new Map(fs.readFileSync(Q + 'aiuti.' + l + '.txt', 'utf8').split('\n').filter(Boolean).map(r => { const i = r.indexOf('|'); return [r.slice(0, i), r.slice(i + 1)]; }));
const IT = leggi('it'), numero = new Map([...IT].map(([n, t]) => [t, n])), serve = t => /[a-zàèéìòù]{2,}/.test(t) && (/[ .:?!,]/.test(t) || /^[A-Z][a-z]/.test(t)), P = frasi(src); let mancano = 0;
for (const cod of ['en', 'fr', 'de']) {
  const L = leggi(cod); let s = src, n = 0;
  for (const q of [...P].reverse()) {
    if (q.t === 'use strict' || src.slice(q.da - 4, q.da) === 'id: ') continue; let v = numero.has(q.t) ? L.get(numero.get(q.t)) : (q.su === 'Property' || q.su === 'ConditionalExpression' || q.t === ' e $1') ? L.get(q.t) : undefined;
    if (v === undefined) { if (serve(q.t)) { console.log(cod, 'NON TRADOTTA', q.t); mancano++; } continue; }
    if (cod === 'fr') v = v.replace(/ (?=[:;?!»])|(?<=«) /g, '\u00a0');
    s = s.slice(0, q.da) + JSON.stringify(v) + s.slice(q.a); n++;
  }
  fs.writeFileSync(__dirname + '/../gioco/lingue/aiuti_' + cod + '.js', '/* fatto da strumenti/lingue_aiuti.js: non modificare a mano */\n' + s); console.log(cod, n, 'frasi');
}
if (mancano) process.exit(1);
