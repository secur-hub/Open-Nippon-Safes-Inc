"""Auto e furgoni in tre dimensioni per l'incrocio di Subo.   python -I strumenti/mezzi.py
Da ogni tavola (fianco, dall'alto, fronte, retro sulla stessa scala, fondo magenta) ricava due fogli uguali: i colori e, a meta' misura e senza perdite, la distanza dal bordo di ogni sagoma (128 = bordo, 1 = mezzo cm).
Il volume e' l'incrocio delle tre sagome: lo disegna gioco/traffico.js. Scrive gioco/hd/mezzi.js"""
import base64, io, json
import cv2, numpy as np
from PIL import Image
M = dict(furgoncino=3.25, camioncino=4.75, taxi=4.45, berlina=4.4, utilitaria=3.65)      # lunghezza vera in metri
PPM = 118; BORDO = 14; fuori = {}
for n, lung in M.items():
    a = np.array(Image.open(f'prova-hd/mezzi/{n}.png').convert('RGB')).astype(np.float32); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    ch = np.minimum(r, b)-g; al = np.clip(1-(ch-38)/110, 0, 1); al = np.where((r > 40) & (b > 40) & (ch > 0), al, 1); al[(ch > 60) & (np.abs(r-b) < 50)] *= .0
    m = (al > .5).astype(np.uint8); k, E, st, _ = cv2.connectedComponentsWithStats(m); st4 = sorted(range(1, k), key=lambda i: -st[i, 4])
    H, W = m.shape; q = dict(lato=[], alto=[], fronte=[], retro=[])
    for i in st4:
        if st[i, 4] < 150: break
        cx, cy = st[i, 0]+st[i, 2]/2, st[i, 1]+st[i, 3]/2; q[('fronte' if cy < H*.505 else 'retro') if cx > W*.685 else ('lato' if cy < H*.52 else 'alto')].append(i)
    col = np.where(al[..., None] > .02, a, 0); col[..., 0] = np.minimum(col[..., 0], np.where(al < .98, col[..., 1]*1.15+10, 255)); col[..., 2] = np.minimum(col[..., 2], np.where(al < .98, col[..., 1]*1.15+10, 255))
    R = {}
    for v, ids in q.items():
        s = np.isin(E, ids); yy, xx = np.nonzero(s); R[v] = [xx.min(), yy.min(), xx.max()+1, yy.max()+1, s]
    # lunghezza del corpo (senza specchietti) = larghezza della vista dall'alto
    ppm = (R['alto'][2]-R['alto'][0])/lung; z = PPM/ppm; L = {}; pezzi = []
    for v in ('lato', 'fronte', 'retro', 'alto'):
        x0, y0, x1, y1, s = R[v]; p = int(np.ceil(BORDO/z)); x0, y0, x1, y1 = max(0, x0-p), max(0, y0-p), min(W, x1+p), min(H, y1+p); S = s[y0:y1, x0:x1].astype(np.uint8); C = col[y0:y1, x0:x1].astype(np.uint8)
        pieno = cv2.morphologyEx(S, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); dentro = cv2.erode(S, np.ones((7, 7), np.uint8)); hh, ww = S.shape
        # specchietti e maniglie sporgono solo di lato: nelle sagome farebbero una cresta per tutta la larghezza. Qui si tolgono (gli specchietti li rimette traffico.js)
        riga = lambda n: cv2.morphologyEx(pieno, cv2.MORPH_OPEN, np.ones((1, n), np.uint8)); alto_ = int(hh*.62)
        if v == 'alto': pieno = riga(121)
        elif v == 'lato': q_ = ww if n == 'furgoncino' else int(ww*.45); T = riga(75); pieno[:alto_, :q_] = T[:alto_, :q_]
        else:
            T = riga(47); pieno[:alto_] = T[:alto_]; b0 = int(hh*.52); xs_ = np.nonzero(pieno[b0:].any(0))[0]
            for r_ in range(b0, hh):                    # sotto la cintura la fiancata scende dritta: il paraurti piu' largo farebbe uno scalino lungo tutta l'auto
                if pieno[r_, ww//2-30:ww//2+30].all(): pieno[r_, xs_[0]:xs_[-1]+1] = 1
        k2, E2, st2, _ = cv2.connectedComponentsWithStats(pieno); pieno = (E2 == 1+np.argmax(st2[1:, 4])).astype(np.uint8)
        _, lab = cv2.distanceTransformWithLabels((1-dentro).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); yy, xx = np.nonzero(dentro); T = np.zeros((lab.max()+1, 2), int); T[lab[yy, xx]] = np.stack([yy, xx], 1); C = C[T[lab][..., 0], T[lab][..., 1]]      # fuori dalla sagoma continua il colore del bordo: niente aloni
        d = (cv2.distanceTransform(pieno, cv2.DIST_L2, 5)-cv2.distanceTransform(1-pieno, cv2.DIST_L2, 5))/ppm*100
        w, h = round((x1-x0)*z), round((y1-y0)*z); C = cv2.resize(C, (w, h), interpolation=cv2.INTER_AREA); D = np.clip(128+2*cv2.GaussianBlur(cv2.resize(d.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA), (0, 0), 1.3), 0, 255); pezzi.append((v, C, D)); L[v] = [w, h, R[v], (x0, y0)]
    LW = max(pezzi[0][1].shape[1]+pezzi[1][1].shape[1], pezzi[3][1].shape[1]+pezzi[2][1].shape[1]); h1 = max(pezzi[0][1].shape[0], pezzi[1][1].shape[0]); LH = h1+max(pezzi[2][1].shape[0], pezzi[3][1].shape[0]); LH += LH % 2; LW += LW % 2; F = np.zeros((LH, LW, 3), np.uint8); G = np.zeros((LH, LW), np.float32); pos = dict(lato=(0, 0), fronte=(L['lato'][0], 0), alto=(0, h1), retro=(L['alto'][0], h1)); U = {}
    if n == 'camioncino':                               # sopra la cabina, di fronte, si vede la testata del cassone
        f, rr = pezzi[1], pezzi[2]; dz = f[1].shape[0]-rr[1].shape[0]
    for v, C, D in pezzi:
        x, y = pos[v]; h, w = D.shape; F[y:y+h, x:x+w] = C; G[y:y+h, x:x+w] = D; bb = L[v][2]; o = L[v][3]
        cx = {'lato': (R['lato'][0]+R['lato'][2])/2, 'alto': (R['alto'][0]+R['alto'][2])/2, 'fronte': (bb[0]+bb[2])/2, 'retro': (bb[0]+bb[2])/2}[v]; base = bb[3] if v != 'alto' else (bb[1]+bb[3])/2
        if v == 'lato': cx = R['lato'][2]-(R['alto'][2]-R['alto'][0])/2       # il muso puo' avere uno specchietto davanti: si allinea dal retro
        U[v] = [x, y, w, h, round(float((cx-o[0])*z), 2), round(float((base-o[1])*z), 2)]
    # ruote: i due cerchi scuri in basso nella vista di fianco
    S = R['lato']; s = S[4][S[1]:S[3], S[0]:S[2]]; alt = s.shape[0]; basso = s[int(alt*.985)]; xs = np.nonzero(basso)[0]; gr = np.split(xs, np.nonzero(np.diff(xs) > 30)[0]+1); gr = sorted(gr, key=len)[-2:]; ruote = []
    for t in sorted(gr, key=lambda t: t.mean()):
        cx = t.mean(); ruote.append(round(float((R['alto'][2]-R['alto'][0])/2-(S[2]-S[0]-cx))/ppm*-1, 3))
    fuori[n] = dict(w=LW, h=LH, ppm=PPM, l=round(lung, 2), a=round((S[3]-S[1])/ppm, 2), p=round(max(R[v][2]-R[v][0] for v in ('fronte', 'retro'))/ppm, 2), v=U, ruote=ruote); io_ = io.BytesIO(); Image.fromarray(F).save(io_, 'WEBP', quality=90, method=6); fuori[n]['f'] = 'data:image/webp;base64,'+base64.b64encode(io_.getvalue()).decode()
    io_ = io.BytesIO(); Image.fromarray(np.round(cv2.resize(G, (LW//2, LH//2), interpolation=cv2.INTER_AREA)).astype(np.uint8)).convert('RGB').save(io_, 'WEBP', lossless=True, method=6); fuori[n]['s'] = 'data:image/webp;base64,'+base64.b64encode(io_.getvalue()).decode()
    Image.fromarray(F).save(f'prova-hd/mezzi/{n}_foglio.png'); print(n, F.shape, 'ppm %.0f' % ppm, {k: v for k, v in fuori[n].items() if k not in 'fvs'}, len(fuori[n]['f'])//1024, len(fuori[n]['s'])//1024, 'KB')
open('gioco/hd/mezzi.js', 'w', encoding='utf8', newline='\n').write('/* generato da strumenti/mezzi.py */\nwindow.MEZZI3D='+json.dumps(fuori, separators=(',', ':'))+';\n')
