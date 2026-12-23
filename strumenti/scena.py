"""Corpo da ballo di Donna (fronte e spalle) e barista a pezzi, dai fogli in prova-hd/scena.
Uso: python strumenti/scena.py   -> aggiorna 'ballo' in gioco/hd/ossa.js e scrive gioco/hd/barista.webp + barista in gioco/hd/hd_7.js"""
import cv2, numpy as np, json, base64, re, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ossa import parti, smacchia, riduci
D = 'prova-hd/scena/'; R = 870 / 62; U = 12.

def impacca(P, W, H):
    A = np.zeros((H, W, 4), np.uint8); x = y = 6; riga = 0; pos = {}
    for k, (q, px, py) in P.items():
        h, w = q.shape[:2]
        if x + w + 6 > W: x = 6; y += riga + 10; riga = 0
        assert y + h <= H, (k, y + h); A[y:y + h, x:x + w] = q; pos[k] = [x, y, w, h, round(px, 1), round(py, 1)]; x += w + 10; riga = max(riga, h)
    pieno = (A[..., 3] > 120).astype(np.uint8); _, L = cv2.distanceTransformWithLabels(1 - pieno, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.nonzero(pieno); m = np.zeros(L.max() + 1, np.int64); m[L[ys, xs]] = np.arange(len(ys)); v = A[ys[m[L]], xs[m[L]], :3]
    A[..., :3] = np.where((A[..., 3] < 200)[..., None], v, A[..., :3]); return A, pos

def salva(A, f, q=90): Image.fromarray(cv2.cvtColor(A, cv2.COLOR_BGRA2RGBA)).save(f, quality=q, method=5)
def sfuma(p, su, giu, x0, x1):                # la base del collo si perde nella pelle del busto; i capelli ai lati restano
    Y, X = np.mgrid[:p.shape[0], :p.shape[1]]; a = np.clip((giu - Y) / (giu - su), 0, 1); dentro = np.clip(np.minimum(X - x0, x1 - X) / 8., 0, 1); p = p.astype(np.float32); p[..., 3] *= 1 - dentro * (1 - a * a * (3 - 2 * a)); return p.astype(np.uint8)

def ballo():
    P = {}
    for v, f in (('F', 'fronte'), ('S', 'spalle')):
        t, b, a1, a2, g1, g2 = [smacchia(p, None) for p in parti(cv2.imread(D + f + '.png'))]
        if v == 'F': t = sfuma(t, 300, 366, 128, 262); pz = dict(testa=(t, .545, 194, 330), busto=(b, .575, 142, 430), braccio1=(a1, .50, 52, 50), braccio2=(a2, .50, 50, 50), gamba1=(g1, .626, 71, 60), gamba2=(g2, .626, 72, 60))
        else:
            t = t[:512].copy(); t[..., 3] = (t[..., 3] * np.clip((508 - np.arange(512)) / 16., 0, 1)[:, None]).astype(np.uint8); sotto = np.arange(512)[:, None] > 484; f3 = t[..., :3].astype(int); pelle = sotto & (f3[..., 1] > 118); t[..., 3][pelle] = 0
            pz = dict(testa=(t, .50, 168, 360), busto=(b, .575, 147, 428), braccio1=(a1, .475, 53, 52), braccio2=(a2, .475, 52, 52), gamba1=(g1, .60, 78, 34), gamba2=(g2, .60, 78, 34))
        for k, (p, s, px, py) in pz.items(): z = s * U / R; P[k + v] = (riduci(p, z), px * z, py * z)
    A, pos = impacca(P, 1024, 1024); salva(A, D + 'ballo.webp'); d = 'data:image/webp;base64,' + base64.b64encode(open(D + 'ballo.webp', 'rb').read()).decode(); print('ballo', len(d) // 1024, 'KB')
    f = 'gioco/hd/ossa.js'; O = json.loads(open(f, encoding='utf8').read().strip()[5:-1]); O['ballo'] = dict(d=d, w=1024, h=1024, u=U, alto=62, parti=pos, misure=dict(ingombro=[44, 78], tot=62)); open(f, 'w', encoding='utf8', newline='\n').write('OSSA=' + json.dumps(O, separators=(',', ':')) + ';\n')

def barista():
    q = parti(cv2.imread(D + 'barista.png')); q = [p if i == 1 else smacchia(p, None) for i, p in enumerate(q)]; R2 = 21.; V = 14.          # 21 pixel del riferimento = 1 unita'
    pz = dict(testa=(q[0], .84, 225, 262), busto=(q[1], 1.284, 0, 0), braccio=(q[2], .90, 110, 75), mano=(q[3], .86, 355, 122), bicchiere=(q[4], .86, 298, 192), braccio2=(q[5], .90, 105, 75)); P = {}
    for k, (p, s, px, py) in pz.items(): z = s * V / R2; P[k] = (riduci(p, z), px * z, py * z)
    A, pos = impacca(P, 768, 900); salva(A, 'gioco/hd/barista.webp', 91); f = 'gioco/hd/hd_7.js'; s = open(f, encoding='utf8').read(); s = re.sub(r'HD\.barista=.*\n', '', s); open(f, 'w', encoding='utf8', newline='\n').write(s + 'HD.barista=' + json.dumps(dict(f='barista.webp', u=V, p=pos), separators=(',', ':')) + ';\n'); print('barista', os.path.getsize('gioco/hd/barista.webp') // 1024, 'KB', pos)

if __name__ == '__main__': ballo(); barista()
