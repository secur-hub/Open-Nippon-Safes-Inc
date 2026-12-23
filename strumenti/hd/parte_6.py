import sys,subprocess; sys.path.insert(0,'strumenti'); sys.path.insert(0,'prova-hd/parte6'); from hd_base import *
from cicli import cicli
parte(6); S='prova-hd/parte6/'
HD['cicli']=cicli()

# ---------- strumenti di questa parte
def su(nome,pezzi,rr):
    """pezzi stirati su rettangoli (x0,y0,x1,y1) in unita', riferiti al punto dove il gioco mette la figura"""
    pezzi=pezzi if isinstance(pezzi,list) else [pezzi]; rr=rr if isinstance(rr,list) else [rr]*len(pezzi); atlante(nome,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,r in zip(HD[nome]['c'],rr): c[4:]=[round(r[0],2),round(r[1],2),round(r[2]-r[0],2),round(r[3]-r[1],2)]
def intero(p,r):           # rettangolo con le proporzioni del pezzo, dentro r, appoggiato in basso
    g=min((r[2]-r[0])/p.shape[1],(r[3]-r[1])/p.shape[0]); w,h=p.shape[1]*g,p.shape[0]*g; x=(r[0]+r[2]-w)/2; return (x,r[3]-h,x+w,r[3])
_altri=None
def dahd(nome,i=0):        # disegno gia' fatto da un'altra parte (ritratti, figure)
    global _altri
    if _altri is None:
        js="globalThis.window=undefined;const fs=require('fs');globalThis.HD={};for(const f of ['gioco/hd/hd.js','gioco/hd.js',...[1,2,3,4,5].map(n=>'gioco/hd/hd_'+n+'.js')])if(fs.existsSync(f))(0,eval)(fs.readFileSync(f,'utf8'));const r={};for(const k in HD)if(HD[k]&&HD[k].f&&HD[k].c)r[k]=HD[k];console.log(JSON.stringify(r))"
        _altri=json.loads(subprocess.run(['node','-e',js],capture_output=True,text=True,encoding='utf8').stdout)
    q=_altri.get(nome)
    if not q or i>=len(q['c']) or not q['c'][i]: return None
    c=q['c'][i]; a=np.asarray(Image.open(O+q['f']).convert('RGBA')); return a[c[1]:c[1]+c[3],c[0]:c[0]+c[2]]
def prosp(f,q,w,h):        # immagine portata sul quadrilatero q (alto-sinistra, alto-destra, basso-destra, basso-sinistra) dentro w x h
    H,W=f.shape[:2]; M=cv2.getPerspectiveTransform(np.float32([[0,0],[W,0],[W,H],[0,H]]),np.float32(q)); a=f.astype(np.float32); a[...,:3]*=a[...,3:]/255
    r=cv2.warpPerspective(a,M,(w,h),flags=cv2.INTER_AREA); r[...,:3]=r[...,:3]/np.maximum(r[...,3:]/255,.02); return np.clip(r,0,255).astype(np.uint8)
def rid(f,w,h): return np.asarray(Image.fromarray(f).resize((max(1,round(w)),max(1,round(h))),1))
def incolla(t,f,x,y): t.alpha_composite(Image.fromarray(f),(round(x),round(y)))
def tinta(f,r,g,b): o=f.astype(np.float32); o[...,:3]*=[r,g,b]; return np.clip(o,0,255).astype(np.uint8)
def sfuma(f,n):
    o=f.copy(); h,w=o.shape[:2]; d=np.minimum(np.minimum(np.arange(w)[None],np.arange(w)[::-1][None]),np.minimum(np.arange(h)[:,None],np.arange(h)[::-1][:,None])); o[...,3]=(o[...,3]*np.clip(d/n,0,1)).astype(np.uint8); return o
def pieno(im): return np.dstack([im,np.full(im.shape[:2],255,np.uint8)])

# ---------- Dr Ki
L=fig('drki_lato',4,2); F=fig('drki_fronte',4,2); M=fig('modello_drki',3,1)
F[0],F[1]=mi(F[0]),mi(F[1])                       # nei primi due il bastone era dall'altra parte
sei=[L[6],L[0],L[1],L[2],L[4],L[5]]; sei2=[L[0],L[1],L[2],L[4],L[5],L[6]]
ki=[M[1]]+sei+[mi(M[1])]+[mi(f) for f in sei2]+[F[0],F[2],F[3],F[4],F[6],F[7]]+L+[mi(f) for f in L]+[F[1],F[5]]; assert len(ki)==38
b=[box(f) for f in orig('personaggi','drki')]; b2=[box(f) for f in orig('personaggi','minidrki')]
def testa(o): h=o[:12,:,3]>110; x=np.where(h)[1]; return (x.min()+x.max()+1)/2
posa('drki',ki,60.5,24,63.5)
posa('minidrki',ki,28.5,8,31.5)
for n,l in (('drki',52),('minidrki',25)): HD['cammina'][n]={'fermi':[0,7,14,17],'passi':[list(range(20,28)),list(range(28,36)),[36,15,36,16],[37,18,37,19]],'lungo':l}

# ---------- ritratti
R=fig('ritr',3,1); ritratti('drki.talk',[R[0]]); ritratti('disk1/vecchio.talk',[R[1],R[1]]); ritratti('disk3/negro.talk',[R[2]])
d3=[dahd('dough.talk'),dahd('donna.talk'),dahd('dino.talk')]
if all(x is not None for x in d3): atlante('disk1/ddd.talk',d3,[(0,0,96,96)]*3,96.,'centro')
else: print('ddd.talk: manca',[n for n,x in zip(('dough','donna','dino'),d3) if x is None])

# ---------- grotta: esterno
stanza('disk1/ingressocav','ingressocav',rgb('ingressocav'),[[],[],[]])
V=fig('varie',4,2); posa('disk1/pistola',[V[3]],59,20,63.5,'centro')
for n,q in (('disk3/nigro.anim',[(V[0],68,31),(V[1],58,33),(V[2],71,31)]),): posa(n,[x[0] for x in q],[x[1] for x in q],[x[2] for x in q],74,'centro')
bf=[box(f) for f in orig('sprite','fall.anim')]; su('disk3/fall.anim',V[4:8],[intero(f,q) for f,q in zip(V[4:8],bf)])

# ---------- grotta: interno. La macchina sta in 105,7 e sale da dietro la botola
G0=rgb('grottaint'); k=G0.shape[1]/320; ky=G0.shape[0]/200
Rk=lambda x0,y0,x1,y1:('p',[(x0*k,y0*ky),(x1*k,y0*ky),(x1*k,y1*ky),(x0*k,y1*ky)])
stanza('disk1/grottaint','grottaint',G0,[[Rk(84,141.5,234,200)],[Rk(103,47,229,79.6)],[]])
Mc=taglia(chiave(S+'macchina.png')); su('disk1/cassone',Mc,(0,1,122,135))
Pz=fig('pezzi',4,2); hm,wm=Mc.shape[:2]
ix0,ix1,iy0,iy1=105+.137*122,105+.863*122,7+1+.537*134,7+1+.922*134; cx=(ix0+ix1)/2; H=iy1-iy0+1; A=(ix1-ix0)/2       # vano aperto della macchina: li' vanno le due ante
u=10
def anta(f,taglio,sin):    # sei fotogrammi: chiusa, tre aperture, di taglio, di taglio piu' stretta
    r=[]
    for a,s,z in ((1,0,0),(.72,.1,.05),(.4,.2,.08),(.2,.28,.1),(0,.26,.1),(0,.3,.1)):
        W0=round(A*u); H0=round(H*u); im=Image.new('RGBA',(W0,round(H0*1.1)))
        if a:
            w=round(A*a*u); g=prosp(f if sin else mi(f),[(0,H0*.05*(1-(z==0))),(w,H0*.05*(1-(z==0))-z*H0*.5),(w,H0*1.0+z*H0*.5),(0,H0)],max(w,1),round(H0*1.1)) if z else rid(f if sin else mi(f),w,H0); incolla(im,g,0,0)
        if s:
            t=rid(taglio,max(4,s*A*u*.55),H0*(1+z)); incolla(im,t,round(A*a*u) if a else 0,max(0,H0*.05-z*H0*.5))
        q=np.asarray(im); r.append(q if sin else mi(q))
    return r
for n,f,sin,px in (('disk1/manol',Pz[0],True,117),('disk1/manor',mi(Pz[1]),False,164)):
    q=anta(f if sin else mi(f),Pz[2],sin); x=(ix0 if sin else cx)-px; su(n,q,(x,iy0-75-.5,x+A,iy0-75-.5+H*1.1))
yo=8+.118*134; xo=105+.5*122; su('disk1/occhioni',sfuma(Pz[4],12),(xo-16.5-142,yo-6-14,xo+16.5-142,yo+6-14))
v=R[1]; hv,wv=v.shape[:2]; fondo=Image.new('RGBA',(740,230),(26,28,28,255)); t=rid(v,wv*300/hv*1.0,300); fondo.alpha_composite(Image.fromarray(t).crop((0,10,t.shape[1],240)),((740-t.shape[1])//2,0)); f=np.asarray(fondo).copy(); f[::4,:,:3]=(f[::4,:,:3]*.6).astype(np.uint8)
su('disk1/monitor',f,(105+.205*122-149,8+.262*134-45,105+.795*122-149,8+.413*134-45))
for i,(n,px,py) in enumerate((('magnetein',114,61),('katanain',157,70),('buddain',201,63))): x=105+122*(.184+.071*i); y=8+134*.478; su('disk1/'+n,Pz[5+i],(x-4.3-px,y-4.6-py,x+4.3-px,y+4.6-py))
def sbarre(h):             # grata che scende dall'alto
    e=8; a=np.zeros((h*e,66*e,4),np.uint8); prof=np.sin(np.linspace(.15,3,int(1.6*e)))
    for i in range(9):
        x=int((i*8+.2)*e); a[:,x:x+len(prof),:3]=(np.array([225,140,90])*prof[:,None]).astype(np.uint8); a[:,x:x+len(prof),3]=255
        for y in range(3): pass
    p2=np.sin(np.linspace(.15,3,2*e))[:,None,None]; a[-2*e:,:,:3]=(np.array([250,190,120])*p2).astype(np.uint8); a[-2*e:,:,3]=255; return a
for n,h in (('gratat',32),('gratab',57)): x=(ix0+ix1)/2-125; su('disk1/'+n,sbarre(h),(x-(ix1-ix0)/2+1,0,x+(ix1-ix0)/2-1,h if h<40 else iy1-76))
# prigionieri: stesso posto e altezza dell'originale, pali allungati fino in cima
Lg=fig('legati',4,2)
def legato(f,h):           # figura alta h (palo compreso fino a poco sopra la testa) piu' prolunga del palo
    s=h*u/f.shape[0]; f=rid(f,f.shape[1]*s,h*u); fetta=f[int(1.2*u):int(2.6*u)]; xs=np.where(fetta[...,3].min(0)>200)[0]; return f,fetta,xs
def gruppo(tre):
    im=Image.new('RGBA',(64*u,84*u))
    for f,h,cx0,base in tre:
        g,fetta,xs=legato(f,h); x=round(cx0*u-g.shape[1]/2); y=round(base*u-g.shape[0])
        if y>0 and len(xs): p=fetta[:,xs.min():xs.max()+1]; incolla(im,rid(np.vstack([p,p[::-1]]*6),p.shape[1],y+2*u),x+xs.min(),0)
        incolla(im,g,max(0,x),max(0,y))
    return np.asarray(im)
D1,D2,U1,U2,U3,N1,N2,P0=Lg
su('disk1/impalati',[gruppo([(n,60,45,63),(d,62,29,74),(o,61,10,84)]) for n,d,o in ((N1,U1,D1),(N2,U3,D2),(N1,U2,D1),(P0,U1,D1))],(0,0,64,84))
# bolle: la lava dello sfondo che si increspa
def increspa(nome,r,pos):
    x0,y0,x1,y1=[round(a*b) for a,b in zip(r,(k,ky,k,ky))]; z=G0[y0:y1,x0:x1].astype(np.float32); h,w=z.shape[:2]; caldo=cv2.GaussianBlur(((z[...,0]>190)&(z[...,1]>50)&(z[...,1]<235)).astype(np.float32),(0,0),3); Y,X=np.mgrid[0:h,0:w].astype(np.float32); o=[]
    for i in range(6):
        t=i/6*2*np.pi; dx=2.2*np.sin(Y/7+t)+1.4*np.sin(X/11-t); dy=1.8*np.sin(X/8+t)+1.2*np.cos(Y/6+t); q=cv2.remap(z,X+dx,Y+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)*(1+.10*np.sin(X/13+Y/9+t))[...,None]
        o.append(sfuma(np.dstack([np.clip(q,0,255),np.clip(caldo*1.4,0,1)*255]).astype(np.uint8),6))
    su(nome,o,(r[0]-pos[0],r[1]-pos[1],r[2]-pos[0],r[3]-pos[1]))
increspa('disk1/bolla1',(0,53,42,80),(5,62)); increspa('disk1/bolla2',(205,160,250,190),(240,142))

# ---------- fornace: la cassa cade nella lava, vista dall'alto
B=rgb('fornace'); stanza('disk1/fornace','fornace',B,[[],[],[]]); kf=B.shape[1]/320; kg=B.shape[0]/200
q=[(375/760*320,113/475*200),(502/760*320,265/475*200),(355/760*320,373/475*200),(222/760*320,208/475*200)]        # la bocca del forno nel dipinto
m0=Image.new('L',(B.shape[1],B.shape[0])); ImageDraw.Draw(m0).polygon([(x*kf,y*kg) for x,y in q],fill=255); a=np.dstack([B,np.asarray(m0.filter(ImageFilter.GaussianBlur(1)))]); r=(92,46,213,158); su('disk1/lava',a[round(r[1]*kg):round(r[3]*kg),round(r[0]*kf):round(r[2]*kf)],(r[0]-100,r[1]-56,r[2]-100,r[3]-56))
Fo=fig('forno',3,2); quad=lambda w,h:[(w*.52,0),(w,h*.605),(w*.48,h),(0,h*.36)]
def tetto(w,h,c=(1,1,1),e=5): W,HH=round(w*e),round(h*e); return tinta(prosp(Fo[0],[(x,y) for x,y in quad(W,HH)],W,HH),*c)
su('disk1/forno1',tetto(164,162),(0,0,164,162)); su('disk1/forno2',tetto(98,97,(1.1,.95,.9)),(0,0,98,97)); su('disk1/forno3',tetto(52,52,(1.3,.9,.8),8),(0,0,52,52))
bo=[box(f) for f in orig('sprite','forno4')]; p4=[tetto(32,32,(1.6,.8,.6),12),tetto(24,25,(1.9,.8,.5),12),tetto(19,19,(2.2,.9,.5),12),Fo[1],Fo[2],Fo[2],Fo[3],Fo[4]]
su('disk1/forno4',p4,[tuple(q) for q in bo[:3]]+[(4,4,28,28),(0,0,32,32),(-6,-6,38,38),(-7,-6,39,38),(-2,3,34,30)])
su('disk3/ouch1',Fo[5],(0,0,79,48))

fine()
