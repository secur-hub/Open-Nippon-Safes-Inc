"""Bocche e palpebre dei ritratti: dai fogli 3x3 disegnati (nove volte lo stesso viso, vedi strumenti/labiale/fogli.py) ricava le pezze da mettere nel ritratto.
   python -I strumenti/labbra.py [nome...]   ->  gioco/hd/labbra_<nome>.webp, gioco/hd/labbra.js, provini in prova-hd/labiale/fogli/
Ogni casella viene riallineata al ritratto vero, portata agli stessi colori e tagliata dove cambia davvero, con il bordo sfumato: fuori dalla pezza resta il ritratto originale."""
import sys, os, json
import numpy as np, cv2
from PIL import Image, ImageDraw
Q = 'prova-hd/labiale/'; H = 'gioco/hd/'; sys.path.insert(0, os.path.join(os.getcwd(), 'strumenti/labiale'))
from fogli import VISI, OPZ, riq, opz
from altri import SUONI
POSE = 'MAEOUFLS'      # l'ordine delle caselle nel foglio; la nona sono gli occhi chiusi
def leggi(f, i): return np.asarray(Image.open(H+f+'.webp').convert('RGBA').crop((i*404+2, 2, i*404+402, 402))).astype(np.float32)
def allinea(t, r, maschera):
    """spostamento e scala minimi fra la casella disegnata e il ritratto, misurati solo dove il disegno non deve cambiare"""
    a, b = [cv2.GaussianBlur(cv2.cvtColor(q.astype(np.uint8), cv2.COLOR_RGB2GRAY), (0, 0), 1).astype(np.float32) for q in (r, t)]; M = np.eye(2, 3, dtype=np.float32)
    try: _, M = cv2.findTransformECC(a, b, M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 120, 1e-6), maschera, 3)
    except cv2.error: print('   allineamento non riuscito'); M = np.eye(2, 3, dtype=np.float32)
    return cv2.warpAffine(t, M, (t.shape[1], t.shape[0]), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE), M
def tinta(t, r, m):
    """stessi colori del ritratto: differenza media dolce, misurata fuori dalla pezza e distesa dentro"""
    w = m.astype(np.float32); d = (r-t)*w[..., None]; s = 28; n = cv2.GaussianBlur(w, (0, 0), s)[..., None]; g = cv2.GaussianBlur(d, (0, 0), s)
    return np.clip(t+g/np.maximum(n, .02)*np.minimum(1, n/.02), 0, 255)
def macchia(d, dove, soglia, cresci, sfuma):
    """la zona davvero cambiata: pixel diversi, uniti e allargati, con il bordo morbido"""
    m = ((d > soglia) & dove).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (cresci*2+1,)*2))
    n, l, s, _ = cv2.connectedComponentsWithStats(m); k = np.zeros_like(m)
    for i in range(1, n):
        if s[i, 4] > 1000: k |= (l == i).astype(np.uint8)
    c, _ = cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); k[:] = 0; cv2.drawContours(k, c, -1, 1, -1); k &= dove.astype(np.uint8)
    return cv2.GaussianBlur(cv2.erode(k, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), sfuma)
GRIGIO = np.array([92, 96, 108], dtype=np.float32); CORNICE = np.array([226, 190, 128])
def scontorna(t, al, grezzo):
    """toglie lo sfondo grigio del foglio: parte da dove il ritratto e' trasparente e si ferma alla linea d'inchiostro del viso. Sul bordo l'opacita' si ricava da quanto l'inchiostro copre il grigio"""
    l = t.shape[0]; vicino = (np.minimum(np.abs(t-GRIGIO).max(2), np.abs(grezzo-GRIGIO).max(2)) < 17).astype(np.uint8); n, z = cv2.connectedComponents(vicino, connectivity=4); semi = np.unique(z[(al < .02) & (vicino > 0)]); fuori = np.isin(z, semi[semi > 0])
    fuori = cv2.morphologyEx(fuori.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); orlo = (cv2.dilate(fuori, np.ones((7, 7), np.uint8)) > 0) & (fuori == 0)
    lum = t.mean(2); inchiostro = cv2.erode(lum, np.ones((9, 9), np.uint8)); k = np.clip((GRIGIO.mean()-lum)/np.maximum(GRIGIO.mean()-inchiostro, 12), 0, 1); a = np.where(fuori > 0, 0, 1.0)
    bordo = orlo & (lum < GRIGIO.mean()+4) ; a[bordo] = k[bordo]; c = t.copy(); m = bordo & (a > .05); c[m] = np.clip((t[m]-(1-a[m][:, None])*GRIGIO)/a[m][:, None], 0, 255); return c, a.astype(np.float32)
def fai(nome):
    """una pezza e' il rettangolo del viso gia' finito (ritratto + disegno), uguale per tutte le bocche della stessa espressione: nel gioco si sostituisce, cosi' anche il mento puo' scendere e risalire"""
    f, k, *_ = VISI[nome]; celle = []; pezze = []; G = 260; prov = Image.new('RGB', (10*G, k*G), tuple(int(q) for q in CORNICE)); O = OPZ.get(nome, {})
    for i in range(k):
        p = Q+f'{nome}{i}.png'
        if not riq(nome, i): celle.append(0); continue
        if not os.path.exists(p): celle.append(0); print(nome, i, 'manca il foglio'); continue
        x, y, l = riq(nome, i); gira = opz(nome, i, 'ruota'); zb, zo = opz(nome, i, 'bocca'), opz(nome, i, 'occhi')
        F = Image.open(p).convert('RGB').resize((1254, 1254), Image.LANCZOS); R = leggi(f, i); R = (R[::-1, ::-1] if gira else R)[y:y+l, x:x+l]; al = R[..., 3]/255; pm = R[..., :3]*al[..., None]; r = pm+GRIGIO*(1-al[..., None]); g = l*2; R2, A2 = [cv2.resize(q.astype(np.float32), (g, g), interpolation=cv2.INTER_CUBIC) for q in (r, al)]      # si lavora al doppio e si riduce alla fine: contorni lisci
        T = [np.asarray(F.crop((3+(j % 3)*418, 3+(j//3)*418, 415+(j % 3)*418, 415+(j//3)*418)).resize((g, g), Image.LANCZOS)).astype(np.float32) for j in range(9)]
        Y, X = np.mgrid[0:g, 0:g]/g; mostra = lambda q, col: prov.paste(Image.fromarray(q.clip(0, 255).astype(np.uint8)).resize((G, G), Image.LANCZOS), (col*G, i*G)); mostra(pm+CORNICE*(1-al[..., None]), 0); giu, su = Y > .40, Y < .46; dentro = lambda z: np.any([(X*l+x >= a) & (X*l+x < a+w) & (Y*l+y >= b) & (Y*l+y < b+h) for a, b, w, h in z], 0); posa, fermi = (dentro(zb), ~dentro(zb)) if zb else (giu, su); palp, fermo8 = (dentro(zo), ~dentro(zo)) if zo else (su, giu); orlo = (np.minimum.reduce([X, 1-X, 1-Y]) > .025) & ((Y < BAVERO.get(nome, (1, 0, 1))[0]) | (X > BAVERO.get(nome, (1, 0, 1))[1]) & (X < BAVERO.get(nome, (1, 0, 1))[2])) & (X < LATO.get(nome, 1)); fatti = {}
        for j, t in enumerate(T):
            occhi = j == 8
            if occhi and zo is False: continue
            fermo = (fermi if not occhi else fermo8) & (A2 > .5); t, M = allinea(t, R2, fermo.astype(np.uint8)*255); grezzo = t; t = tinta(t, R2, fermo & (np.abs(t-R2).mean(2) < 26))
            d = cv2.GaussianBlur(np.abs(t-R2).mean(2), (0, 0), 2.2); a = macchia(d, (palp if occhi else posa) & orlo, 15 if not occhi else 17, 12 if not occhi else 6, 4 if not occhi else 3); t, ta = scontorna(t, A2, grezzo)
            t, ta, a = [cv2.resize(q.astype(np.float32), (l, l), interpolation=cv2.INTER_AREA) for q in (t*(ta*a)[..., None], ta*a, a)]
            fatti['c' if occhi else POSE[j]] = (a, pm*(1-a[..., None])+t, al*(1-a)+ta)
            if abs(M-np.eye(2, 3)).max() > 6: print('  ', nome, i, j, 'spostato', M.round(3).tolist())
        o = {}
        for tipo, nomi in (('b', POSE), ('o', 'c')):
            if nomi[0] not in fatti: continue
            m = np.max([fatti[c][0] for c in nomi], 0) > .004; ys, xs = np.nonzero(m)
            if not len(ys): continue
            b = [max(0, xs.min()-3), max(0, ys.min()-3), min(l, xs.max()+4), min(l, ys.max()+4)]; w0, h0 = int(b[2]-b[0]), int(b[3]-b[1]); o[tipo] = [400-int(b[0]+x)-w0, 400-int(b[1]+y)-h0, w0, h0] if gira else [int(b[0]+x), int(b[1]+y), w0, h0]
            for c in nomi:
                _, v, va = fatti[c]; q = np.dstack([v/np.maximum(va, .004)[..., None], va*255]).round().clip(0, 255).astype(np.uint8)[b[1]:b[3], b[0]:b[2]]; q[q[..., 3] == 0] = 0; pezze.append((i, c, Image.fromarray(q[::-1, ::-1].copy() if gira else q)))
                w = pm+CORNICE*(1-al[..., None]); w[b[1]:b[3], b[0]:b[2]] = (v+CORNICE*(1-va[..., None]))[b[1]:b[3], b[0]:b[2]]; mostra(w, (POSE+'c').index(c)+1)
        if opz(nome, i, 'fisso'): o['fisso'] = 1
        celle.append(o)
    # tutte le pezze in un foglio solo
    X = Y = alto = 0; L = 1500; posti = []
    for z in sorted(pezze, key=lambda z: -z[2].height):
        if X+z[2].width+2 > L: X = 0; Y += alto+2; alto = 0
        posti.append((z, X, Y)); X += z[2].width+2; alto = max(alto, z[2].height)
    if not posti: return None
    A = Image.new('RGBA', (L, Y+alto))
    for (i, c, im), px, py in posti: A.paste(im, (px, py)); celle[i][c] = [px, py]
    A.save(H+f'labbra_{nome}.webp', quality=88, method=6, alpha_quality=95); prov.save(Q+f'fogli/{nome}.png'); print(nome, A.size, os.path.getsize(H+f'labbra_{nome}.webp')//1024, 'kB'); return dict(f=f'labbra_{nome}.webp', collo=COLLO.get(nome, O.get('collo', 285)), c=celle, **({'sotto': 1} if O.get('sotto') else {}))
BAVERO = {'dough': (.855, .27, .75)}      # sotto questa altezza si ridisegna solo fra questi due lati: il collo del maglione non si tocca
LATO = {'donna': .77}      # oltre questo lato ci sono solo capelli
COLLO = {'dough': 262, 'dino': 300, 'donna': 268, 'donnatras': 285}      # dove il collo smette di seguire la testa
COME = {'disk1/ddd.talk': [['dough.talk', 0], ['donna.talk', 0], ['dino.talk', 0]]}      # ritratti di gruppo che ripetono facce gia' fatte
def chiave(n): return (n.replace('_', '/', 1) if n.startswith('disk') else n)+'.talk'
if __name__ == '__main__':
    J = H+'labbra.js'; D = json.loads(open(J, encoding='utf8').read().split('labbra=', 1)[1].rstrip().rstrip(';')) if os.path.exists(J) else {}
    for n in sys.argv[1:] or VISI:
        o = fai(n)
        if o: D[chiave(n)] = o
    for n, q in SUONI.items(): D.setdefault(chiave(n), dict(c=[0]))['c'][0] = dict(fisso=1, s=q)
    for n in COME: D[n] = dict(come=COME[n])
    open(J+'.tmp', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/labbra.py: per ogni ritratto ed espressione, b e o = rettangolo della bocca e degli occhi nella casella da 400 [x, y, larghezza, altezza]; ogni posizione (c = occhi chiusi) = [x, y] nel foglio; fisso = la testa non si muove; sotto = ritratto capovolto; s = apparecchi: che cosa vibra o si accende con la voce */\n(window.HD=window.HD||{}).labbra='+json.dumps(D, separators=(',', ':'))+';\n'); os.replace(J+'.tmp', J)
