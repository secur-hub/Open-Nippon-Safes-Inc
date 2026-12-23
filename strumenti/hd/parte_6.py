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

# ---------- titoli: sfondi. Le maschere originali seguono gia' il disegno, qui diventano contorni lisci
from PIL import ImageFont
def contorni(nome,l,W,H):
    f=f'gioco/orig/maschera_{nome}_{l}.png'
    if not os.path.exists(f): return []
    a=np.asarray(Image.open(f).convert('RGBA'))[...,3]; a=cv2.GaussianBlur(cv2.resize(a,(W,H),interpolation=cv2.INTER_LINEAR),(0,0),W/320*.6); c,_=cv2.findContours((a>127).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    return [('p',[(int(x),int(y)) for x,y in q[:,0]]) for q in c if len(q)>2]
for n in ('title1','title2','title3'): B=rgb(n); stanza('disk1/'+n,n,B,[contorni(n,l,B.shape[1],B.shape[0]) for l in range(3)])
for n in ('titledesk','intro'): stanza('disk1/'+n,n,rgb(n),[[],[],[]])
nero=np.zeros((1000,1600,3),np.uint8); stanza('disk1/title4','title4',nero,[[],[],[]]); stanza('disk4/final','final',nero,[[],[],[]])

# ---------- titoli: scritte
F_='C:/Windows/Fonts/'; carattere=lambda f,n:ImageFont.truetype(F_+f,n)
def parola(s,f='ariblk.ttf',c=(255,255,255),orlo=0):
    q=carattere(f,200); b=q.getbbox(s,stroke_width=orlo); im=Image.new('RGBA',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(im).text((-b[0],-b[1]),s,font=q,fill=c+(255,),stroke_width=orlo,stroke_fill=(70,72,80,255)); return np.asarray(im)
def due(a,b,w=640,h=640):
    im=Image.new('RGBA',(w,h)); g=int(h*.485)
    for i,s in enumerate((a,b)): incolla(im,rid(parola(s,orlo=5),w,g),0,i*(h-g))
    return np.asarray(im)
su('disk1/smart',due('SM','ART'),(2,3,76,76)); su('disk1/sexy',due('SE','XY'),(2,3,76,76)); su('disk1/sucker',due('SUC','KER'),(4,3,77,76))
Lo=np.asarray(Image.open('prova-hd/logo/logo2.png').convert('RGB')).astype(np.float32)          # le stesse lettere del menu
def logo(x0,x1,r=(77,310)):
    z=Lo[r[0]:r[1],x0:x1]; al=np.clip((z[...,0]-75)/90,0,1); return taglia(np.dstack([np.clip(z*(1+.25*(1-al[...,None])),0,255),al*255]).astype(np.uint8))
su('disk1/nippon',logo(70,738),(1,1,152,56)); su('disk1/safes',logo(778,1475),(7,1,160,56))
Le=fig('lettere',4,2)
for n,i,r in (('e',0,(0,0,21,29)),('k',1,(0,0,22,29)),('esc',2,(0,0,16,27)),('and',3,(1,1,32,31)),('inc',4,(3,1,15,28)),('boink',5,(2,3,59,55))): su('disk1/'+n,Le[i],intero(Le[i],r))
su('disk1/cuoricino',[Le[6]]*3+[Le[7]]*3,[(5,5,11,10.5),(3,4,13,12.7),(2,2,15,13),(5,5,11,11),(3,3,13,13),(0,0,15,15)])

# ---------- titoli: il blocco di pietra in tre pezzi, quello di mezzo cade nel vuoto
Bl=taglia(chiave(S+'blocco.png')); hb,wb=Bl.shape[:2]; yb=.27*hb
def parte_blocco(t0,b0,t1,b1):       # tagli obliqui sulla faccia di sopra, diritti e scheggiati davanti
    m=Image.new('L',(wb,hb)); r=np.random.RandomState(5); bordo=lambda t,b:[(t*wb,0),(b*wb,yb)]+[(b*wb+r.randint(-4,5),y) for y in np.linspace(yb+20,hb,14)]
    ImageDraw.Draw(m).polygon(bordo(t0,b0)+bordo(t1,b1)[::-1],fill=255); o=Bl.copy(); o[...,3]=np.minimum(o[...,3],np.asarray(m)); return o
a,b,c=parte_blocco(-.05,-.05,.462,.335),parte_blocco(.462,.335,.665,.605),parte_blocco(.665,.605,1.05,1.05); lati=np.asarray(Image.alpha_composite(Image.fromarray(a),Image.fromarray(c)))
su('disk1/gamedesign1',lati,(1,3,167,55)); su('disk1/gamedesign2',b,(1-61,3,167-61,55))

# ---------- titoli: scrivania
Ma=fig('mani',2,1); D,Sx=Ma; e=.78*500/1774; tip=np.where(D[...,3]>120); ty=tip[0][tip[1]<tip[1].min()+6].mean(); su('disk1/righthand',D,(1,19-ty*e,1+D.shape[1]*e,19+(D.shape[0]-ty)*e))
e=126/Sx.shape[1]; su('disk1/lefthand',Sx,(0,2,126,2+Sx.shape[0]*e))
Fo=rgb('disegno').astype(np.float32); carta=np.percentile(Fo.reshape(-1,3),80,0); lum=(Fo/carta).mean(2); al=np.clip((1-lum)*1.25-.03,0,1); mat=np.dstack([np.full(Fo.shape,1.)*[52,48,50],al*255]).astype(np.uint8)
im=Image.new('RGBA',(176*8,94*8)); d=ImageDraw.Draw(im); sx,sy=Fo.shape[1]/528,Fo.shape[0]/282
for x in (7,58,109,160): d.line([(x*8,0),(x*8+3,94*8)],fill=(60,56,58,150),width=4)
for y in (4,85): d.line([(4*8,y*8),(169*8,y*8+2)],fill=(60,56,58,150),width=4)
for x0,y0,x1,y1,r in ((55,8,136,275,(21,16,44,80)),(195,6,332,275,(68,16,102,80)),(395,10,475,275,(121,16,151,80))):
    q=mat[round(y0*sy):round(y1*sy),round(x0*sx):round(x1*sx)]; r=intero(q,(r[0]-6,r[1],r[2]+6,r[3])); incolla(im,rid(q,(r[2]-r[0])*8,(r[3]-r[1])*8),r[0]*8,r[1]*8)
su('disk1/drawing',np.asarray(im),(0,0,176,94))

# ---------- titoli: figure
Ti=fig('titfig',6,2); Te=fig('telo',3,1)
for n,i,r in (('telo1',0,(1,0,133,98)),('telo2',1,(0,0,130,66)),('telo3',2,(2,0,133,29))): su('disk1/'+n,Te[i],r)
su('disk1/ride',Ti[:4],[intero(f,(0,1,47,63)) for f in Ti[:4]]); su('disk1/salta',Ti[4:7],[intero(f,q) for f,q in zip(Ti[4:7],[(12,0,50,63),(10,8,48,63),(6,18,44,63)])]); su('disk1/boh',Ti[8],intero(Ti[8],(0,0,48,63)))
su('disk1/caduta',Ti[11],intero(Ti[11],(1,3,59,61)))
def col_grido(f):          # nell'originale accanto alla testa c'e' scritto cosi'
    h,w=f.shape[:2]; im=Image.new('RGBA',(w,h)); incolla(im,f,0,0); g=parola('OUCH!',orlo=14); k_=h*.13/g.shape[0]; o=Image.new('RGBA',(int(w*1.45),h)); o.alpha_composite(im); incolla(o,rid(g,g.shape[1]*k_,h*.13),w*.80,h*.01); return np.asarray(o)
r0=intero(Ti[9],(0,1,48,48)); r1=intero(Ti[10],(0,1,48,48)); g1=col_grido(Ti[10]); su('disk1/seduto',[Ti[9],g1],[r0,(r1[0],r1[1],r1[0]+(r1[2]-r1[0])*1.45,r1[3])])
def come(nome,di,ff):      # stessi disegni della camminata, senza copiarli
    q=dahd(di,0)
    if q is None: print('manca',di); return
    HD[nome]={'f':_altri[di]['f'],'c':[_altri[di]['c'][i] for i in ff]}
come('disk1/dinor','dino',[0,1,2,3,4,5,6,14,17]); come('disk1/donnar','donna',[1,2,3,4,5,6,7,8,18]); come('disk1/doughr','dough',[0,1,2,3,4,5,6,14])
def quadretto(f,tinta_):
    im=Image.new('RGBA',(680,680),(150,28,26,255)); d=ImageDraw.Draw(im); d.rectangle((0,0,679,679),outline=(120,160,205,255),width=7); d.rectangle((26,26,653,653),fill=tinta_+(255,),outline=(28,10,10,255),width=5)
    for x in (26,654): l=Image.new('RGBA',(680,680)); ImageDraw.Draw(l).ellipse((x-110,-85,x+110,135),fill=(220,226,236,170)); im.paste(l.filter(ImageFilter.GaussianBlur(14)),(0,0),l.filter(ImageFilter.GaussianBlur(14))) if False else im.alpha_composite(l.filter(ImageFilter.GaussianBlur(14)))
    f=taglia(f); s=620/max(f.shape[:2]); f=rid(f,f.shape[1]*s,f.shape[0]*s); dentro_=Image.new('RGBA',(680,680)); incolla(dentro_,f,(680-f.shape[1])/2,652-f.shape[0]); m=Image.new('L',(680,680)); ImageDraw.Draw(m).rectangle((31,31,648,648),fill=255); im.paste(Image.alpha_composite(im,dentro_),(0,0),m); return np.asarray(im)
su('disk1/facce',[quadretto(dahd(n),c) for n,c in (('donna.talk',(52,54,62)),('dough.talk',(40,48,78)),('dino.talk',(74,60,60)))],(0,0,85,85))
def smorfia(f,P):          # la stessa faccia con bocca e sopracciglia spostate di poco
    h,w=f.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float32); dx=np.zeros((h,w),np.float32); dy=dx.copy()
    for cx,cy,rx,ry,ax,ay in P: g=np.exp(-((X-cx)/rx)**2-((Y-cy)/ry)**2); dx+=ax*g; dy+=ay*g
    return cv2.remap(f.astype(np.float32),X-dx,Y-dy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0,255).astype(np.uint8)
f=smorfia(Ti[9],[(145,43,3.5,4,-1.8,-3.6),(161,41,3.5,4,1.8,-3.4),(153,42,4,3,0,1.6),(158,11,9,4,0,-2.4),(139,13,7,3.5,.8,1.6)]); e=(r0[2]-r0[0])/f.shape[1]      # sta sopra Dino seduto, 16 unita' a destra
su('disk1/faccetta',f[:62,122:175],(r0[0]+122*e-16,r0[1],r0[0]+175*e-16,r0[1]+62*e))

# ---------- ultimo foglio: un monaco, il volto sul monitor (inventato), tre icone
if os.path.exists(S+'ultimi.png'):
    U=fig('ultimi',3,2); icone(dict(CRAVATTA=U[3],TOPO=taglia(chiave(S+'topo.png')),CIONDOLO=U[5]))
    v=U[1]; v=v[:int(v.shape[0]*.86)]; s=640/v.shape[1]; v=rid(v,640,v.shape[0]*s); im=Image.new('RGBA',(640,480),(150,156,190,255)); im.alpha_composite(Image.fromarray(v).crop((0,0,640,480))); z=np.asarray(im.convert('L')).astype(np.float32)/255; z=np.dstack([z*175+70,z*180+72,z*170+100]); z[::5]*=.8; z[1::5]*=.9
    su('disk1/kos',prosp(pieno(np.clip(z,0,255).astype(np.uint8)),[(0,0),(639,20),(639,479),(0,425)],640,480),(1,1,79,59))

    # ---------- titoli di coda: medaglie con i ritratti veri del gioco
    CAST=[('Il Dottor Buoz','disk4/rice1'),('La Cassiera','disk4/cassiera'),('Passante','disk3/pazza1'),('Il Priore','disk2/monaco1'),('Fratello Shinpui','disk2/monaco2'),('Fratello Baka',0),('Passante','disk3/pazza2'),('Passante','disk3/pazza3'),("L'Imperatore",'disk2/imperatore'),('Passante','disk3/passa1'),('La Geisha','passa2'),
     ('Lo Studente','disk3/passa3'),('La Segretaria','disk4/segretaria'),('Il Segretario','disk3/segretario'),('Il Suicida','disk2/suicida'),('Apollo il Gorilla',R[2]),('Josko il Barman','disk3/barman'),('Il Losco Max','disk3/maxkos'),('Il Signor Bemutsu','disk3/bemutsu'),('Il Dottor Ki',R[0]),('Il Losco figuro','disk3/losco'),("Kos 'O Professore",('disk3/maxkos',1)),
     ('Il Poliziotto','disk3/police'),('Il Taxista','disk3/taxista'),("L' Uccello",'disk2/uccello'),('Il Direttore','disk2/direttore'),('Il Portiere','disk4/portiere'),("Figaro L' Estetista",'disk4/figaro'),('Mister Y','disk2/sento'),("L' Annunciatore",'disk3/tele'),('Il Cuoco','disk4/cuoco'),("Chan L'Onesto",'disk3/chan'),('Il Giocatore di Pacinko','disk2/giocatore'),
     ('Secondo il Secondino','disk3/secondo'),('Il Giornalaio','giornalaio'),("L' Inserviente",'disk3/guanti'),('Passante','disk4/cameriera'),('Il Guru','disk2/guru'),('Il Guardiano del Museo','guardiano'),('Il Punk','disk3/punk'),('La Punkina','disk4/punks'),('Il Punk',('disk4/punks',1)),('','disk3/tele'),('','disk2/sento')]
    def medaglia(f):
        n=368; y,x=np.mgrid[0:n,0:n]-n/2+.5; q=np.hypot(x,y)/(n/2); luce=np.clip(.62-.38*(x+y)/n*1.4,0,1); an=np.sin(np.clip((q-.88)/.12,0,1)*np.pi); t=np.clip(95+130*an*luce+25*luce,0,255); fondo=np.clip(105-50*(y/n+.5),30,110)
        f=taglia(f); h=int(min(f.shape[0],f.shape[1]*1.12)); f=f[:h]; s=n*.90/max(f.shape[0],f.shape[1]*.82); f=rid(f,f.shape[1]*s,f.shape[0]*s); im=Image.new('RGBA',(n,n)); incolla(im,f,(n-f.shape[1])/2,n*.965-f.shape[0]) if f.shape[1]<=n else incolla(im,f[:,(f.shape[1]-n)//2:(f.shape[1]-n)//2+n],0,n*.965-f.shape[0])
        z=np.asarray(im).astype(np.float32); g=z[...,:3]@[.35,.5,.15]; a_=z[...,3]/255; g=np.clip((g-20)*1.12,0,255)*a_+fondo*(1-a_); g=np.where(q>.88,t,g*np.clip((.90-q)*14,.35,1)); return np.dstack([g,g,g*1.02,np.clip((1-q)*n/2,0,1)*255]).clip(0,255).astype(np.uint8)
    def nome_(s):          # maiuscoletto, come nell'originale
        A_,b_=carattere('bahnschrift.ttf',92),carattere('bahnschrift.ttf',70)
        for q in (A_,b_): q.set_variation_by_axes([700,87])
        x=6; im=Image.new('RGBA',(1300,112)); d=ImageDraw.Draw(im); precede=' '
        for ch in s:
            q=A_ if ch.isupper() else b_; d.text((x,96),ch.upper(),font=q,fill=(255,255,255,255),anchor='ls'); x+=q.getlength(ch.upper())+3
        a_=np.asarray(im); b0=box(a_) if s else (0,20,8,36); return (a_ if s else np.full(a_.shape,(0,0,0,255),np.uint8))[b0[1]:b0[3],b0[0]:b0[2]],(1+b0[0]/8,b0[1]/8,1+b0[2]/8,b0[3]/8)
    for g in range(4):
        z=CAST[g*11:g*11+11]; m=[]
        for _,q in z: q=U[0] if isinstance(q,int) else q if isinstance(q,np.ndarray) else dahd(q[0]+'.talk',q[1]) if isinstance(q,tuple) else dahd(q+'.talk'); m.append(medaglia(q))
        su(f'disk4/faccette{g+1}',m,(0,0,46,46)); w=[nome_(s) for s,_ in z]; su(f'disk4/scritte{g+1}',[q for q,_ in w],[r for _,r in w])
fine()
