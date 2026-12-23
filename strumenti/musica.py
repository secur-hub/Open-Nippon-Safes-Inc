"""Ricostruisce le musiche del gioco dalle note originali, con strumenti nuovi in stereo.

  python -I strumenti/musica.py <cartella dei moduli estratti> <cartella di uscita> [brano ...]

Ogni nota segue altezza, scivolate e volume del modulo originale; il campione originale resta sotto lo strumento nuovo.
Il file e' lungo un giro piu' la coda del riverbero: il gioco fa partire il giro dopo sopra la coda."""
import struct, sys, os, glob, subprocess, wave, json, zlib
import numpy as np
SR = 44100; PAL = 3546895.0; TICK = SR // 50; CODA = 3.0
PER = [856,808,762,720,678,640,604,570,538,508,480,453,428,404,381,360,339,320,302,285,269,254,240,226,214,202,190,180,170,160,151,143,135,127,120,113]
SIN = [0,24,49,74,97,120,141,161,180,197,212,224,235,244,250,253,255,253,250,244,235,224,212,197,180,161,141,120,97,74,49,24]
rng = np.random.default_rng(1992)

# ---------- modulo originale
def leggi(p):
    b = open(p, 'rb').read(); assert b[1080:1084] == b'M.K.'
    o = list(b[952:1080]); np_ = max(o) + 1; pos = 1084 + np_ * 1024; S = []
    for i in range(31):
        h = b[20+i*30:50+i*30]; ln, _, vol, rs, rl = struct.unpack('>HBBHH', h[22:])
        d = np.frombuffer(b, np.int8, min(ln*2, max(0, len(b)-pos)), pos).astype(np.float32) / 128; pos += ln*2
        d = d.copy(); d[:4] = 0; S.append(dict(vol=vol, loop=(rs*2, rl*2) if rl > 1 else None, d=d))
    pat = [[[((x := b[1084+q*1024+r*16+c*4:][:4])[0] & 0xf0 | x[2] >> 4, (x[0] & 15) << 8 | x[1], x[2] & 15, x[3]) for c in range(4)] for r in range(64)] for q in range(np_)]
    return dict(n=b[950], giro=b[951], ord=o, pat=pat, S=S)

def suona(m):
    """esegue il modulo e restituisce le note: strumento, tick d'inizio, periodo e volume a ogni tick"""
    seq = list(range(m['n'])) + ([127] if m['giro'] == 127 else []); vel = 6; t = 0; note = []; att = [None]*4
    ch = [dict(per=0, vol=0, s=None, vib=0, vp=0, tgt=0, ts=0) for _ in range(4)]
    for pos in seq:
        for riga in m['pat'][m['ord'][pos]]:
            for (_, _, e, x) in riga:
                if e == 15: vel = max(1, min(x, 31))
            for k in range(vel):
                for ci, (c, (ins, per, e, x)) in enumerate(zip(ch, riga)):
                    via = False; out = c['per']
                    if k == 0:
                        if ins: c['s'] = ins; c['vol'] = m['S'][ins-1]['vol']
                        if per:
                            if e in (3, 5): c['tgt'] = per
                            else: c['per'] = per; c['vib'] = 0; via = c['s'] is not None
                        if e == 12: c['vol'] = min(x, 64)
                        out = c['per']
                    else:
                        if e == 0 and x:
                            a = [0, x >> 4, x & 15][k % 3]; i = next((i for i, p in enumerate(PER) if c['per'] >= p), 35); out = PER[min(i+a, 35)]
                        elif e == 1: c['per'] = max(113, c['per']-x); out = c['per']
                        elif e == 2: c['per'] = min(856, c['per']+x); out = c['per']
                        elif e in (3, 5):
                            if e == 3 and x: c['ts'] = x
                            if c['tgt']: d = c['tgt']-c['per']; c['per'] = c['tgt'] if abs(d) <= c['ts'] else c['per'] + (c['ts'] if d > 0 else -c['ts'])
                            out = c['per']
                        elif e in (4, 6):
                            if e == 4 and x: c['vp'] = x
                            d = SIN[(c['vib'] >> 2) & 31] * (c['vp'] & 15) >> 7; out = c['per'] + (-d if c['vib'] & 128 else d); c['vib'] = (c['vib'] + ((c['vp'] >> 4) << 2)) & 255
                        if e in (5, 6, 10): c['vol'] = min(64, c['vol'] + (x >> 4)) if x >> 4 else max(0, c['vol'] - (x & 15))
                    if via: att[ci] = dict(t=t, c=ci, s=c['s'], per=[], vol=[]); note.append(att[ci])
                    if att[ci]: att[ci]['per'].append(out); att[ci]['vol'].append(c['vol'])
                t += 1
    for q in note:                                    # la nota finisce quando il campione e' consumato o il volume e' a zero
        S = m['S'][q['s']-1]; letti = 0; n = len(q['per'])
        for i, p in enumerate(q['per']):
            letti += PAL / p / 50
            if (not S['loop'] and letti > len(S['d'])) or q['vol'][i] == 0 and not any(q['vol'][i:]): n = i + 1; break
        q['per'] = q['per'][:n]; q['vol'] = q['vol'][:n]
    return [q for q in note if any(q['vol']) and len(m['S'][q['s']-1]['d']) > 8], t

# ---------- attrezzi
def filtra(x, *curva):
    """curva di risposta a punti (Hz, dB)"""
    n = len(x) + 2048; F = np.fft.rfft(x, n, axis=0); f = np.maximum(1, np.fft.rfftfreq(n, 1/SR)); a, b = zip(*curva)
    H = 10 ** (np.interp(np.log2(f), np.log2(a), b) / 20); return np.fft.irfft(F * (H[:, None] if x.ndim > 1 else H), n, axis=0)[:len(x)]
def liscia(x, n):
    if n < 2: return x
    p = np.concatenate([np.full(n, x[0]), x, np.full(n, x[-1])]); return np.convolve(p, np.ones(n)/n, 'same')[n:-n]
def rumore(n): return rng.standard_normal(n)
def tempo(n): return np.arange(n) / SR
def campione(S, per, vol):
    """il campione originale riletto con interpolazione larga, senza la grana metallica dell'Amiga"""
    passo = liscia(np.repeat(PAL / np.array(per, float), TICK), 220) / SR; x = np.cumsum(passo) - passo[0]; d = S['d']; e = len(d)
    if S['loop']: a, l = S['loop']; x = np.where(x < a+l, x, a + (x-a) % l)
    x = x[x < e-1]; j = np.floor(x).astype(int); y = np.zeros(len(x))
    for k in range(-7, 9):
        u = x - (j+k); y += d[np.clip(j+k, 0, e-1)] * np.sinc(u) * np.cos(np.pi * np.clip(u/8.5, -1, 1) / 2) ** 2
    out = np.zeros(len(per)*TICK); out[:len(y)] = y; f = min(120, len(y)); out[max(0, len(y)-f):len(y)] *= np.linspace(1, 0, f)
    return out * liscia(np.repeat(np.array(vol, float)/64, TICK), 160)

# ---------- strumenti nuovi: ricevono la frequenza a ogni campione e danno un suono mono o stereo
def corda(f, dec, luce, pos=.18, k0=28, inarm=0.):
    n = len(f); t = tempo(n); ph = 2*np.pi*np.cumsum(f)/SR; y = np.zeros(n); fm = f.max()
    for k in range(1, k0+1):
        if k*fm > 17000: break
        y += np.sin(ph * k * np.sqrt(1 + inarm*k*k) + rng.uniform(0, .6)) * abs(np.sin(np.pi*k*pos)) / k**luce * np.exp(-t * dec * (1 + .28*k))
    return y
def basso(f, slap):
    t = tempo(len(f)); y = corda(f, 1.5 if slap else 1.1, .75 if slap else 1.25, .13 if slap else .24, 40 if slap else 18)
    colpo = filtra(rumore(len(f)) * np.exp(-t * (420 if slap else 260)), (60, -30), (700, -6), (2600, 0), (6000, -10), (12000, -30))
    y = np.tanh(1.5*y + colpo * (.5 if slap else .16)); return filtra(y, (25, -20), (45, 0), (110, 2), (380, -3), (900, 0), (2600, 3 if slap else -5), (6500, -8), (14000, -30))
def contrabbasso(f):
    t = tempo(len(f)); y = corda(f, 1.3, 1.35, .22, 16) + .10 * filtra(rumore(len(f)) * np.exp(-t*90), (80, -20), (260, 0), (1500, -3), (4000, -20))
    return filtra(np.tanh(1.1*y), (28, -16), (55, 0), (105, 3), (220, 1), (700, -2), (1800, -4), (5000, -16), (12000, -40))
def chitarra(f):
    L = []
    for c in (-5, 5):                                 # due esecuzioni, una per orecchio
        t = tempo(len(f)); lento = np.clip((t-.28)/.3, 0, 1); g = f * 2 ** ((c + 9*lento*np.sin(2*np.pi*5.4*t + rng.uniform(0, 1)))/1200)
        y = corda(g, .7, .85, .15, 34); y = y + .05*rumore(len(f))*np.exp(-t*160); y = np.tanh(5.5*y) + .25*np.tanh(14*y)
        L.append(filtra(y, (50, -40), (95, -4), (180, 1), (420, -3), (900, 0), (2400, 5), (3800, 2), (5200, -10), (8000, -38), (15000, -60)))
    return np.stack(L, 1) * np.minimum(1, tempo(len(f))/.003)[:, None]
def ottoni(f):
    n = len(f); t = tempo(n); L = np.zeros((n, 2)); env = np.minimum(1, t/.05) * (.72 + .28*np.exp(-t*5))
    for v, c in enumerate((-9, -3, 4, 10)):
        ph = 2*np.pi*np.cumsum(f * 2 ** ((c - 55*np.exp(-t*38) + 4*np.sin(2*np.pi*(4.6+.3*v)*t+v)*np.clip(t*2-.4, 0, 1))/1200))/SR; y = np.zeros(n)
        for k in range(1, 26):
            if k*f.max() > 15000: break
            y += np.sin(k*ph + v*k*.7) / k**.55 * np.exp(-k / (2.2 + 8.5*env))
        p = .5 + .42*(v-1.5)/1.5; L[:, 0] += y*np.cos(p*np.pi/2); L[:, 1] += y*np.sin(p*np.pi/2)
    L += .02 * (rumore(n)*env)[:, None]; return filtra(L * np.minimum(1, t/.018)[:, None], (60, -20), (160, 0), (520, 2), (1300, 2), (3000, 0), (7000, -9), (14000, -26))
def sax(f):
    n = len(f); t = tempo(n); att = 1-np.exp(-t*42); ph = 2*np.pi*np.cumsum(f * 2 ** ((-70*np.exp(-t*34) + 13*np.clip(t*4-.7, 0, 1)*np.sin(2*np.pi*5.1*t))/1200))/SR; y = np.zeros(n); f0 = f.mean()
    for k in range(1, 30):
        h = k*f0
        if h > 12000: break
        a = (1/k**.75) * (1 + 1.6*np.exp(-((h-560)/260)**2) + 1.3*np.exp(-((h-1250)/420)**2) + .7*np.exp(-((h-2700)/700)**2)); y += a*np.sin(k*ph + k*k*.31) * np.exp(-k/(3+13*att))
    y = np.tanh(.55*y) + .045*filtra(rumore(n)*(att+1.2*np.exp(-t*50)), (300, -30), (1200, -4), (3200, 0), (7000, -5), (13000, -24)); return filtra(y*att, (90, -24), (190, 0), (1000, 1), (5000, -4), (11000, -20))
def piano(f):
    n = len(f); t = tempo(n); L = np.zeros((n, 2)); y = 0
    for c, p in ((-1.4, .32), (1.2, .68)):
        y = corda(f * 2**(c/1200), .95, 1.25, .12, 22, 3.5e-4); L[:, 0] += y*np.cos(p*np.pi/2); L[:, 1] += y*np.sin(p*np.pi/2)
    L += (filtra(rumore(n)*np.exp(-t*130), (120, -14), (400, 0), (2200, -3), (6000, -22))*.10)[:, None]; return filtra(L, (50, -12), (180, 0), (1800, 1), (6000, -5), (14000, -22))
def pizzico(f):                                       # il "DigiPop": tasto elettronico rotondo
    n = len(f); t = tempo(n); L = np.zeros((n, 2))
    for c, i in ((-6, 0), (6, 1)):
        ph = 2*np.pi*np.cumsum(f*2**(c/1200))/SR; L[:, i] = np.sin(ph + 2.6*np.exp(-t*9)*np.sin(ph) + .5*np.exp(-t*30)*np.sin(7*ph))*np.exp(-t*3.4) + .3*np.sin(2*ph)*np.exp(-t*7)
    return L * np.minimum(1, t/.002)[:, None]
def tappeto(f):
    n = len(f); t = tempo(n); L = np.zeros((n, 2)); att = np.minimum(1, t/.12)
    for v, c in enumerate((-12, -4, 5, 13)):
        ph = 2*np.pi*np.cumsum(f*2**((c+5*np.sin(2*np.pi*.5*t+v))/1200))/SR; y = sum(np.sin(k*ph+v*k) / k * np.exp(-k*f.mean()/1500) for k in range(1, 20) if k*f.max() < 12000); L[:, v % 2] += y; L[:, 1-v % 2] += .35*y
    return L*att[:, None]
def cassa(n, a=48): n = int(.42*SR); t = tempo(n); return np.tanh(1.7*np.sin(2*np.pi*(a*t + 1.9*(1-np.exp(-t*42))))*np.exp(-t*9.5)) + .35*filtra(rumore(n)*np.exp(-t*330), (400, -20), (2500, 0), (6000, -8), (14000, -30))
def rullante(n, a=188):
    n = int(.4*SR); t = tempo(n); r = filtra(rumore(n), (300, -26), (1100, -4), (3200, 0), (7500, 0), (14000, -12)); return .55*np.sin(2*np.pi*(a*t+.9*(1-np.exp(-t*70))))*np.exp(-t*24) + .3*np.sin(2*np.pi*a*1.72*t)*np.exp(-t*34) + r*(.55*np.exp(-t*17)+.7*np.exp(-t*120))
def piatto(n, apre=.05):
    n = int(min(1.1, apre*8)*SR); t = tempo(n); y = sum(np.sign(np.sin(2*np.pi*f*t+rng.uniform(0, 6))) for f in (2051, 3042, 3691, 4530, 5410, 6783)); return filtra(.22*y + rumore(n), (3000, -40), (6200, -8), (8800, 0), (13000, 0), (18000, -8))*np.exp(-t/apre)
def bacchetta(n): n = int(.16*SR); t = tempo(n); return np.sin(2*np.pi*1720*t)*np.exp(-t*85) + .7*np.sin(2*np.pi*480*t)*np.exp(-t*60) + .35*filtra(rumore(n)*np.exp(-t*220), (900, -20), (3000, 0), (9000, -12))
def spazzola(n): n = int(.3*SR); t = tempo(n); return filtra(rumore(n), (500, -26), (2200, -3), (5200, 0), (9000, -5), (15000, -20))*(np.exp(-t*16)*np.minimum(1, t/.012)+.4*np.exp(-t*110))
def tamburo(f): n = int(.5*SR); t = tempo(n); g = f[0]; return np.sin(2*np.pi*(g*t+g*.012*(1-np.exp(-t*30))))*np.exp(-t*8.5) + .35*np.sin(2*np.pi*g*1.59*t)*np.exp(-t*15) + .18*filtra(rumore(n)*np.exp(-t*110), (300, -15), (1500, 0), (6000, -18))
def bongo(f): n = int(.3*SR); t = tempo(n); g = f[0]; return np.sin(2*np.pi*(g*t+g*.004*(1-np.exp(-t*60))))*np.exp(-t*19) + .4*np.sin(2*np.pi*g*2.3*t)*np.exp(-t*38) + .3*filtra(rumore(n)*np.exp(-t*240), (600, -12), (2400, 0), (8000, -18))
def agogo(f): n = int(.55*SR); t = tempo(n); g = f[0]; return (np.sin(2*np.pi*g*t)*np.exp(-t*9) + .55*np.sin(2*np.pi*g*1.503*t)*np.exp(-t*11) + .3*np.sin(2*np.pi*g*2.71*t)*np.exp(-t*20) + .16*np.sin(2*np.pi*g*4.1*t)*np.exp(-t*32))*np.minimum(1, t/.0008)
VOCE = dict(slap=lambda f: basso(f, 1), basso=lambda f: basso(f, 0), contrabbasso=contrabbasso, chitarra=chitarra, ottoni=ottoni, sax=sax, piano=piano, pizzico=pizzico, tappeto=tappeto, cassa=lambda f: cassa(0), rullante=lambda f: rullante(0),
            piatto=lambda f: piatto(0), aperto=lambda f: piatto(0, .12), bacchetta=lambda f: bacchetta(0), spazzola=lambda f: spazzola(0), tamburo=tamburo, bongo=bongo, agogo=agogo)
COLPI = {'cassa', 'rullante', 'piatto', 'aperto', 'bacchetta', 'spazzola', 'tamburo', 'bongo', 'agogo'}

# strumento: voce nuova, nota vera del campione a Do2, forza della voce nuova, forza del campione, posizione (0 sinistra - 1 destra), riverbero
B = {
 'music': {1: ('chitarra', 48, .85, .45, .5, .26), 3: (None, 0, 0, 1., .5, .10), 4: ('piatto', 0, .35, .6, .62, .10), 5: (None, 0, 0, 1., .5, .5), 6: ('pizzico', 60, .8, .4, .42, .32), 7: ('basso', 36, .95, .4, .5, .03), 8: ('cassa', 0, .95, .35, .5, .03),
           9: ('rullante', 0, .85, .4, .52, .16), 10: ('piatto', 0, .5, .3, .66, .08), 11: ('slap', 24, .95, .4, .47, .05), 12: ('tamburo', 57, .7, .5, .35, .2), 13: ('agogo', 79, .55, .55, .28, .24)},
 'mistere': {1: ('chitarra', 48, .85, .45, .5, .34), 2: ('ottoni', 60, .9, .4, .5, .42), 3: ('bongo', 67, .7, .5, .3, .25), 4: ('piatto', 0, .35, .6, .62, .15), 6: ('aperto', 0, .35, .6, .7, .3), 7: ('tappeto', 48, .8, .4, .5, .5), 8: ('cassa', 0, .95, .35, .5, .05),
             9: ('rullante', 0, .85, .4, .52, .22), 10: ('piatto', 0, .5, .3, .66, .1), 11: ('slap', 24, .95, .4, .47, .05), 13: ('tamburo', 57, .7, .5, .35, .25)},
 'action': {1: ('cassa', 0, .95, .35, .5, .03), 4: ('rullante', 0, .85, .4, .52, .16), 6: ('tamburo', 50, .75, .4, .36, .2), 7: ('ottoni', 60, .9, .4, .5, .35), 8: ('chitarra', 48, .8, .45, .5, .24), 9: ('piatto', 0, .5, .3, .66, .08), 10: ('slap', 24, .95, .4, .47, .05),
            12: ('basso', 24, .95, .4, .53, .03), 14: ('aperto', 0, .45, .3, .33, .1)},
 'jazzsushi': {1: ('cassa', 0, .5, .5, .5, .08), 2: ('spazzola', 0, .75, .4, .56, .2), 4: ('piatto', 0, .4, .35, .68, .14), 5: ('contrabbasso', 33, .95, .45, .47, .06), 6: ('piano', 57, .85, .45, .36, .22), 7: ('sax', 57, .6, .75, .58, .34)},
 'karasing': {1: ('cassa', 0, .95, .35, .5, .04), 2: ('rullante', 0, .85, .4, .52, .18), 3: ('piatto', 0, .5, .3, .66, .08), 4: ('basso', 33, .95, .4, .5, .04), 9: (None, 0, 0, 1.1, .5, .42), 10: (None, 0, 0, 1.1, .5, .42), 11: (None, 0, 0, 1.1, .5, .42), 12: (None, 0, 0, 1.1, .5, .42), 13: (None, 0, 0, 1.1, .5, .42)},
 'donnasing': {k: (None, 0, 0, 1., .5, .5) for k in range(9, 14)},
}
def sala(sec, scuro):
    n = int(sec*2.2*SR); t = tempo(n); L = []
    for c in range(2):
        r = rumore(n); y = filtra(r, (120, -14), (300, 0), (2500, 0), (7000, -14))*np.exp(-t*6.9/sec) + filtra(r, (120, -20), (2500, -6), (8000, 0), (14000, -12))*np.exp(-t*6.9/(sec*scuro))
        y *= np.minimum(1, t/.012); y = np.concatenate([np.zeros(int(.014*SR)), y])[:n]
        for _ in range(7): y[int(rng.uniform(.008, .06)*SR)] += rng.choice((-1, 1))*rng.uniform(6, 14)
        L.append(y)
    x = np.stack(L, 1); return x/np.sqrt((x**2).sum(0).mean())
def convolvi(x, h):
    n = len(h); N = 1 << int(np.ceil(np.log2(n*4))); passo = N-n; H = np.fft.rfft(h, N, axis=0).astype(np.complex64); y = np.zeros((len(x)+n, 2), np.float32)
    for i in range(0, len(x), passo):
        s = np.fft.irfft(np.fft.rfft(x[i:i+passo], N, axis=0)*H, N, axis=0)[:len(y)-i]; y[i:i+len(s)] += s
    return y[:len(x)]
def comprimi(x, soglia=.16, r=2.2):
    b = 441; k = len(x)//b; e = np.sqrt((x[:k*b].reshape(k, -1)**2).mean(1)+1e-9); v = 0.; g = np.empty(k)
    for i, a in enumerate(e): v = max(a, v*.90) if a > v else v*.965 + a*.035; g[i] = min(1, (v/soglia)**(1/r-1))
    return x * np.interp(np.arange(len(x)), np.arange(k)*b+b/2, g)[:, None]
def forza(x): return float(np.sqrt((x[:int(.16*SR)]**2).mean())) + 1e-6
def scrivi(x, dest, lufs):
    """porta il suono al volume chiesto (misura EBU R128) e lo salva"""
    tmp = dest+'.wav'; x = x/abs(x).max()*.7
    def wav(y):
        with wave.open(tmp, 'wb') as w: w.setnchannels(y.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1)*32767).astype('<i2').tobytes())
    wav(x); r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; m = float(r.rsplit('I:', 1)[1].split('LUFS')[0])
    y = x*10**((lufs-m)/20); alto = abs(y) > .75; y[alto] = np.sign(y[alto])*(.75+.2*np.tanh((abs(y[alto])-.75)/.2)); wav(y)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libvorbis', '-q:a', '5', dest], check=True); os.remove(tmp); return m, float(abs(y).max())

def brano(nome, p, dest):
    global rng; rng = np.random.default_rng(zlib.crc32(nome.encode()))
    m = leggi(p); note, T = suona(m); G = T*TICK; n = G + int(CODA*SR); dry = np.zeros((n, 2), np.float32); wet = np.zeros((n, 2), np.float32); C = {}; tab = B[nome]; usati = {}
    for q in note:
        if q['s'] not in tab: continue
        voce, radice, gv, gc, pan, riv = tab[q['s']]; S = m['S'][q['s']-1]; var = int(rng.integers(3)) if voce in COLPI else 0; k = (q['s'], tuple(q['per']), tuple(q['vol']), var)
        if k not in C:
            c = campione(S, q['per'], q['vol']); x = np.zeros((len(c)+int(.7*SR), 2)); fc = forza(c); x[:len(c)] += (c*gc)[:, None]
            if voce:
                fr = 440*2**((radice-69)/12)*428/np.array(q['per'], float); salto = abs(np.diff(np.log2(fr))).max() if len(fr) > 1 else 0; f = liscia(np.repeat(fr, TICK), 130 if salto > .09 else TICK)
                if voce not in COLPI: f = np.concatenate([f, np.full(int(.12*SR), f[-1])])                          # lascia respirare la fine della nota
                y = VOCE[voce](f); y = y if y.ndim > 1 else np.repeat(y[:, None], 2, 1)
                if voce not in COLPI:
                    v = liscia(np.repeat(np.array(q['vol'], float)/64, TICK), 400); v = np.concatenate([v, v[-1]*np.linspace(1, 0, len(f)-len(v))**2]); y = y*v[:, None]
                y = y[:len(x)]; y[-200:] *= np.linspace(1, 0, 200)[:, None]; x[:len(y)] += y*(fc*gv/forza(y))
            C[k] = (x*(np.cos(pan*np.pi/2)*2**.5, np.sin(pan*np.pi/2)*2**.5)).astype(np.float32)
        x = C[k]; i = q['t']*TICK + (0 if voce in COLPI or not voce else int(rng.uniform(0, .006)*SR)); g = 10**(rng.uniform(-1.1, .5)/20) if voce else 1; x = x[:n-i]*g; dry[i:i+len(x)] += x; wet[i:i+len(x)] += x*riv; usati[q['s']] = usati.get(q['s'], 0)+1
    del C; dry += convolvi(wet, sala(1.5 if nome in ('music', 'action') else 1.9, .45)*.9); y = comprimi(filtra(dry, (18, -40), (34, 0), (240, 0), (420, -1), (2500, 0), (9000, 1.5), (16000, 0)))
    y[G:] *= np.linspace(1, 0, n-G)[:, None]**2; L, pk = scrivi(y, os.path.join(dest, 'musica_%s.ogg' % nome), -17); print(nome, 'giro %.2f s' % (G/SR), 'note', sum(usati.values()), 'di', len(note), 'misura %.1f LUFS, picco %.2f' % (L, pk), flush=True); return G/SR

if __name__ == '__main__':
    src, dest = sys.argv[1:3]; os.makedirs(dest, exist_ok=True)
    for b in sys.argv[3:] or B:
        p = [q for q in glob.glob(src+'/DISK*/mod.*') if os.path.basename(q)[4:].replace('.snd', '') == b][:1] or glob.glob(src+'/**/*'+b+'*', recursive=True)[:1]; g = brano(b, p[0], dest); json.dump(g, open(os.path.join(dest, b+'.giro'), 'w'))
