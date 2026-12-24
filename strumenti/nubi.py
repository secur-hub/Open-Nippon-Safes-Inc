"""Striscia di nuvole dipinte che scorre nei cieli (rosso = luce, verde = trasparenza).   python -I strumenti/nubi.py foglio.png
Il foglio e' su blu pieno: quanto blu manca e' quanta nuvola c'e'."""
import base64, io, sys
import numpy as np, cv2
from PIL import Image
a = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float); A = np.clip(1-(a[..., 2]-(a[..., 0]+a[..., 1])/2)/255, 0, 1); A = np.where(A < .04, 0, A); L = np.where(A > .02, (a[..., 0]+a[..., 1])/2/np.maximum(A, .02), 255).clip(0, 255)
n, E, st, _ = cv2.connectedComponentsWithStats(cv2.dilate((A > .06).astype(np.uint8), np.ones((25, 25), np.uint8))); N = []
for i in range(1, n):
    x, y, w, h, s = st[i]
    if s > 2500: m = E[y:y+h, x:x+w] == i; N.append((w, np.dstack([L[y:y+h, x:x+w], A[y:y+h, x:x+w]*255*m])))
N = [q for _, q in sorted(N, key=lambda t: -t[0])]; print(len(N), [q.shape[:2] for q in N])
W, H = 2048, 256; T = np.zeros((H, W, 2)); T[..., 0] = 255
#        nuvola, scala, x del centro, base, specchiata
POSTI = [(0, .50, 190, 100, 0), (6, .62, 420, 58, 1), (3, .55, 600, 118, 0), (4, .72, 800, 74, 0), (1, .56, 1080, 122, 1), (2, .60, 1330, 52, 0), (5, .80, 1500, 104, 0), (7, .75, 1700, 66, 1), (3, .5, 1880, 40, 1), (0, .62, 1640, 214, 1), (1, .5, 520, 226, 0), (4, .7, 1180, 206, 1), (2, .7, 900, 190, 1), (5, .7, 60, 178, 0)]
for i, s, x, y, v in POSTI:
    q = N[min(i, len(N)-1)]; q = q[:, ::-1] if v else q; w, h = round(q.shape[1]*s), round(q.shape[0]*s); q = cv2.resize(q, (w, h), interpolation=cv2.INTER_AREA); X = (np.arange(w)+x-w//2) % W; Y = np.arange(h)+y-h; ok = (Y >= 0) & (Y < H); q = q[ok]; Y = Y[ok]; b = T[np.ix_(Y, X)];
    T[np.ix_(Y, X)] = np.dstack([np.where(q[..., 1:] > b[..., 1:], q[..., :1], b[..., :1]), np.maximum(q[..., 1:], b[..., 1:])])
T[:3, :, 1] = 0; T[-3:, :, 1] = 0
i = Image.fromarray(np.dstack([T[..., 0], T[..., 1], T[..., 1]]).clip(0, 255).astype('uint8')); b = io.BytesIO(); i.save(b, 'WEBP', quality=88, method=6)
open('gioco/hd/nubi.js', 'w', encoding='utf8', newline='\n').write("/* generato da strumenti/nubi.py */\nwindow.NUBI='data:image/webp;base64,"+base64.b64encode(b.getvalue()).decode()+"';\n"); print(len(b.getvalue())//1024, 'KB')
if sys.argv[2:]: i.save(sys.argv[2])
