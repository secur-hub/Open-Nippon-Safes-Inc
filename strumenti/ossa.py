"""Ritaglia i fogli con le parti del corpo (fondo blu puro) e prepara gioco/hd/ossa.js.
Uso: python strumenti/ossa.py cartella-dei-fogli"""
import cv2, numpy as np, json, sys, os, base64, subprocess
from PIL import Image
NOMI = ['testa', 'busto', 'braccio', 'braccio2', 'gamba', 'gamba2']

def scontorna(im):
    """alfa e colore puliti: nel bordo il colore viene dal pixel sicuro piu' vicino, l'alfa da quanto blu e' rimasto"""
    f = im.astype(np.float32); ecc = f[..., 0] - np.maximum(f[..., 1], f[..., 2]); fondo = (ecc > 175).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(fondo, connectivity=4); fondo = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 60]).astype(np.uint8)
    banda = cv2.dilate(fondo, np.ones((7, 7), np.uint8)); certo = 1 - banda
    _, L = cv2.distanceTransformWithLabels(1 - certo, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(certo); m = np.zeros(L.max() + 1, np.int64); m[L[ys, xs]] = np.arange(len(ys)); q = m[L]; vic = f[ys[q], xs[q]]
    # quanto blu puro serve a spiegare il pixel, lasciando alla figura il blu che ha gia' li' vicino (i jeans)
    m = np.maximum(vic[..., 1], vic[..., 2]); E = np.clip(vic[..., 0] - m, 5, 70); a = np.clip((255 - ecc) / (255 - E), 0, 1); a[certo == 1] = 1; a[a < .08] = 0
    c = (f - (1 - a[..., None]) * np.array([255, 0, 0], np.float32)) / np.maximum(a[..., None], .08); c = np.where((a > .35)[..., None], c, vic); return np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)

def parti(im):
    o = scontorna(im); n, lab, st, _ = cv2.connectedComponentsWithStats((o[..., 3] > 40).astype(np.uint8)); l = sorted([i for i in range(1, n) if st[i, 4] > 4000], key=lambda i: st[i, 0]); r = []
    for i in l:
        x, y, w, h = st[i, :4]; x0, y0 = max(0, x - 2), max(0, y - 2); z = o[y0:y + h + 2, x0:x + w + 2].copy(); g = cv2.dilate((lab[y0:y + h + 2, x0:x + w + 2] == i).astype(np.uint8), np.ones((5, 5), np.uint8)); z[g == 0] = 0; r.append(z)
    return r

U = 13.; R = 986 / 62.5          # pixel per unita' nell'atlante; pixel per unita' nel disegno di riferimento (rif_*.png)
# scala = pixel di riferimento per pixel del foglio; perno e giunture in pixel del foglio
T = {
 'dino': dict(scala=dict(testa=.5, busto=.74, braccio=.72, gamba=.90), testa=(120, 298), busto=(150, 550), braccio=(95, 75), gamba=(80, 110), collo=(158, 75), spalla=(122, 141), gomito=280, polso=475, ginocchio=345, caviglia=575, suola=640, punta=160, tacco=72, sfuma=(480, 600), lecca=(225, 165, 312, 215)),
 'dough': dict(scala=dict(testa=.53, busto=.55, braccio=.68, gamba=.82), testa=(112, 305), busto=(108, 601), braccio=(55, 55), gamba=(65, 75), collo=(108, 50), spalla=(82, 145), gomito=260, polso=478, ginocchio=360, caviglia=645, suola=714, punta=147, tacco=55, sfuma=(520, 598)),
 'donna': dict(scala=dict(testa=.483, busto=.5, braccio=.55, gamba=.69), testa=(245, 330), busto=(150, 707), braccio=(60, 60), gamba=(80, 70), collo=(146, 38), spalla=(92, 170), gomito=285, polso=510, ginocchio=350, caviglia=690, suola=772, punta=105, tacco=58, orlo=980),
}

# comprimari: i pixel di riferimento sono quelli di ossa2/rif_*.png (figura alta 870 = 62 unita'). chi = disegni del gioco che usano queste parti, con le pose a destra e a sinistra
T2 = {
 'guardiano': dict(scala=dict(testa=.51, busto=.72, braccio=.63, gamba=.70), testa=(105, 245), busto=(175, 520), braccio=(75, 75), gamba=(85, 70), collo=(172, 32), spalla=(112, 153), gomito=285, polso=460, ginocchio=340, caviglia=565, suola=636, punta=140, tacco=70, chi={'guardiano': dict(dx=[0, 1, 2, 10], sx=[3, 4, 5, 11], fermo=1, fermosx=4)}, stile=dict(passo=42, braccia=15, busto=2)),
 'donnatras': dict(scala=dict(testa=.41, busto=.60, braccio=.49, gamba=.58), testa=(125, 350), busto=(130, 578), braccio=(60, 60), gamba=(85, 75), collo=(118, 40), spalla=(66, 100), gomito=290, polso=510, ginocchio=300, caviglia=640, suola=742, punta=105, tacco=67, orlo=735, stile=dict(braccia=20, gomito=11, busto=3, rolla=3, molla=.5, spinta=24, respiro=.016, passo=40, largo=3, fianchi=1.4)),
 'punk': dict(scala=dict(testa=.445, busto=.57, braccio=.56, gamba=.77), testa=(110, 316), busto=(125, 512), braccio=(75, 75), gamba=(75, 90), collo=(110, 50), spalla=(90, 145), gomito=290, polso=500, ginocchio=340, caviglia=600, suola=680, punta=150, tacco=65, sfuma=(600, 678), chi={'disk3/punk': dict(dx=[0, 1, 2, 3], sx=[4, 5, 6, 7], fermo=0, fermosx=4), 'disk4/punk': dict(dx=[0, 1, 2, 3], sx=[4, 5, 6, 7], fermo=0, fermosx=4)}, stile=dict(passo=46, braccia=26, rolla=3, busto=5)),
 'drki': dict(scala=dict(testa=.485, busto=.75, braccio=.56, gamba=.65), testa=(85, 275), busto=(140, 498), braccio=(65, 70), gamba=(80, 90), collo=(178, 48), spalla=(122, 132), gomito=290, polso=530, ginocchio=350, caviglia=610, suola=690, punta=152, tacco=75, orlo=745, stile=dict(passo=27, braccia=10, busto=3, curvo=9, alza=.03, spinta=15, tallone=8, ritmo=2.6, bastone=1)),
 'polizia': dict(scala=dict(testa=.52, busto=.62, braccio=.60, gamba=.76), testa=(125, 311), busto=(130, 495), braccio=(65, 65), gamba=(75, 80), collo=(112, 45), spalla=(78, 128), gomito=270, polso=460, ginocchio=330, caviglia=575, suola=645, punta=145, tacco=67, intera=('disk3/polizia', 6, 9), chi={'disk3/polizia': dict(dx=[0, 1, 2], sx=[3, 4, 5], fronte=[6, 7, 8], spalle=[9, 10, 11], fermo=0, fermosx=3)}, stile=dict(passo=44, busto=2, braccia=21)),
 'taxista': dict(scala=dict(testa=.49, busto=.73, braccio=.68, gamba=.80), testa=(110, 290), busto=(165, 455), braccio=(85, 85), gamba=(95, 110), collo=(128, 40), spalla=(78, 135), gomito=255, polso=440, ginocchio=330, caviglia=560, suola=630, punta=120, tacco=83, sfuma=(470, 585), chi={'disk3/taxista': dict(dx=[0, 1, 2], sx=[3, 4, 5], fermo=0, fermosx=3)}, stile=dict(passo=42, braccia=18, gomito=20, rolla=3, busto=4)),
 'losco': dict(scala=dict(testa=.50, busto=.80, braccio=.58, gamba=.71), testa=(130, 270), busto=(135, 449), braccio=(70, 70), gamba=(75, 60), collo=(155, 75), spalla=(130, 145), gomito=245, polso=470, ginocchio=240, caviglia=575, suola=650, punta=135, tacco=72, orlo=730, intera=('disk3/losco', 14, 17), chi={'disk3/losco': dict(dx=[0, 1, 2, 3, 4, 5, 6], sx=[7, 8, 9, 10, 11, 12, 13], fronte=[14, 15, 16], spalle=[17, 18, 19], fermo=0, fermosx=7)}, stile=dict(passo=46, braccia=17, busto=4, rolla=2.4, curvo=2, capodietro=1)),
 'rice1': dict(scala=dict(testa=.44, busto=.785, braccio=.56, gamba=.77), testa=(130, 330), busto=(130, 415), braccio=(55, 65), gamba=(65, 70), collo=(125, 42), spalla=(78, 130), gomito=270, polso=450, ginocchio=310, caviglia=540, suola=615, punta=130, tacco=58, orlo=665, chi={'disk4/rice1': dict(dx=[0, 1, 2], sx=[3, 4, 5], fermo=0, fermosx=3)}, stile=dict(passo=42, braccia=15, busto=2, rolla=1.5)),
 'rice2': dict(scala=dict(testa=.38, busto=.647, braccio=.475, gamba=.69), testa=(130, 365), busto=(150, 448), braccio=(70, 75), gamba=(85, 80), collo=(150, 52), spalla=(85, 150), gomito=320, polso=555, ginocchio=350, caviglia=610, suola=690, punta=137, tacco=72, orlo=765, alto=58, chi={'disk4/rice2': dict(dx=[0, 1, 2], sx=[3, 4, 5], fermo=0, fermosx=3)}, stile=dict(passo=36, braccia=11, busto=4, curvo=3, rolla=1.5, ritmo=2.8)),
 'segretario': dict(scala=dict(testa=.48, busto=.78, braccio=.58, gamba=.70), testa=(110, 282), busto=(125, 454), braccio=(60, 60), gamba=(85, 85), collo=(112, 30), spalla=(80, 106), gomito=280, polso=480, ginocchio=350, caviglia=590, suola=660, punta=130, tacco=75, sfuma=(450, 560), coda=1, chi={'disk3/segretario': dict(dx=[0, 1, 2], sx=[3, 4, 5], fermo=0, fermosx=3)}, stile=dict(passo=40, braccia=8, gomito=6, busto=1, rolla=1)),
}
g3 = lambda a, b=(), c=(), d=(): dict(dx=list(a), sx=list(b), **({'fronte': list(c)} if c else {}), **({'spalle': list(d)} if d else {}))
# chi passa per strada e chi lavora all'aperto. taglia = cio' che va tolto da un pezzo (l'interno del colletto, il bordo del collo), corpo = foglio preso da un altro, capo = testa dal foglio "teste"
MONACO = dict(passo=36, busto=1, rolla=1.2, fianchi=1.2, alza=.035, spinta=18, molla=.4)
CORSA = dict(corsa=1, passo=41, braccia=26, gomito=62, busto=9, rolla=2.6, spinta=46, tallone=10, alza=.20, largo=2, fianchi=1.2, app=.40)
T3 = {
 'passa1': dict(scala=dict(testa=.475, busto=.577, braccio=.573, gamba=.77), testa=(112, 297), busto=(188, 543), braccio=(80, 75), gamba=(95, 90), collo=(182, 34), spalla=(58, 158), gomito=290, polso=480, ginocchio=360, caviglia=610, suola=655, punta=142, tacco=70, sfuma=(505, 598), taglia=dict(busto=[(112, -2), (160, 4), (238, 44), (226, 58), (170, 42), (124, 14)]),
   intera=('passa1', dict(fronte=0)), chi={'passa1': g3((0, 1, 2))}, moto=1, stile=dict(passo=46, braccia=19, capodietro=1)),
 'passa2': dict(scala=dict(testa=.556, busto=.95, braccio=.572, gamba=.734), testa=(140, 316), busto=(135, 300), braccio=(95, 70), gamba=(75, 50), collo=(108, 24), spalla=(100, 80), gomito=300, polso=500, ginocchio=330, caviglia=590, suola=636, punta=110, tacco=60, orlo=655, intera=('passa2', dict(fronte=0)), chi={'passa2': g3((0, 1, 2))}, moto=1, stile=dict(capodietro=1)),
 'passa3': dict(scala=dict(testa=.394, busto=.61, braccio=.557, gamba=.725), testa=(136, 352), busto=(170, 510), braccio=(80, 75), gamba=(100, 80), collo=(176, 38), spalla=(58, 152), gomito=270, polso=490, ginocchio=350, caviglia=625, suola=680, punta=140, tacco=90, taglia=dict(busto=[(112, -2), (160, 2), (240, 40), (228, 58), (170, 40), (118, 14)]),
   intera=('passa3', dict(fronte=0, spalle=3)), chi={'passa3': g3((0, 1, 2), (), (), (3, 4, 5))}, moto=1, stile=dict(passo=45, braccia=20, capodietro=1)),
 'passa4': dict(scala=dict(testa=.435, busto=.73, braccio=.593, gamba=.784), testa=(126, 308), busto=(136, 442), braccio=(75, 70), gamba=(95, 80), collo=(132, 27), spalla=(66, 146), gomito=270, polso=460, ginocchio=330, caviglia=590, suola=635, punta=137, tacco=77, sfuma=(525, 605), taglia=dict(testa=[(0, 306), (48, 312), (110, 352), (215, 372), (215, 420), (0, 420)], busto=[(84, -2), (130, 2), (184, 24), (178, 44), (128, 28), (92, 10)]),
   intera=('passa4', dict(spalle=0)), chi={'passa4': g3((), (0, 1, 2))}, moto=1, stile=dict(passo=47, braccia=18, capodietro=1)),
 'volantino': dict(scala=dict(testa=.478, busto=.653, braccio=.68, gamba=.75), testa=(128, 318), busto=(300, 490), braccio=(75, 70), gamba=(110, 90), collo=(318, 36), spalla=(488, 152), gomito=230, polso=415, ginocchio=340, caviglia=610, suola=670, punta=162, tacco=90, lecca=(120, 90, 331, 180), taglia=dict(busto=[(246, -2), (300, 2), (388, 48), (380, 62), (310, 42), (256, 14)]),
   chi={'disk3/volantino': g3((0, 1, 2, 3, 4))}, stile=dict(capodietro=1, largo=9, volantini=1)),
 'pazza1': dict(scala=dict(testa=.494, busto=.86, braccio=.60, gamba=.735), testa=(235, 284), busto=(112, 365), braccio=(130, 65), gamba=(90, 60), collo=(112, 28), spalla=(80, 92), gomito=290, polso=460, ginocchio=330, caviglia=600, suola=645, punta=110, tacco=80, orlo=665, taglia=dict(testa=[(148, 268), (172, 270), (252, 330), (296, 392), (302, 410), (140, 410)]), chi={'disk4/pazza1': g3((0, 1), (2, 3))}, stile=dict(CORSA, capodietro=1)),
 'monaco1': dict(scala=dict(testa=.485, busto=.975, gamba=.768), testa=(92, 320), busto=(116, 302), gamba=(75, 60), collo=(96, 20), ginocchio=320, caviglia=575, suola=620, punta=128, tacco=70, orlo=665, intera=('disk2/monaco1', dict(fronte=6, spalle=10)), chi={h: g3((0, 1, 2), (3, 4, 5), (6, 7, 8), (10, 11)) for h in ('disk2/monaco1', 'disk2/minimonaco1')}, stile=dict(MONACO, capodietro=1)),
 'monaco2': dict(scala=dict(testa=.414, busto=.98, gamba=.723), testa=(124, 336), busto=(140, 320), gamba=(90, 60), collo=(98, 20), ginocchio=330, caviglia=600, suola=655, punta=107, tacco=80, orlo=680, taglia=dict(testa=[(-2, 298), (46, 292), (110, 330), (172, 400), (216, 494), (-2, 494)]), intera=('disk3/monaco2', dict(fronte=6, spalle=9)), chi={'disk3/monaco2': g3((0, 1, 2), (3, 4, 5), (6, 7, 8), (9, 10, 11))}, stile=dict(MONACO, capodietro=1)),
}
T3['pazza2'] = dict(T3['pazza1'], corpo='pazza1', capo=0, scala=dict(T3['pazza1']['scala'], testa=.346), testa=(268, 416), taglia=dict(testa=[(222, 428), (262, 446), (330, 500), (330, 600), (190, 600), (206, 470)]), chi={'disk4/pazza2': g3((0, 1), (2, 3))}, stile=dict(CORSA, passo=43))
T3['pazza3'] = dict(T3['pazza1'], corpo='pazza1', capo=1, scala=dict(T3['pazza1']['scala'], testa=.32), testa=(262, 450), lecca=(40, 28, 178, 160), taglia={}, chi={'disk4/pazza3': g3((0, 1), (2, 3))}, stile=dict(CORSA, passo=39, capodietro=1))
T3['monaco3'] = dict(T3['monaco1'], corpo='monaco1', capo=2, scala=dict(T3['monaco1']['scala'], testa=.345), testa=(152, 432), intera=('disk2/minimonaco2', dict(fronte=9, spalle=7)), chi={'disk2/minimonaco2': g3((0, 1, 2), (3, 4, 5), (9, 10, 11), (7, 8))})
T2.update(T3); QUATTRO = ['testa', 'busto', 'gamba', 'gamba2']; CINQUE = ['testa', 'busto', 'braccio', 'gamba', 'gamba2']

def smacchia(p, tieni):
    """toglie il blu rimasto fra ciocche e dita: qui la figura non ha blu"""
    f = p.astype(np.float32); m = np.maximum(f[..., 1], f[..., 2]); e = f[..., 0] - m; a = 1 - np.clip((e - 12) / 150, 0, 1); q = f.copy(); q[..., 0] = np.minimum(f[..., 0], m + 6); q[..., 3] *= a
    if tieni: x0, y0, x1, y1 = tieni; q[y0:y1, x0:x1] = f[y0:y1, x0:x1]
    return q.clip(0, 255).astype(np.uint8)

def riduci(p, s):
    f = p.astype(np.float32); f[..., :3] *= f[..., 3:] / 255; g = cv2.resize(f, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); g[..., :3] /= np.maximum(g[..., 3:] / 255, 1e-3); return g.clip(0, 255).astype(np.uint8)

if __name__ == '__main__':
    SOLO = sys.argv[2:]; OSSA = json.loads(open('gioco/hd/ossa.js', encoding='utf8').read().strip()[5:-1]) if SOLO else {}; HD = json.loads(subprocess.run(['node', '-e', "globalThis.HD={};const fs=require('fs');for(const f of fs.readdirSync('gioco/hd'))if(/^hd(_\\d)?\\.js$/.test(f))eval(fs.readFileSync('gioco/hd/'+f,'utf8'));console.log(JSON.stringify(globalThis.HD))"], capture_output=True, check=True).stdout)
    for n, t in [*T.items(), *T2.items()]:
        if SOLO and n not in SOLO: continue
        R = 986 / 62.5 if n in T else 870 / 62; dir = sys.argv[1] if n in T else sys.argv[1] + '2'
        P = parti(cv2.imread(f"{dir}/{t.get('corpo', n)}.png")); P = dict(zip({4: QUATTRO, 5: CINQUE, 6: NOMI}[len(P)], P))
        if 'capo' in t: P['testa'] = parti(cv2.imread(f'{dir}/teste.png'))[t['capo']]
        for k, pol in t.get('taglia', {}).items(): z = np.zeros(P[k].shape[:2], np.uint8); cv2.fillPoly(z, [np.array(pol, np.int32)], 255); P[k] = P[k].copy(); P[k][..., 3] = (P[k][..., 3] * (1 - cv2.GaussianBlur(z, (0, 0), 1.4) / 255.)).astype(np.uint8)
        if n == 'donna': b = parti(cv2.imread(f'{sys.argv[1]}/donna_busto.png'))[0]; P['busto'] = cv2.resize(b, None, fx=1000 / b.shape[0], fy=1000 / b.shape[0], interpolation=cv2.INTER_AREA)
        for k in P:
            if n != 'polizia' and k in (('testa',) if n in ('volantino', 'pazza1', 'pazza2', 'pazza3') else ('testa', 'braccio', 'braccio2')) or n in ('donna', 'donnatras'): P[k] = smacchia(P[k], t.get('lecca') if k == 'testa' else None)
        if os.path.exists(f'{dir}/{n}_testa.png'): b = parti(cv2.imread(f'{dir}/{n}_testa.png'))[0]; q = P['testa'].shape[0] / b.shape[0]; P['testa'] = cv2.resize(b, None, fx=q, fy=q, interpolation=cv2.INTER_AREA); print(n, 'testa nuova', P['testa'].shape)
        if n == 'drki':                                  # il cappotto di profilo e' piu' arancione che di fronte
            for k in ('busto', 'braccio', 'braccio2'): f = P[k][..., :3].astype(np.float32); g = f.mean(-1, keepdims=True); P[k][..., :3] = (g + (f - g) * .68) * .9
        if 'sfuma' in t:                                 # il fondo del busto si perde nella stoffa delle gambe
            a, b = t['sfuma']; q = np.clip((np.arange(P['busto'].shape[0]) - a) / (b - a), 0, 1); P['busto'] = P['busto'].astype(np.float32); v = np.repeat((1 - q * q * (3 - 2 * q))[:, None], P['busto'].shape[1], 1); Y, X = np.mgrid[:v.shape[0], :v.shape[1]]; v = np.where(X < 172 - (Y - 340) * .43, 1, v) if 'coda' in t else v; P['busto'][..., 3] *= v; P['busto'] = P['busto'].astype(np.uint8)
        if t.get('stile', {}).get('bastone'): P['bastone'] = parti(cv2.imread(f'{dir}/rif_{n}.png')[465:895, 232:272])[0]; t = dict(t, bastone=(P['bastone'].shape[1] / 2, 0)); t['scala']['bastone'] = 1
        W, x, y, riga, pos, sc = 1024, 6, 6, 0, {}, {}
        for k, p in P.items():
            b = k.rstrip('2'); s = t['scala'][b] * U / R; q = riduci(p, s); h, w = q.shape[:2]; px, py = t[b]
            if k == 'braccio2': px = p.shape[1] * .5
            if x + w + 6 > W: x = 6; y += riga + 12; riga = 0
            pos[k] = [x, y, w, h, round(px * s, 1), round(py * s, 1)]; sc[k] = q; x += w + 12; riga = max(riga, h)
        W_ = t.get('intera') or (n in HD['cammina'] and (n, HD['cammina'][n]['fermi'][2], HD['cammina'][n]['fermi'][3]))
        if W_:
            x = 6; y = 512; riga = 0; A0 = cv2.cvtColor(np.array(Image.open('gioco/hd/' + HD[W_[0]]['f']).convert('RGBA')), cv2.COLOR_RGBA2BGRA)
            for k, i in (W_[1].items() if isinstance(W_[1], dict) else (('fronte', W_[1]), ('spalle', W_[2]))):           # figura intera vista di fronte e di spalle
                q = HD[W_[0]]['c'][i]; c = A0[q[1]:q[1] + q[3], q[0]:q[0] + q[2]]; s = min(1, 500 / q[3]); c = riduci(c, s) if s < 1 else c; h, w = c.shape[:2]; sc[k] = c; pos[k] = [x, y, w, h, round(w / 2, 1), h, round(h / q[7], 3)]; x += w + 12; riga = max(riga, h)
        else: y += riga
        H = 1024 if y + (riga if W_ else 0) > 512 else 512; assert y <= 1024; A = np.zeros((H, W, 4), np.uint8)
        for k, (x, y, w, h, *_) in pos.items(): A[y:y + h, x:x + w] = sc[k]
        # il colore dei bordi prosegue sotto il trasparente: niente aloni quando la scheda grafica sfuma
        pieno = (A[..., 3] > 120).astype(np.uint8); _, L = cv2.distanceTransformWithLabels(1 - pieno, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.nonzero(pieno); m = np.zeros(L.max() + 1, np.int64); m[L[ys, xs]] = np.arange(len(ys)); v = A[ys[m[L]], xs[m[L]], :3]; A[..., :3] = np.where((A[..., 3] < 200)[..., None], v, A[..., :3])
        cv2.imwrite('prova-hd/ossa/atlante.png', A); Image.open('prova-hd/ossa/atlante.png').save(f'gioco/hd/ossa_{n}.webp', quality=90, method=5)
        g, b, a, c = (t['scala'].get(k, .57) / R for k in ('gamba', 'busto', 'braccio', 'testa')); r = lambda v: round(v, 2); t = dict(dict(spalla=t['collo'], braccio=(80, 75), gomito=285, polso=480), **t)
        M = dict(anca=r((t['suola'] - t['gamba'][1]) * g), coscia=r((t['ginocchio'] - t['gamba'][1]) * g), stinco=r((t['caviglia'] - t['ginocchio']) * g), caviglia=r((t['suola'] - t['caviglia']) * g), punta=r(t['punta'] * g), tacco=r(t['tacco'] * g),
                 busto=r((t['busto'][1] - t['collo'][1]) * b), collox=r((t['collo'][0] - t['busto'][0]) * b), spalla=r((t['busto'][1] - t['spalla'][1]) * b), spallax=r((t['spalla'][0] - t['busto'][0]) * b), omero=r((t['gomito'] - t['braccio'][1]) * a), avambraccio=r((t['polso'] - t['gomito']) * a), testa=r(t['testa'][1] * c), ingombro=[44, 78])
        if 'braccio' not in P: M['conserte'] = 1
        if 'orlo' in t: M['gonna'] = r((t['orlo'] - t['busto'][1]) * b); M['chioma'] = 0 if n[:4] in ('rice', 'losc', 'mona') or n == 'passa2' else 1
        dati = 'data:image/webp;base64,' + base64.b64encode(open(f'gioco/hd/ossa_{n}.webp', 'rb').read()).decode(); os.remove(f'gioco/hd/ossa_{n}.webp')          # dentro il file .js: aprendo il gioco senza server la scheda grafica rifiuta le immagini esterne
        M['tot'] = r(M['anca'] + M['busto'] + M['testa']); chi = {}
        for h, c in t.get('chi', {}).items():
            q = {i: v for v in ('dx', 'sx', 'fronte', 'spalle') for i in c.get(v, [])}; uno = next(iter(q)); ferme = dict(dx=c.get('fermo', (c['dx'] or [uno])[0]), sx=c.get('fermosx', (c['sx'] or [uno])[0])); ferme.update({v: c[v][0] for v in ('fronte', 'spalle') if v in c}); ferme.update(t['intera'][1] if 'moto' in t else {}); chi[h] = {**q, 'fermo': ferme, **({'moto': 1} if 'moto' in t else {})}
        OSSA[n] = dict(d=dati, **({'chi': chi} if chi else {}), **({'stile': t['stile']} if 'stile' in t else {}), alto=t.get('alto', 62), w=W, h=H, u=U, parti=pos, misure=M); print(n, (W, H), len(dati) // 1024, 'KB', M)
    open('gioco/hd/ossa.js', 'w', encoding='utf8', newline='\n').write('OSSA=' + json.dumps(OSSA, separators=(',', ':')) + ';\n')
