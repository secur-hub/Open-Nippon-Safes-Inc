"""Compila i programmi Amiga con vbcc, che gira dentro ami68x (nessun compilatore da installare in Windows).
   python strumenti/amiga/compila.py prova_motore|nippon ...
   Serve la cartella degli attrezzi (variabile AMIGA_ATTREZZI, oppure scritta in amiga-prova/attrezzi.txt; percorso corto): vb/ e vt/ = archivi vbcc_bin_amigaos68k e vbcc_target_m68k-amigaos,
   ndk/ = NDK3.2, bin/ami68x.exe, run.py (avvia ami68x senza finestra). Gli oggetti gia' compilati si riusano se i sorgenti non sono cambiati."""
import os, sys, shutil, subprocess, hashlib, re
from concurrent.futures import ThreadPoolExecutor
QUI = os.path.dirname(os.path.abspath(__file__)); ATT = (os.environ.get('AMIGA_ATTREZZI') or open(QUI + '/../../amiga-prova/attrezzi.txt').read().strip()).replace('\\', '/'); B = ATT + '/b'; SRC = QUI + '/sorgenti'; DATI = os.path.join(QUI, '../../amiga-prova/dati')
VC = ATT + '/vb/vbcc_bin_amigaos68k'; VT = ATT + '/vt/vbcc_target_m68k-amigaos/targets/m68k-amigaos'
PROGRAMMI = {'prova_motore': ['prova_motore', 'motore', 'dati', 'tratto']}
if os.path.exists(SRC + '/programmi.txt'):
    for r in open(SRC + '/programmi.txt'): n, *f = r.split(); PROGRAMMI[n] = f
OPZ = ['-c99', '-cpu=68020', '-O2', '-Ivincludeos3:', '-INDK:']
def opz(n): return [o if o != '-O2' else '-O1' for o in OPZ] if 'gioco' in n else OPZ      # il programma principale non ha cicli pesanti: cosi' si compila in fretta
def ami(log, *a, tempo=110):
    tmp = B + '/t_' + log; os.makedirs(tmp, exist_ok=True); r = subprocess.run([sys.executable, ATT + '/run.py', B + '/' + log, str(tempo), B, *[k + '=' + tmp.replace('/', '\\') for k in ('TEMP', 'TMP', 'TMPDIR')], '--', '-A', 'vbcc=' + VC, '-A', 'vincludeos3=' + VT + '/include', '-A', 'vlibos3=' + VT + '/lib', '-A', 'NDK=' + ATT + '/ndk/Include_H', *a], capture_output=True, text=True)
    t = open(B + '/' + log, encoding='latin-1').read(); return ('exit 0' in r.stdout), r.stdout.strip(), t
def main():
    os.makedirs(B, exist_ok=True); intest = hashlib.md5()
    for d, l in ((SRC, [f for f in sorted(os.listdir(SRC)) if f.endswith('.h')]), (DATI, ['nomi.h'])):
        for f in l: b = open(d + '/' + f, 'rb').read(); intest.update(b); open(B + '/' + f, 'wb').write(b)
    male = False; prog = sys.argv[1:] or list(PROGRAMMI)
    def uno(n):
        s = n + ('.s' if os.path.exists(SRC + '/' + n + '.s') else '.c'); b = open(SRC + '/' + s, 'rb').read(); open(B + '/gioco.c', 'wb').write(open(SRC + '/gioco.c', 'rb').read()) if n == 'prova_gioco' else None; h = hashlib.md5(b + (open(SRC + '/gioco.c', 'rb').read() if n == 'prova_gioco' else b'') + intest.digest() + ' '.join(opz(n)).encode()).hexdigest(); m = B + '/' + n + '.md5'
        if os.path.exists(B + '/' + n + '.o') and os.path.exists(m) and open(m).read() == h: return True, n, '', ''
        if os.path.exists(m): os.remove(m)
        open(B + '/' + s, 'wb').write(b); ok, e, t = ami(n + '.log', VC + '/bin/vc', *opz(n), '-c', s, '-o', n + '.o')
        if ok: open(m, 'w').write(h)
        return ok, n, e, t
    f = []; [f.append(x) for p in prog for x in PROGRAMMI[p] if x not in f]
    with ThreadPoolExecutor(3) as P:
        for ok, n, e, t in P.map(uno, f):
            if e: print(n, e)
            if t.strip(): print('\n'.join(t.strip().splitlines()[:40]))
            male |= not ok
    if male: sys.exit(1)
    for p in prog:
        ok, e, t = ami(p + '.link.log', VC + '/bin/vc', *OPZ, *[x + '.o' for x in PROGRAMMI[p]], '-o', p, '-lamiga'); print(p, e, os.path.getsize(B + '/' + p) if ok else '', t.strip()[:1500])
        if not ok: sys.exit(1)
main()
