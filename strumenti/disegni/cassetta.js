/* Fotografa cassetta.html in gioco/hd/cassetta_dentro.webp. Uso: node strumenti/disegni/cassetta.js (serve Playwright con Chromium e ffmpeg) */
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 820 } }), t = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cassetta-')), 'c.png');
  await p.goto('file://' + path.join(__dirname, 'cassetta.html')); await p.screenshot({ path: t, omitBackground: true }); await b.close();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', t, '-quality', '88', path.join(__dirname, '../../gioco/hd/cassetta_dentro.webp')]);
})();
