"""Il ballo di Donna visto di fronte: dalla tavola di 16 pose (disegni/ballo_fronte.png, fondo blu) al foglio di 96 fotogrammi gioco/hd/ballo_fronte.webp.
   python3 strumenti/ballo_disegnato.py      (vuole opencv-python-headless)
Il corpo passa da una posa all'altra seguendo il movimento dei punti; braccia e mani sono staccate e girano su spalla, gomito, polso e dita (tabella G, misurata a mano sulla tavola).
I passi di profilo (disegni/ballo_passi.png) diventano gioco/hd/ballo_passi.webp: 16 pose x 4. Il giro (disegni/ballo_giro.png, 16 viste) diventa gioco/hd/ballo_giro.webp: 48 fotogrammi ogni 7,5 gradi, poi 8 + 8 dal ballo (pose 3 e 12) alle braccia lungo i fianchi.
Una tavola nuova vuole una tabella G nuova. Il ballo (PASSI, FOGLIO) sta in gioco/scheletro.js"""
import os,cv2,numpy as np
from PIL import Image
QUI=os.path.dirname(os.path.abspath(__file__))
def tinte(f):                              # f: figura premoltiplicata BGRA -> colori pieni e tinta (da -20 a 160)
    r=(f[...,:3]/np.maximum(f[...,3:],1)*255).clip(0,255).astype(np.float32); h=cv2.cvtColor(r.astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); return r,(h[...,0]+20)%180-20,h
def maschera(f):                           # i capelli: il pezzo rosso piu' grande sopra la vita
    r,H,h=tinte(f); m=((f[...,3]>150)&(H<14)&(h[...,1]>125)&(r[...,1]<.52*r[...,2])&(h[...,2]<235)).astype(np.uint8); m[235:]=0
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5))); n,E,st,c=cv2.connectedComponentsWithStats(m); m=(E==1+np.argmax(st[1:,4])).astype(np.uint8); return cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)))
def sinistra(f): return np.where(f[40:135,:,3]>128)[1].min()      # di fronte, il bordo sinistro della chioma e' quello della figura sopra le spalle
ROSSO,VERDE=np.float32([22,33,110]),np.float32([38,88,33])             # BGR: i colori di Donna nel resto del gioco
def capelli(f,largo=0,centro=None):        # stessa misura e stesso rosso in tutte le tavole. largo: larghezza voluta; centro: il punto fermo (senza: il bordo della fronte, figura girata a destra)
    m=maschera(f); ys,xs=np.where(m); r,H,h=tinte(f); med=np.median(r[(m>0)&(h[...,2]<190)],0)
    w=np.clip((13-H)/3,0,1)*np.clip((h[...,1]-90)/40,0,1)*np.clip((215-h[...,2])/45,0,1)*np.clip((250-np.arange(len(f))[:,None])/20,0,1); w*=cv2.GaussianBlur(cv2.dilate(m,np.ones((25,25))).astype(np.float32),(0,0),5)
    v=np.clip((H-35)/8,0,1)*np.clip((95-H)/8,0,1)*np.clip((h[...,1]-50)/30,0,1); g=f.copy(); g[...,:3]*=(1+w[...,None]*((ROSSO/med).clip(.6,1.5)-1))*(1+v[...,None]*((VERDE/np.median(r[(v>.9)&(f[...,3]>200)],0)).clip(.6,1.5)-1)); g[...,:3]=np.minimum(g[...,:3],g[...,3:])
    if not largo: return g
    c=xs.max() if centro is None else centro; k=largo/(c-(xs.min() if centro is None else sinistra(f))); Y,X=np.mgrid[0:f.shape[0],0:f.shape[1]].astype(np.float32); p=np.clip((225-Y)/60,0,1); p=p*p*(3-2*p); lato=np.clip((c-X)/30,0,1); return cv2.remap(g,(X+(c-X)*(1-1/k)*p*lato).astype(np.float32),Y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT).clip(0,255)
K=2; CW0,CH0=260,310
def tavola(nome,alta=0,fisso=None):                 # ritaglia le 16 figure, toglie il blu, le mette coi piedi nello stesso punto (e alte uguali, se si chiede)
    a=cv2.imread(QUI+'/disegni/'+nome).astype(np.float32); H,W=a.shape[:2]; b,g,r=a[...,0],a[...,1],a[...,2]; ex=b-np.maximum(r,g); bg=np.median(a[:8].reshape(-1,3),0); al=np.clip(1-(ex-12)/(bg[0]-max(bg[1],bg[2])-60),0,1); al[al<.06]=0
    F=(a-bg*(1-al[...,None]))/np.maximum(al[...,None],.05); F=np.clip(F,0,255); F[...,0]=np.minimum(F[...,0],np.maximum(F[...,1],F[...,2])+6); P=np.dstack([F*al[...,None],al*255])
    n,E,st,ce=cv2.connectedComponentsWithStats((al>.4).astype(np.uint8)); I=[i for i in range(1,n) if st[i,4]>6000]; assert len(I)==16; I.sort(key=lambda i:(round(ce[i][1]/(H/4)-.5),ce[i][0])); Q=[]
    for i in I:
        x,y,w,h,_=st[i]; posto=len(Q); m=E==i; yy,xx=np.where(m); piedi=yy>y+h-14; cx=(xx[piedi].min()+xx[piedi].max())/2; by=y+h; cx=fisso+(posto%4)*W/4 if fisso else cx; z=alta/h if alta else 1; solo=P*cv2.dilate(m.astype(np.uint8),np.ones((5,5)))[...,None]
        if alta: Q.append(cv2.warpAffine(solo,np.float32([[K*z,0,K*(CW0/2-cx*z)],[0,K*z,K*(CH0-6-by*z)]]),(CW0*K,CH0*K),flags=cv2.INTER_CUBIC).clip(0,255))
        else: Q.append(cv2.resize(cv2.warpAffine(solo,np.float32([[1,0,CW0/2-cx],[0,1,CH0-6-by]]),(CW0,CH0),flags=cv2.INTER_CUBIC),None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC).clip(0,255))
    return np.array(Q).astype(np.uint8).astype(np.float32)
Q=tavola('ballo_fronte.png'); n,CH,CW=Q.shape[:3]
def davanti(f):                            # di fronte: si pareggia il lato lungo della chioma, lasciandole un quarto del suo movimento
    L=263-sinistra(f); return capelli(f,78+.25*(L-78),263)
Q=np.array([davanti(f) for f in Q])
G='''107,80 86,109 106,130 120,124|156,80 178,108 159,130 147,124
107,80 89,110 108,131 122,125|154,80 177,110 162,130 149,124
107,82 86,115 90,130 115,138|156,82 178,120 179,131 161,143
106,82 95,115 72,126 74,148|155,82 163,118 190,130 199,148
107,82 95,115 61,123 57,141|156,82 163,119 195,126 217,129
107,82 93,115 58,117 36,119|155,82 168,117 202,117 224,112
107,82 92,115 54,113 29,111|156,82 172,114 210,108 235,102
106,82 88,113 51,104 27,99|155,82 175,111 210,101 235,95
107,80 86,112 48,102 25,92|156,80 175,112 210,98 235,88
105,80 90,114 50,116 28,115|154,80 168,116 203,116 228,114
106,82 94,115 61,125 46,142|156,82 164,117 191,130 211,146
105,82 90,113 69,126 71,150|154,82 175,113 181,130 170,150
106,80 82,108 74,121 84,143|156,80 183,106 175,128 162,146
105,80 79,108 91,135 107,132|154,80 183,106 163,134 145,130
106,80 80,105 101,130 117,125|155,80 179,106 161,131 144,125
105,80 82,106 103,130 118,124|154,80 177,107 160,130 143,124'''
J=np.array([[[list(map(float,p.split(','))) for p in b.split()] for b in r.split('|')] for r in G.split('\n')])*K      # posa, braccio, giunto, xy
Y,X=np.mgrid[0:CH,0:CW].astype(np.float32)
def dist(a,b):
    d=b-a; L=max(d@d,1e-3); t=((X-a[0])*d[0]+(Y-a[1])*d[1])/L; c=t.clip(0,1); return np.hypot(X-a[0]-c*d[0],Y-a[1]-c*d[1]),t
def pelle(q): b,g,r=q[...,0],q[...,1],q[...,2]; return ((r-b>45)&(g>.44*r)&(r>95)&(q[...,3]>90)).astype(np.uint8)
def stacca(i):
    q=Q[i]; sk=cv2.morphologyEx(pelle(q),cv2.MORPH_CLOSE,np.ones((9,9))); sk=cv2.dilate(sk,np.ones((5,5))); br=[]; via=np.zeros((CH,CW),np.uint8)
    for b in range(2):
        S,E,W,T=J[i,b]; d0,t0=dist(S,E); d1,_=dist(E,W); T2=W+(T-W)*1.12; d2,_=dist(W,T2)
        m=(((d0<11*K)&(t0>.25))|(d1<10*K)|(d2<13*K)); m=(m&(sk>0)).astype(np.uint8); nn,lab,st,_=cv2.connectedComponentsWithStats(m); m=(lab==1+st[1:,4].argmax()).astype(np.uint8)
        soft=cv2.GaussianBlur(m.astype(np.float32),(0,0),.8)*np.clip((t0-.25)/.2,0,1)**np.where((d1<d0)|(d2<d0),0,1); br.append(q*soft[...,None])
        via|=cv2.dilate((m&((t0>.45)|(d1<d0)|(d2<d0))).astype(np.uint8),np.ones((5,5)))
    u=q.clip(0,255).astype(np.uint8); c=cv2.inpaint(u[...,:3].copy(),via,5,cv2.INPAINT_TELEA); a=cv2.inpaint(u[...,3].copy(),via,5,cv2.INPAINT_TELEA); c=np.dstack([c,a]).astype(np.float32); c[...,:3]=np.minimum(c[...,:3],c[...,3:])
    # fuori dal busto niente resti del braccio
    lo=np.where(q[...,3]>0,1,0); return c,br
def curva(a,b,t):                       # giunti intermedi: angoli e lunghezze
    R=[a[0]*(1-t)+b[0]*t]
    for k in range(3):
        u,v=a[k+1]-a[k],b[k+1]-b[k]; A,B=np.arctan2(u[1],u[0]),np.arctan2(v[1],v[0]); D=(B-A+np.pi)%(2*np.pi)-np.pi; L=np.hypot(*u)*(1-t)+np.hypot(*v)*t; f=A+D*t; R.append(R[-1]+L*np.array([np.cos(f),np.sin(f)]))
    return np.array(R)
def piega(im,da,a):                     # porta il braccio dai giunti da ai giunti a
    P=np.zeros((3,CH,CW)); XX=np.zeros((3,CH,CW)); YY=np.zeros((3,CH,CW))
    for k in range(3):
        d,_=dist(a[k],a[k+1]); P[k]=1/(d+1.5)**5; u,v=a[k+1]-a[k],da[k+1]-da[k]; Lu,Lv=np.hypot(*u),np.hypot(*v); u,v=u/Lu,v/Lv; s=((X-a[k][0])*u[0]+(Y-a[k][1])*u[1]); s=np.where((s>0)&(s<Lu),s*Lv/Lu,np.where(s<=0,s,s-Lu+Lv)); w=-(X-a[k][0])*u[1]+(Y-a[k][1])*u[0]
        XX[k]=da[k][0]+s*v[0]-w*v[1]; YY[k]=da[k][1]+s*v[1]+w*v[0]
    P/=P.sum(0); return cv2.remap(im,(XX*P).sum(0).astype(np.float32),(YY*P).sum(0).astype(np.float32),cv2.INTER_LINEAR)
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(0); dis.setVariationalRefinementIterations(10); gr=lambda q:cv2.cvtColor((q[...,:3]+(255-q[...,3:])*np.float32([.9,.1,.1])).clip(0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY)
def sopra(a,b): return b+a*(1-b[...,3:]/255)
import sys; SOLO='giro' in sys.argv      # 'giro': rifa' solo il giro e i passi
if not SOLO:
    C=[stacca(i) for i in range(n)]; N=6; T=[]
    for i in range(n):
        j=(i+1)%n; (cp,bp),(cq,bq)=C[i],C[j]; u,v=dis.calc(gr(cp),gr(cq),None),dis.calc(gr(cq),gr(cp),None)
        for h in range(N):
            t=h/N
            if h==0: T.append(Q[i]); continue
            w=lambda s,fl,k:cv2.remap(s,X-fl[...,0]*k,Y-fl[...,1]*k,cv2.INTER_LINEAR); s=t*t*(3-2*t); o=w(cp,u,t)*(1-s)+w(cq,v,1-t)*s; f=float(t>=.5)
            for b in range(2): g=curva(J[i,b],J[j,b],t); o=sopra(o,piega(bp[b],J[i,b],g)*(1-f)+piega(bq[b],J[j,b],g)*f)
            T.append(o)
    T=np.array(T).clip(0,255).astype(np.uint8)
if not SOLO:
    LX,LY=232,300; o=Image.new('RGBA',(12*LX,8*LY))
    for i in range(96): o.paste(Image.fromarray(T[i][...,[2,1,0,3]].copy(),'RGBa').resize((260,310),Image.LANCZOS).convert('RGBA').crop((14,10,246,310)),(i%12*LX,i//12*LY))
    o.save(QUI+'/../gioco/hd/ballo_fronte.webp',quality=70,method=6,alpha_quality=85)

# ---- il giro
V=tavola('ballo_giro.png',288); V=[davanti(V[0])]+[capelli(V[i],l) for i,l in ((1,0),(2,122),(3,122),(4,120),(5,117),(6,119),(7,127))]
V=np.array(V+[f[:,::-1] for f in V[7:0:-1]]); GRADI=[0,20,43,84,96,125,152,180,187.5,208,235,264,276,317,340,360]      # la seconda meta' e' la prima allo specchio: cosi' da destra e da sinistra Donna e' identica
def moto(p,q):                             # movimento dei punti da p a q, reso morbido: niente strappi fra una parte e l'altra
    f=dis.calc(gr(p),gr(q),None); a=(p[...,3:]>60).astype(np.float32)+.02; return cv2.GaussianBlur(f*a,(0,0),7)/cv2.GaussianBlur(a,(0,0),7)[...,None]
w=lambda s,fl,k:cv2.remap(s,X-fl[...,0]*k,Y-fl[...,1]*k,cv2.INTER_LINEAR); R=[]
for i in range(48):
    g=i*7.5; j=max(q for q in range(15) if GRADI[q]<=g); t=(g-GRADI[j])/(GRADI[j+1]-GRADI[j]); p,q=V[j],V[(j+1)%15]
    if t<.02: R.append(p); continue
    u,v=moto(p,q),moto(q,p); f=float(t>=.5); R.append(w(p,u,t)*(1-f)+w(q,v,1-t)*f)
fianchi=np.array([[[103.8,83],[98,131],[90.2,167],[90,186]],[[158.2,83],[165,131],[171.8,167],[172,186]]])*K; g0=Q.copy(); Q=np.concatenate([Q,V[:1]]); J=np.concatenate([J,fianchi[None]]); (c1,b1)=stacca(16)
for da in (3,12):
    c0,b0=stacca(da); u,v=dis.calc(gr(c0),gr(c1),None),dis.calc(gr(c1),gr(c0),None)
    for h in range(8):
        t=h/7; s=t*t*(3-2*t); f=float(t>=.5); o=w(c0,u,t)*(1-s)+w(c1,v,1-t)*s
        for b in range(2): a=curva(J[da,b],J[16,b],t); o=sopra(o,piega(b0[b],J[da,b],a)*(1-f)+piega(b1[b],J[16,b],a)*f)
        R.append(Q[da] if h==0 else V[0] if h==7 else o)
R=np.array(R).clip(0,255).astype(np.uint8); LW=150; o=Image.new('RGBA',(16*LW,4*300))
for i in range(64): o.paste(Image.fromarray(R[i][...,[2,1,0,3]].copy(),'RGBa').resize((260,310),Image.LANCZOS).convert('RGBA').crop((130-LW//2,10,130+LW//2,310)),(i%16*LW,i//16*300))
o.save(QUI+'/../gioco/hd/ballo_giro.webp',quality=70,method=6,alpha_quality=85)

# ---- i passi di profilo: 16 pose, 4 passaggi l'una; ogni posa resta al suo posto rispetto al corpo
P=np.array([capelli(f,122) for f in tavola('ballo_passi.png',288,151)]); R=[]
for i in range(16):
    p,q=P[i],P[(i+1)%16]; u,v=moto(p,q),moto(q,p)
    for t in (0,.25,.5,.75): R.append(p if not t else w(p,u,t) if t<.5 else w(q,v,1-t))
LW=170; o=Image.new('RGBA',(16*LW,4*300))
for i in range(64): o.paste(Image.fromarray(R[i].clip(0,255).astype(np.uint8)[...,[2,1,0,3]].copy(),'RGBa').resize((260,310),Image.LANCZOS).convert('RGBA').crop((130-LW//2,10,130+LW//2,310)),(i%16*LW,i//16*300))
o.save(QUI+'/../gioco/hd/ballo_passi.webp',quality=70,method=6,alpha_quality=85)
