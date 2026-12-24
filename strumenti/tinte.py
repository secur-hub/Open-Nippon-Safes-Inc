"""Ridà corpo ai personaggi sbiaditi: neri piu' fondi, luci piu' chiare, tinte piu' piene, dettaglio piu' netto, come i passanti.
python -I strumenti/tinte.py [--prova foglio.jpg]     Parte sempre dai disegni di partenza (commit BASE), quindi si puo' rilanciare."""
import io, subprocess, sys
import numpy as np, cv2
from PIL import Image
BASE = 'd0d8f00'
#        file: (nero, bianco, tinte, dettaglio)     nero e bianco = percentili portati a fondo scala
QUALI = {'disk3_hotsushi_chan': (.05, .94, 1.55, .45), 'disk3_hotsushi_mette': (.05, .94, 1.55, .45), 'disk3_chan_talk': (.05, .95, 1.22, .30), 'giornalaio': (.05, .985, 1.12, .40), 'giornalaio_talk': (.05, .95, 1.18, .30),
         'disk3_max': (.04, .95, 1.35, .40), 'disk3_kos': (.02, .96, 1.22, .40), 'disk3_maxkos_talk': (.04, .96, 1.15, .25), 'disk3_barman': (.03, .96, 1.35, .40), 'disk3_barman_talk': (.03, .96, 1.22, .25)}
def tinta(i, nero, bianco, tinte, det):
    a = np.asarray(i.convert('RGBA')).astype(np.float32)/255; c, al = a[..., :3], a[..., 3:]; piene = al[..., 0] > .9
    Y = c@np.array([.299, .587, .114], np.float32); lo, hi = np.quantile(Y[piene], (nero, bianco)); lo = min(lo, .30)*.85; hi = max(hi, .72)
    N = np.clip((Y-lo*(1-Y))/(hi-lo*(1-hi)), 0, 1)                      # il nero scende, le mezze tinte restano dove sono
    N = N*.55+(N*N*(3-2*N))*.45; N *= 1; w = al[..., 0]; sf = lambda q, r: cv2.GaussianBlur(q*w, (0, 0), r)/np.maximum(cv2.GaussianBlur(w, (0, 0), r), .02)
    N = np.clip(N+det*(N-sf(N, 2.2))*np.clip(w*4-3, 0, 1), 0, 1)
    d = c-Y[..., None]; s = np.abs(d).max(-1, keepdims=True); f = 1+(tinte-1)*np.clip(1-s*1.6, .15, 1)                    # le tinte gia' accese salgono poco
    r = np.clip(N[..., None]+d*f*np.clip((N/np.maximum(Y, .05)), .6, 1.25)[..., None], 0, 1)
    return Image.fromarray((np.dstack([r, al])*255+.5).astype('uint8'))
if __name__ == '__main__':
    prova = sys.argv[2] if sys.argv[1:2] == ['--prova'] else None; F = []
    for n, p in QUALI.items():
        o = Image.open(io.BytesIO(subprocess.run(['git', 'show', f'{BASE}:gioco/hd/{n}.webp'], capture_output=True, check=True).stdout)).convert('RGBA'); q = tinta(o, *p)
        if prova: F += [(o, q)]
        else: q.save(f'gioco/hd/{n}.webp', 'WEBP', quality=93, method=5); print(n)
    if prova:
        L = 1800; T = Image.new('RGB', (L, 1500), (120, 112, 104)); x = y = 0
        for o, q in F:
            w = min(o.width, 420); h = min(o.height, 440); s = 235/h
            if x+2*w*s > L: x, y = 0, y+245
            for k in (o, q): t = k.crop((0, 0, w, h)).resize((round(w*s), 235)); T.paste(t, (int(x), y), t); x += w*s
            x += 12
        T.save(prova, quality=92)
