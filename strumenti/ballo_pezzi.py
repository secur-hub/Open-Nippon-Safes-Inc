"""Pezzi rigidi per il numero di Donna: aggiunge alla tavola 'ballo' di gioco/hd/ossa.js omero e avambraccio separati, busto e gonna separati e le due viste di tre quarti.
Le parti di partenza restano nella tavola: lo strumento si puo' rilanciare quante volte si vuole.   uso: python3 strumenti/ballo_pezzi.py"""
import base64, io, json, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageChops
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gioco', 'hd')
F = os.path.join(QUI, 'ossa.js'); T = open(F, encoding='utf-8').read()
i = re.search(r'"?ballo"?\s*:\s*\{', T).end() - 1; O, n = json.JSONDecoder().raw_decode(T[i:])
A = Image.open(io.BytesIO(base64.b64decode(O['d'].split(',')[1]))).convert('RGBA'); P = O['parti']; U = O['u']
BASE = ['testaF', 'bustoF', 'braccio1F', 'braccio2F', 'gamba1F', 'gamba2F', 'testaS', 'bustoS', 'braccio1S', 'braccio2S', 'gamba1S', 'gamba2S']
P = {k: P[k] for k in BASE}; NUOVI = []
def pezzo(k): x, y, w, h, px, py = P[k]; return A.crop((x, y, x + w, y + h)), px, py
def con(q, m): q = q.copy(); q.putalpha(ImageChops.multiply(q.getchannel('A'), m)); return q
OM = 9.3                                                # lunghezza dell'omero, in unita'
for k in ('1F', '2F', '1S', '2S'):
    q, px, py = pezzo('braccio' + k); ey = py + OM * U; r = np.where(np.array(q)[int(ey), :, 3] > 100)[0]; c = (r[0] + r[-1]) / 2; R = (r[-1] - r[0]) / 2 + 1; W, H = q.size
    for nome, su in (('omero', 1), ('avam', 0)):
        m = Image.new('L', (W * 8, H * 8), 0); d = ImageDraw.Draw(m); d.rectangle((0, 0, W * 8, ey * 8) if su else (0, ey * 8, W * 8, H * 8), fill=255); d.ellipse(((c - R) * 8, (ey - R) * 8, (c + R) * 8, (ey + R) * 8), fill=255); m = m.resize(q.size, Image.LANCZOS)
        a, b = (0, int(ey + R + 2)) if su else (int(ey - R - 2), H); g = con(q, m).crop((0, a, W, b)); NUOVI.append((nome + k, g, px if su else c, py if su else ey - a, None)); 
    P['omero' + k] = c - px                             # provvisorio: scarto del gomito
for k in 'FS':
    q, px, py = pezzo('busto' + k); W, H = q.size; vita = py - 7.6 * U; s = 9
    m = Image.fromarray((np.clip((vita + s - np.arange(H)) / (2 * s), 0, 1)[:, None].repeat(W, 1) * 255).astype('uint8')); NUOVI.append(('sopra' + k, con(q, m).crop((0, 0, W, int(vita + s + 2))), px, vita, None))
    a = int(vita - s - 2); NUOVI.append(('gonna' + k, q.crop((0, a, W, H)), px, vita - a, None))
D = Image.open(os.path.join(QUI, 'donna.webp')).convert('RGBA')
for k, (x, y, w, h) in (('trequartiD', (2, 2, 243, 950)), ('trequartiS', (361, 960, 243, 950))):
    z = 590 / h; q = D.crop((x, y, x + w, y + h)).convert('RGBa').resize((round(w * z), 590), Image.LANCZOS).convert('RGBA'); a = np.array(q)[..., 3]; r = np.where(a[-60:].max(0) > 100)[0]; NUOVI.append((k, q, (r[0] + r[-1]) / 2, 590, 590 / 62))
# impacchettamento a ripiani nello spazio libero
gomiti = {k[5:]: P.pop(k) / U for k in list(P) if k.startswith('omero')}; o = Image.new('RGBA', (1024, 1024)); 
for k in BASE: q, _, _ = pezzo(k); o.paste(q, tuple(P[k][:2]))
x0, y, alto = 246, 416, 0; x = x0
for nome, q, px, py, uu in sorted(NUOVI, key=lambda v: -v[1].height):
    if nome.startswith('trequarti'): o.paste(q, (x0, 416)); P[nome] = [x0, 416, q.width, q.height, round(float(px), 1), round(float(py), 1), round(uu, 3)]; x0 += q.width + 8; x = x0; continue
    if x + q.width > 1020: x = x0; y += alto + 8; alto = 0
    assert y + q.height < 1022, nome
    o.paste(q, (x, y)); P[nome] = [x, y, q.width, q.height, round(float(px), 1), round(float(py), 1)]; x += q.width + 8; alto = max(alto, q.height)
b = io.BytesIO(); o.save(b, 'WEBP', quality=90, method=6, alpha_quality=95); O['d'] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(); O['parti'] = P; O['misure']['omero'] = OM; O['misure']['gomiti'] = {k: round(float(v), 3) for k, v in gomiti.items()}
open(F, 'w', encoding='utf-8').write(T[:i] + json.dumps(O, separators=(',', ':')) + T[i + n:]); print({k: v for k, v in P.items() if k not in BASE}, O['misure'], len(b.getvalue()))
