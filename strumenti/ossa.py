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
# figure intere, senza parti: basta la posa in piedi. nome: ([disegni], { parte: posa }, { posa del gioco: vista })
g3 = lambda a, b=(), c=(), d=(): {**{i: 'dx' for i in a}, **{i: 'sx' for i in b}, **{i: 'fronte' for i in c}, **{i: 'spalle' for i in d}}
INTERE = {
 'passa1': (['passa1'], dict(fronte=0), g3((), (), (0, 1, 2))), 'passa2': (['passa2'], dict(fronte=0), g3((), (), (0, 1, 2))),
 'passa3': (['passa3'], dict(fronte=0, spalle=3), g3((), (), (0, 1, 2), (3, 4, 5))), 'passa4': (['passa4'], dict(fronte=0), g3((), (), (0, 1, 2))),
 'monaco1': (['disk2/monaco1', 'disk2/minimonaco1'], dict(lato=0, fronte=6, spalle=10), g3((0, 1, 2), (3, 4, 5), (6, 7, 8), (10, 11))),
 'monaco2': (['disk3/monaco2'], dict(lato=2, fronte=6, spalle=9), g3((1, 2), (4, 5), (6, 7, 8), (9, 10, 11))),
 'monaco3': (['disk2/minimonaco2'], dict(lato=0, fronte=9, spalle=7), g3((0, 1, 2), (3, 4, 5), (9, 10, 11), (7, 8))),
 'pazza1': (['disk4/pazza1'], dict(lato=0), g3((0, 1), (2, 3))), 'pazza2': (['disk4/pazza2'], dict(lato=0), g3((0, 1), (2, 3))), 'pazza3': (['disk4/pazza3'], dict(lato=0), g3((0, 1), (2, 3))),
}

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
        P = dict(zip(NOMI, parti(cv2.imread(f'{dir}/{n}.png'))))
        if n == 'donna': b = parti(cv2.imread(f'{sys.argv[1]}/donna_busto.png'))[0]; P['busto'] = cv2.resize(b, None, fx=1000 / b.shape[0], fy=1000 / b.shape[0], interpolation=cv2.INTER_AREA)
        for k in P:
            if n != 'polizia' and k in ('testa', 'braccio', 'braccio2') or n in ('donna', 'donnatras'): P[k] = smacchia(P[k], t.get('lecca') if k == 'testa' else None)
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
            for k, i in (('fronte', W_[1]), ('spalle', W_[2])):           # figura intera vista di fronte e di spalle
                q = HD[W_[0]]['c'][i]; c = A0[q[1]:q[1] + q[3], q[0]:q[0] + q[2]]; s = min(1, 500 / q[3]); c = riduci(c, s) if s < 1 else c; h, w = c.shape[:2]; sc[k] = c; pos[k] = [x, y, w, h, round(w / 2, 1), h, round(h / q[7], 3)]; x += w + 12; riga = max(riga, h)
        else: y += riga
        H = 1024 if y + (riga if W_ else 0) > 512 else 512; assert y <= 1024; A = np.zeros((H, W, 4), np.uint8)
        for k, (x, y, w, h, *_) in pos.items(): A[y:y + h, x:x + w] = sc[k]
        # il colore dei bordi prosegue sotto il trasparente: niente aloni quando la scheda grafica sfuma
        pieno = (A[..., 3] > 120).astype(np.uint8); _, L = cv2.distanceTransformWithLabels(1 - pieno, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.nonzero(pieno); m = np.zeros(L.max() + 1, np.int64); m[L[ys, xs]] = np.arange(len(ys)); v = A[ys[m[L]], xs[m[L]], :3]; A[..., :3] = np.where((A[..., 3] < 200)[..., None], v, A[..., :3])
        cv2.imwrite('prova-hd/ossa/atlante.png', A); Image.open('prova-hd/ossa/atlante.png').save(f'gioco/hd/ossa_{n}.webp', quality=90, method=5)
        g, b, a, c = (t['scala'][k] / R for k in ('gamba', 'busto', 'braccio', 'testa')); r = lambda v: round(v, 2)
        M = dict(anca=r((t['suola'] - t['gamba'][1]) * g), coscia=r((t['ginocchio'] - t['gamba'][1]) * g), stinco=r((t['caviglia'] - t['ginocchio']) * g), caviglia=r((t['suola'] - t['caviglia']) * g), punta=r(t['punta'] * g), tacco=r(t['tacco'] * g),
                 busto=r((t['busto'][1] - t['collo'][1]) * b), collox=r((t['collo'][0] - t['busto'][0]) * b), spalla=r((t['busto'][1] - t['spalla'][1]) * b), spallax=r((t['spalla'][0] - t['busto'][0]) * b), omero=r((t['gomito'] - t['braccio'][1]) * a), avambraccio=r((t['polso'] - t['gomito']) * a), testa=r(t['testa'][1] * c), ingombro=[44, 78])
        if 'orlo' in t: M['gonna'] = r((t['orlo'] - t['busto'][1]) * b); M['chioma'] = 0 if n[:4] in ('rice', 'losc') else 1
        dati = 'data:image/webp;base64,' + base64.b64encode(open(f'gioco/hd/ossa_{n}.webp', 'rb').read()).decode(); os.remove(f'gioco/hd/ossa_{n}.webp')          # dentro il file .js: aprendo il gioco senza server la scheda grafica rifiuta le immagini esterne
        M['tot'] = r(M['anca'] + M['busto'] + M['testa']); chi = {h: {**{i: 'dx' for i in c['dx']}, **{i: 'sx' for i in c['sx']}, **{i: v for v in ('fronte', 'spalle') for i in c.get(v, [])}, 'fermo': dict(dx=c['fermo'], sx=c['fermosx'], **{v: c[v][0] for v in ('fronte', 'spalle') if v in c})} for h, c in t.get('chi', {}).items()}
        OSSA[n] = dict(d=dati, **({'chi': chi} if chi else {}), **({'stile': t['stile']} if 'stile' in t else {}), alto=t.get('alto', 62), w=W, h=H, u=U, parti=pos, misure=M); print(n, (W, H), len(dati) // 1024, 'KB', M)
    for n, (chi, pose, viste) in INTERE.items():
        if SOLO and n not in SOLO: continue
        D = HD[chi[0]]; a = cv2.cvtColor(np.array(Image.open('gioco/hd/' + D['f']).convert('RGBA')), cv2.COLOR_RGBA2BGRA); pos, sc, x = {}, {}, 6
        for k, i in pose.items():
            q = D['c'][i]; c = a[q[1]:q[1] + q[3], q[0]:q[0] + q[2]]; f = min(1, 480 / q[3]); c = riduci(c, f) if f < 1 else c; h, w = c.shape[:2]; pos[k] = [x, 6, w, h, round(w / 2, 1), h, round(h / q[7], 3)]; sc[k] = c; x += w + 14; alto = q[7]
        W = 256 if x <= 256 else 512 if x <= 512 else 1024; A = np.zeros((512, W, 4), np.uint8)
        for k, (x, y, w, h, *_) in pos.items(): A[y:y + h, x:x + w] = sc[k]
        cv2.imwrite('prova-hd/ossa/atlante.png', A); f = f'prova-hd/ossa/{n}.webp'; Image.open('prova-hd/ossa/atlante.png').save(f, quality=90, method=5); dati = 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode(); inv = {'dx': pose.get('lato'), 'sx': pose.get('lato'), 'fronte': pose.get('fronte'), 'spalle': pose.get('spalle')}
        u = alto; OSSA[n] = dict(d=dati, w=W, h=512, u=8, alto=alto, parti=pos, misure=dict(anca=u * .47, coscia=u * .22, stinco=u * .2, caviglia=u * .05, punta=6, tacco=3, busto=u * .35, collox=0, spalla=u * .3, spallax=0, omero=9, avambraccio=9, testa=u * .16, ingombro=[44, 78]), chi={h: {**viste, 'fermo': inv} for h in chi}); print(n, len(dati) // 1024, 'KB')
    open('gioco/hd/ossa.js', 'w', encoding='utf8', newline='\n').write('OSSA=' + json.dumps(OSSA, separators=(',', ':')) + ';\n')
