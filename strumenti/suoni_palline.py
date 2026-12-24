"""Suoni del pacinko, sintetizzati da zero (nessun campione altrui).   python -I strumenti/suoni_palline.py"""
import subprocess
import numpy as np
SR = 44100; R = np.random.default_rng(7)
def salva(n, y, picco): y = y/np.abs(y).max()*picco; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '5', 'gioco/audio/'+n+'.ogg'], input=y.astype('<f4').tobytes(), check=True)
def modi(dur, m, att=.0004): t = np.arange(int(dur*SR))/SR; return sum(a*np.exp(-t/d)*np.sin(2*np.pi*f*t+p) for f, a, d, p in m)*np.minimum(1, t/att), t
def tic(f, corpo):                                      # sferetta d'acciaio su un chiodo d'ottone: modi alti e brevissimi, e il legno dietro che risponde
    y, t = modi(.12, [(f, 1, .012, 0), (f*1.53, .7, .008, 1), (f*2.31, .45, .005, 2), (f*.5, .25, .010, .3), (corpo, .55, .016, 0), (corpo*1.9, .25, .010, 1)]); return y+R.normal(0, .35, len(t))*np.exp(-t/.0012)
for i, (f, c) in enumerate([(4150, 610), (4620, 700), (3880, 560), (5100, 660), (4400, 520), (4870, 740)]): salva(f'ev_chiodo_{i}', tic(f, c), .8)
y, t = modi(.22, [(170, 1, .030, 0), (330, .5, .018, 1), (1250, .35, .012, 0), (2700, .2, .02, 1)]); molla = np.sin(2*np.pi*(820+900*t)*t)*np.exp(-t/.045)*.22; salva('ev_lancio', y+molla+R.normal(0, .5, len(t))*np.exp(-t/.004), .8)       # la manopola scatta e la molla spinge
n = int(1.5*SR); y = np.zeros(n)
for k, (s, f) in enumerate([(0, 1046.5), (.10, 1318.5), (.20, 1568), (.30, 2093), (.46, 1568), (.56, 2093)]):       # campanella: la pallina e' entrata
    q, _ = modi(.8, [(f, 1, .22, 0), (f*2.76, .35, .09, 1), (f*5.4, .15, .04, 2)]); i = int(s*SR); q = q[:n-i]; y[i:i+len(q)] += q
salva('ev_vinto', y, .8)
n = int(1.6*SR); y = np.zeros(n)
for s in np.sort(R.beta(1.4, 2.2, 70)*1.4): q = tic(R.uniform(3300, 5600), R.uniform(380, 900))*R.uniform(.25, 1); i = int(s*SR); q = q[:n-i]; y[i:i+len(q)] += q
salva('ev_cascata', y, .8)                               # le palline vinte cadono nella vaschetta
