"""Suoni ricavati da registrazioni vere di pubblico dominio o CC0 (elenco e fonti nel README).
python -I strumenti/suoni_veri.py <registrazioni> <passi> <uscita> [gruppi ...]      gruppi: passi acqua citta natura auto bosco radio
Letti lunghi (durate diverse tra loro, cosi' insieme non si ripetono mai uguali) e colpi singoli, che il gioco sparge a caso."""
import sys, os, glob, subprocess, json
import numpy as np
SR = 44100
def leggi(f, ch=2):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(b, '<f4').astype(float); return x.reshape(-1, ch) if ch > 1 else x
def scrivi(f, x, q='4'):
    x = np.asarray(x); ch = 1 if x.ndim == 1 else x.shape[1]; os.makedirs(os.path.dirname(f), exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-i', '-', '-c:a', 'libvorbis', '-q:a', q, f], input=np.clip(x, -1, 1).astype('<f4').tobytes(), check=True)
def curva(x, punti):
    """filtro a fase zero: punti (Hz, dB)"""
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1/SR); p = np.log2(np.maximum([a for a, _ in punti], 1)); h = 10**(np.interp(np.log2(np.maximum(f, 1)), p, [b for _, b in punti])/20)
    return np.fft.irfft(X*(h if x.ndim == 1 else h[:, None]), len(x), axis=0)
def rms(x): return np.sqrt((np.asarray(x)**2).mean())+1e-9
def db(v): return 10**(v/20)
def pulisci(x, fondo, forza=1.6, minimo=.08):
    """toglie il fruscio di fondo: 'fondo' e' un pezzo di registrazione senza suoni"""
    n = 1024; h = 256; w = np.hanning(n); F = np.array([np.abs(np.fft.rfft(fondo[i:i+n]*w)) for i in range(0, len(fondo)-n, h)]); s = np.sqrt((F**2).mean(0))*forza
    y = np.zeros(len(x)+2*n); p = np.pad(x, (n, n)); q = np.zeros_like(y)
    for i in range(0, len(p)-n, h):
        S = np.fft.rfft(p[i:i+n]*w); m = np.abs(S); g = np.maximum(1-(s/(m+1e-9))**2, minimo**2)**.5; g = np.convolve(g, [.25, .5, .25], 'same'); y[i:i+n] += np.fft.irfft(S*g, n)*w; q[i:i+n] += w*w
    return (y/np.maximum(q, 1e-3))[n:n+len(x)]
def livelli(x, passo=.005):
    k = int(SR*passo); e = np.sqrt((x[:len(x)//k*k].reshape(-1, k)**2).mean(1)); return 20*np.log10(e+1e-6), k
def attacchi(x, salto=9, sopra=14, distanza=.18):
    d, k = livelli(x); fondo = np.percentile(d, 15); A = []; i = 8
    while i < len(d)-4:
        if d[i]-d[i-6:i-1].mean() > salto and d[i:i+4].max() > fondo+sopra: A.append(i*k); i += int(distanza/.005)
        else: i += 1
    return A
def cerchio(x, giro, coda=4):
    """un letto: giro secondi piu' la coda che il gioco sovrappone all'inizio del giro dopo"""
    n = int((giro+coda)*SR); y = x[:n].copy(); k = int(coda*SR); r = np.linspace(0, 1, k); u = np.sin(r*np.pi/2); u = u if y.ndim == 1 else u[:, None]; y[:k] *= u; y[-k:] *= u[::-1]; return y
def scelti(x, quanti, lungo=.34, prima=.004, solo=.26, molto=2.2, forza=1.6):
    """i passi piu' puliti di una registrazione: isolati, di forza simile, senza fruscio"""
    A = attacchi(x); d, k = livelli(x); ordine = np.argsort(d); quieto = [i for i in range(0, len(d)-14) if d[i:i+14].max() < np.percentile(d, 30)]; fondo = np.concatenate([x[i*k:(i+14)*k] for i in quieto[::14][:40]]) if quieto else x[:SR//4]
    C = []
    for j, a in enumerate(A):
        dopo = (A[j+1]-a)/SR if j+1 < len(A) else 9
        if dopo < solo or a+int(lungo*SR) > len(x): continue
        n = int(min(lungo, dopo-.02)*SR); y = x[a:a+n]; C.append((a, n, rms(y[:int(.12*SR)])))
    if not C: return []
    m = np.median([c[2] for c in C]); C = sorted(C, key=lambda c: abs(np.log(c[2]/m)))[:quanti+3]; C.sort(); out = []
    for a, n, _ in C:
        i = max(0, a-int(.05*SR)); y = pulisci(x[i:a+n], fondo, forza); y = curva(y, ((30, -40), (65, 0), (15000, 0), (19000, -14)))
        e = np.abs(y); s = np.argmax(e > e.max()*.16); y = y[max(0, s-int(prima*SR)):]; f = int(.09*SR); y[-f:] *= np.linspace(1, 0, f)**molto; y[:60] *= np.linspace(0, 1, 60)
        if np.argmax(np.abs(y)) < .05*SR and (y[:int(.07*SR)]**2).sum() > .3*(y**2).sum(): out.append(y)      # il colpo deve arrivare subito, altrimenti il passo sembra in ritardo
    return out
def passi(R, P, O):
    G = {'pietra': [('pietra1', 6), ('cuoio', 5), ('misto', 3)], 'legno': [('legno1', 5), ('legno2', 6)], 'tacchi': [('tacchi1', 12)], 'tacchilegno': [('tacchi2', 12)], 'ghiaia': [('ghiaia', 10)]}; conta = {}
    for g, L in G.items():
        S = []
        for f, q in L: S += scelti(leggi(f'{P}/{f}.flac', 1), q, .42 if g == 'ghiaia' else .34, forza=1.2 if g == 'ghiaia' else 1.7)
        for i, y in enumerate(S): y = y/rms(y[:int(.14*SR)])*.07*np.random.default_rng(i).uniform(.9, 1.08); scrivi(f'{O}/passo_{g}_{i}.ogg', y*min(1, .9/np.abs(y).max()), '5')
        conta[g] = len(S); print('passi', g, len(S), ' '.join('%.2f' % (len(y)/SR) for y in S), 'picco %.2f' % max(abs(y).max()/rms(y[:int(.14*SR)])*.07 for y in S), flush=True)
    # sul tappeto: gli stessi passi, smorzati
    S = scelti(leggi(f'{P}/leggeri.flac', 1), 8) + scelti(leggi(f'{P}/pietra1.flac', 1), 4)
    for i, y in enumerate(S): y = curva(y, ((40, -20), (80, 3), (420, 0), (1300, -12), (4000, -30), (12000, -50))); scrivi(f'{O}/passo_tappeto_{i}.ogg', y/rms(y[:int(.14*SR)])*.06, '5')
    conta['tappeto'] = len(S); return conta
def letto(x, giro, forma, lufs=.055, coda=4):
    y = curva(x, forma); y = cerchio(y, giro, coda); return y/rms(y)*lufs
def largo(x):
    """una registrazione stretta diventa piu' larga: a destra e a sinistra due momenti diversi"""
    m = x.mean(1); k = len(m)//2+SR; return np.stack([m, np.roll(m, k)], 1)*.75+x*.35
def acqua(R, P, O):
    c = {}
    g = leggi(f'{R}/grondaia.ogg'); scrivi(f'{O}/letto_grondaia.ogg', letto(g[int(1.5*SR):], 61, ((30, -30), (90, -2), (400, 0), (900, 0), (2600, -3), (9000, -8), (16000, -20))), '3')
    f = leggi(f'{R}/fontana1.ogg'); scrivi(f'{O}/letto_fontana.ogg', letto(f[int(3*SR):], 53, ((30, -36), (140, -4), (500, 0), (5000, 0), (12000, -6), (17000, -20))), '3')
    s = leggi(f'{R}/scarico.ogg'); scrivi(f'{O}/letto_tubi.ogg', letto(s[int(5*SR):int(19.6*SR)], 10.5, ((30, -30), (80, 0), (700, 0), (2500, -9), (8000, -24))), '3')
    # rigagnoli e gocce: pezzi singoli
    m = leggi(f'{R}/acqua_mista.ogg'); i = 0
    for a, b in ((4, 7.6), (8.5, 12), (13, 16.4), (17, 21), (59, 63), (66, 69.8), (74, 78), (83.5, 87)):
        y = m[int(a*SR):int(b*SR)].copy(); y = curva(y, ((60, -40), (250, 0), (9000, 0), (15000, -10))); k = int(.7*SR); u = np.linspace(0, 1, k)[:, None]**1.5; y[:k] *= u; y[-k:] *= u[::-1]; scrivi(f'{O}/ev_rigagnolo_{i}.ogg', y/np.abs(y).max()*.5); i += 1
    c['rigagnolo'] = i; x = leggi(f'{R}/gorgoglio.ogg', 1); i = 0
    for a, b in ((.0, 1.5), (1.7, 2.8), (3.5, 5.3), (6.0, 7.4), (7.8, 9.6), (10.2, 12.4), (13.3, 15.4), (16.2, 21.8), (24, 29), (31.2, 37.3), (39.2, 41), (42, 49)):
        y = x[int(a*SR):int(b*SR)].copy(); y = curva(y, ((40, -30), (90, 0), (900, 0), (5000, -3), (14000, -12))); k = int(.12*SR); y[:k] *= np.linspace(0, 1, k); k = int(.5*SR); y[-k:] *= np.linspace(1, 0, k)**1.5; scrivi(f'{O}/ev_gorgoglio_{i}.ogg', y/np.abs(y).max()*.6); i += 1
    c['gorgoglio'] = i; h = leggi(f'{R}/shishi.ogg'); y = h[int(8.6*SR):int(13.2*SR)].copy(); k = int(.8*SR); u = np.linspace(0, 1, k)[:, None]; y[:k] *= u; y[-2*k:] *= np.linspace(1, 0, 2*k)[:, None]; scrivi(f'{O}/ev_bambu_0.ogg', y/np.abs(y).max()*.6); c['bambu'] = 1
    # gocce che cadono nell'acqua: bolla d'aria che suona salendo, una diversa dall'altra
    r = np.random.default_rng(11)
    for i in range(14):
        n = int(.3*SR); t = np.arange(n)/SR; f = r.uniform(520, 1700); y = np.zeros(n)
        for q in range(int(r.integers(1, 3))):
            d = int((.0 if not q else r.uniform(.03, .09))*SR); u = t[:n-d]; ff = f*(1+.35*q)*(1+r.uniform(.5, 1.9)*u/.12*np.exp(-u*7)); y[d:] += np.sin(2*np.pi*np.cumsum(ff)/SR)*np.exp(-u*r.uniform(24, 46))*np.minimum(1, u/.0012)*(1 if not q else .5)
        k = int(.006*SR); y[:k] += r.standard_normal(k)*np.linspace(1, 0, k)**2*.22; y[-400:] *= np.linspace(1, 0, 400); scrivi(f'{O}/ev_goccia_{i}.ogg', y/np.abs(y).max()*.6)
    i = 14
    c['goccia'] = i; return c
def citta(R, P, O):
    x = leggi(f'{R}/citta_giorno.mp3'); scrivi(f'{O}/letto_citta.ogg', letto(x[34*SR:], 71, ((30, -40), (70, -9), (160, 0), (1200, 0), (6000, -4), (15000, -14))), '3'); scrivi(f'{O}/letto_citta2.ogg', letto(x[120*SR:], 43, ((30, -40), (90, -6), (300, 0), (1500, -6), (5000, -18), (12000, -40))), '3')
    f = leggi(f'{R}/folla.flac'); scrivi(f'{O}/letto_folla.ogg', letto(f, 47, ((40, -40), (150, -5), (400, 0), (5000, 0), (12000, -8))), '3')
    c = leggi(f'{R}/clacson.wav', 1)
    for i, (a, b, forma) in enumerate(((.55, 1.5, ((60, -30), (300, 0), (1600, -4), (4000, -20), (9000, -40))), (2.15, 3.2, ((60, -30), (300, 0), (1100, -8), (3000, -26), (9000, -50))))):
        y = curva(c[int(a*SR):int(b*SR)], forma); k = int(.25*SR); y[-k:] *= np.linspace(1, 0, k); y[:200] *= np.linspace(0, 1, 200); r = np.random.default_rng(3); n = int(1.6*SR); h = r.standard_normal(n)*np.exp(-np.arange(n)/SR*4.5); z = np.fft.irfft(np.fft.rfft(np.pad(y, (0, n)), 2**18)*np.fft.rfft(h, 2**18), 2**18)[:len(y)+n]; z = z/np.abs(z).max()*.6; z[:len(y)] += y/np.abs(y).max()*.35; z[-SR//2:] *= np.linspace(1, 0, SR//2); scrivi(f'{O}/ev_clacson_{i}.ogg', z/np.abs(z).max()*.5, '3')
    return {'clacson': 2}
def natura(R, P, O):
    c = leggi(f'{R}/cicale.ogg'); scrivi(f'{O}/letto_cicale.ogg', letto(largo(c[int(3*SR):int(25*SR)]), 17, ((1500, -40), (4000, -6), (6000, 0), (9000, 0), (14000, -8))), '3'); d = {}
    scrivi(f'{O}/letto_ruscello.ogg', letto(pezzo(trova(R, 'ruscello'), 60, 78), 73, ((30, -40), (120, -6), (400, 0), (5000, 0), (12000, -8))), '3'); scrivi(f'{O}/letto_bar.ogg', letto(pezzo(trova(R, 'bar'), 300, 88), 83, ((30, -40), (120, -5), (400, 0), (6000, 0), (14000, -8))), '3')
    n = 0                                                  # uccelli veri: i versi piu' netti, separati dal rumore della strada
    for f in ('giardino',):
        x = leggi(trova(R, f), 1); h = curva(x, ((1200, -60), (2100, 0), (8500, 0), (13000, -30))); l, k = livelli(h, .02); fondo = np.percentile(l, 35); q = np.convolve(l > fondo+9, np.ones(9), 'same') > 0; i = 0; T = []
        while i < len(q):
            if q[i]:
                j = i
                while j < len(q) and q[j] and j-i < 90: j += 1
                if 8 < j-i: T.append((l[i:j].max()-fondo, i, j))
                i = j
            i += 1
        T.sort(reverse=True); Z = sorted(range(len(l)-25), key=lambda z: l[z:z+25].max())[:12]; rum = np.concatenate([h[z*k:(z+25)*k] for z in Z]); print(f, 'versi trovati', len(T), ['%.0f' % z[0] for z in T[:12]])
        for _, i, j in T[:16]:
            y = pulisci(h[max(0, i-3)*k:(j+4)*k], rum, 2.4, .03); m = min(len(y)//4, int(.05*SR)); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); scrivi(f'{O}/ev_uccello_{n}.ogg', y/np.abs(y).max()*.6); n += 1
    d['uccello'] = n
    return d
def trova(R, n):
    return next(f'{R}/{n}{e}' for e in ('.flac', '.ogg', '.mp3', '.wav') if os.path.exists(f'{R}/{n}{e}'))
def pezzo(f, da, lungo):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.3f' % max(0, da), '-t', '%.3f' % lungo, '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout; return np.frombuffer(b, '<f4').astype(float).reshape(-1, 2).copy()
def auto(R, P, O):
    """macchine che passano davvero: si cercano i passaggi isolati, il momento piu' forte finisce sempre allo stesso istante"""
    F = trova(R, 'strada_notte'); m = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', F, '-af', 'highpass=f=180', '-f', 's16le', '-ac', '1', '-ar', '8000', '-'], capture_output=True).stdout, '<i2').astype('f4')/32768
    k = 800; e = np.sqrt((m[:len(m)//k*k].reshape(-1, k)**2).mean(1)); e = np.convolve(e, np.ones(5)/5, 'same'); d = 20*np.log10(e+1e-6); fondo = np.percentile(d, 20)
    C = [i for i in range(80, len(d)-80) if d[i] == d[i-60:i+61].max() and d[i] > fondo+15 and d[i-45:i-30].max() < d[i]-9 and d[i+30:i+45].max() < d[i]-7]; C.sort(key=lambda i: -d[i]); print('passaggi isolati', len(C), 'fondo %.0f' % fondo, [f'{i/10:.0f}s {d[i]:.0f}' for i in C[:20]])
    B = sorted(C[:9]); n = 0
    for i in B:                                            # vicina: attraversa lo schermo in un secondo e mezzo
        y = pezzo(F, i/10+.05-1.2, 4.2); r = np.random.default_rng(n); v = r.uniform(.34, .5); C0 = .95; t = np.arange(int(3.2*SR))/SR; u = (t-C0)/v
        vel = 1+.055*(-u/np.sqrt(1+u*u)); pos = np.cumsum(vel)+.2*SR; y = np.stack([np.interp(pos, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1); e = 1/np.sqrt(1+u*u); chiaro = curva(y, ((300, -40), (1200, 0), (4000, 6), (9000, 4), (15000, -10))); scuro = curva(y, ((35, -40), (65, 0), (400, 0), (1600, -5), (5000, -14), (12000, -30)))
        y = scuro*(e**1.15)[:, None]+chiaro*(e**2.1)[:, None]*.9; f = int(.8*SR); y[-f:] *= (np.linspace(1, 0, f)**1.5)[:, None]; y[:1500] *= np.linspace(0, 1, 1500)[:, None]; scrivi(f'{O}/ev_auto_{n}.ogg', y/np.abs(y).max()*.7); n += 1
    l = 0
    for i in sorted(C[9:19] or C[:8]):                     # lontana: lunga e scura
        y = pezzo(F, i/10-3.6, 8.6); y = curva(y, ((35, -40), (80, 0), (500, 0), (1600, -8), (5000, -26), (12000, -50))); f = int(2.8*SR); u = np.linspace(0, 1, f)[:, None]**1.5; y[:f] *= u; y[-f:] *= u[::-1]; scrivi(f'{O}/ev_autolontana_{l}.ogg', y/np.abs(y).max()*.6, '3'); l += 1
    return {'auto': n, 'autolontana': l}
def bosco(R, P, O):
    """i primi 50 secondi sono quieti (foglie, uccelli piccoli): sono il letto. Dopo arrivano i corvi: diventano richiami sparsi"""
    x = leggi(f'{R}/bosco.ogg'); scrivi(f'{O}/letto_bosco.ogg', letto(x[int(.5*SR):int(51*SR)], 46, ((40, -40), (110, -14), (300, -5), (900, 0), (9000, 0), (15000, -8))), '3')
    m = x.mean(1); h = curva(m, ((450, -60), (800, 0), (5000, 0), (8000, -20))); l, k = livelli(h, .02); fondo = np.percentile(l[:int(50/.02)], 50); su = np.convolve(l > fondo+9, np.ones(41), 'same') > 0; q = np.flatnonzero(np.diff(np.r_[0, su.astype(int), 0])); C = []
    for i, j in zip(q[::2], q[1::2]):                      # una frase: piu' versi di seguito, al massimo sei secondi
        while j-i > 300:
            t = i+100+np.argmin(np.convolve(l[i+100:min(i+300, j)], np.ones(9)/9, 'same')); C.append((i, t)); i = t
        C.append((i, j))
    rum = h[int(35*SR):int(41*SR)]; n = 0
    for i, j in C:
        if i*.02 < 50 or not 30 < j-i or l[i:j].max() < fondo+16: continue
        y = pulisci(h[i*k:j*k], rum, 1.7, .04); f = int(.12*SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); scrivi(f'{O}/ev_corvo_{n}.ogg', y/np.abs(y).max()*.6, '3'); print('corvo', n, '%.1f-%.1f s' % (i*.02, j*.02)); n += 1
    return {'corvo': n}
def radio(R, P, O):
    """disco a 78 giri: via il silenzio in fondo, voce e strumenti a volume piu' regolare, come da una stazione"""
    x = curva(leggi(f'{R}/radio.mp3', 1)[int(3.4*SR):int(187*SR)], ((60, -40), (140, 0), (5500, 0), (9000, -24))); p = int(.05*SR); c = np.r_[0, np.cumsum(x**2)]; i = np.arange(0, len(x), p); a, b = np.maximum(i-4*p, 0), np.minimum(i+4*p, len(x)); e = np.sqrt((c[b]-c[a])/(b-a)+1e-9); e = np.maximum.reduce([np.roll(e, d) for d in range(-3, 9)]); e = np.convolve(np.pad(e, 10, 'edge'), np.hanning(21)/np.hanning(21).sum(), 'valid')
    g = np.maximum(e, np.percentile(e, 30))**-.45; x = x*np.interp(np.arange(len(x)), np.arange(len(g))*p, g); x = x/rms(x)*.11; x = np.tanh(x*1.1)/1.1; f = SR; x[:f] *= np.linspace(0, 1, f); x[-2*f:] *= np.linspace(1, 0, 2*f)
    scrivi(f'{O}/radio_kojo.ogg', x, '2'); print('radio %.1f s' % (len(x)/SR), 'picco %.2f' % np.abs(x).max()); return {'radio': 1}
if __name__ == '__main__':
    R, P, O = sys.argv[1:4]; G = sys.argv[4:] or ['passi', 'acqua', 'citta', 'natura', 'auto']
    for g in G:
        c = globals()[g](R, P, O); f = f'{O}/conta.json'; d = json.load(open(f)) if os.path.exists(f) else {}; d.update(c); json.dump(d, open(f, 'w')); print(g, c, flush=True)
