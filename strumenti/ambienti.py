"""Ambienti delle stanze ed effetti sonori nuovi.   python -I strumenti/ambienti.py <uscita> [originali] [nomi ...]
Gli ambienti durano GIRO secondi piu' X di sfumatura: il gioco sovrappone la fine di un giro all'inizio del successivo."""
import sys, os, wave, subprocess, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, musica as M
from musica import SR, filtra, tempo, sala, convolvi, liscia
GIRO = 32; X = 4; N = (GIRO+X)*SR
g = np.random.default_rng(7)
def semi(n): 
    global g; g = np.random.default_rng(zlib.crc32(n.encode())); M.rng = g
def rum(n): return g.standard_normal(n)
def st(x, pan=.5): return np.stack([x*np.cos(pan*np.pi/2), x*np.sin(pan*np.pi/2)], 1)*2**.5
def onda(n, ogni, lo=0., hi=1.):
    """curva casuale morbida, un punto ogni 'ogni' secondi"""
    k = int(n/SR/ogni)+4; p = g.uniform(lo, hi, k); x = np.linspace(0, k-3, n); i = x.astype(int); u = x-i; u = u*u*(3-2*u); return p[i]*(1-u)+p[i+1]*u
def banda(n, lo, hi, dolce=1.5):
    return filtra(rum(n), (max(1, lo/2**(dolce*2)), -48), (lo/2**.4, -6), (lo, 0), (hi, 0), (hi*2**.4, -6), (min(21000, hi*2**(dolce*2)), -48))
def eco(x, sec, scuro=.4, q=.5): return x*(1-q*.4) + convolvi(x, sala(sec, scuro))*q*.35
def metti(y, x, t, v=1., pan=None):
    if x.ndim == 1: x = st(x, .5 if pan is None else pan)
    i = int(t*SR); k = min(len(x), len(y)-i)
    if k > 0 and i >= 0: y[i:i+k] += x[:k]*v
def larga(f): return np.stack([f(), f()], 1)
def senoide(f): return np.sin(2*np.pi*np.cumsum(f)/SR)

# ---------- mattoni
def vento(n, forza=1., fischio=.25):
    y = np.zeros((n, 2)); m = onda(n, 2.6)
    for lo, hi, v, og in ((60, 200, 1., 3.5), (180, 480, .8, 2.3), (450, 1100, .42, 1.6), (1000, 2600, .16, 1.2)): y += larga(lambda: banda(n, lo, hi))*(onda(n, og, .15, 1.)*(.4+.6*m*forza))[:, None]*v
    f = 420+260*onda(n, 2.1)+60*onda(n, .5); w = senoide(f)*liscia(np.abs(rum(n)), 900)*onda(n, 2.4, -.3, 1.).clip(0)**2; y += st(w, .4)*fischio; return y
def citta(n, passaggi=6):
    y = larga(lambda: banda(n, 45, 260))*onda(n, 4, .6, 1)[:, None] + larga(lambda: banda(n, 260, 1200))*.10
    for _ in range(passaggi):
        d = g.uniform(3.5, 6.5); k = int(d*SR); t = np.linspace(-1, 1, k); e = np.exp(-(t*2.3)**2); x = banda(k, 90, 700)*.9 + banda(k, 700, 3200)*.28 + .5*senoide(g.uniform(62, 95)*(1.06-.1*(1/(1+np.exp(-t*7)))))
        v = 1 if g.random() < .5 else -1; p = np.clip(.5+.42*v*np.tanh(t*2), 0, 1); metti(y, np.stack([x*e*np.cos(p*np.pi/2), x*e*np.sin(p*np.pi/2)], 1), g.uniform(-.0, (n/SR)-d), g.uniform(.5, 1.1))
    return y
def uccello(tipo):
    out = []
    for _ in range(int(g.integers(2, 6))):
        d = g.uniform(.05, .16); k = int(d*SR); u = np.linspace(0, 1, k); f0 = (3300, 4300, 2500, 5200)[tipo]*g.uniform(.92, 1.1); f = f0*(1+(.22*np.sin(u*np.pi*2) if tipo in (0, 3) else .3*(u-.5)*(-1 if tipo == 1 else 1)))*(1+.02*np.sin(2*np.pi*42*u*d))
        x = (senoide(f)+.18*senoide(2*f))*np.sin(np.pi*u)**1.4; out += [x, np.zeros(int(g.uniform(.04, .13)*SR))]
    return np.concatenate(out)
def uccelli(n, quanti):
    y = np.zeros((n, 2))
    for _ in range(quanti): metti(y, uccello(int(g.integers(4))), g.uniform(0, n/SR-1), g.uniform(.15, 1)**1.5, g.uniform(.05, .95))
    return eco(y, 1.4, .3, .6)
def grilli(n, voci=5):
    y = np.zeros((n, 2)); t = tempo(n)
    for _ in range(voci):
        f = g.uniform(4100, 5000); r = g.uniform(1.4, 2.6); ph = g.uniform(0, 1); gr = ((t*r+ph) % 1); on = (gr < .42)*np.sin(np.pi*np.clip(gr/.42, 0, 1))**.6; tr = .5+.5*np.sign(np.sin(2*np.pi*g.uniform(28, 36)*t)); y += st(np.sin(2*np.pi*f*t)*liscia(on*tr, 60)*onda(n, 5, .2, 1), g.uniform(.05, .95))
    return y
def goccia(alto=1.):
    k = int(.16*SR); t = tempo(k); f = g.uniform(650, 1500)*alto; return senoide(f*(1+1.6*t/.16))*np.exp(-t*38)*np.minimum(1, t/.001) + .25*senoide(2.3*f*np.ones(k))*np.exp(-t*90)
def gocce(n, quante, sec=2.2):
    y = np.zeros((n, 2))
    for _ in range(quante): metti(y, goccia(), g.uniform(0, n/SR-.5), g.uniform(.2, 1), g.uniform(.1, .9))
    return eco(y, sec, .5, .9)
def acqua(n, grosso=1.):
    y = larga(lambda: banda(n, 300, 1400))*onda(n, .5, .6, 1)[:, None]*.6 + larga(lambda: banda(n, 1400, 6500))*onda(n, .35, .5, 1)[:, None]*.35 + larga(lambda: banda(n, 70, 260))*grosso*.7
    for _ in range(int(26*n/SR)):
        k = int(g.uniform(.02, .07)*SR); t = tempo(k); metti(y, senoide(g.uniform(350, 1300)*(1+t*g.uniform(4, 11)))*np.sin(np.pi*np.arange(k)/k), g.uniform(0, n/SR-.1), g.uniform(.1, .7), g.uniform(.05, .95))
    return y
def fuoco(n, scoppi=9):
    y = larga(lambda: banda(n, 70, 420))*onda(n, .4, .4, 1)[:, None]*.35
    for _ in range(int(scoppi*n/SR)): k = int(g.uniform(.003, .03)*SR); metti(y, banda(k+64, 900, 7000)[:k]*np.exp(-np.arange(k)/k*5), g.uniform(0, n/SR-.1), g.uniform(.1, 1)**2.2*2.4, g.uniform(.25, .75))
    return y
def ronzio(n, f=50, arm=(1, .5, .7, .2, .35, .1, .2)): t = tempo(n); return st(sum(a*np.sin(2*np.pi*f*(k+1)*t+k*1.7) for k, a in enumerate(arm))*onda(n, 3, .85, 1), .5)
SILL = {}
def folla(n, voci=12, lontana=0.):
    """brusio di voci: sillabe con altezza e vocali casuali, nessuna parola"""
    V = ((730, 1090, 2440), (530, 1840, 2480), (270, 2290, 3010), (570, 840, 2410), (300, 870, 2240), (660, 1720, 2410))
    if not SILL:
        for i in range(260):
            k = int(g.uniform(.09, .24)*SR); t = tempo(k); f0 = (g.uniform(95, 150) if i % 2 else g.uniform(170, 255)); f = f0*(1+g.uniform(-.12, .1)*t/t[-1]+.01*np.sin(2*np.pi*5*t)); ph = 2*np.pi*np.cumsum(f)/SR; a, b = V[int(g.integers(6))], V[int(g.integers(6))]; u = t/t[-1]; x = np.zeros(k)
            for h in range(1, int(3800/f0)): q = h*f0; x += np.sin(h*ph+h*h)*h**-.5*sum(w*((1-u)*np.exp(-((q-a[j])/(90+50*j))**2)+u*np.exp(-((q-b[j])/(90+50*j))**2)) for j, w in enumerate((1, .55, .25)))
            c = int(.03*SR); cons = np.zeros(k); cons[:c] = banda(c+64, 1800, 6000)[:c]*np.sin(np.pi*np.arange(c)/c)*g.uniform(0, .5); SILL[i] = x*np.sin(np.pi*u)**.7+cons*.4
    y = np.zeros((n, 2))
    for v in range(voci):
        t = g.uniform(0, 2); p = g.uniform(.08, .92); forte = g.uniform(.3, 1); par = v % 2
        while t < n/SR-.3:
            for _ in range(int(g.integers(3, 14))): s = SILL[int(g.integers(130))*2+par]; metti(y, s, t, forte*g.uniform(.5, 1), p); t += len(s)/SR*g.uniform(.8, 1.15)
            t += g.uniform(.3, 2.6)
    if lontana: y = filtra(y, (60, -10), (300, 0), (1200, -3), (2600, -12-lontana*12), (8000, -50))
    return y
def campana(f, dec, n=None, arm=((1, 1), (2.0, .6), (2.76, .45), (4.1, .22), (5.4, .3), (6.8, .12))):
    k = int((n or 5/dec)*SR); t = tempo(k); return sum(a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*dec*(.6+.4*r)) for r, a in arm)*np.minimum(1, t/.0015)
def sparsi(n, crea, quanti, vol=(.2, 1)):
    y = np.zeros((n, 2))
    for _ in range(quanti): metti(y, crea(), g.uniform(0, n/SR-1), g.uniform(*vol), g.uniform(.1, .9))
    return y
def stoviglia(): return campana(g.uniform(1900, 4200), g.uniform(16, 34), .3, ((1, 1), (1.47, .7), (2.09, .5), (2.86, .3)))
def passo_lontano():
    k = int(.12*SR); t = tempo(k); return np.sin(2*np.pi*g.uniform(900, 1300)*t)*np.exp(-t*110)+banda(k, 500, 3000)*np.exp(-t*100)*.6
def norma(x, v=1.): return x/(np.sqrt((x**2).mean())+1e-9)*v

# ---------- ambienti: nome -> (suono, volume in LUFS)
def am_piazza(): return norma(citta(N, 5))*.7+norma(folla(N, 9, .6))*.45+uccelli(N, 9)*.35
def am_strada(): return norma(citta(N, 9))+norma(folla(N, 14, .3))*.55+eco(sparsi(N, passo_lontano, 60, (.1, .6)), .8)*.5
def am_vicolo(): return norma(citta(N, 3))*.55+ronzio(N, 100)*.08+norma(banda(N, 250, 1500))[:, None]*.07+gocce(N, 11, 1.2)*.55+norma(folla(N, 5, 1))*.12
def am_quartiere(): return norma(vento(N, .5, .05))*.5+norma(citta(N, 2))*.3+uccelli(N, 16)*.6
def am_autostrada(): return norma(citta(N, 16))+norma(vento(N, .6, .1))*.35
def am_parco(): return norma(vento(N, .5, 0))*.35+norma(larga(lambda: banda(N, 2200, 7000))*onda(N, 1.6, .1, 1)[:, None]**2)*.12+uccelli(N, 34)*1.1+norma(grilli(N, 5))*.10
def am_montagna(): return norma(vento(N, 1.2, .5))*.8+uccelli(N, 5)*.25
def am_monastero():
    y = norma(vento(N, .7, .15))*.45+uccelli(N, 14)*.5
    for _ in range(14): metti(y, campana(g.choice((1047, 1175, 1397, 1568, 1760)), 1.5, 2.6), g.uniform(0, GIRO), g.uniform(.04, .16), g.uniform(.2, .9))
    return y
def am_pietra(): return norma(vento(N, .4, .2))*.35+gocce(N, 9, 3.)*.8+norma(banda(N, 50, 130))[:, None]*.25
def am_candele():
    t = tempo(N); b = sum(a*np.sin(2*np.pi*f*t+f) for f, a in ((65.4, 1), (98, .6), (130.8, .5), (196.2, .25), (261.4, .12)))*onda(N, 5, .5, 1); return fuoco(N, 5)*.6+st(b)*.35+norma(banda(N, 60, 200))[:, None]*.2
def am_interno(): return norma(citta(N, 3))*.16+norma(banda(N, 60, 240))[:, None]*.35+ronzio(N, 50)*.05
def am_orologio():
    y = am_interno()*.8
    for s in range(GIRO+X): k = int(.05*SR); t = tempo(k); metti(y, (np.sin(2*np.pi*(2300 if s % 2 else 1900)*t)*np.exp(-t*190)+banda(k, 1500, 6000)*np.exp(-t*260)*.5), s+.2, .5, .7)
    return eco(y, .7, .4, .4)
def am_museo(): return norma(larga(lambda: banda(N, 55, 320)))*.55+eco(sparsi(N, passo_lontano, 16, (.2, .7))+norma(folla(N, 3, 1))*.05, 3.4, .4, 1.)*.8+ronzio(N, 100)*.03
def am_caveau(): return norma(larga(lambda: banda(N, 40, 180)))*.7+ronzio(N, 50)*.35+norma(larga(lambda: banda(N, 300, 900)))*.06
def am_metro():
    y = norma(larga(lambda: banda(N, 35, 180))*onda(N, 4, .3, 1)[:, None])*.6+eco(norma(folla(N, 10, .7))*.35+sparsi(N, passo_lontano, 45, (.1, .7))*.6+gocce(N, 4)*.3, 2.8, .4, .9)
    for i, f in enumerate((784, 988, 1175)): metti(y, eco(st(campana(f, 2.2, 2.2)), 2.4, .4, .9), 9+i*.42, .16)
    return y
def am_laboratorio():
    y = ronzio(N, 100, (1, .3, .5, .1, .2))*.28+norma(larga(lambda: banda(N, 180, 900)))*.35; t = 1.
    while t < GIRO: k = int(.07*SR); metti(y, np.sin(2*np.pi*g.choice((880, 1320, 1760))*tempo(k))*np.sin(np.pi*np.arange(k)/k), t, .22, g.uniform(.1, .9)); t += g.choice((.12, .24, .9, 2.4, 3.1))
    for _ in range(90): k = int(g.uniform(.03, .08)*SR); u = tempo(k); metti(y, senoide(g.uniform(250, 700)*(1+u*9))*np.sin(np.pi*np.arange(k)/k), g.uniform(0, GIRO), g.uniform(.05, .35), .25)
    return y
def am_fogne(): return eco(norma(acqua(N, 1.2))*.6+gocce(N, 26, 2.6)*.9, 2.6, .45, .8)+norma(banda(N, 40, 140))[:, None]*.4
def am_terme(): return eco(norma(acqua(N, .5))*.4+gocce(N, 16, 2.)*.7, 2., .5, .8)+norma(larga(lambda: banda(N, 1500, 6000)))*.05
def am_arena(): return eco(norma(folla(N, 30, .25))*.9, 2.4, .4, .7)+norma(larga(lambda: banda(N, 200, 1100))*onda(N, 2.5, .4, 1)[:, None])*.35
def am_mercato(): return norma(folla(N, 16, .15))*.7+ronzio(N, 100)*.10+norma(larga(lambda: banda(N, 90, 500)))*.35+sparsi(N, stoviglia, 14, (.03, .16))
def am_ristorante(): return norma(folla(N, 12, .2))*.7+eco(sparsi(N, stoviglia, 70, (.04, .3)), .8)*.9+fuoco(N, 14)*.10
def am_salone():
    k = norma(larga(lambda: banda(N, 300, 2600))+st(senoide(410+12*onda(N, 1.))*.25)); return k*(.12+.5*onda(N, 5, -.4, 1).clip(0))[:, None]+norma(folla(N, 5, .2))*.4+ronzio(N, 100)*.04
def am_folla(): return am_mercato()
def am_grotta():
    t = tempo(N); return norma(vento(N, .8, .5))*.5+gocce(N, 14, 4.)*.9+st(sum(np.sin(2*np.pi*f*t+f)*a for f, a in ((41, 1), (61.7, .7), (82.4, .4)))*onda(N, 6, .3, 1))*.35
def am_fornace(): return fuoco(N, 26)*.9+norma(larga(lambda: banda(N, 45, 260))*onda(N, .6, .5, 1)[:, None])*.8+norma(vento(N, .5, .1))*.2
def am_taxi(): return norma(larga(lambda: banda(N, 60, 320)))*.8+ronzio(N, 34, (1, .8, .5, .3, .2))*.5*onda(N, 3, .7, 1)[:, None]+norma(larga(lambda: banda(N, 700, 2600)))*.10
def am_furgone():                                       # dentro la camionetta della polizia (vignetta di Dino): diesel che accelera e cala, lamiere sulle buche, sirena sul tetto
    t = tempo(N); gi = 17+3.5*np.sin(2*np.pi*t/16)+1.2*np.sin(2*np.pi*t/6.4+1); fa = np.cumsum(gi)/SR       # giri al secondo; tutto torna uguale ogni 32 s
    scoppi = np.exp(-((fa*2) % 1)*5.5); mot = filtra(np.tanh(1.6*(scoppi-.35)+.5*np.sin(2*np.pi*fa)+.35*np.sin(4*np.pi*fa+.6)), (35, -30), (60, -5), (120, 0), (450, 2), (900, -4), (2200, -18), (5000, -50))
    y = st(norma(mot))*.95 + norma(larga(lambda: banda(N, 90, 420)))*.35 + st(norma(banda(N, 500, 2600))*scoppi)*.22
    for b in np.arange(1.2, 34, 2.9)+g.uniform(-.7, .7, 12):
        for d, v in ((0, 1.), (g.uniform(.13, .2), .6)):                                                  # ruote davanti, poi dietro
            k = int(.5*SR); u = tempo(k); c = np.sin(2*np.pi*58*u*(1-.3*u))*np.exp(-u*13)*1.7 + sum(np.sin(2*np.pi*f*u+g.uniform(0, 6))*np.exp(-u*z)*a for f, z, a in ((310, 20, .22), (742, 26, .15), (1290, 34, .09), (2140, 45, .05))); metti(y, c, b+d, v*g.uniform(.5, 1), g.uniform(.3, .7))
    s = filtra(np.tanh(2*senoide(620+330*(.5-.5*np.cos(2*np.pi*t/2)))), (250, -24), (600, 0), (1500, 0), (2600, -14), (6000, -40)); s = eco(st(norma(s)), 1.2, .5, .5)
    k = X*SR; u = np.linspace(1e-4, 1, k); s[:k] *= (u/np.sin(u*np.pi/2))[:, None]; s[-k:] *= (u/np.sin(u*np.pi/2))[::-1, None]       # la sirena e' la stessa nei due giri: qui serve una sfumatura diritta
    return y + s*.30
AMB = dict(furgone=-23, piazza=-29, strada=-27, vicolo=-32, quartiere=-32, autostrada=-27, parco=-29, montagna=-28, monastero=-29, pietra=-32, candele=-31, interno=-37, orologio=-35, museo=-33, caveau=-32, metro=-28, laboratorio=-30, fogne=-28, terme=-29, arena=-27, mercato=-28, ristorante=-28, salone=-29, grotta=-28, fornace=-27, taxi=-27)

# ---------- effetti nuovi
def T(sec): n = int(sec*SR); return n, tempo(n)
def colpo(f, dec, n, t, lo=200, hi=2500, kr=.6): return np.sin(2*np.pi*(f*t+f*.012*(1-np.exp(-t*50))))*np.exp(-t*dec)+banda(n, lo, hi)*np.exp(-t*dec*3)*kr
def ef_porta(): n, t = T(.6); y = colpo(118, 20, n, t, 150, 1800); k = int(.05*SR); y[k:] += .5*(banda(n, 1500, 6000)*np.exp(-t*130)+np.sin(2*np.pi*2350*t)*np.exp(-t*90)*.4)[:-k]; return eco(st(y), .5, .4, .35)
def ef_portone(): n, t = T(1.6); y = colpo(58, 7, n, t, 80, 900, .7)+.25*sum(np.sin(2*np.pi*f*t)*np.exp(-t*6) for f in (211, 347, 523)); return eco(st(y), 1.8, .4, .7)
def ef_persiana():
    n, t = T(.75); y = np.zeros(n)
    for i in range(17): k = int((.02+.5*(i/17)**.85)*SR); q = min(n-k, 2600); u = tempo(q); y[k:k+q] += (banda(q, 900, 5500)*np.exp(-u*120)+.5*np.sin(2*np.pi*g.uniform(600, 900)*u)*np.exp(-u*90))*(.4+.6*i/17)
    k = int(.53*SR); y[k:] += 1.5*colpo(140, 22, n-k, tempo(n-k), 200, 3000); return eco(st(y), .6, .4, .35)
def ef_metro():
    n, t = T(4.6); e = np.exp(-((t-1.5)/1.15)**2); p = np.clip(t/3.2, 0, 1); y = banda(n, 45, 330)*1.2+banda(n, 330, 2400)*.4+.18*senoide(1900+60*np.sin(9*t))*onda(n, .3)
    for i in range(18): k = int((.25+i*.19)*SR); u = tempo(6000); y[k:k+6000] += 1.7*(banda(6000, 120, 1400)*np.exp(-u*60))*(1 if i % 2 else .7)
    y *= e; return eco(np.stack([y*np.cos(p*np.pi/2), y*np.sin(p*np.pi/2)], 1), 2.4, .4, .7)
def ef_portametro():
    n, t = T(1.7); y = banda(n, 1800, 9000)*(np.exp(-t*4)*np.minimum(1, t/.03))*.8+banda(n, 120, 700)*np.sin(np.pi*np.clip(t/1.05, 0, 1))*.35; k = int(1.05*SR); y[k:] += 1.3*colpo(105, 20, n-k, tempo(n-k), 200, 2000); return eco(st(y), 1.6, .4, .5)
def ef_macchina():
    n, t = T(2.6); u = t/2.6; f = 38+62*np.sin(np.pi*np.clip(u*1.15, 0, 1))**.8; ph = 2*np.pi*np.cumsum(f)/SR; y = np.tanh(1.6*sum(np.sin(k*ph+k*k)/k**.8 for k in range(1, 15)))*.6+banda(n, 200, 2600)*.35*u; e = np.minimum(1, t/.12)*np.clip((1-u)*2.2, 0, 1); p = .3+.55*u; return np.stack([y*e*np.cos(p*np.pi/2), y*e*np.sin(p*np.pi/2)], 1)
def ef_frenata(): n, t = T(1.); f = 1420-260*t+30*onda(n, .03, -1, 1); y = np.tanh(2*(senoide(f)+.7*senoide(f*1.31+15)+.4*senoide(f*2.02)))*.6+banda(n, 700, 5000)*.35; return eco(st(y*np.minimum(1, t/.05)*np.clip((1-t)*4, 0, 1)), .9, .4, .3)
def ef_boom(): n, t = T(3.2); y = np.tanh(2.2*np.sin(2*np.pi*(34*t+3.2*(1-np.exp(-t*9))))*np.exp(-t*2.1))+banda(n, 40, 900)*np.exp(-t*3)*1.1+banda(n, 900, 7000)*np.exp(-t*16)*.7; y += sum(np.roll(banda(n, 300, 3500)*np.exp(-t*30), int(d*SR))*v*(t > d) for d, v in ((.5, .3), (.74, .22), (.95, .2), (1.3, .13))); return eco(st(y), 2.6, .3, .7)
def ef_glass():
    n, t = T(1.5); y = st(banda(n, 2500, 12000)*np.exp(-t*30))
    for _ in range(60): d = g.uniform(0, 1)**2.2*.75; metti(y, campana(g.uniform(2300, 8800), g.uniform(16, 50), .28, ((1, 1), (1.52, .6), (2.31, .35))), d, g.uniform(.15, .8)*(1-d*.6), g.uniform(.1, .9))
    return eco(y, .8, .6, .3)
def ef_gong(): n, t = T(5.5); y = sum(a*np.sin(2*np.pi*f*t*(1+.0012*np.exp(-t))+f)*np.exp(-t*d)*(1-np.exp(-t*r)) for f, a, d, r in ((98, 1, .55, 60), (147, .6, .6, 30), (196.6, .8, .7, 20), (263, .6, .9, 9), (311, .5, 1, 7), (394, .45, 1.2, 5), (523, .4, 1.4, 4), (688, .35, 1.7, 4), (911, .3, 2, 4), (1290, .2, 2.6, 5)))+banda(n, 1500, 6000)*np.exp(-t*3)*(1-np.exp(-t*9))*.12; return eco(st(y), 2.8, .4, .6)
def giro_s(f, sec=2., x=.25):                          # suono continuo: stessa sovrapposizione degli ambienti
    return f(int((sec+x)*SR))
def ef_allarme(): return giro_s(lambda n: eco(st(filtra(np.tanh(3*senoide(np.where((tempo(n)*2) % 1 < .5, 988., 740.)))*.8, (200, -20), (700, 0), (3000, 0), (6000, -18))), .9, .5, .35), 2.)
def ef_sirena(): n, t = T(3.4); y = np.tanh(2*senoide(620+330*(.5-.5*np.cos(2*np.pi*t/1.7)))); return eco(st(filtra(y, (200, -20), (600, 0), (2500, 0), (6000, -20))*np.sin(np.pi*np.clip(t/3.4, 0, 1))**.5), 1.6, .4, .5)
def ef_electric(): return giro_s(lambda n: st(np.tanh(4*senoide(np.full(n, 100.)))*onda(n, .02)**2*.6+banda(n, 1500, 9000)*(onda(n, .015)**6)*1.6), 2.)
def ef_copter(): return giro_s(lambda n: st(banda(n, 60, 900)*(.12+np.exp(-((tempo(n)*11) % 1)*5))+.5*senoide(np.full(n, 180.))*.35+banda(n, 1500, 5000)*.07), 24/11)
def ef_passi(): n, t = T(.35); return eco(st(colpo(92, 42, n, t, 250, 2600, .5)), .8, .4, .4)
def ef_luce(): n, t = T(.12); y = banda(n, 1800, 8000)*np.exp(-t*420)+np.sin(2*np.pi*3100*t)*np.exp(-t*210)*.5; k = int(.028*SR); y[k:] += .6*y[:-k]; return st(y)
def ef_foglio(): n, t = T(.62); return st(banda(n, 1300, 9500)*(.12+onda(n, .018)**3)*np.sin(np.pi*t/.62)**.7)
def ef_pugno(): n, t = T(.5); return eco(st(np.tanh(2.4*colpo(82, 17, n, t, 250, 2600, .9))+banda(n, 1500, 6000)*np.exp(-t*95)*.5), .4, .4, .2)
def ef_pacca(): n, t = T(.35); return eco(st(banda(n, 600, 5200)*np.exp(-t*62)+.4*np.sin(2*np.pi*170*t)*np.exp(-t*34)), .4, .4, .25)
def ef_salto(): n, t = T(.4); return st(banda(n, 300, 2400)*np.sin(np.pi*np.clip(t/.22, 0, 1))**2*.5+.6*senoide(190+520*t)*np.exp(-t*9)*np.minimum(1, t/.02))
def ef_lastralegno(): n, t = T(1.5); y = colpo(96, 9, n, t, 120, 1600, .8)+.4*np.sin(2*np.pi*214*t)*np.exp(-t*13)+sum(.35/(i+1)*np.roll(colpo(128, 26, n, t, 200, 1500), int(d*SR))*(t > d) for i, d in enumerate((.21, .33, .40))); return eco(st(y), 1., .4, .4)
def striscio(sec, lo, hi, bot): n, t = T(sec); y = banda(n, lo, hi)*(.25+onda(n, .045)**2)+banda(n, 45, 160)*.8*onda(n, .1, .4, 1); y *= np.sin(np.pi*np.clip(t/(sec*.86), 0, 1))**.5; k = int(sec*.8*SR); y[k:] += bot*colpo(62, 12, n-k, tempo(n-k), 90, 900); return eco(st(y), 1.8, .4, .5)
def ef_stone(): return striscio(1.9, 180, 1500, 1.2)
def ef_asc2(): return striscio(3.5, 90, 900, 1.)
def ef_asc3(): n, t = T(1.6); return eco(st(colpo(66, 9, n, t, 90, 1400, 1.)+.3*sum(np.sin(2*np.pi*f*t)*np.exp(-t*7) for f in (317, 523, 811))), 1.6, .4, .6)
def ef_asc(): return striscio(2., 60, 500, .3)
def ef_palline():
    n, t = T(4.); y = np.zeros((n, 2))
    for _ in range(230): d = np.clip(g.normal(1.7, .75), 0, 3.6); k = int(.09*SR); u = tempo(k); f = g.uniform(3000, 6200); metti(y, (np.sin(2*np.pi*f*u)+.6*np.sin(2*np.pi*f*1.63*u))*np.exp(-u*85), d, g.uniform(.1, .6), g.uniform(.15, .85))
    return eco(y+larga(lambda: banda(n, 1200, 5000))*(np.exp(-((t-1.8)/.8)**2)*.12)[:, None], .6, .6, .3)
def ef_labo1(): return giro_s(lambda n: ronzio(n, 112)*.5+larga(lambda: banda(n, 300, 1600))*.22, 3., .4)
def ef_labo22(): n, t = T(1.2); return st(np.sign(np.sin(2*np.pi*3*t))*0+senoide(np.where((t*9) % 1 < .5, 880., 1245.))*np.sin(np.pi*np.clip(t/1.2, 0, 1))**.4*(.5+.5*np.sign(np.sin(2*np.pi*9*t))*.6)*.6)
def robo(sec, bot):
    n, t = T(sec); f = 95+70*np.sin(np.pi*np.clip(t/(sec*.55), 0, 1)); ph = 2*np.pi*np.cumsum(f)/SR; y = np.tanh(1.5*sum(np.sin(k*ph)/k for k in range(1, 14)))*.4*(t < sec*.55)+banda(n, 600, 3000)*.12*(t < sec*.55); k = int(sec*.5*SR); u = tempo(n-k); y = liscia(y, 60); y[k:] += bot*(colpo(120, 14, n-k, u, 200, 3000)+.35*sum(np.sin(2*np.pi*q*u)*np.exp(-u*11) for q in (430, 1130, 1790))); return eco(st(y), .8, .5, .35)
def ef_robo(): return robo(1.4, 1.2)
def ef_robo2(): n, t = T(1.1); return eco(st(1.1*colpo(104, 10, n, t, 150, 2600)+.4*sum(np.sin(2*np.pi*q*t)*np.exp(-t*8) for q in (358, 921, 1580))), 1., .5, .4)
def cra(sec, f0): n, t = T(sec); f = f0*(1+.18*np.sin(np.pi*t/sec))*(1+.05*onda(n, .008, -1, 1)); ph = 2*np.pi*np.cumsum(f)/SR; y = np.tanh(2*sum(np.sin(k*ph+k)*np.exp(-((k*f0-1750)/900)**2) for k in range(1, 14)))+banda(n, 1000, 3800)*.35; return y*np.sin(np.pi*t/sec)**.5
def ef_cornacchia(): y = np.concatenate([cra(.34, 520), np.zeros(int(.12*SR)), cra(.38, 500)]); return eco(np.concatenate([st(y, .35), np.zeros((SR//2, 2))]), 1.8, .3, .4)
def ef_cornacchia2(): return eco(np.concatenate([st(cra(.3, 610), .7), np.zeros((SR//2, 2))]), 1.8, .3, .4)
def ef_magic():
    n, t = T(2.4); y = np.zeros((n, 2))
    for i in range(26): metti(y, campana(1046.5*2**([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i % 10]/12+i//10), 5, .9, ((1, 1), (2, .3), (3, .12))), i*.045, .5*(1-i/40), .15+.7*((i*.37) % 1))
    return eco(y, 2., .7, .7)
def ef_tadah():
    n = int(3.*SR); y = np.zeros((n, 2))
    for note, d, l in (((60, 64, 67, 72), 0, .16), ((60, 64, 67, 72, 76), .24, 1.9)):
        for m in note: f = np.full(int(l*SR), 440*2**((m-69)/12)); x = M.ottoni(f); x *= (np.clip((len(x)-np.arange(len(x)))/(.12*SR if l < 1 else .9*SR), 0, 1))[:, None]; metti(y, x/abs(x).max(), d, .3)
    metti(y, filtra(M.aperto(0) if hasattr(M, 'aperto') else M.piatto(0, .3), (2000, -10), (6000, 0)), .24, .35); return eco(y, 1.8, .5, .5)
def ef_acqua(): return eco(np.concatenate([acqua(int(1.7*SR), 1.)*np.sin(np.pi*np.arange(int(1.7*SR))/(1.7*SR))[:, None]**.4, np.zeros((SR//2, 2))]), 1.8, .5, .5)
def ef_fognesfx(): y = np.zeros((3*SR, 2)); [metti(y, goccia(.8), d, v, p) for d, v, p in ((.1, 1, .3), (.75, .6, .7), (1.05, .4, .55))]; return eco(y, 3., .5, 1.)
def ef_fognesfx2(): return striscio(2.4, 60, 420, .8)
FATTI = {k[3:]: v for k, v in list(globals().items()) if k.startswith('ef_')}
def restaura(p, dolce):
    """voci e versi originali: ricampionati bene, con gli alti ricostruiti e un po' di stanza"""
    w = wave.open(p); r = w.getframerate(); d = np.frombuffer(w.readframes(1 << 24), np.int16).astype(float)/32768; d = d-d.mean(); n = int(len(d)/r*SR); x = np.arange(n)*r/SR; j = np.floor(x).astype(int); y = np.zeros(n)
    for k in range(-9, 11): u = x-(j+k); y += np.where((j+k >= 0) & (j+k < len(d)), d[np.clip(j+k, 0, len(d)-1)], 0)*np.sinc(u)*np.cos(np.pi*np.clip(u/10.5, -1, 1)/2)**2
    y /= abs(y).max(); ny = r/2; q = 90; y[:q] *= np.linspace(0, 1, q); y[-400:] *= np.linspace(1, 0, 400); env = liscia(abs(y), 260); porta = np.clip((env-.02)/.05, .15, 1); y *= porta
    alti = filtra(np.tanh(3.5*y)*abs(y), (ny*.55, -40), (ny*.9, 0), (ny*1.9, -6), (min(20000, ny*3.5), -30)); soffio = banda(n, ny*.9, min(15000, ny*2.4))*env*.16; y = filtra(y, (30, -30), (90, 0), (ny*.8, 0), (ny, -9), (ny*1.15, -60))+alti*.5+soffio
    return eco(np.concatenate([st(y), np.zeros((int(.5*SR), 2))]), .9, .5, dolce)
RESTAURO = dict(urlo=.5, lamento=.25, frocio=.3, sbuffo1=.12, sbuffo2=.12, sbuffo3=.12, budda=.6, ohm=.8, disegno=.12, dn1=.3, splat=.25)
CONTINUI = dict(allarme=2., electric=2., copter=24/11, labo1=3.)

def salva(y, p, picco=None, lufs=None, q='4'):
    if lufs is not None: return M.scrivi(y, p, lufs)
    y = y/abs(y).max()*picco; f = min(len(y), 300); y[-f:] *= np.linspace(1, 0, f)[:, None]; t = p+'.wav'
    with wave.open(t, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-c:a', 'libvorbis', '-q:a', q, p], check=True); os.remove(t)
def sfuma(y, x):
    k = int(x*SR); u = np.linspace(0, np.pi/2, k)[:, None]; y[:k] *= np.sin(u); y[-k:] *= np.cos(u); return y
if __name__ == '__main__':
    O, W = sys.argv[1:3]; voglio = sys.argv[3:]; os.makedirs(O, exist_ok=True)
    for n, l in AMB.items():
        if voglio and n not in voglio: continue
        semi(n); y = sfuma(filtra(np.nan_to_num(globals()['am_'+n]()), (22, -40), (40, 0), (15000, 0), (20000, -10)), X); print('ambiente', n, salva(y, f'{O}/amb_{n}.ogg', lufs=l), flush=True)
    for n in {**FATTI, **RESTAURO}:
        if voglio and n not in voglio and 'effetti' not in voglio: continue
        semi(n); y = FATTI[n]() if n in FATTI else restaura(f'{W}/{n}.wav', RESTAURO[n]); y = filtra(np.nan_to_num(y), (22, -40), (40, 0), (15000, 0), (20000, -10))
        if n in CONTINUI: y = sfuma(y, len(y)/SR-CONTINUI[n])
        salva(y, f'{O}/fx_{n}.ogg', .8); print('effetto', n, '%.2f s' % (len(y)/SR), flush=True)
