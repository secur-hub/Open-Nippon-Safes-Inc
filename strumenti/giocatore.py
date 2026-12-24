"""Il giocatore del pacinko a pezzi (busto, testa, braccio lontano, pugno, avambraccio, mano), per muoverlo a tempo con le palline.   python -I strumenti/giocatore.py
Parte dal disegno di gioco/hd/disk2_giocatore.webp; scrive disk2_giocatore_pezzi.webp e giocatore.js"""
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
Z = 4; i = Image.open('gioco/hd/disk2_giocatore.webp').convert('RGBA').crop((2, 2, 297, 452)); W, H = i.size; a = np.array(i)
def zona(p, sfuma=.7): m = Image.new('L', (W*Z, H*Z)); ImageDraw.Draw(m).polygon([(x*Z, y*Z) for x, y in p], fill=255); return np.array(m.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(sfuma)))/255
TESTA = [(76, -4), (214, -4), (214, 60), (190, 66), (184, 78), (176, 91), (162, 110), (152, 109), (138, 113), (122, 113), (108, 96), (78, 78)]
BRACCIO = [(44, 116), (104, 134), (118, 133), (133, 126), (141, 131), (138, 142), (150, 166), (128, 168), (90, 175), (44, 172)]
PUGNO = [(-4, 106), (30, 110), (46, 124), (57, 128), (56, 162), (40, 160), (-4, 154)]
AVAMBRACCIO = [(82, 174), (100, 172), (142, 166), (160, 162), (184, 178), (178, 200), (165, 207), (96, 221), (82, 212)]
MANO = [(22, 166), (60, 167), (84, 176), (95, 177), (95, 210), (60, 214), (22, 208)]
def pezzo(m): b = a.copy(); b[..., 3] = (b[..., 3]*m).round().astype('uint8'); return b
# busto: senza testa e senza braccia. Il collo resta sotto la testa; dove le braccia si attaccano resta un po' di manica
via = np.maximum.reduce([zona([(76, -4), (214, -4), (214, 60), (190, 66), (184, 78), (174, 84), (152, 88), (150, 108), (138, 113), (122, 113), (78, 90)]), zona([(-4, 100), (60, 114), (126, 120), (126, 172), (-4, 176)]), zona([(-4, 160), (142, 164), (142, 221), (-4, 224)])])
P = dict(busto=pezzo(1-via), braccio=pezzo(zona(BRACCIO)), pugno=pezzo(zona(PUGNO)), avambraccio=pezzo(zona(AVAMBRACCIO)), mano=pezzo(zona(MANO)), testa=pezzo(zona(TESTA)))
L, x = {}, 2; fogli = []
for n, b in P.items():
    yy, xx = np.nonzero(b[..., 3] > 2); x0, x1, y0, y1 = xx.min(), xx.max()+1, yy.min(), yy.max()+1; fogli.append((x, b[y0:y1, x0:x1])); L[n] = [int(v) for v in (x, 2, x1-x0, y1-y0, x0, y0)]; x += int(x1-x0)+4
F = np.zeros((max(q.shape[0] for _, q in fogli)+4, x, 4), 'uint8')
for x, q in fogli: F[2:2+q.shape[0], x:x+q.shape[1]] = q
Image.fromarray(F).save('gioco/hd/disk2_giocatore_pezzi.webp', quality=92, method=6, exact=True)
open('gioco/hd/giocatore.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/giocatore.py: pezzo = [x, y, larghezza, altezza nel foglio, x, y nella figura] */\n(window.HD=window.HD||{}).pezzi=' + json.dumps(dict(f='disk2_giocatore_pezzi.webp', p=L), separators=(',', ':'))+';\n')
print(F.shape, L)
