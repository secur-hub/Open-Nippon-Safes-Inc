"""Suoni nuovi della strada, sintetizzati da zero (nessun campione altrui)."""
import numpy as np,soundfile as sf
R=44100; g=np.random.default_rng(5); O='gioco/audio/nuovo_'
t=lambda s: np.arange(int(R*s))/R
def filtro(x,lo,hi):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/R); F*=1/(1+(lo/np.maximum(f,1))**4)*1/(1+(f/hi)**4); return np.fft.irfft(F,len(x))
def norma(x,p): return x/np.abs(x).max()*p
def salva(n,x,p): sf.write(O+n,norma(x,p).astype(np.float32),R); print(n,x.shape,'picco',p,'rms %.4f'%np.sqrt((norma(x,p)**2).mean()))
# ambiente: 24 s che si chiudono su se stessi (il filtro nel dominio delle frequenze e' gia' ciclico)
D=24; n=R*D; T=np.arange(n)/R; L=[]
for c in range(2):
    x=norma(filtro(g.normal(size=n),35,170),.5)*(1+.35*np.sin(2*np.pi*T*2/D+c))            # traffico lontano
    voci=norma(filtro(g.normal(size=n),260,1100),.16)*(1+.5*np.sin(2*np.pi*T*7/D+2*c)*np.sin(2*np.pi*T*3/D)); x+=voci     # brusio
    for q,(ini,dur) in enumerate(((3,5),(13.5,6))):                                          # due auto che passano
        w=np.exp(-((T-ini-dur/2)/(dur/4.5))**2); pan=.5+.5*np.sin((T-ini-dur/2)/(dur/3))*(1 if c else -1); x+=norma(filtro(g.normal(size=n),90,620),.55)*w*np.clip(pan,.1,1)
    L.append(x)
amb=np.stack(L,1)
for k in range(8):                                                                           # semaforo pedonale "pio"
    i=int((8+k*.62)*R); s=t(.11); f=1950 if k%2==0 else 1500; amb[i:i+len(s)]+=(np.sin(2*np.pi*(f*s-900*s**2))*np.sin(np.pi*s/.11)*.05)[:,None]
salva('strada.wav',amb,.5); import subprocess,os; subprocess.run(['ffmpeg','-v','error','-y','-i',O+'strada.wav','-c:a','libvorbis','-q:a','5',O+'strada.ogg'],check=True); os.remove(O+'strada.wav')
for k in range(4):                                                                           # tacchi
    s=t(.13); f=[1350,1500,1280,1430][k]; x=np.sin(2*np.pi*f*s)*np.exp(-s*95)*.5+filtro(g.normal(size=len(s)),900,5200)*np.exp(-s*140)+np.sin(2*np.pi*170*s)*np.exp(-s*60)*.5; salva(f'passo{k}.wav',x,.5)
s=t(.9); x=sum(a*np.sin(2*np.pi*f*s)*np.exp(-s*d) for a,f,d in((1,4210,7),(.7,6830,9),(.5,9140,12),(.4,2890,10))); y=np.zeros_like(x); y+=x; k=int(.085*R); y[k:]+=x[:-k]*.6; y*=np.minimum(1,s/.002); salva('moneta.wav',y,.4)
s=t(.42); e=np.abs(filtro(g.normal(size=len(s)),3,24)); x=filtro(g.normal(size=len(s)),1400,8000)*(.15+e/e.max())*np.sin(np.pi*s/.42)**.6; salva('carta.wav',x,.4)
s=t(.22); f=520+520*s/.22; x=np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*s/.22)**1.5; salva('preso.wav',x,.35)
s=t(.07); x=np.sin(2*np.pi*(430*s+1400*s**2))*np.exp(-s*45)*np.minimum(1,s/.003); salva('tocco.wav',x,.3)
s=t(.2); x=np.sin(2*np.pi*(210*s-260*s**2))*np.exp(-s*16)*np.minimum(1,s/.004); salva('niente.wav',x,.35)
