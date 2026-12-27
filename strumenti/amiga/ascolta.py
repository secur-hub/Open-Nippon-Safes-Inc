"""Controlla l'audio registrato da ami68x: python strumenti/amiga/ascolta.py uscita.wav file.ogg...   dice quando comincia ogni suono atteso e quanto gli somiglia (1 = uguale), poi il livello e i buchi."""
import sys, subprocess, numpy as np
HZ = 11025
def leggi(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True).stdout, np.int16).astype(float) / 32768
x = leggi(sys.argv[1]); print('durata %.1f s, massimo %.2f' % (len(x) / HZ, abs(x).max())); r = [np.sqrt((x[i:i + HZ // 2] ** 2).mean()) for i in range(0, len(x), HZ // 2)]; print('livello ogni mezzo secondo:', ' '.join('%.3f' % v for v in r))
for f in sys.argv[2:]:
    y = leggi(f); n = len(x) + len(y); c = np.fft.irfft(np.fft.rfft(x, n) * np.conj(np.fft.rfft(y, n)), n)[:len(x)]; e = np.concatenate([[0], np.cumsum(x ** 2)]); k = np.arange(len(x)); s = c / np.sqrt((e[np.minimum(k + len(y), len(x))] - e[k]) * (y ** 2).sum() + 1e-3); i = int(c.argmax()); print('%-60s inizia a %.2f s, dura %.2f, somiglianza %.2f' % (f[-60:], i / HZ, len(y) / HZ, s[i]))
    print('   secondo per secondo:', ' '.join('%.2f' % (float((x[i + j:i + j + HZ] * y[j:j + HZ]).sum()) / np.sqrt((x[i + j:i + j + HZ] ** 2).sum() * (y[j:j + HZ] ** 2).sum() + 1e-9)) for j in range(0, min(len(y), len(x) - i) - HZ, HZ)))
