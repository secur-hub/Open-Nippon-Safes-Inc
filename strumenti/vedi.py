"""Fotografa una stanza del gioco senza aprire finestre.  python -I strumenti/vedi.py uscita.png "va('dino','estmuseo',{passi:60}); return m.nome" [larghezza altezza]
Nel codice: m = motore, va(car,stanza,{inv,globali,locali,inizio,passi}), passi(n), tocca('zona'), fermo(), chiudi(). GIOCO.imp.hd=false = grafica del 1992."""
import subprocess,sys,os,urllib.parse,tempfile,shutil,re
q=os.getcwd().replace(os.sep,'/'); out=os.path.abspath(sys.argv[1]); W,H=(sys.argv[3:5]+['1280','720'])[:2] if len(sys.argv)>4 else ('1280','720')
e=next(p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',r'C:\Program Files\Microsoft\Edge\Application\msedge.exe') if os.path.exists(p)); t=tempfile.mkdtemp(prefix='nippon_vedi_')
# una sola fotografia alla volta su tutto il computer: chi arriva dopo aspetta il turno
import msvcrt,time; turno=open(os.path.join(tempfile.gettempdir(),'nippon_vedi.turno'),'a+'); fine=time.time()+240
while True:
    try: turno.seek(0); msvcrt.locking(turno.fileno(),msvcrt.LK_NBLCK,1); break
    except OSError:
        if time.time()>fine: sys.exit('troppa attesa per il turno: riprovare piu\' tardi')
        time.sleep(.5)
try:
    r=subprocess.run([e,'--headless=new','--disable-gpu','--mute-audio','--no-first-run','--user-data-dir='+t,f'--window-size={W},{H}','--virtual-time-budget=7000','--enable-logging=stderr','--screenshot='+out,f'file:///{q}/gioco/prove/vedi.html#'+urllib.parse.quote(sys.argv[2])],capture_output=True,timeout=150)
    for l in r.stderr.decode('utf8','replace').split('\n'):
        x=re.search(r'CONSOLE[^\]]*\] ?(.*)',l)
        if x: print(x.group(1)[:1500])
    print('foto',out,os.path.exists(out))
finally: shutil.rmtree(t,ignore_errors=True)
