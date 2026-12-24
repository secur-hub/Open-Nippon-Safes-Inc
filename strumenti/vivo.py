"""Prepara cio' che si muove negli sfondi: acqua, fiamme, insegne.   python -I strumenti/vivo.py [sfondi da rifare, es. disk3/taxint]
Per ogni sfondo salva in gioco/hd/vivo.js il pezzo di quadro interessato e due mappe (dentro il file: da file:// il browser non le lascerebbe usare).
Misure nella griglia 320x200 dell'originale."""
import base64, io, json, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
H = json.loads(subprocess.run(['node', '-e', "globalThis.window=globalThis;const V=f=>require('vm').runInThisContext(require('fs').readFileSync(f,'utf8'));V('gioco/hd/hd.js');for(let i=1;i<7;i++)V('gioco/hd/hd_'+i+'.js');console.log(JSON.stringify({s:HD.stanze,c:HD.cicli}))"], capture_output=True, text=True, encoding='utf8', check=True).stdout)
R = 4                                                   # punti per unita' nelle maschere
# acqua: poligono, corrente (unita' al secondo), regola di colore
def fg(v=-17): return dict(acqua=[([(0, 138), (320, 138), (320, 190), (0, 190)], (v, 0), 'teal')])
ALBERI = [(20+40*i, 62, 32, 24) for i in range(8)]      # chiome mosse dalla brezza: centro e raggi
# l'insegna davanti a casa di Doug: 17 lampadine misurate una per una (centro e raggi del vetro). Meta' sono dipinte accese e meta' spente:
# ognuna prende il vetro acceso o quello spento dal disegno stesso, cosi' si accendono davvero
INSEGNA = [(80+x/9.9114, 11.904+y/9.9114, a/9.9114, b/9.9114) for x, y, a, b in ((107, 138, 34, 36), (225, 138, 26, 36), (327, 134, 27, 34), (427, 134, 26, 35), (522, 131, 26, 34), (615, 130, 25, 35), (704, 127, 25, 35), (794, 126, 26, 36), (887, 121, 28, 35), (982, 124, 26, 36), (1073, 119, 28, 36), (1165, 119, 26, 36), (1257, 115, 28, 35), (1349, 114, 26, 36), (1443, 110, 26, 34), (1526, 109, 22, 34), (1613, 106, 30, 33))]
# la fontana del parco e' un pezzo appoggiato sullo sfondo: si incolla, poi l'acqua si muove come le altre
FONTANA = dict(sopra=('disk4_fontana.webp', 108.146, 141.129, 103.909, 30.847), vento=ALBERI, foglie=1, acqua=[([(130.3, 151.6), (188.5, 151.6), (192.9, 161.1), (126.9, 161.1)], (0, 1.2), 'blu')], getti=[(159.7, 147.9, 158.7, 1.5)])
SCENE = {
 'disk1/fogne': dict(acqua=[([(26, 6), (77, 6), (77, 106), (26, 106)], (-3, 15), 'teal'), ([(0, 136), (42, 136), (42, 200), (0, 200)], (5, 13), 'teal'), ([(58, 165), (77, 165), (77, 200), (58, 200)], (-4, 13), 'teal'), ([(134, 146), (314, 146), (314, 180), (134, 180)], (-17, 0), 'teal')], anelli=[(216, 171.5), (197, 162), (245, 160)], luci=[(213, 20, 75, (1, .62, .25), 1, .10)]),
 'disk4/fognecelle': dict(acqua=[([(0, 178), (320, 178), (320, 200), (0, 200)], (-13, 0), 'teal')], getti=[(37.8, 178, 187, 1.5), (109, 178, 187, 1.5), (181, 178, 187, 1.5), (252.4, 178, 187, 1.5)]),
 **{'disk4/fognelab%d' % i: fg() for i in range(1, 7)},
 'disk2/sento': dict(acqua=[([(94, 154), (100, 148), (125, 144), (197, 144), (222, 148), (228, 154), (222, 161), (190, 166), (132, 166), (100, 161)], (0, 3), 'scuro')], getti=[(161, 138, 152.5, 2.2)], vapore=(161, 152, 74, 62), luci=[(161, 40, 120, (.5, .8, .85), 2, .05)]),
 'disk3/resest': dict(acqua=[([(100, 94), (320, 94), (320, 122), (100, 122)], (-7, 0), 'blu'), ([(0, 98), (32.8, 97), (33.4, 124.4), (0, 125.8)], (-7, 0), 'blu')]),
 'disk2/piazzale1': dict(acqua=[([(100, 82), (182, 82), (193, 103), (104, 107)], (3, 1.5), 'stagno')]),
 'disk1/fornace': dict(acqua=[([(158, 49), (210, 111), (151, 155), (97, 89)], (2.5, 1), 'tutto')], lava=1, luci=[(155, 100, 170, (1, .42, .08), 1, .16)]),
 'disk1/grottaint': dict(luci=[(24, 74, 70, (1, .4, .1), 1, .16), (49, 59, 40, (1, .7, .35), 1, .14), (313, 59, 40, (1, .7, .35), 1, .14), (160, 130, 160, (1, .25, .06), 2, .10), (190, 95, 60, (1, .35, .08), 1, .08)]),
 'disk2/guru': dict(fiamme=[(70, 130, 250, 182), (84, 92, 104, 118), (218, 92, 240, 118)], luci=[(160, 158, 130, (1, .45, .12), 1, .15), (94, 104, 42, (1, .5, .16), 1, .14), (228, 104, 42, (1, .5, .16), 1, .14)]),
 'disk2/salabuddah': dict(luci=[(168, 160, 95, (1, .3, .08), 1, .16)]),
 'disk2/cucinaref': dict(luci=[(102, 143, 62, (1, .45, .12), 1, .17)]),
 'disk2/sentoantic': dict(luci=[(128, 106, 75, (1, .68, .3), 1, .13), (199, 106, 75, (1, .68, .3), 1, .13)]),
 'disk4/labo2': dict(luci=[(166, 108, 85, (.2, .6, 1), 3, .16)]),
 'disk4/labo1': dict(lampade=[(188, 90, 206, 145)], luci=[(192, 72, 26, (.2, 1, .45), 3, .08)]),
 'disk3/metro': dict(tubi=1),
 # lampadine vere, una per una: dove cercarle (rett), dove no (via), solo dentro una fascia (fascia), come si contano (giro = lungo il bordo, x = da sinistra a destra)
 'disk3/hotsushi': dict(bulbi=1, chan=1, brucia=[[(212.8, 50.3), (213.5, 47.8), (219.4, 42.8), (228.5, 38.8), (231.8, 42.4), (233.8, 43.4), (236.6, 43.2), (243.5, 39.2), (253.6, 37.1), (257.4, 35.1), (264.5, 34.3), (265.9, 37.8), (268.5, 39.0), (272.7, 43.2), (280.8, 46.0), (289.7, 46.6), (292.3, 42.8), (294.6, 40.8), (297.2, 46.0), (301.2, 49.3), (303.4, 51.9), (257.6, 51.1)]], lampadine=[dict(rett=(198, 0, 320, 58), raggio=2.05, soglia=26, rosso=222, verde=170, vicine=(4.6, 4.6), via=[[(204, 19.5), (316, 19.5), (316, 50.8), (204, 50.8)], [(219, 5.5), (274, 5.5), (274, 51), (219, 51)]], ordine='giro', centro=(259, 30))],
   luci=[(155, 36, 30, (1, .36, .12), 3, .07), (142, 22, 18, (.4, 1, .4), 3, .05)]),
 'disk3/via1': dict(bulbi=2, lampadine=[dict(rett=(0, 43, 136, 70), raggio=.95, soglia=19, vicine=(2.2, 2.5), fascia=[[(0, 46.4), (134, 46.7), (134, 67.4), (68, 67.4), (51.5, 66.8), (51, 56.2), (0, 56)]], ordine='x'),
   dict(rett=(148, 80, 218, 89), raggio=.62, soglia=16, vicine=(1.5, 1.25), fascia=[[(151, 83), (212.6, 82.4), (212.6, 86.6), (151, 86.8)]], ordine='x'), dict(rett=(210, 6, 269, 81), raggio=1.15, soglia=20, vicine=(2.6, 2.6), fascia=[[(211.5, 15.2), (267.8, 7.8), (267.8, 77), (211.5, 79.5)]], via=[[(215.8, 18.8), (263.8, 13), (263.8, 73.2), (215.8, 75.6)]], ordine='giro', centro=(240, 45))],
   luci=[(147.6, 65, 15, (1, .8, .42), 4, .10), (166.4, 65, 15, (1, .8, .42), 4, .10)]),
 'disk3/vicolo': dict(bulbi=3, acqua=[([(146, 188), (151.5, 185.6), (157, 184), (164, 184.2), (169.4, 186.2), (163, 187.9), (151, 188.6)], (2.2, .3), 'blu')], getti=[(152.1, 182.6, 186.3, -1.0)], lampade_vere=dict(accesa=8, spenta=9, l=INSEGNA)),
 'disk3/via2': dict(bulbi=4, lampadine=[dict(rett=(121, 138, 238, 152), raggio=.75, soglia=16, vicine=(1.6, 1.8), fascia=[[(122.4, 139.6), (179, 139), (195.4, 139), (195.4, 149.6), (179, 148), (122.4, 148.6)], [(221.8, 140), (234.8, 140.6), (234.8, 149.6), (221.8, 149.2)]], via=[[(127.6, 141.6), (155.8, 141.6), (155.8, 146.4), (127.6, 146.4)]], ordine='x')]),
 'disk4/plaza4': dict(bulbi=5, lampadine=[dict(rett=(212, 91, 262, 117), raggio=.72, soglia=26, vicine=(2.1, 2.1), fascia=[[(214.4, 92.6), (259.2, 96.8), (258.7, 115.4), (214.6, 110.9)]], via=[[(217.8, 96.4), (255.6, 100), (255.2, 111.6), (217.8, 107.6)]], ordine='giro', centro=(236.5, 104))], luci=[(237, 118, 34, (1, .42, .2), 4, .08)]),
 'disk2/plaza2': dict(bulbi=6, lampadine=[dict(rett=(291.4, 80, 320, 91.4), raggio=.42, soglia=20, rosso=215, verde=160, vicine=(.85, .85), ordine='x'), dict(rett=(292, 91.6, 320, 94), raggio=.42, soglia=26, vicine=(1.1, 1.1), ordine='x')],
   semafori=[(6.94, 105.7, 4.5, 0), (103.8, 89.3, 3.35, 0), (201.8, 89.9, 3.35, .5), (314.55, 110.4, 4.5, .5)], luci=[(220.8, 83.1, 17, (1, .85, .5), 2, .13), (239.8, 83.1, 17, (1, .85, .5), 2, .13), (305, 90, 24, (1, .6, .25), 4, .10)]),
 'disk4/parco1': dict(foglie=1, vento=[(20, 82, 30, 22), (62, 86, 26, 20), (92, 90, 26, 20), (118, 92, 24, 22), (212, 94, 26, 20), (246, 88, 28, 22), (290, 78, 34, 24)]),
 'disk4/parco2': dict(vento=ALBERI, foglie=1), 'disk4/parco3': dict(vento=ALBERI, foglie=1), 'disk4/parco4': dict(vento=ALBERI, foglie=1), 'disk4/punks': dict(foglie=1, vento=[(20+40*i, 36, 32, 38) for i in range(8)]),
 'disk4/fontana': dict(FONTANA, base='disk4/parco3'), 'disk4/fontana2': dict(FONTANA, base='disk4/parco2'),
 'disk3/night': dict(bar=1, bulbi=1, luci=[(52, 158, 36, (1, .72, .36), 3, .26), (168, 179, 36, (1, .72, .36), 3, .26), (273, 45, 34, (1, .36, .20), 3, .20), (12.4, 32, 15, (1, .86, .62), 2, .12), (28.4, 30, 15, (1, .86, .62), 2, .12)],
   lampadine=[dict(rett=(99, 0, 224, 30), raggio=1.15, soglia=14, rosso=215, verde=165, vicine=(2.7, 2.7), via=[[(124, 0), (195, 0), (195, 25.4), (124, 25.4)]], ordine='giro', centro=(159, 14))]),
 'disk3/taxint': dict(pali=1),
}
# cieli: contorno (il colore toglie rami, pali e tetti) e le due altezze fra cui il cielo nuovo si perde in quello dipinto. Le nuvole passano dietro a tutto il resto
TUTTO = lambda y: [[(0, 0), (320, 0), (320, y), (0, y)]]
CIELI = {
 'disk3/hotelest': ([[(0, 0), (156, 0), (147, 27), (138, 30), (118, 72), (0, 72)], [(176, 0), (320, 0), (320, 72), (242, 72), (239, 60), (207, 53), (204, 72), (201, 54), (185, 46)]], 48, 70, 'azzurro'),
 'disk2/basemon': (TUTTO(96), 62, 92, 'azzurro'), 'disk3/resest': ([[(0, 0), (299, 0), (299, 34), (0, 34)]], 14, 28, 'azzurro'), 'disk3/tgz': (TUTTO(40), 16, 36, 'tramonto'),
 'disk3/via2': ([[(97, 0), (254, 0), (254, 68), (230, 72), (230, 35), (182, 4.6), (151, 17.6), (125, 7.8), (97, 27)]], 48, 66, 'azzurro'),
 'disk1/intro': ([[(40, 0), (320, 0), (320, 46), (242, 42), (175, 8), (148, 8), (100, 37), (40, 46)]], 20, 40, 'azzurro'),
 'disk2/piazzale2': ([[(33, 0), (96, 0), (88, 22), (72, 35), (33, 40)], [(221, 0), (320, 0), (320, 48), (262, 48), (263, 37), (236, 24), (225, 8)]], 24, 42, 'azzurro'),
 'disk4/parco1': ([[(0, 0), (320, 0), (320, 46), (243, 46), (243, 7), (230, 7), (230, 43), (179.6, 43), (179.6, 15), (140, 6.5), (122, 14.5), (102, 8.5), (80, 25), (80, 40), (0, 46)]], 20, 38, 'azzurro'),
 'disk4/parco4': ([[(0, 0), (320, 0), (320, 42), (270, 40), (212, 27), (190, 18), (168, 8.4), (144, 8.4), (128, 17), (100, 29), (40, 39), (0, 42)]], 20, 36, 'azzurro'),
 **{k: (TUTTO(46), 24, 42, 'azzurro') for k in ('disk4/parco2', 'disk4/parco3', 'disk4/fontana', 'disk4/fontana2')} }
for k in CIELI: SCENE.setdefault(k, {})
def cielo(q, pol, y0, y1, reg):
    import cv2
    w, h = 1280, 800; a = np.array(q.resize((w, h), Image.LANCZOS)).astype(float); r, g, b = [a[..., i] for i in range(3)]; l = .3*r+.59*g+.11*b; d = np.zeros((h, w), bool)
    for p in pol: d |= poligono(p, w, h)
    m = (l > 112) & (r < b*1.75) if reg == 'tramonto' else (b > r+34) & (b > 120) & (b > g+8) | (l > 150) & (b >= r-14) & (b >= g-10)
    m = (m & d).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, E, st, _ = cv2.connectedComponentsWithStats(m); m = (st[:, 4] > 300)[E] & (E > 0)      # via i riflessi sparsi
    n, E, st, _ = cv2.connectedComponentsWithStats((~m).astype(np.uint8)); m |= (st[:, 4] < 60)[E] & ~m
    y = np.arange(h)/R; C = []; v = b-r
    for c in np.linspace(0, y1, 4):
        z = m & (np.abs(y-c)[:, None] < 5); f = z & (v >= np.percentile(v[z], 72)) if z.sum() > 200 else None; C.append([round(float(t), 3) for t in np.median(a[f], 0)/255] if f is not None else C[-1])
    M = cv2.GaussianBlur(cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .9)*np.clip((y1-y)/(y1-y0), 0, 1)[:, None]; H1 = int(np.ceil(y1))
    return dict(m=uri(Image.fromarray((M[:H1*R]*255).round().astype('uint8')), 'PNG', optimize=True), y=H1, c=C)
def regola(a, n):
    r, g, b = [a[..., i].astype(float) for i in range(3)]; s = r+g+b
    if n == 'teal': return (g > r*1.35+4) & (b > r*1.15) & (s > 26) | (g > 150) & (b > 140) & (r < g*.95)
    if n == 'blu': return (b > r*1.25+6) & (b > g*1.02)
    if n == 'stagno': return (b > r*1.12) & (b > g*.92) & (s < 330)
    if n == 'scuro': return s < 720
    return s > -1
def poligono(p, w, h): m = Image.new('L', (w, h)); ImageDraw.Draw(m).polygon([(x*R, y*R) for x, y in p], fill=255); return np.array(m) > 0
def pulita(m, giri=2):
    i = Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9)); i = i.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5)); return np.array(i) > 127
def distanza(m, fin):                                    # quanto si e' lontani dalla riva, da 0 a 1
    d = np.zeros(m.shape); i = Image.fromarray((m*255).astype('uint8'))
    for k in range(fin): d += np.array(i) > 127; i = i.filter(ImageFilter.MinFilter(3))
    return np.array(Image.fromarray((d/fin*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2)))/255
def lampadine(q, l):
    """lampadine dipinte, una per una: centro e raggio veri, piu' la fase (quattro gruppi che si rincorrono).
    Ogni lampadina e' una macchia chiara piu' del metallo attorno; due non possono stare piu' vicine di 'vicine': cosi' i riflessi sulla lamiera non contano"""
    import cv2
    s = q.width/320; u = 4; K = s*u; x0, y0, x1, y1 = l['rett']; z = cv2.resize(np.array(q)[int(y0*s):int(y1*s), int(x0*s):int(x1*s)], None, fx=u, fy=u, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    x0, y0 = int(x0*s)/s, int(y0*s)/s; r = l['raggio']; g = z[..., 0]*.2+z[..., 1]*.45+z[..., 2]*.35; e = np.ones((int(r*K*2) | 1,)*2)      # il vetro acceso e' quasi bianco, la lamiera arancione: conta il blu
    d = cv2.GaussianBlur(g, (0, 0), r*K*.45)-cv2.GaussianBlur(g, (0, 0), r*K*1.5); den = lambda pol, p: cv2.pointPolygonTest(np.array(pol, np.float32), p, False) >= 0; C = []
    for y, x in zip(*np.nonzero((d == cv2.dilate(d, np.ones((5, 5)))) & (d > l['soglia']))):
        p = (x0+(x+.5)/K, y0+(y+.5)/K)
        if any(den(t, p) for t in l.get('via', [])) or l.get('fascia') and not any(den(t, p) for t in l['fascia']): continue
        v = int(r*K*.45)+1; c = z[max(0, y-v):y+v+1, max(0, x-v):x+v+1].reshape(-1, 3).mean(0)
        if c[0] < l.get('rosso', 185) or c[1] < l.get('verde', 120): continue                # accesa: calda e chiara. Le lampadine dipinte spente restano spente
        C.append((d[y, x], p, y, x))
    P = []
    for v, p, y, x in sorted(C, reverse=True):
        if all(np.hypot((p[0]-a[0])/l['vicine'][0], (p[1]-a[1])/l['vicine'][1]) >= 1 for a in P): P.append(p)
    if l['ordine'] == 'giro': cx, cy = l['centro']; P.sort(key=lambda p: np.arctan2(p[1]-cy, p[0]-cx)); f = [i % 4 for i in range(len(P))]
    else:                                               # per colonne: lampadine una sopra l'altra si accendono insieme
        f = [0]*len(P); O = sorted(range(len(P)), key=lambda i: P[i][0]); c, prima = 0, None
        for i in O:
            if prima is not None and P[i][0]-prima > l['vicine'][0]*.45: c += 1; prima = P[i][0]
            elif prima is None: prima = P[i][0]
            f[i] = c % 4
    return [(x, y, r, (i+.5)/4) for (x, y), i in zip(P, f)]
def fermi(z, u):
    """foglie mobili: verdi (o cielo tra le foglie), lontane da tronchi e rami. Vicino al legno il movimento si spegne dolcemente"""
    import cv2
    r, g, b = [cv2.GaussianBlur(z[..., i], (0, 0), .28*u) for i in range(3)]; legno = ((r > g*1.10) & (r > 46)).astype(np.uint8); legno = cv2.morphologyEx(legno, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(legno); legno = (st[:, 4] > .5*u*u)[lab] & (lab > 0)
    d = cv2.distanceTransform((~legno).astype(np.uint8), cv2.DIST_L2, 5)/u; m = np.clip((d-.7)/2.4, 0, 1); return m*m*(3-2*m)
def uri(im, f, **k): b = io.BytesIO(); im.save(b, f, **k); return 'data:image/%s;base64,' % f.lower()+base64.b64encode(b.getvalue()).decode()
def strada(q, w, h):
    """fuori dal taxi: sagoma dei finestrini, cielo e monti senza gli alberi dipinti, striscia di alberi da far scorrere in prospettiva"""
    import cv2
    a = np.array(q); H1, W1 = a.shape[:2]; f = W1/1280
    P = [[(0, 0), (1280, 0), (1280, 452), (1262, 425), (1183, 240), (1160, 222), (1130, 213), (1018, 208), (1010, 190), (1012, 130), (985, 98), (950, 92), (915, 100), (896, 140), (903, 190), (893, 212), (150, 216), (118, 226), (95, 243), (20, 420), (0, 455)],
         [(126, 284), (180, 290), (180, 452), (150, 452), (100, 470), (30, 524)], [(214, 302), (300, 314), (312, 404), (280, 404), (258, 428), (214, 446)], [(344, 312), (920, 318), (908, 404), (344, 398)], [(972, 318), (1062, 298), (1064, 462), (958, 430)], [(1096, 286), (1168, 290), (1246, 532), (1096, 472)]]
    D = np.zeros((H1, W1), np.uint8)
    for p in P: cv2.fillPoly(D, [np.round(np.array(p)*f).astype(np.int32)], 255)
    cv2.rectangle(D, (int(518*f), int(270*f)), (int(734*f), int(337*f)), 0, -1); cv2.rectangle(D, (int(755*f), int(290*f)), (int(866*f), int(420*f)), 0, -1)      # specchietto e testa del passeggero
    r, g, b = [a[..., i].astype(float) for i in range(3)]; l = .3*r+.59*g+.11*b; y = np.mgrid[0:H1, 0:W1][0]/f
    m = ((D > 0) & (((b > r*1.13) & (b > 40) & (b-r > 10)) | ((l > 105) & (abs(r-b) < 40) & (b >= r-6)))).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    for v, soglia in ((0, 260*f*f), (1, 400)):
        n, E, st, _ = cv2.connectedComponentsWithStats((m == v).astype(np.uint8), connectivity=4)
        for i in range(1, n):
            if st[i, 4] < soglia and (v or (D[E == i] > 0).all()): m[E == i] = 1-v
    u = np.clip((y-300)/130, 0, 1)[..., None]; monte = np.array([92, 146, 205])*(1-u)+np.array([150, 188, 222])*u; via = cv2.dilate(((l < 118) & (g > r*1.05) & (y > 285) | (y > 425) | (abs(r-b) < 40) & (y > 380)).astype(np.uint8), np.ones((9, 9), np.uint8)); via = cv2.GaussianBlur(via.astype(float), (0, 0), 2.5)[..., None]
    a = np.where(m[..., None] > 0, a*(1-via)+monte*via, monte if False else a).clip(0, 255).astype('uint8')
    t = np.array(Image.open('prova-hd/scena/alberi.png').convert('RGB')).astype(float); ch = np.minimum(t[..., 0], t[..., 2])-t[..., 1]; A = np.clip(1-(ch-25)/90, 0, 1); t = np.where(ch[..., None] > 0, np.stack([np.minimum(t[..., 0], t[..., 1]*1.02+6), t[..., 1], np.minimum(t[..., 2], t[..., 1]*1.02+6)], -1), t); scuro = np.array([44, 70, 62]); t = t*A[..., None]+scuro*(1-A[..., None])
    n = 150; T = np.dstack([t, A*255]); v = np.linspace(0, 1, n)[None, :, None]; T[:, :n] = T[:, :n]*v+T[:, -n:]*(1-v); T = T[:, :-n]      # la fine si salda all'inizio
    z = lambda c: np.array(Image.fromarray(c.clip(0, 255).astype('uint8')).resize((2048, 512), Image.LANCZOS)); F = np.concatenate([z(T[..., :3]), np.repeat(z(T[..., 3])[..., None], 3, 2)])
    mm = np.array(Image.fromarray(m*255).resize((w, h), Image.BOX).filter(ImageFilter.GaussianBlur(.6)))/255
    return mm, Image.fromarray(a), dict(st=uri(Image.fromarray(F), 'WEBP', quality=80, method=6))
fuori = json.loads(re.search(r'VIVO=(.*);', open('gioco/hd/vivo.js', encoding='utf8').read(), re.S).group(1)) if sys.argv[1:] else {}
for k, S in SCENE.items():
    if sys.argv[1:] and k not in sys.argv[1:]: continue
    b0 = S.get('base', k)
    if b0 not in H['s']: print('manca', k); continue
    q = Image.open('gioco/hd/'+H['s'][b0]['bg']).convert('RGB')
    if 'sopra' in S: f, x0, y0, l0, a0 = S['sopra']; s = q.width/320; p = Image.open('gioco/hd/'+f).convert('RGBA'); p = p.crop((2, 2, p.width-2, p.height-2)).resize((round(l0*s), round(a0*s)), Image.LANCZOS); q.paste(p, (round(x0*s), round(y0*s)), p)
    w, h = 320*R, 200*R; a = np.array(q.resize((w, h), Image.LANCZOS)); M = np.zeros((h, w, 3)); M[..., 1:] = .5; L = np.zeros((h, w, 3)); col = None
    for p, v, c in S.get('acqua', []):
        m = pulita(poligono(p, w, h) & regola(a, c)); d = distanza(m, 14); su = m & (d >= M[..., 0]); M[..., 0] = np.maximum(M[..., 0], d); M[su, 1] = .5+v[0]/80; M[su, 2] = .5+v[1]/80; px = a[m]
        if len(px): z = px[px.sum(1) >= np.percentile(px.sum(1), 90)].mean(0)/255; col = z if col is None else col
    for x0, y0, x1, y1 in S.get('fiamme', []): z = np.zeros((h, w), bool); z[int(y0*R):int(y1*R), int(x0*R):int(x1*R)] = 1; r0, v0 = S.get('fuoco', (225, 135)); f = z & (a[..., 0] > r0) & (a[..., 1] > v0) & (a[..., 0] > a[..., 2]*1.3); L[..., 0] = np.maximum(L[..., 0], np.array(Image.fromarray((f*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3)))/255)
    for p in S.get('brucia', []):                       # fuoco dipinto: solo il colore delle fiamme dentro il contorno, sfumato verso l'interno. Fuori resta zero esatto
        import cv2
        r, g, b = [a[..., i].astype(float) for i in range(3)]; f = (poligono(p, w, h) & (r > 105) & (r > b*1.45) & (r > g*1.02)).astype(np.uint8); f = cv2.morphologyEx(f, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); n, E, st, _ = cv2.connectedComponentsWithStats(f); f = ((st[:, 4] > 12)[E] & (E > 0)).astype(np.uint8)
        d = cv2.distanceTransform(f, cv2.DIST_L2, 5); L[..., 0] = np.maximum(L[..., 0], np.clip(d/3, 0, 1))
    x = np.arange(w)[None]/R; y = np.arange(h)[:, None]/R
    def ciclo():
        C = H['c'][k]; i = Image.open('gioco/hd/'+C['f']).convert('RGBA'); T = []
        for g in C['g']:
            for j in range(len(g['c'])): T.append((j/len(g['c']), np.array(i.crop(((g['i']+j)*320, 0, (g['i']+j)*320+320, 200)).resize((w, h), 0))[..., 3] > 0))
        return T
    if 'insegna' in S or 'pista' in S:
        for fase, m in ciclo(): b = np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3.5 if 'insegna' in S else 1.5)))/255; su = b > L[..., 1]; L[..., 1] = np.maximum(L[..., 1], b); L[..., 2] = np.where(su, fase, L[..., 2])
    if 'tubi' in S:
        for _, m in ciclo(): L[..., 1] = np.maximum(L[..., 1], np.array(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2)))/255)
    for x0, y0, x1, y1 in S.get('lampade', []): z = np.zeros((h, w), bool); z[y0*R:y1*R, x0*R:x1*R] = 1; f = z & (a[..., 0] > 200) & (a[..., 0] > a[..., 2]*1.5); L[..., 1] = np.array(Image.fromarray((f*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2)))/255; L[..., 2] = (np.floor(x/3)*7+np.floor(y/3)*13) % 17/17
    lam = [b for l in S.get('lampadine', []) for b in lampadine(q, l)]
    if lam:                                             # verde = 1 al centro della lampadina, .5 sul bordo, 0 dove finisce l'alone; blu = fase della piu' vicina
        vic = np.full((h, w), 9e9)
        for bx, by, br, bf in lam:
            e = br*2.4+1; X, Y = slice(max(0, int((bx-e)*R)), int((bx+e)*R)+1), slice(max(0, int((by-e)*R)), int((by+e)*R)+1); d = np.hypot((np.arange(w)[X][None]+.5)/R-bx, (np.arange(h)[Y][:, None]+.5)/R-by)/br; su = d < vic[Y, X]; vic[Y, X] = np.minimum(vic[Y, X], d)
            L[Y, X, 1] = np.where(su, np.where(d < 1, 1-.5*d, np.clip(.5*(1-(d-1)/1.3), 0, .5)), L[Y, X, 1]); L[Y, X, 2] = np.where(su, bf, L[Y, X, 2])
        print('   lampadine', len(lam))
    if 'foglie' in S:                                   # blu = quanto si puo' muovere: 1 sulle foglie, 0 su tronchi, rami e su tutto cio' che non e' verde
        z = np.array(q).astype(float); u = q.width/320; ramo = fermi(z, u); L[..., 2] = np.array(Image.fromarray((ramo*255).astype('uint8')).resize((w, h), Image.BOX))/255
    if 'pali' in S: M[..., 0], q, O2 = strada(q, w, h)
    tutto = (M[..., 0] > .01) | (L[..., 0] > .01) | (L[..., 1] > .01); O = O2 if 'pali' in S else {}; O.update({n: S[n] for n in ('anelli', 'getti', 'vapore', 'luci', 'lava', 'pista', 'sfera', 'pali', 'tubi', 'insegna', 'bulbi', 'brucia', 'bar', 'chan', 'semafori', 'vento', 'foglie') if n in S})
    if 'lampade_vere' in S: V = S['lampade_vere']; O['lampade'] = [[round(v, 2) for v in b] for b in V['l']]; O['vetri'] = [V['accesa'], V['spenta']]; tutto |= (x > min(b[0] for b in V['l'])-6) & (x < max(b[0] for b in V['l'])+6) & (y > min(b[1] for b in V['l'])-6) & (y < max(b[1] for b in V['l'])+6)
    for vx, vy, rx, ry in S.get('vento', []): tutto |= np.hypot((x-vx)/rx, (y-vy)/ry) < 1
    if 'bar' in S: tutto[:] = True
    if 'chan' in S: tutto |= (x < 84) & (y > 30) & (y < 146)      # la facciata del negozio, illuminata dalle sue tre lampade
    if tutto.any():
        yy, xx = np.where(tutto); X0, Y0, X1, Y1 = max(0, xx.min()//R-3), max(0, yy.min()//R-3), min(320, xx.max()//R+4), min(200, yy.max()//R+4); s = q.width/320; O['b'] = [int(v) for v in (X0, Y0, X1-X0, Y1-Y0)]; t = (X0*R, Y0*R, X1*R, Y1*R)
        if (M[..., 0] > .01).any() or (L[..., 0] > .01).any() or 'vento' in S or 'bar' in S or lam: O['q'] = uri(q.crop([round(v*s) for v in (X0, Y0, X1, Y1)]), 'WEBP', quality=80 if 'bar' in S else 76 if 'vento' in S and 'bulbi' not in S else 86, method=6)
        z2 = 4 if 'pali' in S or lam else 2; f = lambda z: Image.fromarray((z.clip(0, 1)*255).round().astype('uint8')).crop(t).resize(((X1-X0)*z2, (Y1-Y0)*z2), Image.BOX)
        if (M[..., 0] > .01).any(): O['m'] = uri(f(M), 'PNG', optimize=True)
        if (L > .01).any() or 'foglie' in S: O['l'] = uri(f(L), 'PNG', optimize=True)
    if k in CIELI: O['cielo'] = cielo(q, *CIELI[k])
    if col is not None: O['c'] = [round(float(v), 3) for v in col]
    fuori[k] = O; print(k, O.get('b'), 'acqua %d%%' % (100*(M[..., 0] > .1).mean()), 'luci %.2f%%' % (100*(L[..., :2].max(-1) > .1).mean()), len(json.dumps(O))//1024, 'KB', flush=True)
open('gioco/hd/vivo.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/vivo.py */\nwindow.VIVO=' + json.dumps(fuori, separators=(',', ':'))+';\n')
