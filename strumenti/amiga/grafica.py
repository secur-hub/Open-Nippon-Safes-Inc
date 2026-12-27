"""Grafica per Amiga: dai disegni di gioco/hd a due archivi, bassa.dat (320x200) e alta.dat (640x400), 256 colori.
   python strumenti/amiga/grafica.py DATI bassa|alta fogli I/N     riduce le figure (parte I di N)
   python strumenti/amiga/grafica.py DATI bassa|alta sfondi I/N    colori, sfondi e tabelle di ogni ambiente
   python strumenti/amiga/grafica.py DATI bassa|alta unisci        comprime e scrive l'archivio
   DATI/elenco.json viene da elenco.js. Ogni figura ha i suoi colori; ogni ambiente ha 208 colori suoi piu' 48 fissi (scritte e oggetti della borsa),
   e una tabella per figura che dice quale colore dell'ambiente usare: cosi' le figure restano una volta sola nell'archivio."""
import sys, json, os, struct, subprocess, base64
import numpy as np
from PIL import Image
QUI = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(QUI, '../../gioco/')
DATI, Q, FA = sys.argv[1:4]; K = {'bassa': 1, 'alta': 2}[Q]; C = f'{DATI}/{Q}'; os.makedirs(C, exist_ok=True); E = json.load(open(DATI + '/elenco.json', encoding='utf8'))
FISSI = 48; PESI = np.array([2., 4., 3.], np.float32); aperte = {}
def apri(f):
    if f not in aperte:
        if len(aperte) > 6: aperte.clear()
        aperte[f] = Image.open(G + f).convert('RGBA')
    return aperte[f]
def riduci(f, q, dx, dy, w, h, vecchio=False):
    """ritaglio q portato a w x h unita' nel posto dx,dy: restituisce colori, pieno/vuoto e angolo in pixel interi"""
    a = np.asarray(apri(f).crop((int(q[0]), int(q[1]), int(q[0] + q[2]), int(q[1] + q[3]))), np.float32) / 255
    if vecchio: a = a.repeat(K, 0).repeat(K, 1); return (a[..., :3] * 255).astype(np.uint8), a[..., 3] > .5, round(dx * K), round(dy * K)
    X, Y, W, H = dx * K, dy * K, w * K, h * K; x0, y0, x1, y1 = int(np.floor(X)), int(np.floor(Y)), int(np.ceil(X + W)), int(np.ceil(Y + H)); sx, sy = a.shape[1] / W, a.shape[0] / H
    m = 2 + int(max(sx, sy)); b = np.pad(a, ((m, m), (m, m), (0, 0))); b[..., :3] *= b[..., 3:]; box = [(x0 - X) * sx + m, (y0 - Y) * sy + m, (x1 - X) * sx + m, (y1 - Y) * sy + m]; box = [max(0, box[0]), max(0, box[1]), min(b.shape[1], box[2]), min(b.shape[0], box[3])]
    r = np.stack([np.asarray(Image.fromarray(b[..., i]).resize((x1 - x0, y1 - y0), Image.LANCZOS if sx > 1.2 else Image.BICUBIC, box=box)) for i in range(4)], -1); al = r[..., 3]; c = r[..., :3] / np.maximum(al, .02)[..., None]
    if K == 1: c = c + .35 * (c - sfoca(c, al)) if min(c.shape[:2]) > 6 else c                # a 320x200 un filo di nitidezza in piu'
    return (c.clip(0, 1) * 255 + .5).astype(np.uint8), al > .5, x0, y0
def sfoca(c, al):
    p = np.pad(np.concatenate([c * al[..., None], al[..., None]], -1), ((1, 1), (1, 1), (0, 0)), mode='edge'); s = sum(p[1 + j:p.shape[0] - 1 + j, 1 + i:p.shape[1] - 1 + i] for j in (-1, 0, 1) for i in (-1, 0, 1)); return s[..., :3] / np.maximum(s[..., 3:], .05)
def tinte(px, n, giri=2):                    # px: N x 3
    p = np.unique(px, axis=0)
    if len(p) <= n: return p.astype(np.uint8)
    w = 256; q = px[:len(px) // w * w].reshape(-1, w, 3) if len(px) >= w * 4 else np.resize(px, (4, w, 3)); r = Image.fromarray(q.astype(np.uint8)).quantize(n, Image.MEDIANCUT, kmeans=giri); return np.array(r.getpalette()[:n * 3], np.uint8).reshape(-1, 3)
def vicino(px, pal, forza=None):             # indice del colore piu' simile
    s = px.reshape(-1, 3).astype(np.float32); u, inv = np.unique(s, axis=0, return_inverse=True); o = np.empty(len(u), np.uint8); P = pal.astype(np.float32)
    for i in range(0, len(u), 4096): o[i:i + 4096] = (((u[i:i + 4096, None] - P[None]) ** 2) * PESI).sum(-1).argmin(1)
    return o[inv.ravel()].reshape(px.shape[:-1])
def righe(ix, pieno):                        # per ogni riga: salta n, copia m, colori... ; 0,0 = fine riga; 255,0 = salta e continua
    o = bytearray()
    for y in range(ix.shape[0]):
        p = pieno[y].astype(np.int8); d = np.flatnonzero(np.diff(np.concatenate([[0], p, [0]]))); x = 0
        for a, b in zip(d[::2], d[1::2]):
            s = a - x
            while s > 254: o += b'\xff\x00'; s -= 255
            while b > a: n = min(255, b - a); o += bytes((s, n)) + ix[y, a:a + n].tobytes(); a += n; s = 0
            x = b
        o += b'\0\0'
    return bytes(o)
def figura(celle):                           # [(rgb, pieno, x, y) | None] -> blocco e colori
    px = np.concatenate([c[0][c[1]] for c in celle if c is not None and c[1].any()] or [np.zeros((1, 3), np.uint8)]); pal = tinte(px, 255); q = [None if c is None else vicino(c[0], pal) + 1 for c in celle]; T = struct.pack('>HH', len(celle), 0); o = [0] * len(celle); corpo = b''; p = 4 + 4 * len(celle)
    for i, c in enumerate(celle):
        if c is None: continue
        rgb, pieno, x, y = c; r, k = np.flatnonzero(pieno.any(1)), np.flatnonzero(pieno.any(0))
        if len(r): j0, j1, i0, i1 = r[0], r[-1] + 1, k[0], k[-1] + 1
        else: j0, j1, i0, i1 = 0, 1, 0, 1
        b = struct.pack('>hhhh', x + i0, y + j0, i1 - i0, j1 - j0) + righe(q[i][j0:j1, i0:i1].astype(np.uint8), pieno[j0:j1, i0:i1]); b += b'\0' * (len(b) & 1); o[i] = p; p += len(b); corpo += b
    return T + struct.pack('>%dI' % len(o), *o) + corpo, np.concatenate([np.zeros((1, 3), np.uint8), pal]), px
def parte(l):
    i, n = map(int, sys.argv[4].split('/')); return [q for j, q in enumerate(l) if j % n == i]
def fogli():
    for i in parte(range(len(E['fogli']))):
        f = E['fogli'][i]; b, pal, px = figura([riduci(f['f'], c[:4], *c[4:8], vecchio=bool(f.get('vecchio'))) if c else None for c in f['c']]); open(f'{C}/f{i}.bin', 'wb').write(b); rng = np.random.default_rng(1); np.savez(f'{C}/f{i}.npz', pal=pal, px=px[rng.permutation(len(px))[:6000]], n=len(px))
def fissi():
    f = DATI + '/fissi.npy'
    if os.path.exists(f): return np.load(f)
    carta, ink = np.array([255, 246, 224]), np.array([23, 18, 28]); P = np.zeros((FISSI, 3), np.uint8); P[1] = carta
    for i in range(1, 6): P[1 + i] = carta + (ink - carta) * i / 6
    P[7] = ink; P[8:17] = [(42, 33, 51), (58, 46, 71), (84, 68, 101), (200, 32, 46), (255, 200, 61), (255, 236, 150), (120, 104, 136), (232, 220, 196), (70, 140, 90)]; P[17:20] = [(226, 48, 40), (20, 14, 24), (255, 240, 214)]
    px = np.concatenate([riduci(q[0], q[1], 0, 0, 24, 24)[0][riduci(q[0], q[1], 0, 0, 24, 24)[1]] for q in E['icone'] if q]); P[20:] = tinte(px, FISSI - 20, 4); np.save(f, P); return P
def luce(s):                                 # luce media della parte bassa della stanza: le persone prendono un po' della sua tinta
    if not s['luce'] or 'title' in s['n']: return np.ones(3, np.float32)
    L = np.frombuffer(base64.b64decode(s['luce']), np.uint8).reshape(-1, 16, 3)[3:].astype(np.float32).reshape(-1, 3).mean(0) / 255; l = max(.05, float(L @ [.3, .59, .11])); e = max(.72, min(1.06, .62 + l * 1.05)); return (1 + ((L / l).clip(.55, 1.5) - 1) * .3) * e
CHI = ('dino', 'donna', 'dough', 'drki', 'minidino', 'minidonna', 'minidough', 'minidrki', 'donnatras', 'minidonnatras')
def riempi(im, pal):
    p = Image.new('P', (1, 1)); p.putpalette(pal.astype(np.uint8).tobytes()); return np.asarray(Image.fromarray(im).quantize(palette=p, dither=Image.FLOYDSTEINBERG), np.uint8)
def immagine(f):
    if 'menu' in f: o = np.zeros((200 * K, 320 * K, 3), np.uint8); o[:180 * K] = np.asarray(Image.open(G + f).convert('RGB').resize((320 * K, 180 * K), Image.LANCZOS)); return o
    return np.asarray(Image.open(G + f).convert('RGB').resize((320 * K, 200 * K), Image.LANCZOS if f[:2] == 'hd' else Image.NEAREST), np.uint8)
def sfondi():
    F = fissi()
    for i in parte(range(len(E['sfondi']))):
        s = E['sfondi'][i]; im = immagine(s['f']); rng = np.random.default_rng(2); tutti = {int(k): v for k, v in s['usi'].items()}
        for k, v in s['ritratti'].items(): tutti[int(k)] = max(tutti.get(int(k), 0), v * .8)
        Z = {k: np.load(f'{C}/f{k}.npz') for k in tutti}; campioni = [im.reshape(-1, 3)[rng.permutation(im.shape[0] * im.shape[1])[:64000]]]
        for k, v in tutti.items():
            x = Z[k]['px']; n = int(min(len(x), 3000 if v >= 1 else 3000 * v)); campioni.append(x[:n])
        fig = sum(len(c) for c in campioni[1:])
        if fig > 50000: campioni[1:] = [c[:max(60, len(c) * 50000 // fig)] for c in campioni[1:]]
        px = np.concatenate(campioni); d = (((px[:, None].astype(np.float32) - F[None, 20:].astype(np.float32)) ** 2) * PESI).sum(-1).min(1); lontani = px[d > 60]; pal = np.zeros((256, 3), np.uint8); pal[:FISSI] = F; t = tinte(lontani if len(lontani) > 5000 else px, 256 - FISSI, 3); pal[FISSI:FISSI + len(t)] = t
        usa = pal.copy(); usa[17:20] = usa[0]      # i colori del puntatore non servono ai disegni
        b = riempi(im, usa); L = luce(s); ids = sorted(tutti); T = np.zeros((len(ids), 256), np.uint8)
        for j, k in enumerate(ids): t = vicino((Z[k]['pal'][1:] * (L if E['fogli'][k]['n'] in CHI or str(k) in E['passo'] else 1)).clip(0, 255), usa); T[j, 1:1 + len(t)] = t
        meta = lambda f: vicino((usa.astype(np.float32) * f), usa).astype(np.uint8)
        open(f'{C}/s{i}.bin', 'wb').write(b.tobytes()); open(f'{C}/i{i}.bin', 'wb').write(pal.tobytes() + meta(np.array([.5, .48, .55])).tobytes() + meta(np.array([.62, .6, .66])).tobytes() + struct.pack('>HH', len(ids), len(s['nascondi'])) + b''.join(struct.pack('>hh', *q) for q in s['nascondi']) + struct.pack('>%dH' % len(ids), *ids) + T.tobytes())
    F = fissi()
    for i, (k, f) in enumerate(list(E['vignette'].items()) + [('menu', 'hd/menu.webp')]):
        if i % int(sys.argv[4].split('/')[1]) != int(sys.argv[4].split('/')[0]): continue
        im = immagine(f); pal = np.zeros((256, 3), np.uint8); pal[:FISSI] = F; t = tinte(im.reshape(-1, 3), 256 - FISSI, 3); pal[FISSI:FISSI + len(t)] = t; usa = pal.copy(); usa[17:20] = 0; open(f'{C}/v{i}.bin', 'wb').write(pal.tobytes() + riempi(im, usa).tobytes())
    if sys.argv[4][0] == '0':
        for i, n in enumerate(E['maschere']):    # un byte per punto: bit 0-2 = i tre livelli coprono qui
            m = np.zeros((200 * K, 320 * K), np.uint8)
            for l in range(3):
                if os.path.exists(G + f'hd/{n}{l}.webp'): m |= (np.asarray(Image.open(G + f'hd/{n}{l}.webp').convert('RGBA').getchannel('A').resize((320 * K, 200 * K), Image.LANCZOS)) > 127).astype(np.uint8) << l
            open(f'{C}/m{i}.bin', 'wb').write(m.tobytes())
def icone():                                 # 24x24, gia' con i 48 colori fissi
    F = fissi().copy(); F[17:20] = F[0]; cel = []; q = b''; o = []; p = 4 + 4 * len(E['icone'])
    for c in E['icone']:
        if not c: o.append(0); continue
        rgb, pieno, x, y = riduci(c[0], c[1], 0, 0, 24, 24); ix = vicino(rgb, F); b = struct.pack('>hhhh', x, y, ix.shape[1], ix.shape[0]) + righe(ix.astype(np.uint8), pieno); b += b'\0' * (len(b) & 1); o.append(p); p += len(b); q += b
    return struct.pack('>HH', len(o), 0) + struct.pack('>%dI' % len(o), *o) + q
def unisci():
    """NSG1: scala, quante cose per tipo, indice (posto, lunghezza compressa, lunghezza aperta), poi i pezzi. Tipi: fogli, sfondi, colori, maschere, vignette, varie"""
    H = lambda l: struct.pack('>%dh' % len(l), *l); nf = len(E['fogli']); cam = b''.join(H([int(k)] + v['fermi'] + sum([(p * 2)[:8] for p in v['passi']], []) + [len(p) for p in v['passi']] + [round(v['lungo'] * 16)]) for k, v in E['cammina'].items()); pas = b''
    for k, v in E['passo'].items():
        g = v['g'] if 'g' in v else [v['d'], v.get('s', v['d'])]; pas += H([int(k), v.get('n', 3), len(g), v['c'] * 16] + sum(g + [[0] * 4] * (4 - len(g)), []))
    nv = list(E['vignette']); npi = len(E['perImmagine']); vi = [-1] * npi
    for i, k in enumerate(nv): vi[int(k)] = i
    # varie: 0 icone, 1 perZona, 2 perImmagine, 3 vignetta per immagine, 4 stanzaMaschera, 5 cammina, 6 passo, 7 ombre, 8 colori fissi, 9 carattere (caratteri.py), 10 ritratto per zona. L'ultima vignetta e' il menu
    V = [icone(), H(E['perZona']), H(E['perImmagine']), H(vi), H(E['stanzaMaschera']), H([len(E['cammina'])]) + cam, H([len(E['passo'])]) + pas, H([1 if i in E['ombre'] else 0 for i in range(nf)]), fissi().tobytes(), open(f'{DATI}/car_{Q}.bin', 'rb').read(), H(E['perVolto'])]
    for i, b in enumerate(V): open(f'{C}/x{i}.bin', 'wb').write(b)
    tipi = [('f', nf), ('s', len(E['sfondi'])), ('i', len(E['sfondi'])), ('m', len(E['maschere'])), ('v', len(nv) + 1), ('x', len(V))]; nomi = [f'{C}/{t}{i}' for t, n in tipi for i in range(n)]
    P = 3; proc = []
    for j in range(P):
        json.dump([[n + '.bin', n + '.lz4'] for n in nomi[j::P]], open(f'{C}/lz{j}.json', 'w')); proc.append(subprocess.Popen(['node', QUI + '/lz4.js', f'{C}/lz{j}.json']))
    for p in proc: assert p.wait() == 0
    testa = 4 + 4 + 2 * len(tipi); testa += testa & 2; p = testa + 12 * len(nomi); idx = b''; corpo = []; pesi = {}
    for n in nomi:
        b = open(n + '.lz4', 'rb').read(); L = struct.unpack('>I', b[:4])[0]; b = b[4:]; idx += struct.pack('>III', p, len(b), L); t = os.path.basename(n)[0]; pesi[t] = pesi.get(t, 0) + len(b); b += b'\0' * (-len(b) % 4); corpo.append(b); p += len(b)
    h = b'NSG1' + struct.pack('>HH', K, len(tipi)) + struct.pack('>%dH' % len(tipi), *[n for _, n in tipi]); open(f'{DATI}/{Q}.dat', 'wb').write(h + b'\0' * (testa - len(h)) + idx + b''.join(corpo)); print(Q, p // 1024, 'KB', {k: v // 1024 for k, v in pesi.items()})
{'fogli': fogli, 'sfondi': sfondi, 'unisci': unisci, 'fissi': fissi}[FA]()
