"""Ritaglia gli 8 fotogrammi dal blu, misura la stabilita' e monta Donna sulla strada HD."""
import numpy as np, subprocess
from PIL import Image, ImageFilter, ImageDraw
P='prova-hd/donna/'; im=np.asarray(Image.open(P+'camminata.png').convert('RGB')).astype(np.float32)
H,W,_=im.shape; cw,ch=W/4,H/2; fr=[]
for n in range(8):
    x0=round(n%4*cw); y0=round(n//4*ch); c=im[y0:y0+int(ch),x0:x0+int(cw)]
    m=c[...,:2].max(2); a=1-np.clip((c[...,2]-m-8)/(240-8),0,1); a=np.where(a<.06,0,a)
    bg=np.array([0,0,254.]); col=(c-(1-a[...,None])*bg)/np.maximum(a[...,None],.05); col=np.clip(col,0,255)
    col[...,2]=np.minimum(col[...,2],col[...,:2].max(2))          # toglie il riflesso blu
    fr.append(np.dstack([col,a*255]).astype(np.uint8))
def box(f,t=128): y,x=np.where(f[...,3]>t); return x.min(),y.min(),x.max()+1,y.max()+1
bs=[box(f) for f in fr]; print('altezze',[b[3]-b[1] for b in bs],'suolo',[b[3] for b in bs],'cima',[b[1] for b in bs])
def testa(f,b): return f[b[1]:b[1]+75]
hx=[]; 
for f,b in zip(fr,bs): a=testa(f,b)[...,3]>128; hx.append(np.where(a)[1].mean())
print('centro testa x',np.round(hx,1))
base=testa(fr[0],bs[0]).astype(float)
for n in range(8):
    t=np.roll(testa(fr[n],bs[n]).astype(float),round(hx[0]-hx[n]),1); m=(t[...,3]>200)&(base[...,3]>200)
    f=fr[n]; g=(f[...,3]>200)&(f[...,1]>f[...,0]*1.15)
    print(n+1,'differenza testa %.1f/255'%np.abs(t-base)[m][:,:3].mean(),'verde vestito',f[g][:,:3].mean(0).round(),'area vestito',int(g.sum()))
# montaggio
bgim=Image.open('prova-hd/prova1.png').convert('RGB'); BW,BH=bgim.size; k=BW/320
fg=Image.open('indagine/grafica/pilota/1x/03_primo_piano_livello3.png').convert('RGBA').getchannel('A').resize((BW,BH),3).filter(ImageFilter.GaussianBlur(k*.5)).point(lambda v:max(0,min(255,(v-128)*4+128)))
front=bgim.copy(); front.putalpha(fg)
s=62*k/np.mean([b[3]-b[1] for b in bs]); print('scala',round(s,3),'altezza sulla strada',round(62*k))
sp=[]
for f,b in zip(fr,bs):
    i=Image.fromarray(f).crop((0,0,f.shape[1],b[3]+2)); sp.append(i.resize((round(i.width*s),round(i.height*s)),1))
passo=300*s/8/3; feet=172*k; x=118*k; vid=[]
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{BW}x{BH}','-r','30','-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','prova-hd/donna_cammina.mp4'],stdin=subprocess.PIPE)
t=0
while x<345*k:
    i=sp[t//3%8]; o=bgim.copy(); sh=Image.new('L',(BW,BH),0)
    ImageDraw.Draw(sh).ellipse((x-14*k,feet-2.5*k,x+20*k,feet+2.5*k),fill=120); sh=sh.crop((0,int(feet-60),BW,int(feet+60))).filter(ImageFilter.GaussianBlur(7))
    o.paste((15,15,25),(0,int(feet-60)),sh); o.paste(i,(round(x-hx[0]*s),round(feet-i.height)),i); o.paste(front,(0,0),front)
    ff.stdin.write(o.tobytes()); 
    if t in (30,96): o.save(f'prova-hd/donna/scena_{t}.png')
    x+=passo; t+=1
ff.stdin.close(); print('ffmpeg',ff.wait(),'fotogrammi',t)
