"""Icone per il Workbench: disegno a 4 colori (qualunque Amiga) piu' quello a colori dei sistemi 3.5 e successivi (FORM ICON).
   python strumenti/amiga/icone.py CARTELLA"""
import sys, os, struct, numpy as np
from PIL import Image, ImageDraw
G = os.path.dirname(os.path.abspath(__file__)) + '/../../gioco/'; U = sys.argv[1]; os.makedirs(U, exist_ok=True)
WB = np.array([[170, 170, 170], [0, 0, 0], [255, 255, 255], [102, 136, 187]], float)      # i quattro colori del Workbench
def facce():
    m = Image.open(G + 'hd/menu.webp').convert('RGB'); w, h = m.size; f = [m.crop((int(x * w), int(.397 * h), int((x + .137) * w), int((.397 + .278) * h))) for x in (.511, .660, .814)]; return f
def foglio(testo, colore, n=46):
    i = Image.new('RGBA', (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(i); d.polygon([(8, 3), (30, 3), (38, 11), (38, 43), (8, 43)], fill=(255, 250, 232, 255), outline=(40, 30, 50, 255)); d.polygon([(30, 3), (30, 11), (38, 11)], fill=(214, 206, 180, 255), outline=(40, 30, 50, 255))
    if testo == 'i': d.rectangle((20, 24, 26, 37), fill=colore); d.ellipse((19, 15, 27, 22), fill=colore)
    else: d.rectangle((20, 14, 26, 25), fill=colore); d.polygon([(14, 25), (32, 25), (23, 36)], fill=colore); d.rectangle((14, 37, 32, 39), fill=colore)
    return i
def gioco(n=46):
    i = Image.open(G + 'icona.png').convert('RGBA').resize((n, n), Image.LANCZOS); m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), 28, fill=255); i.putalpha(m.resize((n, n), Image.LANCZOS)); return i
def cassetto(w=70, h=46):
    i = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(i); d.rounded_rectangle((0, 2, w - 1, h - 1), 4, fill=(62, 50, 74, 255), outline=(24, 18, 32, 255)); 
    for k, f in enumerate(facce()): i.paste(f.resize((20, 30), Image.LANCZOS), (4 + k * 21, 6))
    d.rounded_rectangle((25, 38, 44, 42), 1, fill=(255, 205, 60, 255)); return i
def premuta(i): a = np.asarray(i).copy(); a[..., :3] = (a[..., :3] * .72).astype(np.uint8); return Image.fromarray(a)
def piani(i):
    a = np.asarray(i).astype(float); q = a[..., :3] * (a[..., 3:] / 255) + WB[0] * (1 - a[..., 3:] / 255); h, w = q.shape[:2]; o = np.zeros((h, w), np.uint8)
    for y in range(h):
        for x in range(w):
            k = int((((WB - q[y, x]) ** 2) * (.3, .59, .11)).sum(1).argmin()); o[y, x] = k; e = (q[y, x] - WB[k]) * .8
            for dx, dy, p in ((1, 0, 7), (-1, 1, 3), (0, 1, 5), (1, 1, 1)):
                if 0 <= x + dx < w and y + dy < h: q[y + dy, x + dx] += e * p / 16
    r = (w + 15) // 16 * 16; b = b''
    for p in range(2): v = np.zeros((h, r), np.uint8); v[:, :w] = o >> p & 1; b += np.packbits(v, 1).tobytes()
    return b
def colori(i, tav=None):
    a = np.asarray(i); f = a[..., 3] > 127; p = Image.fromarray(a[..., :3]).quantize(255, method=Image.MEDIANCUT, dither=Image.NONE); t = (p.getpalette() + [0] * 768)[:765]; q = np.asarray(p).astype(int) + 1; q[~f] = 0; return q.astype(np.uint8).tobytes(), bytes([170, 170, 170] + t)
def chunk(n, d): return n + struct.pack('>I', len(d)) + d + (b'\0' if len(d) & 1 else b'')
def imag(i): b, t = colori(i); return chunk(b'IMAG', struct.pack('>BBBBBBHH', 0, 255, 3, 0, 0, 8, len(b) - 1, len(t) - 1) + b + t)
def stringa(s): b = s.encode('latin-1') + b'\0'; return struct.pack('>I', len(b)) + b
def icona(nome, tipo, i, attrezzo=None, voci=(), pila=4096):
    w, h = i.size; j = premuta(i); im = struct.pack('>hhhhhIBBI', 0, 0, w, h, 2, 1, 3, 0, 0); T = {'disco': 1, 'cassetto': 2, 'programma': 3, 'progetto': 4}[tipo]
    o = struct.pack('>HHIhhhhHHHIIIIIHI', 0xE310, 1, 0, 0, 0, w, h + 1, 6, 1, 1, 1, 1, 0, 0, 0, 0, 1) + struct.pack('>BB', T, 0) + struct.pack('>IIiiIII', 1 if attrezzo else 0, 1 if voci else 0, -2**31, -2**31, 1 if T < 3 else 0, 0, pila)
    if T < 3: o += struct.pack('>hhhhBBIIIIIIIhhhhH', 60, 40, 460, 160, 255, 255, 0x0200007F, 0, 0, 0, 0, 0, 0, 90, 40, 65535 - 65536, 65535 - 65536, 1) + struct.pack('>ii', 0, 0)
    o += im + piani(i) + im + piani(j)
    if attrezzo: o += stringa(attrezzo)
    if voci: o += struct.pack('>I', (len(voci) + 1) * 4) + b''.join(stringa(v) for v in voci)
    if T < 3: o += struct.pack('>IH', 0, 0)
    d = chunk(b'FACE', struct.pack('>BBBBH', w - 1, h - 1, 0, 0x11, 764)) + imag(i) + imag(j); o += b'FORM' + struct.pack('>I', len(d) + 4) + b'ICON' + d; open(f'{U}/{nome}.info', 'wb').write(o)
icona('NipponSafes', 'programma', gioco(), voci=['(LINGUA=it|en|fr|de)', '(SCHERMO=BASSA|ALTA)', '(MODO=0x00000000)'], pila=40000)
icona('Cassetto', 'cassetto', cassetto()); icona('Disco', 'disco', gioco(), attrezzo='SYS:System/DiskCopy')
icona('Installa', 'progetto', foglio('v', (196, 40, 48, 255)), attrezzo='Installer', voci=['APPNAME=Nippon Safes', 'MINUSER=NOVICE', 'DEFUSER=AVERAGE', 'LOGFILE=RAM:NipponSafes.log'], pila=20000)
icona('Leggimi', 'progetto', foglio('i', (52, 70, 160, 255)), attrezzo='SYS:Utilities/MultiView'); icona('Licenza', 'progetto', foglio('i', (90, 90, 90, 255)), attrezzo='SYS:Utilities/MultiView')
