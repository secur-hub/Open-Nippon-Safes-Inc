"""I rumori di gioco/rumori.js (rm_*.ogg), tagliati da registrazioni CC0 di BigSoundBank (fonti nel README).
python -I strumenti/rumori_veri.py <registrazioni> <uscita> [nomi ...]      registrazioni: i file NUMERO.ogg del sito
Ricetta: nome: (forza, [(registrazione, da, durata, a che punto, volume, velocita'), ...]). Forza = quanto suona forte (1 = normale)."""
import sys, os, subprocess
import numpy as np
SR = 44100
R = {
    'tonfopietra': (1, [('0580', 9.6, .5, 0, .7, .8), ('1022', 4.6, .5, 0, 1, .6), ('2454', .3, .7, 0, .8, .7)]),
    'trascinalungo': (.8, [('0580', .3, 3.0, 0, 1, .9)]), 'trascina': (.8, [('0580', 13.3, 1.1, 0, 1, 1)]),
    'metroapre': (.8, [('1277', 6.92, .75, 0, 1, 1.1)]), 'metrochiude': (.9, [('1277', 4.62, .95, 0, 1, 1.05)]), 'trenovia': (.8, [('3041', 39.5, 5.5, 0, 1, 1.05)]),
    'tornello': (.8, [('3061', 0, .5, 0, .8, 1.5), ('0795', 24, .5, .04, 1, 1.3)]), 'scatto': (.6, [('0540', 3.05, .25, 0, 1, 1)]),
    'portone': (1, [('0224', 5.72, 1.3, 0, 1, .72)]), 'serratura': (.7, [('1320', .3, .5, 0, 1, 1), ('1320', 1.25, .4, .5, .9, 1)]), 'maniglia': (.8, [('0191', 2.1, 1.3, 0, 1, .95)]),
    'bacio': (.6, [('2201', .06, .15, 0, 1, .92)]), 'gonfia': (.7, [('1130', 0, .95, 0, 1, 1), ('1588', 0, .3, .98, .9, 1.9)]),
    'taglio': (.7, [('1818', .3, .6, 0, .7, 1.4), ('1299', 1.1, .25, .4, 1, .8)]), 'foglia': (.5, [('0137', None, .45, 0, 1, 1.15)]), 'ali': (.7, [('0476', .18, 2, 0, 1, 1)]),
    'telo': (1, [('1787', .15, .75, 0, 1, .7), ('2454', .3, .6, .12, .5, .8)]), 'vento': (.6, [('0595', 20, 4.6, 0, 1, 1), ('1632', 5, 4.6, 0, .35, .85)]), 'stoffa': (.5, [('1104', 1.35, 1.8, 0, 1, 1)]),
    'corpo': (1, [('2454', .15, 1, 0, 1, .92)]), 'carrucola': (.7, [('0901', .2, 1.2, 0, 1, .9)]), 'portiera': (1, [('1526', 3.24, .6, 0, 1, 1)]), 'legnetto': (.6, [('1588', 0, .3, 0, 1, 1)]),
    'piccone': (1, [('0006', .33, .3, 0, 1, .6), ('0006', 1.13, .3, 0, .5, 1.1), ('1022', 3.6, .6, .05, .6, .8)]), 'tuffo': (1.1, [('1519', .14, 2.8, 0, 1, .92)]),
    'sgocciola': (.5, [('1384', .1, .45, 0, 1, 1), ('1384', 1.55, .45, .42, .8, 1.1), ('1384', 3, .45, .95, .9, .95), ('1384', 5.8, .45, 1.6, .6, 1.05)]),
    'cassaforte': (.9, [('0795', .05, .3, 0, .6, 1.1), ('0795', .65, .3, .32, .6, 1.1), ('3061', 0, 1.2, .72, 1, .8), ('0616', 5.2, .9, 1.0, .5, .8)]),
    'telefono': (.6, [('0540', .15, .25, 0, 1, 1), ('3306', 2.72, .55, .2, .8, 1.1)]), 'disco': (.7, [('3306', 2.72, .6, 0, 1, 1)]), 'ascensore': (.6, [('+ding', 0, 1.2, 0, .8, 1), ('0336', .3, 1.2, .35, .7, .9)]),
    'sega': (.8, [('0559', .05, 1.5, 0, 1, 1.1)]), 'griglia': (.8, [('2359', 1.08, .8, 0, 1, 1.15), ('0359', 2.2, .5, 0, .5, 1)]), 'cancello': (1, [('2359', .05, 2.6, 0, 1, .85)]),
    'strappo': (.8, [('1524', .05, .25, 0, .8, 1), ('0616', 8, .4, .15, .7, 1), ('1524', .05, .25, .5, .9, .95), ('0616', 9.65, .5, .65, .8, 1), ('1524', .05, .25, 1, 1, .9)]), 'lamiera': (1, [('1776', .06, 1.4, 0, 1, .8), ('1526', 3.24, .6, 0, .6, .8)]),
    'mangia': (.6, [('0407', 0, 6.4, 0, 1, 1)]), 'scorre': (.7, [('0336', .28, 1.1, 0, 1, 1)]), 'spina': (.6, [('0540', 4.55, .3, 0, 1, .85)]), 'acqua': (.7, [('1155', .25, 2.2, 0, 1, 1)]),
    'cartone': (.9, [('2456', .74, .7, 0, 1, 1.15), ('1588', 0, .25, 0, .4, .6)]), 'legno': (.8, [('1299', 3.74, .4, 0, .8, .7), ('1588', 0, .3, 0, .7, .65), ('1499', .1, .6, .05, .5, .8)]),
    'incastro': (.9, [('3061', 0, .9, 0, 1, .8), ('1588', 0, .3, 0, .5, .55)]), 'schianto': (1.2, [('1022', 16.4, 1.5, 0, 1, .55), ('1022', 24.9, 1, .25, .7, .5), ('2454', .3, 1, 0, 1, .5), ('0580', 13.5, 1.6, 0, .5, .6)]),
    'crollo': (1, [('1022', 20, .75, 0, 1, .6), ('0580', 16, .8, 0, .5, .7)]), 'tenda': (.6, [('0399', 9.42, 1.1, 0, 1, 1.15)]), 'cassetto': (.7, [('1499', .08, 1, 0, 1, 1)]), 'anta': (.7, [('0046', 1.35, .4, 0, 1, 1)]),
    'coperchio': (.8, [('1267', .05, 1.05, 0, 1, .8)]), 'latta': (.6, [('1527', .16, .75, 0, 1, 1)]), 'nocche': (.9, [('0015', 3.38, .75, 0, 1, .95)]), 'citofono': (.5, [('2375', 0, .8, 0, 1, 1)]),
    'foto': (.8, [('0307', .02, .4, 0, 1, 1)]), 'manette': (.8, [('0359', 1.18, .5, 0, .5, 1.2), ('0795', .05, .3, .1, 1, 1.6), ('0795', .65, .3, .45, 1, 1.6)]), 'forbici': (.6, [('0008', 5.85, 1.3, 0, 1, 1.1)]),
    'palmo0': (.7, [('0597', .27, .25, 0, .8, .9), ('1588', 0, .2, 0, .35, 1.2)]), 'palmo1': (.7, [('0597', 1.15, .25, 0, .8, .82), ('1588', 0, .2, 0, .35, 1.1)]), 'palmo2': (.7, [('0597', 2.95, .25, 0, .8, .95), ('1588', 0, .2, 0, .35, 1.3)]),
    'tvneve': (.35, [('1037', 3, 8.2, 0, 1, 1), ('0312', .1, 4.2, 0, .35, 1), ('0312', .1, 4.2, 4, .35, 1)]), 'tvquiz': (.7, [('+quiz', 0, 3, 0, .9, 1), ('2363', .35, 4.6, 1.5, .55, 1)]),
    'tvsigla': (.7, [('+sigla', 0, 4.6, 0, 1, 1)]), 'tvspenta': (.5, [('1783', 0, .14, 0, 1, 1), ('0540', 3.05, .25, 0, .8, 1)]),
}
def nota(t, da, f, lungo, voce):
    u = np.clip(t-da, 0, None); e = (t >= da)*np.minimum(1, u*60)*np.exp(-u/lungo); return e*sum(a*np.sin(2*np.pi*f*h*u) for h, a in voce)
OTTONI, CAMPANE = ((1, 1), (2, .7), (3, .5), (4, .3), (5, .18)), ((1, 1), (3, .35), (4.2, .15))
def melodia(n, lungo):
    """le due sigle della tele, composte qui: quiz allegro e telegiornale con il ticchettio della telescrivente"""
    t = np.arange(int(lungo*SR))/SR; y = np.zeros(len(t)); H = lambda m: 440*2**((m-69)/12)
    if n == '+quiz':
        for i, m in enumerate((67, 72, 76, 79, 76, 79, 84)): y += nota(t, i*.15, H(m), .16 if i < 6 else .7, CAMPANE)+.5*nota(t, i*.15, H(m-12), .12, OTTONI)
        for m in (60, 64, 67, 72): y += .5*nota(t, 1.05, H(m), .5, OTTONI)
        for i in range(7): y += .8*nota(t, i*.3, 1900, .012, ((1, 1), (1.47, .8)))
    else:
        for da, M, L in ((0, (57, 64, 69), .22), (.3, (57, 64, 69), .22), (.6, (60, 67, 72), .22), (.9, (62, 69, 74, 78), 1.1)):
            for m in M: y += .6*nota(t, da, H(m), L, OTTONI)
        for i in range(int(lungo/.1)-2):
            if i % 8 not in (3, 7): y += .7*nota(t, i*.1, 2300 if i % 2 else 2050, .008, ((1, 1), (1.7, .6)))*max(0, 1-i*.1/lungo)
    return y
def altoparlante(y):
    X = np.fft.rfft(y); h = np.fft.rfftfreq(len(y), 1/SR); return np.fft.irfft(X/np.sqrt(1+(260/np.maximum(h, 1))**4)/np.sqrt(1+(h/4200)**4), len(y))
def leggi(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def forza(x):
    k = int(.05*SR); y = np.pad(x, (0, k)); return np.sqrt(np.convolve(y*y, np.ones(k)/k, 'valid').max())+1e-9
def taglia(D, q, buffo={}):
    f, da, lungo, _, vol, vel = q
    if f == '+ding': t = np.arange(int(lungo*SR))/SR; return vol*sum(a*np.sin(2*np.pi*h*t)*np.exp(-t*s) for h, a, s in ((1318, 1, 4), (2637, .4, 7), (3951, .2, 11)))
    if f[0] == '+': y = melodia(f, lungo); y[-4410:] *= np.linspace(1, 0, 4410); return y/forza(y)*vol
    if f not in buffo: buffo[f] = leggi(f'{D}/{f}.ogg')
    x = buffo[f]
    if da is None: k = int(.05*SR); e = np.sqrt((x[:len(x)//k*k].reshape(-1, k)**2).mean(1)); da = max(0, e.argmax()*.05-.08)      # il pezzo piu' forte
    y = x[int(da*SR):int((da+lungo)*SR)]; X = np.fft.rfft(y); h = np.fft.rfftfreq(len(y), 1/SR); y = np.fft.irfft(X*np.clip((h-30)/30, 0, 1), len(y))
    y = np.interp(np.arange(0, len(y)-1, vel), np.arange(len(y)), y); a = min(90, len(y)//4); b = int(min(.3*len(y), .25*SR)); y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b)**1.5; return y/forza(y)*vol
def main(D, O):
    solo = sys.argv[3:]; os.makedirs(O, exist_ok=True); t = np.arange(int(1.1*SR))/SR; fr = 1900*np.exp(-t*1.25)+18*np.sin(t*40); fischio = np.sin(2*np.pi*np.cumsum(fr)/SR)*np.minimum(1, t*30)*np.minimum(1, (1.1-t)*5)      # il fischio della caduta e' l'unico inventato
    for n, (f, L) in {**R, 'fischio': (.45, None)}.items():
        if solo and n not in solo: continue
        if L is None: y = fischio
        else:
            P = [(int(q[3]*SR), taglia(D, q)) for q in L]; y = np.zeros(max(a+len(p) for a, p in P))
            for a, p in P: y[a:a+len(p)] += p
        if n[:2] == 'tv' and n != 'tvspenta': y = altoparlante(y)      # dalla cassa piccola del televisore
        if n == 'tvneve': k = 2*SR; y = y[:8*SR]; r = np.linspace(0, np.pi/2, k); y[:k] *= np.sin(r); y[-k:] *= np.cos(r)      # il gioco ricomincia ogni 6 secondi, sopra la coda
        if n in ('trenovia', 'vento', 'trascinalungo'): k = int({'trenovia': 1.2, 'vento': .6}.get(n, .15)*SR); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
        y = y/np.abs(y).max(); g = min(np.linspace(.3, 3, 55), key=lambda g: abs(forza(.92*np.tanh(g*y/.92))-.45*f)); y = .92*np.tanh(g*y/.92); p = np.abs(y).max()      # alla pari con gli altri effetti: i colpi secchi si schiacciano un poco
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-c:a', 'libvorbis', '-q:a', '3', f'{O}/rm_{n}.ogg'], input=y.astype('<f4').tobytes(), check=True); print(n, '%.2fs picco %.2f attacco %.0fms' % (len(y)/SR, p, np.argmax(np.abs(y) > .3*np.abs(y).max())/SR*1000), end=' · ')
if __name__ == '__main__': main(*sys.argv[1:3])
