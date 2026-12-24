"""Max e Kos al banco del sushi: divide i due disegni in parti (corpo, testa, bocca, braccio, mano) da muovere durante la conversazione.
   python -I strumenti/dialogo.py   ->  gioco/hd/dialogo.webp, gioco/hd/dialogo.js"""
import json
from PIL import Image, ImageDraw, ImageFilter, ImageChops
def cella(f, x, y, w, h, dx=0, W=None):
    o = Image.new('RGBA', (W or w, h)); o.paste(Image.open('gioco/hd/'+f).convert('RGBA').crop((x, y, x+w, y+h)), (dx, 0)); return o
def forma(im, pol, sfuma=.8, nega=False, ovale=None):
    m = Image.new('L', (im.width*2, im.height*2)); d = ImageDraw.Draw(m)
    if ovale: d.ellipse([v*2 for v in ovale], fill=255)
    else: d.polygon([(x*2, y*2) for x, y in pol], fill=255)
    m = m.resize(im.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(sfuma)); return ImageChops.invert(m) if nega else m
def taglia(im, *maschere):
    o = im.copy(); a = o.getchannel('A')
    for m in maschere: a = ImageChops.multiply(a, m)
    o.putalpha(a); return o
MA, MB = cella('disk3_max.webp', 2, 2, 376, 428), cella('disk3_max.webp', 382, 2, 376, 428)
KA, KB = cella('disk3_kos.webp', 2, 2, 372, 408), cella('disk3_kos.webp', 378, 2, 356, 408, 16, 372)
tM = [(50, -2), (205, -2), (205, 100), (180, 112), (166, 131), (150, 142), (128, 142), (108, 132), (97, 119), (88, 107), (76, 112), (60, 110)]
iM = [(98, 60), (160, 60), (164, 112), (152, 128), (134, 131), (114, 122), (98, 100)]      # l'interno del viso resta anche sotto la testa: girandola non si apre un vuoto
tK = [(120, -2), (290, -2), (290, 78), (270, 96), (256, 99), (251, 118), (236, 134), (212, 146), (197, 141), (188, 126), (184, 112), (178, 102), (150, 100), (120, 92)]
iK = [(175, 55), (250, 55), (262, 92), (246, 114), (232, 126), (212, 135), (200, 130), (193, 110), (178, 90)]
bM = [(206, 214), (188, 241), (192, 262), (187, 279), (202, 291), (230, 301), (262, 303), (322, 301), (376, 289), (376, 150), (212, 150)]      # il braccio lontano di Max, alzato
mM = [(256, 214), (290, 150), (376, 150), (376, 250), (300, 276), (283, 262), (268, 240)]
mK = [(-2, 190), (90, 190), (98, 222), (107, 243), (118, 258), (131, 263), (127, 290), (118, 304), (60, 304), (-2, 280)]
def viso(im, t, i): return ImageChops.lighter(forma(im, t, nega=True), forma(im, i, 1.5))
P = {
 'max': dict(giu=taglia(MA, viso(MA, tM, iM)), su=taglia(MB, viso(MB, tM, iM), forma(MB, bM, .7, True)), testa=taglia(MA, forma(MA, tM)), bocca=taglia(MB, forma(MB, None, 7, ovale=(104, 90, 166, 134)), forma(MB, tM, .8)),
   braccio=taglia(MB, forma(MB, [(186, 205)]+bM[:5]+[(262, 312), (300, 280), (376, 260), (376, 150), (212, 150)], .7), forma(MB, mM, 1.2, True)), mano=taglia(MB, forma(MB, [(250, 206), (288, 150), (376, 150), (376, 252), (300, 280), (279, 268), (262, 244)], 1.2))),
 'kos': dict(giu=taglia(KA, viso(KA, tK, iK)), su=taglia(KB, viso(KB, tK, iK), forma(KB, mK, .8, True)), testa=taglia(KA, forma(KA, tK)), bocca=taglia(KB, forma(KB, None, 7, ovale=(168, 92, 236, 142)), forma(KB, tK, .8)),
   mano=taglia(KB, forma(KB, [(-2, 190), (91, 190), (99, 222), (108, 243), (119, 258), (138, 264), (132, 292), (122, 308), (60, 308), (-2, 280)], .9)))}
x = y = alto = 0; tela = Image.new('RGBA', (1160, 1700)); M = {}
for chi, parti in P.items():
    M[chi] = {}
    for n, im in parti.items():
        b = im.getbbox(); c = im.crop(b)
        if x+c.width+4 > tela.width: x = 0; y += alto+4; alto = 0
        tela.paste(c, (x, y)); M[chi][n] = [x, y, c.width, c.height, b[0], b[1]]; x += c.width+4; alto = max(alto, c.height)
tela.crop((0, 0, 1160, y+alto)).save('gioco/hd/dialogo.webp', quality=90, method=6, alpha_quality=95)
open('gioco/hd/dialogo.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/dialogo.py: parte = [x, y, larghezza, altezza nel foglio, x, y nella figura] */\n(window.HD=window.HD||{}).dialogo=' + json.dumps(dict(f='dialogo.webp', p=M), separators=(',', ':'))+';\n')
print(M, y+alto)
