"""Avvia il gioco dentro ami68x senza finestra, con clic e tasti gia' scritti, e salva le schermate.
   python strumenti/amiga/prova_gioco.py NOME "EVENTI" [secondi] [argomenti del gioco...]      eventi come in ami68x: "3000:click:160:100;5000:snap:uno;6000:close" (millisecondi)
   Il risultato va in amiga-prova/prove/NOME/*.png ; il disco di prova e' amiga-prova/disco (programma + dati)."""
import os, sys, shutil, subprocess
from PIL import Image
QUI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); RAD = os.path.abspath(QUI + '/../..').replace('\\', '/'); P = RAD + '/amiga-prova'; ATT = open(P + '/attrezzi.txt').read().strip()
nome, eventi = sys.argv[1:3]; secondi = int(sys.argv[3]) if len(sys.argv) > 3 else 40; arg = sys.argv[4:]; prog = os.environ.get('PROGRAMMA', 'nippon_muto')
D = os.environ.get('DISCO', ATT + '/disco_' + nome); os.makedirs(D + '/dati', exist_ok=True); U = P + '/prove/' + nome; shutil.rmtree(U, ignore_errors=True); os.makedirs(U)
def porta(a, b):
    if not os.path.exists(b) or os.path.getmtime(a) != os.path.getmtime(b) or os.path.getsize(a) != os.path.getsize(b):
        if os.path.exists(b): os.remove(b)
        try: os.link(a, b)
        except OSError: shutil.copy2(a, b)
shutil.copy2(ATT + '/b/' + prog, D + '/NipponSafes')
for f in ('gioco.dat', 'testi.it', 'testi.en', 'testi.fr', 'testi.de', 'bassa.dat', 'alta.dat', 'suoni.dat', 'voci.it', 'voci.en', 'voci.fr', 'voci.de'):
    if os.path.exists(P + '/dati/' + f): porta(P + '/dati/' + f, D + '/dati/' + f)
env = ['AMI68X_EVENTS=' + eventi, 'AMI68X_SNAPDIR=' + U.replace('/', '\\')] + [k + '=' + v for k, v in os.environ.items() if k.startswith('AMI68X_')]
T = ATT + '/tmp_' + nome; os.makedirs(T, exist_ok=True); env += [k + '=' + T.replace('/', '\\') for k in ('TEMP', 'TMP', 'TMPDIR')]
r = subprocess.run([sys.executable, ATT + '/run.py', U + '/log.txt', str(secondi), D, *env, '--', *os.environ.get('OPZIONI', '-m 16').split(), 'NipponSafes', *arg], capture_output=True, text=True)
print(nome, r.stdout.strip(), r.stderr.strip()[-500:]); print(open(U + '/log.txt', encoding='latin-1').read()[-1500:])
for f in sorted(os.listdir(U)):
    if f.lower().endswith('.bmp'): i = Image.open(U + '/' + f).convert('RGB'); i.save(U + '/' + f[:-4] + '.png'); os.remove(U + '/' + f); print(f[:-4], i.size)
