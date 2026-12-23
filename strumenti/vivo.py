"""Prepara cio' che si muove negli sfondi: acqua, fiamme, insegne.   python -I strumenti/vivo.py
Per ogni sfondo salva in gioco/hd/vivo.js il pezzo di quadro interessato e due mappe (dentro il file: da file:// il browser non le lascerebbe usare).
Misure nella griglia 320x200 dell'originale."""
import base64, io, json, re, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
H = json.loads(subprocess.run(['node', '-e', "globalThis.window=globalThis;const V=f=>require('vm').runInThisContext(require('fs').readFileSync(f,'utf8'));V('gioco/hd/hd.js');for(let i=1;i<7;i++)V('gioco/hd/hd_'+i+'.js');console.log(JSON.stringify({s:HD.stanze,c:HD.cicli}))"], capture_output=True, text=True, encoding='utf8', check=True).stdout)
R = 4                                                   # punti per unita' nelle maschere
# acqua: poligono, corrente (unita' al secondo), regola di colore
def fg(v=-17): return dict(acqua=[([(0, 138), (320, 138), (320, 190), (0, 190)], (v, 0), 'teal')])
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
 'disk3/metro': dict(tubi=1), 'disk3/via1': dict(insegna=1), 'disk3/vicolo': dict(insegna=1), 'disk3/via2': dict(insegna=1),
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
def uri(im, f, **k): b = io.BytesIO(); im.save(b, f, **k); return 'data:image/%s;base64,' % f.lower()+base64.b64encode(b.getvalue()).decode()
fuori = {}
for k, S in SCENE.items():
    if k not in H['s']: print('manca', k); continue
    q = Image.open('gioco/hd/'+H['s'][k]['bg']).convert('RGB'); w, h = 320*R, 200*R; a = np.array(q.resize((w, h), Image.LANCZOS)); M = np.zeros((h, w, 3)); M[..., 1:] = .5; L = np.zeros((h, w, 3)); col = None
    for p, v, c in S.get('acqua', []):
        m = pulita(poligono(p, w, h) & regola(a, c)); d = distanza(m, 14); su = m & (d >= M[..., 0]); M[..., 0] = np.maximum(M[..., 0], d); M[su, 1] = .5+v[0]/80; M[su, 2] = .5+v[1]/80; px = a[m]
        if len(px): z = px[px.sum(1) >= np.percentile(px.sum(1), 90)].mean(0)/255; col = z if col is None else col
    for x0, y0, x1, y1 in S.get('fiamme', []): z = np.zeros((h, w), bool); z[y0*R:y1*R, x0*R:x1*R] = 1; f = z & (a[..., 0] > 225) & (a[..., 1] > 135) & (a[..., 0] > a[..., 2]*1.3); L[..., 0] = np.maximum(L[..., 0], np.array(Image.fromarray((f*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3)))/255)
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
    if 'pali' in S:
        n = poligono([(62, 200), (70, 92), (95, 72), (100, 56), (126, 56), (132, 72), (175, 88), (182, 72), (188, 58), (230, 58), (236, 84), (246, 200)], w, h); r, g, b = [a[..., i].astype(float) for i in range(3)]
        m = (b > r*1.12) & (b > 95) & (y < 112) & ~n & ~((x > 222) & (x < 258) & (y < 62)); M[..., 0] = np.array(Image.fromarray((pulita(m)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.5)))/255
    tutto = (M[..., 0] > .01) | (L[..., 0] > .01) | (L[..., 1] > .01); O = {n: S[n] for n in ('anelli', 'getti', 'vapore', 'luci', 'lava', 'pista', 'sfera', 'pali', 'tubi', 'insegna') if n in S}
    if tutto.any():
        yy, xx = np.where(tutto); X0, Y0, X1, Y1 = max(0, xx.min()//R-3), max(0, yy.min()//R-3), min(320, xx.max()//R+4), min(200, yy.max()//R+4); s = q.width/320; O['b'] = [int(v) for v in (X0, Y0, X1-X0, Y1-Y0)]; t = (X0*R, Y0*R, X1*R, Y1*R)
        if (M[..., 0] > .01).any() and 'pali' not in S or (L[..., 0] > .01).any(): O['q'] = uri(q.crop([round(v*s) for v in (X0, Y0, X1, Y1)]), 'WEBP', quality=84, method=6)
        f = lambda z: Image.fromarray((z.clip(0, 1)*255).round().astype('uint8')).crop(t).resize(((X1-X0)*2, (Y1-Y0)*2), Image.BOX)
        if (M[..., 0] > .01).any(): O['m'] = uri(f(M), 'PNG', optimize=True)
        if (L > .01).any(): O['l'] = uri(f(L), 'PNG', optimize=True)
    if col is not None: O['c'] = [round(float(v), 3) for v in col]
    fuori[k] = O; print(k, O.get('b'), 'acqua %d%%' % (100*(M[..., 0] > .1).mean()), 'luci %.2f%%' % (100*(L[..., :2].max(-1) > .1).mean()), len(json.dumps(O))//1024, 'KB', flush=True)
open('gioco/hd/vivo.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/vivo.py */\nwindow.VIVO=' + json.dumps(fuori, separators=(',', ':'))+';\n')
