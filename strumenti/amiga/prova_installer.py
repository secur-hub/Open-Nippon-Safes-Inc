"""Prova dell'installazione con un Installer vero, dentro ami68x (serve un proprio disco di Workbench con l'Installer: qui se ne usa una COPIA).
   python strumenti/amiga/prova_installer.py NOME "EVENTI" [secondi]       ambiente: INSTALLER=DH0:MUI/Installer433  WB=copia del disco  LINGUA_WB=italiano|français|deutsch
   Installa dall'archivio dentro una copia del disco di Workbench, poi rilegge il disco e confronta i file."""
import os, sys, subprocess, shutil, glob, struct, re
from PIL import Image
QUI = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); P = os.path.abspath(QUI + '/../../amiga-prova').replace('\\', '/'); ATT = open(P + '/attrezzi.txt').read().strip(); nome, ev = sys.argv[1:3]; sec = sys.argv[3] if len(sys.argv) > 3 else '40'
D = ATT + '/ins/' + nome; shutil.rmtree(D, ignore_errors=True); os.makedirs(D + '/env'); open(D + '/env/Language', 'wb').write(os.environ.get('LINGUA_WB', 'english').encode('latin-1') + b'\n'); U = P + '/prove/' + nome; shutil.rmtree(U, ignore_errors=True); os.makedirs(U); w = U.replace('/', '\\'); t = D.replace('/', '\\')
if os.environ.get('ESTRAI', '1') == '1':      # l'archivio appena fatto, estratto da capo (ESTRAI=0 per saltare)
    shutil.rmtree(ATT + '/ins/lha', ignore_errors=True); os.makedirs(ATT + '/ins/lha'); shutil.copy(P + '/uscita/NipponSafes-Amiga.lha', ATT + '/ins/n.lha'); subprocess.run([sys.executable, ATT + '/run.py', ATT + '/ins/x.txt', '60', ATT + '/ins', '--', '-X', 'n.lha', 'lha'], capture_output=True)
wb = D + '/wb.hdf'; shutil.copy(os.environ.get('WB', ATT + '/wb/wb31.hdf'), wb); r = subprocess.run([sys.executable, ATT + '/run.py', U + '/log.txt', sec, ATT + '/ins/lha', 'AMI68X_EVENTS=' + ev, 'AMI68X_SNAPDIR=' + w, 'TEMP=' + t, 'TMP=' + t, *[k + '=' + v for k, v in os.environ.items() if k.startswith('AMI68X_')], '--', '-m', '32', '-n', '-w', '-M', 'DH0=' + wb, *(['-A', 'ENV=' + D + '/env'] if 'LINGUA_WB' in os.environ else []), '-A', 'Archivio=' + ATT + '/ins/lha', os.environ.get('INSTALLER', 'DH0:MUI/Installer433'), 'Archivio:NipponSafes-Installa/Installa'], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip()[-300:]); print(open(U + '/log.txt', encoding='latin-1').read()[-1500:]); f = sorted(glob.glob(U + '/*.bmp'), key=os.path.getmtime); im = []
for b in f: i = Image.open(b).convert('RGB'); i.save(b[:-4] + '.png'); os.remove(b); im.append(i); print(os.path.basename(b)[:-4], i.size)
if im:
    l, h = max(i.width for i in im), max(i.height for i in im); c = min(3, len(im)); o = Image.new('RGB', (c * l, -(-len(im) // c) * h))
    for k, i in enumerate(im): o.paste(i, (k % c * l, k // c * h))
    o.save(U + '/foglio.png')
def leggi(f):      # i file del cassetto NipponSafes scritti dall'Installer nel disco, confrontati con quelli dell'archivio
    d = open(f, 'rb').read(); g = lambda b, o: struct.unpack_from('>I', d, b * 512 + (o if o >= 0 else 512 + o))[0]; nome = lambda b: d[b * 512 + 433:b * 512 + 433 + d[b * 512 + 432]].decode('latin-1')
    def dati(b):
        n = g(b, -188); q = []; t = b
        while t: q += [g(t, 24 + 4 * (71 - i)) for i in range(g(t, 8))]; t = g(t, -8)
        return b''.join(d[x * 512:x * 512 + 512] for x in q)[:n]
    def giro(b, pre, o):
        for i in range(72):
            k = g(b, 24 + 4 * i)
            while k:
                if g(k, -4) == 2: giro(k, pre + nome(k) + '/', o) if pre or nome(k) == 'NipponSafes' else None
                elif pre or nome(k).startswith('Nippon'): o[pre + nome(k)] = dati(k)
                k = g(k, -16)
        return o
    return giro(len(d) // 1024, '', {})
for k, v in sorted(leggi(wb).items()):
    q = ATT + '/ins/lha/NipponSafes-Installa/' + (k.split('/', 1)[1] if '/' in k else 'Cassetto.info'); print('%-32s %9d %s' % (k, len(v), 'uguale' if os.path.exists(q) and open(q, 'rb').read() == v else 'diverso' + (str(re.findall(rb'(?:LINGUA|SCHERMO|MODO)=[^\0]*', v)) if k.endswith('.info') else '')))
