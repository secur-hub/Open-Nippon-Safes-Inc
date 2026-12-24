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
# la fontana del parco e' un pezzo appoggiato sullo sfondo: si incolla, poi l'acqua si muove come le altre
FONTANA = dict(sopra=('disk4_fontana.webp', 108.146, 141.129, 103.909, 30.847), vento=ALBERI, acqua=[([(130.3, 151.6), (188.5, 151.6), (192.9, 161.1), (126.9, 161.1)], (0, 1.2), 'blu')], getti=[(159.7, 147.9, 158.7, 1.5)])
SCENE = {
 'disk1/fogne': dict(acqua=[([(26, 6), (77, 6), (77, 106), (26, 106)], (-3, 15), 'teal'), ([(0, 136), (42, 136), (42, 200), (0, 200)], (5, 13), 'teal'), ([(58, 165), (77, 165), (77, 200), (58, 200)], (-4, 13), 'teal'), ([(134, 146), (314, 146), (314, 180), (134, 180)], (-17, 0), 'teal')], anelli=[(216, 171.5), (197, 162), (245, 160)], luci=[(213, 20, 75, (1, .62, .25), 1, .10)]),
 'disk4/fognecelle': dict(acqua=[([(0, 178), (320, 178), (320, 200), (0, 200)], (-13, 0), 'teal')], getti=[(37.8, 178, 187, 1.5), (109, 178, 187, 1.5), (181, 178, 187, 1.5), (252.4, 178, 187, 1.5)]),
 **{'disk4/fognelab%d' % i: fg() for i in range(1, 7)},
 'disk2/sento': dict(acqua=[([(94, 154), (100, 148), (125, 144), (197, 144), (222, 148), (228, 154), (222, 161), (190, 166), (132, 166), (100, 161)], (0, 3), 'scuro')], getti=[(161, 138, 152.5, 2.2)], vapore=(161, 152, 74, 62), luci=[(161, 40, 120, (.5, .8, .85), 2, .05)]),
 'disk3/resest': dict(acqua=[([(100, 94), (320, 94), (320, 122), (100, 122)], (-7, 0), 'blu')]),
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
 'disk3/hotsushi': dict(bulbi=1, fiamme=[(209, 38, 302, 51.6)], fuoco=(150, 90), lampadine=[dict(rett=(198, 0, 320, 58), r=(1.5, 3.2), soglia=(225, 185, 30), via=[[(204, 19.5), (316, 19.5), (316, 50.8), (204, 50.8)], [(219, 5.5), (274, 5.5), (274, 51), (219, 51)]], ordine='giro', centro=(259, 30))],
   luci=[(258, 27, 74, (1, .62, .28), 4, .10), (262, 62, 60, (1, .45, .15), 1, .07), (155, 36, 30, (1, .36, .12), 3, .07), (142, 22, 18, (.4, 1, .4), 3, .05)]),
 'disk3/via1': dict(bulbi=2, lampadine=[dict(rett=(0, 43, 136, 70), r=(.75, 1.6), soglia=(170, 125, 14), fascia=[[(0, 46), (134.6, 46), (134.6, 69), (68, 69), (52, 56.5), (0, 56.5)]], ordine='x', passo=2.77),
   dict(rett=(150, 81, 212, 88), r=(.75, 1.6), soglia=(170, 125, 14), ordine='x', passo=2.6), dict(rett=(210, 6, 269, 81), r=(.75, 1.6), soglia=(170, 125, 14), fascia=[[(211.5, 15.2), (267.8, 7.8), (267.8, 77), (211.5, 79.5)]], via=[[(215.8, 18.8), (263.8, 13), (263.8, 73.2), (215.8, 75.6)]], ordine='giro', centro=(240, 45))],
   luci=[(147.6, 65, 15, (1, .8, .42), 4, .10), (166.4, 65, 15, (1, .8, .42), 4, .10)]),
 'disk3/vicolo': dict(bulbi=3, acqua=[([(146, 188), (151.5, 185.6), (157, 184), (164, 184.2), (169.4, 186.2), (163, 187.9), (151, 188.6)], (2.2, .3), 'blu')], getti=[(152.1, 182.6, 186.3, -1.0)], vento=[(172, 178.5, 5.5, 5), (196, 166, 9, 14), (186.5, 165, 6, 6)], lampadine=[dict(punti=[(90.8+9.5*i, 25.2-.225*i) for i in range(17)], raggio=2.3, ordine='x', passo=9.5)]),
 'disk3/via2': dict(bulbi=4, lampadine=[dict(rett=(121, 138, 236, 151), r=(.6, 1.3), soglia=(200, 120, 14), ordine='x', passo=2.4)]),
 'disk4/plaza4': dict(bulbi=5, lampadine=[dict(rett=(212, 91, 262, 117), r=(.6, 1.3), soglia=(200, 140, 14), fascia=[[(214.4, 92.6), (259.2, 96.8), (258.7, 115.4), (214.6, 110.9)]], via=[[(217.8, 96.4), (255.6, 100), (255.2, 111.6), (217.8, 107.6)]], ordine='giro', centro=(236.5, 104))], luci=[(237, 118, 34, (1, .42, .2), 4, .08)]),
 'disk2/plaza2': dict(bulbi=6, lampadine=[dict(rett=(290, 79, 320, 91.4), r=(.5, 1.2), soglia=(190, 130, 14), ordine='x', passo=3.8), dict(rett=(292, 91.6, 320, 94), r=(.5, 1.2), soglia=(190, 130, 14), ordine='x', passo=1.5)],
   semafori=[(6.94, 105.7, 4.5, 0), (103.8, 89.3, 3.35, 0), (201.8, 89.9, 3.35, .5), (314.55, 110.4, 4.5, .5)], luci=[(220.8, 83.1, 17, (1, .85, .5), 2, .13), (239.8, 83.1, 17, (1, .85, .5), 2, .13), (305, 90, 24, (1, .6, .25), 4, .10)]),
 'disk4/parco1': dict(vento=[(20, 82, 30, 22), (62, 86, 26, 20), (92, 90, 26, 20), (118, 92, 24, 22), (212, 94, 26, 20), (246, 88, 28, 22), (290, 78, 34, 24)]),
 'disk4/parco2': dict(vento=ALBERI), 'disk4/parco3': dict(vento=ALBERI), 'disk4/parco4': dict(vento=ALBERI), 'disk4/punks': dict(vento=[(20+40*i, 36, 32, 38) for i in range(8)]),
 'disk4/fontana': dict(FONTANA, base='disk4/parco3'), 'disk4/fontana2': dict(FONTANA, base='disk4/parco2'),
 'disk3/night': dict(pista=1, sfera=(236, 36), luci=[(51, 150, 26, (1, .75, .35), 1, .14), (168, 172, 26, (1, .75, .35), 1, .14)]),
 'disk3/taxint': dict(pali=1),
}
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
def lampadine(q, l):                                    # centri delle lampadine accese nel quadro (macchie chiare e tonde), con la fase di ognuna: quattro gruppi che si rincorrono
    import cv2
    s = q.width/320; r = l.get('raggio') or l['r'][0]*1.15; P = list(l.get('punti', []))
    if 'rett' in l:
        x0, y0, x1, y1 = l['rett']; u = 4; K = s*u; z = np.array(q)[int(y0*s):int(y1*s), int(x0*s):int(x1*s)]; z = cv2.resize(z, None, fx=u, fy=u, interpolation=cv2.INTER_CUBIC).astype(float); g = z.mean(2); a, b = l['r']; S = l['soglia']
        d = cv2.GaussianBlur(g, (0, 0), a*K*.45)-cv2.GaussianBlur(g, (0, 0), b*K*1.1); n = int(a*K*1.7) | 1
        for y, x in zip(*np.nonzero((d == cv2.dilate(d, np.ones((n, n)))) & (d > S[2]))):
            v = int(a*K*.5)+1; c = z[max(0, y-v):y+v+1, max(0, x-v):x+v+1].reshape(-1, 3).mean(0); p = (x0+x/K, y0+y/K); den = lambda pol: cv2.pointPolygonTest(np.array(pol, np.float32), p, False) >= 0
            if c[0] > S[0] and c[1] > S[1] and c[0] > c[2]*1.04 and not any(den(t) for t in l.get('via', [])) and (not l.get('fascia') or any(den(t) for t in l['fascia'])): P.append(p)
    if l['ordine'] == 'giro': cx, cy = l['centro']; P.sort(key=lambda p: np.arctan2(p[1]-cy, p[0]-cx)); f = [i % 4 for i in range(len(P))]
    else: m = min(p[0] for p in P); f = [int(round((p[0]-m)/l['passo'])) % 4 for p in P]
    return [(x, y, r, (i+.5)/4) for (x, y), i in zip(P, f)]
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
    if 'pali' in S: M[..., 0], q, O2 = strada(q, w, h)
    tutto = (M[..., 0] > .01) | (L[..., 0] > .01) | (L[..., 1] > .01); O = O2 if 'pali' in S else {}; O.update({n: S[n] for n in ('anelli', 'getti', 'vapore', 'luci', 'lava', 'pista', 'sfera', 'pali', 'tubi', 'insegna', 'bulbi', 'semafori', 'vento') if n in S})
    for vx, vy, rx, ry in S.get('vento', []): tutto |= np.hypot((x-vx)/rx, (y-vy)/ry) < 1
    if tutto.any():
        yy, xx = np.where(tutto); X0, Y0, X1, Y1 = max(0, xx.min()//R-3), max(0, yy.min()//R-3), min(320, xx.max()//R+4), min(200, yy.max()//R+4); s = q.width/320; O['b'] = [int(v) for v in (X0, Y0, X1-X0, Y1-Y0)]; t = (X0*R, Y0*R, X1*R, Y1*R)
        if (M[..., 0] > .01).any() or (L[..., 0] > .01).any() or 'vento' in S: O['q'] = uri(q.crop([round(v*s) for v in (X0, Y0, X1, Y1)]), 'WEBP', quality=76 if 'vento' in S and 'bulbi' not in S else 84, method=6)
        z2 = 4 if 'pali' in S or lam else 2; f = lambda z: Image.fromarray((z.clip(0, 1)*255).round().astype('uint8')).crop(t).resize(((X1-X0)*z2, (Y1-Y0)*z2), Image.BOX)
        if (M[..., 0] > .01).any(): O['m'] = uri(f(M), 'PNG', optimize=True)
        if (L > .01).any(): O['l'] = uri(f(L), 'PNG', optimize=True)
    if col is not None: O['c'] = [round(float(v), 3) for v in col]
    fuori[k] = O; print(k, O.get('b'), 'acqua %d%%' % (100*(M[..., 0] > .1).mean()), 'luci %.2f%%' % (100*(L[..., :2].max(-1) > .1).mean()), len(json.dumps(O))//1024, 'KB', flush=True)
open('gioco/hd/vivo.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/vivo.py */\nwindow.VIVO=' + json.dumps(fuori, separators=(',', ':'))+';\n')
