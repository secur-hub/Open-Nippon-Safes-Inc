"""Raccoglie in fogli le viste salvate da RIVEDI=: python strumenti/amiga/viste.py CARTELLA USCITA_BASE [colonne] [lato] [filtro 0|1]"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw
d, u = sys.argv[1:3]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 5; l = int(sys.argv[4]) if len(sys.argv) > 4 else 384; q = sys.argv[5] if len(sys.argv) > 5 else ''
NOMI = {int(r.split()[2]): r.split()[1][2:] for r in open(os.path.dirname(os.path.abspath(__file__)) + '/../../amiga-prova/dati/nomi.h') if r.startswith('#define R_')}
v = []
for f in sorted(os.listdir(d)):
    p = f.split('.')
    if q and p[-2] != q: continue
    b = np.fromfile(d + '/' + f, np.uint8); w = 320 if b.size < 200000 else 640; i = Image.fromarray(b[:768].reshape(256, 3)[b[768:]].reshape(-1, w, 3)).resize((l, l * 3 // 4), 1); ImageDraw.Draw(i).text((3, l * 3 // 4 - 12), NOMI[int(p[-1])] + '.' + p[-2], fill='yellow'); v.append(i)
n = c * 5
for k in range(0, len(v), n):
    a = v[k:k + n]; o = Image.new('RGB', (c * l, -(-len(a) // c) * l * 3 // 4)); [o.paste(x, (i % c * l, i // c * l * 3 // 4)) for i, x in enumerate(a)]; o.save(f'{u}{k // n}.png'); print(f'{u}{k // n}.png', len(a))
