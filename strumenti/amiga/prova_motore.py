"""Confronta il motore in C con quello JavaScript: registra le partite (traccia.js) e le rifa' dentro ami68x.
   python strumenti/amiga/prova_motore.py [registra]"""
import os, sys, subprocess, shutil
from concurrent.futures import ThreadPoolExecutor
QUI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(QUI, '../..'); T = R + '/amiga-prova/tracce'; ATT = (os.environ.get('AMIGA_ATTREZZI') or open(R + '/amiga-prova/attrezzi.txt').read().strip()).replace('\\', '/'); B = ATT + '/b'
P = ['prologo', 'dino', 'donna', 'dough', 'drki', 'dino caso 60', 'donna caso 60', 'dough caso 60']; os.makedirs(T, exist_ok=True); os.makedirs(B + '/dati', exist_ok=True); shutil.copy(R + '/amiga-prova/dati/nomi.json', T); shutil.copy(R + '/amiga-prova/dati/gioco.dat', B + '/dati')
if 'registra' in sys.argv:
    with ThreadPoolExecutor(3) as E:
        for r in E.map(lambda p: subprocess.run(['node', QUI + '/traccia.js', T, *p.split()], capture_output=True, text=True), P): print((r.stdout + r.stderr[-600:]).strip())
def prova(p):
    n = p.split()[0] + ('-caso' if 'caso' in p else '') + '.tra'; shutil.copy(T + '/' + n, B); r = subprocess.run([sys.executable, ATT + '/run.py', B + '/' + n + '.log', '100', B, '--', B + '/prova_motore', 'salva', n], capture_output=True, text=True); return (r.stdout.strip() + '  ' + open(B + '/' + n + '.log', encoding='latin-1').read().strip())
male = 0
with ThreadPoolExecutor(3) as E:
    for t in E.map(prova, P): print(t); male |= 'OK ' not in t
print('TUTTO UGUALE' if not male else 'CI SONO DIFFERENZE'); sys.exit(male)
