/* Le immagini che si vedono condividendo il gioco (1200 x 630, una per lingua) e le icone del sito.   node strumenti/anteprime.js   (serve playwright) */
'use strict';
const { chromium } = require('playwright'), P = require('path'), F = require('fs'), R = P.join(__dirname, '..', 'gioco'), b64 = f => 'data:image/' + P.extname(f).slice(1) + ';base64,' + F.readFileSync(P.join(R, f)).toString('base64');
const T = { it: ['L\'avventura del 1992', 'Gioca gratis', 'nel browser, su telefono e computer'], en: ['The 1992 adventure', 'Play for free', 'in your browser, on phone and computer'], fr: ['L\'aventure de 1992', 'Joue gratuitement', 'dans le navigateur, sur téléphone et ordinateur'], de: ['Das Adventure von 1992', 'Kostenlos spielen', 'im Browser, auf Handy und Computer'] };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }), menu = b64('hd/menu.webp');
  for (const c in T) {
    await p.setContent('<style>*{margin:0}body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:Impact,"Anton","Arial Narrow",sans-serif}img{position:absolute;height:630px;width:1120px;top:0}.a{left:80px}.b{left:-1040px;transform:scaleX(-1)}div{position:absolute;left:56px;top:226px;width:470px;color:#fff6e0;text-shadow:0 3px 8px #000}p{font:italic 700 34px Arial,sans-serif;margin-bottom:16px}h1{display:inline-block;font:700 54px Arial,sans-serif;letter-spacing:-1px;background:#eeb13a;color:#17121c;padding:14px 26px;border-radius:16px;border:5px solid #17121c;text-shadow:none;white-space:nowrap}h2{font:700 28px/1.3 Arial,sans-serif;margin-top:18px}</style><img class="b" src="' + menu + '"><img class="a" src="' + menu + '"><div><p></p><h1></h1><h2></h2></div>');
    await p.evaluate(t => ['p', 'h1', 'h2'].forEach((s, i) => { document.querySelector(s).textContent = t[i]; }), T[c]); await p.waitForTimeout(150);
    await p.evaluate(() => { const h = document.querySelector('h1'); let n = 54; while (h.offsetWidth > 470 && n > 30) h.style.fontSize = --n + 'px'; }); await p.screenshot({ path: P.join(R, 'condividi', c + '.jpg'), type: 'jpeg', quality: 86 });
  }
  const ico = b64('icona.png'); for (const [n, l, z] of [['icona-192', 192, 1], ['icona-180', 180, 1], ['icona-32', 32, 1.3], ['icona-ritaglio', 512, .86]]) { await p.setViewportSize({ width: l, height: l }); await p.setContent('<style>*{margin:0}body{overflow:hidden;background:#2b3310;width:' + l + 'px;height:' + l + 'px}img{width:100%;height:100%;transform:scale(' + z + ')}</style><img src="' + ico + '">'); await p.waitForTimeout(100); await p.screenshot({ path: P.join(R, 'condividi', n + '.png') }); }
  await b.close();
})();
