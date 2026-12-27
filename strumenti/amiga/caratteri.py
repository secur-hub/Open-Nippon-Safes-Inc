"""Il carattere a fumetto del gioco del 1992 per la versione Amiga: com'era a 320x200, rifatto liscio (stesse forme, bordi sfumati) a 640x400.
   python strumenti/amiga/caratteri.py COMICFONT bassa|alta USCITA [prova.png]
   Formato: altezza, base; 256 volte (posto, larghezza, passo, scarto, 0); poi un byte per punto, da 0 a 6 = quanto inchiostro"""
import sys, struct
import numpy as np
from PIL import Image, ImageFilter
from carattere92 import leggi
H, base, g = leggi(sys.argv[1]); K = {'bassa': 1, 'alta': 2}[sys.argv[2]]
def ingrandisci(a):                          # raddoppia seguendo le diagonali (EPX), due volte; poi arrotonda e torna alla misura voluta
    for _ in range(3):
        p = np.pad(a, 1); c, s, d, l, r = p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]; o = np.repeat(np.repeat(c, 2, 0), 2, 1)
        o[::2, ::2] = np.where((l == s) & (l != d) & (s != r), s, c); o[::2, 1::2] = np.where((s == r) & (s != l) & (r != d), r, c); o[1::2, ::2] = np.where((d == l) & (d != r) & (l != s), l, c); o[1::2, 1::2] = np.where((r == d) & (r != s) & (d != l), d, c); a = o
    return a
def glifo(r):
    a = np.array([[q == '#' for q in x] for x in r], np.uint8).reshape(len(r), -1)
    if K == 1 or not a.shape[1]: return a * 6
    b = np.pad(ingrandisci(a) * 255, 8).astype(np.uint8); im = Image.fromarray(b).filter(ImageFilter.GaussianBlur(2.2)); s = (np.asarray(im, np.float32) - 150) / 60 + .5; im = Image.fromarray((s.clip(0, 1) * 255).astype(np.uint8)).crop((8, 8, b.shape[1] - 8, b.shape[0] - 8)).resize((a.shape[1] * 2, a.shape[0] * 2), Image.BOX); v = np.asarray(im, np.float32) / 255; q = np.pad(a, 1); soli = (a > 0) & ((q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) == 0); v = np.maximum(v, soli.repeat(2, 0).repeat(2, 1) * 1.); return np.rint(v * 6).astype(np.uint8)      # i puntini restano pieni
T, dati = b'', b''; P = 4 + 256 * 6; alias = {145: 39, 146: 39}
for c in range(256):
    r, passo, scarto = g.get(c, g[-1]) if c >= 32 and not 127 <= c < 160 else ([''] * H, 0, 0); a = glifo(r); T += struct.pack('>HBBbB', P + len(dati), a.shape[1], max(0, passo) * K, scarto * K, 0); dati += a.tobytes()
open(sys.argv[3], 'wb').write(struct.pack('>HH', H * K, base * K) + T + dati)
if len(sys.argv) > 4:
    im = np.full((H * K * 4, 330 * K), 255, np.uint8)
    for j, s in enumerate(['Dov\'e\' il Budda? Perche\' non me lo dai? 1234567890', 'Où est-il? Ça va très bien, garçon! äöüß ÄÖÜ «ñ»', 'The quick brown fox jumps over the lazy dog. (Hm...)', 'QUESTA E\' UNA PROVA - VIA DAL MUSEO, SUBITO!']):
        x = 0
        for q in s.encode('latin-1'):
            o, w, ps, sc = struct.unpack('>HBBb', T[q * 6:q * 6 + 5]); a = np.frombuffer(dati, np.uint8)[o - P:o - P + w * H * K].reshape(H * K, w); im[j * H * K:(j + 1) * H * K, x:x + w] = np.minimum(im[j * H * K:(j + 1) * H * K, x:x + w], 255 - a * 38); x += ps
    Image.fromarray(im).resize((im.shape[1] * (4 // K), im.shape[0] * (4 // K)), Image.NEAREST).save(sys.argv[4])
