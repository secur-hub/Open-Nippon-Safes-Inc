"""Prova di conversione: compone le stanze di scena.js e le riduce a cio' che un Amiga puo' mostrare.
Uso: node strumenti/amiga/scena.js doughit/fogne ... > scene.json ; python strumenti/amiga/prova_stanze.py scene.json USCITA
Per ogni stanza scrive: originale del 1992, AGA 320x200 a 256 colori, 640x400 a 256 colori, 640x400 a milioni di colori. Stampa i pesi."""
import sys, json, os, zlib
from PIL import Image
import numpy as np
S, U = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(U, exist_ok=True); fogli = {}
def foglio(f):
    if f not in fogli: fogli[f] = Image.open('gioco/hd/' + f).convert('RGBA')
    return fogli[f]
def premolt(im, w, h):                       # riduzione senza aloni: colore pesato con la trasparenza
    a = np.asarray(im, np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:]
    r = np.stack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)], -1).clip(0, 1)
    r[..., :3] /= np.maximum(r[..., 3:], 1e-3); return r.clip(0, 1)
def componi(s, W, H, duro):                  # duro = bordi netti: una figura e' piena o trasparente, come nei formati Amiga
    k = W / 320; fondo = np.asarray(Image.open('gioco/hd/' + s['bg']).convert('RGB').resize((W, H), Image.LANCZOS), np.float32) / 255; t = fondo.copy()
    for f in s['figure']:
        x, y, w, h = f['a']; X, Y, w, h = round(x * k), round(y * k), max(1, round(w * k)), max(1, round(h * k)); q = f['q']
        r = premolt(foglio(f['f']).crop((q[0], q[1], q[0] + q[2], q[1] + q[3])), w, h); a = r[..., 3]
        p = 'gioco/hd/%s%d.webp' % (s['maschera'], f['liv'])
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + w), min(H, Y + h)
        if x1 <= x0 or y1 <= y0: continue
        r = r[y0 - Y:y1 - Y, x0 - X:x1 - X]; a = r[..., 3].copy()
        if f['liv'] < 3 and os.path.exists(p): a *= 1 - np.asarray(Image.open(p).convert('RGBA').getchannel('A').resize((W, H), Image.LANCZOS), np.float32)[y0:y1, x0:x1] / 255
        if duro: a = (a > .5).astype(np.float32)
        z = t[y0:y1, x0:x1]; z[:] = z * (1 - a[..., None]) + r[..., :3] * a[..., None]
    return Image.fromarray((t * 255 + .5).astype(np.uint8)), Image.fromarray((fondo * 255 + .5).astype(np.uint8))
def tinte(im, n=240):                        # 240 colori alla stanza, 16 fissi per scritte e puntatore
    p = im.quantize(n, Image.MEDIANCUT, kmeans=2); return im.quantize(palette=p, dither=Image.FLOYDSTEINBERG)
for nome, s in S.items():
    n = nome.replace('/', '_'); Image.open('gioco/orig/' + s['orig']).convert('RGB').save('%s/%s_1992.png' % (U, n))
    for W, H, e in ((320, 200, 'bassa'), (640, 400, 'alta')):
        im, fondo = componi(s, W, H, True); q = tinte(im); q.save('%s/%s_%s256.png' % (U, n, e))
        d = np.asarray(tinte(fondo)); print(nome, e, 'fondo grezzo', d.size // 1024, 'KB, compresso', len(zlib.compress(d.tobytes(), 9)) // 1024, 'KB')
    componi(s, 640, 400, False)[0].save('%s/%s_milioni.png' % (U, n))
