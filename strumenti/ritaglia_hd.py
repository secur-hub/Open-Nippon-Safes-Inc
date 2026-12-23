"""Ritaglia i disegni HD dal fondo blu e li appoggia sui fotogrammi originali. Scrive gioco/hd/*.webp e gioco/hd/hd.js"""
import json,os,re
import numpy as np
from PIL import Image,ImageFilter
G='indagine/grafica/'; S='prova-hd/gen/'; O='gioco/hd/'; os.makedirs(O,exist_ok=True)
# non ricomprime le immagini rimaste uguali dall'ultima volta
import hashlib,atexit
IMP='prova-hd/impronte.json'; impronte=json.load(open(IMP)) if os.path.exists(IMP) else {}; _save=Image.Image.save
def salva(im,f,**k):
    h=hashlib.md5(im.tobytes()+repr((im.size,im.mode,sorted(k.items()))).encode()).hexdigest()
    if impronte.get(f)!=h or not os.path.exists(f): _save(im,f,**k); impronte[f]=h
Image.Image.save=salva; atexit.register(lambda: json.dump(impronte,open(IMP,'w')))
cat=json.load(open(G+'catalogo.json',encoding='utf8'))['immagini']
def chiave(path):
    c=np.asarray(Image.open(path).convert('RGB')).astype(np.float32); m=c[...,:2].max(2)
    a=1-np.clip((c[...,2]-m-8)/232,0,1); a=np.where(a<.06,0,a); col=(c-(1-a[...,None])*np.array([0,0,254.]))/np.maximum(a[...,None],.05); col=np.clip(col,0,255)
    import cv2
    fondo=((c[...,2]>190)&(m<70)).astype(np.uint8); orlo=cv2.dilate(fondo,np.ones((7,7)))>0      # trasparenza solo vicino al blu puro
    a=np.where(orlo,a,1); col=np.where(orlo[...,None],col,c); b=orlo&(a<.98); col[...,2]=np.where(b,np.minimum(col[...,2],col[...,:2].max(2)),col[...,2])
    return np.dstack([col,a*255]).astype(np.uint8)
def celle(a,nx,ny):
    H,W=a.shape[:2]; r=[]
    for y in range(ny):
        for x in range(nx): r.append(a[round(y*H/ny):round((y+1)*H/ny),round(x*W/nx):round((x+1)*W/nx)])
    return r
def pezzi_interi(a,nx,ny):
    """come celle(), ma segue i contorni: un disegno che sconfina nella cella accanto resta intero e non sporca la vicina"""
    import cv2
    H,W=a.shape[:2]; n,lab,st,ce=cv2.connectedComponentsWithStats((a[...,3]>60).astype(np.uint8)); r=[]
    casa=[-1]+[int(ce[k][1]//(H/ny))*nx+int(ce[k][0]//(W/nx)) if st[k][4]>40 else -1 for k in range(1,n)]; casa=np.array(casa)[lab]
    for q in range(nx*ny):
        b=a.copy(); m=cv2.dilate((casa==q).astype(np.uint8),np.ones((5,5)))>0; b[~m]=0; r.append(b)
    return r
def box(f,t=110):
    y,x=np.where(f[...,3]>t); return int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1
def taglia(f): b=box(f); return f[b[1]:b[3],b[0]:b[2]]
def specchia(f): return f[:,::-1]
def orig(tipo,nome):
    i=[k for k in cat if k['tipo']==tipo and os.path.basename(k['png'])[:-4]==nome][0]; im=np.asarray(Image.open(G+i['png']).convert('RGBA')); c=i.get('colonne',1)
    return [im[n//c*i['h']:(n//c+1)*i['h'],n%c*i['w']:(n%c+1)*i['w']] for n in range(i['frames'])]
HD={}
def testa_x(f): h=max(4,f.shape[0]//7); x=np.where(f[:h,:,3]>128)[1]; return (x.min()+x.max())/2
def atlante(nome,pezzi,rif,altezza=None,centro='testa'):
    """pezzi: figure ritagliate; rif: riquadri originali (x0,y0,x1,y1) o None per l'icona. Un pixel originale = 1 unita'."""
    W=max(p.shape[1] for p in pezzi)+4; H=max(p.shape[0] for p in pezzi)+4; n=len(pezzi); col=min(n,8); rig=-(-n//col)
    im=Image.new('RGBA',(W*col,H*rig)); C=[]
    for k,(p,r) in enumerate(zip(pezzi,rif)):
        x,y=k%col*W+2,k//col*H+2; im.paste(Image.fromarray(p),(x,y)); h=altezza or(r[3]-r[1]); s=h/p.shape[0]
        cx=(r[0]+r[2])/2; ax=testa_x(p)*s if centro=='testa' else p.shape[1]*s/2
        C.append([x,y,p.shape[1],p.shape[0],round(cx-ax,2),round(r[3]-h,2),round(p.shape[1]*s,2),round(h,2)])
    f=re.sub(r'\W','_',nome)+'.webp'; im.save(O+f,quality=92,method=5); HD[nome]={'f':f,'c':C}; print(nome,im.size,os.path.getsize(O+f)//1024,'KB')
# Donna: 24 fotogrammi
lato=[taglia(f) for f in celle(chiave(S+'donna_lato.png'),4,2)]; fr=[taglia(f) for f in celle(chiave(S+'donna_fronte.png'),4,2)]; rif=[taglia(f) for f in celle(chiave(S+'rif.png'),3,1)]
fronte=[rif[0],fr[0],specchia(fr[0])]; dietro=[rif[2],fr[4],specchia(fr[4])]; destra=[rif[1]]+lato
donna=destra+[specchia(f) for f in destra]+fronte+dietro; o=orig('personaggi','donna'); assert len(donna)==len(o)==24
donna+=[fr[1],fr[5]]   # 24 e 25: passo intermedio di fronte e di spalle
bo=[box(f) for f in o]; alt=np.median([b[3]-b[1] for b in bo]); print('Donna originale: altezze',sorted({b[3]-b[1] for b in bo}),'piedi',sorted({b[3] for b in bo}))
piedi=int(np.median([b[3] for b in bo])); atlante('donna',donna,[(16,piedi-alt,32,piedi)]*26,float(alt))
for n,p in(('donnapa',[fr[0],fr[1],specchia(fr[0]),fr[1]]*2),('donnap',[fr[4],fr[5],specchia(fr[4]),fr[5]]*2)): atlante(n,p,[box(f) for f in orig('sprite',n)])
HD['cammina']={'donna':{'fermi':[0,9,18,21],'passi':[list(range(1,9)),list(range(10,18)),[24,19,24,20],[25,22,25,23]],'lungo':52.8}}
# passanti
P=[taglia(f) for f in celle(chiave(S+'passanti.png'),6,2)]
for n,p in(('passa1',P[0:3]),('passa2',P[3:6]),('passa3',P[6:9]+[specchia(f) for f in P[6:9]]),('passa4',P[9:12])):
    b=[box(f) for f in orig('sprite',n)]; h=float(np.median([q[3]-q[1] for q in b])); print(n,'riquadri originali',b); atlante(n,p,b,h)
# edicolante e poster
E=[f for f in celle(chiave(S+'giornalaio.png'),3,1)]; b=box(E[0]); c=[box(x) for x in E[:2]]; u=(min(q[0] for q in c),min(q[1] for q in c),max(q[2] for q in c),max(q[3] for q in c))
bo=[box(f) for f in orig('sprite','giornalaio')]; print('giornalaio',bo); atlante('giornalaio',[f[u[1]:u[3],u[0]:u[2]] for f in E[:2]],[(0,0,16,19)]*2,17.5,'centro')
print('diva',box(orig('sprite','diva')[0])); atlante('diva',[taglia(E[2])],[box(orig('sprite','diva')[0])],None,'centro')
# ritratti: quadrati, riempiono il tondo
R=celle(chiave(S+'ritratti.png'),3,3)
def quadro(f):
    b=box(f); l=b[2]-b[0]; h=b[3]-b[1]; q=max(l,h); c=np.zeros((q,q,4),np.uint8); c[q-h:,(q-l)//2:(q-l)//2+l]=f[b[1]:b[3],b[0]:b[2]]; return np.asarray(Image.fromarray(c).resize((400,400),1))
for n,p in(('donna.talk',R[:7]),('passa2.talk',[R[7]]),('giornalaio.talk',[R[8]])): atlante(n,[quadro(f) for f in p],[(0,0,96,96)]*len(p),96.,'centro')
# oggetti
I=[taglia(f) for f in pezzi_interi(chiave(S+'oggetti.png'),4,4)]; nomi='PRISON TIOKO SPORT DIVA 50Y 100Y 500Y 50000Y KINZA SUBU TOZAIKU PENNA AUTOGRAFO SEGA MOSTARDA HOTSENZA'.split()
def icona(f): q=max(f.shape[:2])+8; c=np.zeros((q,q,4),np.uint8); y,x=(q-f.shape[0])//2,(q-f.shape[1])//2; c[y:y+f.shape[0],x:x+f.shape[1]]=f; return np.asarray(Image.fromarray(c).resize((256,256),1))
I.append(taglia(celle(chiave('prova-hd/gen2/ritratti2.png'),3,1)[2])); nomi.append('VICEVUOTO')
I+=[taglia(pezzi_interi(chiave('prova-hd/gen3/cose.png'),3,2)[k]) for k in (2,3)]; nomi+=['ESTINTORE','MANINA']
atlante('icone',[icona(f) for f in I],[(0,0,24,24)]*len(I),24.,'centro'); HD['icone']['nomi']=nomi
# sfondo e maschere
bg=Image.open(S+'strada.png').convert('RGB'); bg.save(O+'via1.webp',quality=92,method=5)
m=[k for k in cat if k['tipo']=='maschere' and k['nome']=='via1'][0]; a=np.asarray(Image.open(G+m['png'])); print('via1 soglie',m['soglie_z'])
liv=[]
for l in range(3):
    q=Image.fromarray(((a>l)*255).astype(np.uint8)).resize(bg.size,3).filter(ImageFilter.GaussianBlur(bg.width/320*.5)).point(lambda v:max(0,min(255,(v-128)*4+128)))
    t=Image.new('RGBA',bg.size,(0,0,0,0)); t.putalpha(q); t.save(O+f'via1_maschera_{l}.webp',lossless=True); liv.append(True)
HD['stanze']={'disk3/via1':{'bg':'via1.webp','maschera':'via1_maschera_'}}
HD['passo']={'passa1':{'d':[1,0,2,0],'c':38},'passa2':{'d':[1,0,2,0],'c':26},'passa3':{'d':[1,0,2,0],'s':[4,3,5,3],'c':38},'passa4':{'d':[1,0,2,0],'c':32}}
# ===== vicolo e piazza (prova-hd/gen2) =====
S2='prova-hd/gen2/'
def base_png(n): return f'prova-hd/gen2/{n}.png'
ge=[taglia(f) for f in celle(chiave(base_png('gente')),4,3)]
def fila(nome,o,p,h=None):
    b=[box(f) for f in orig('sprite',o)]; h=h or float(np.median([q[3]-q[1] for q in b])); y=int(np.median([q[3] for q in b])); print(nome,'altezza',h,'piedi',y,[q[0]+(q[2]-q[0])/2 for q in b]); atlante(nome,p,[(q[0],y-h,q[2],y) for q in b],h)
pk=[ge[1],ge[0],ge[3],ge[2]]; fila('disk3/punk','punk@DISK3',pk+[specchia(f) for f in pk])
po=[ge[5],ge[4],ge[6]]; fila('disk3/polizia','polizia',po+[specchia(f) for f in po]+[ge[8],ge[9],specchia(ge[9]),ge[10],ge[11],specchia(ge[11])])
HD['passo'].update({'disk3/punk':{'n':4,'g':[[0,1,2,3],[4,5,6,7]],'c':46},'disk3/polizia':{'n':3,'g':[[1,0,2,0],[4,3,5,3],[7,6,8,6],[10,9,11,9]],'c':44}})
r2=celle(chiave(base_png('ritratti2')),3,1)
for n,p in(('disk3/punk.talk',r2[0]),('disk3/chan.talk',r2[1])): atlante(n,[quadro(p)],[(0,0,96,96)],96.,'centro')

from PIL import ImageDraw
def rgb(n): return np.asarray(Image.open(S2+n+'.png').convert('RGB'))
def pezza(im,r,orlo=2):
    """rettangolo di un disegno (pixel) con il bordo sfumato, da posare sullo sfondo gemello"""
    x0,y0,x1,y1=r; h,w=y1-y0,x1-x0; d=np.minimum(np.minimum(np.arange(w)[None],np.arange(w)[::-1][None]),np.minimum(np.arange(h)[:,None],np.arange(h)[::-1][:,None])); return np.dstack([im[y0:y1,x0:x1],(np.clip((d+1)/(orlo+1),0,1)*255).astype(np.uint8)])
def fissi(nome,im,rr,pos):
    """pezze fisse della stanza: rr = rettangoli in pixel (None = casella vuota), pos = dove il gioco mette l'oggetto"""
    H,W=im.shape[:2]; k=W/320; q=[r for r in rr if r]; atlante(nome,[pezza(im,r) for r in q],[(0,0,1,1)]*len(q),1.); C=HD[nome]['c']
    for c,r in zip(C,q): c[4:]=[round(r[0]/k-pos[0],3),round(r[1]*200/H-pos[1],3),round((r[2]-r[0])/k,3),round((r[3]-r[1])*200/H,3)]
    it=iter(C); HD[nome]['c']=[next(it) if r else 0 for r in rr]
def stanza(chiave_s,nome,im,forme,**altro):
    """forme[l] = poligoni ('p',punti) e linee ('l',punti,spessore) che coprono le figure del livello l, in pixel del disegno"""
    f=Image.fromarray(im); f.save(O+nome+'.webp',quality=92,method=5); W,H=f.size
    for l in range(3):
        m=Image.new('L',(W*2,H*2)); d=ImageDraw.Draw(m)
        for z in forme[l]:
            P=[(x*2,y*2) for x,y in z[1]]
            if z[0]=='p': d.polygon(P,fill=255)
            else:
                d.line(P,fill=255,width=z[2]*2,joint='curve')
        t=Image.new('RGBA',(W,H)); t.putalpha(m.resize((W,H),1)); t.save(O+f'{nome}_maschera_{l}.webp',lossless=True)
    HD['stanze'][chiave_s]={'bg':nome+'.webp','maschera':nome+'_maschera_',**altro}
# --- vicolo: la porta chiusa e la cassetta chiusa sono nello sfondo, quelle aperte sono pezze
va,vb=rgb('vicolo_all'),rgb('vicolo_b'); vb=np.asarray(Image.fromarray(vb).resize((va.shape[1],va.shape[0]),1))
muri=[('p',[(0,0),(477,0),(477,992),(0,992)]),('p',[(1224,0),(1586,0),(1586,992),(1224,992)])]
stanza('disk3/vicolo','vicolo',va,[muri]*3)
fissi('disk3/portaout',vb,[None,(468,600,608,972)],(97,121)); fissi('disk3/posta',vb,[None,(636,632,716,752)],(129,134))
bo=taglia(r2[2]); atlante('disk3/vicolo/boccetta',[bo],[(4,0,13,9.5)],9*bo.shape[0]/bo.shape[1],'centro')
# --- piazza: bottega aperta nello sfondo, tenda e cartello sono pezze
pa,pb=rgb('piazza'),rgb('piazza_b'); pb=np.asarray(Image.fromarray(pb).resize((pa.shape[1],pa.shape[0]),1)); fondo=Image.fromarray(pb)
for q in((62,320,276,628),(104,600,244,706)): z=Image.fromarray(pezza(pa,q)); fondo.paste(z,q[:2],z)
lato=[('p',[(1320,0),(1586,0),(1586,822),(1422,799),(1422,430),(1404,375),(1365,338),(1320,322)])]
metro=[('p',[(0,731),(438,893),(438,992),(0,992)]),('p',[(437,695),(556,674),(562,680),(562,992),(437,992)]),('l',[(318,922),(384,757),(400,738),(440,731)],19),('l',[(362,838),(440,826)],15)]
stanza('disk3/hotsushi','piazza',np.asarray(fondo),[lato+metro,metro,metro],nascondi={'mette':'chan'})
b='disk3/hotsushi/'; fissi(b+'sara3',pb,[(62,320,276,470)],(14,87)); fissi(b+'sara2',pb,[(62,468,276,628)],(14,95)); HD[b+'sara1']={'f':HD[b+'sara2']['f'],'c':[0]}; fissi(b+'cartello',pb,[(104,612,244,706)],(20,117))
ch=celle(chiave(S2+'chan.png'),4,2); c=[box(x) for x in ch]; u=(min(q[0] for q in c),min(q[1] for q in c),max(q[2] for q in c),max(q[3] for q in c)); ch=[np.dstack([(f[u[1]:u[3],u[0]:u[2],:3]*.88).astype(np.uint8),f[u[1]:u[3],u[0]:u[2],3]]) for f in ch]
for n,p,x,y in((b+'mette',ch[:4],12,88),(b+'chan',ch[4:],16,87)): atlante(n,p,[(26.5-x-1,0,26.5-x+1,113.5-y)]*4,23.,'centro')
atlante('disk3/shop',[taglia(chiave(S2+'vetrina.png'))],[box(orig('sprite','shop')[0])],None,'centro')
# ===== Dino e museo (prova-hd/gen3) =====
S3='prova-hd/gen3/'
import cv2
def fig(n,nx,ny):
    a=chiave(S3+n+'.png'); d=a[...,2].astype(int)-a[...,:2].max(2); a[...,3]=np.where(d>95,0,a[...,3])      # resti di blu negli spazi chiusi
    return [taglia(f) for f in pezzi_interi(a,nx,ny)]
def posa(nome,pezzi,h,dove,piedi_y,ancora='testa'):
    """h = altezza (una o una per figura); dove = centro x; ancora: testa, piedi o centro della figura"""
    hh=h if isinstance(h,list) else [h]*len(pezzi); dd=dove if isinstance(dove,list) else [dove]*len(pezzi); C=[]; W=max(p.shape[1] for p in pezzi)+4; H=max(p.shape[0] for p in pezzi)+4; col=min(len(pezzi),8); im=Image.new('RGBA',(W*col,H*-(-len(pezzi)//col)))
    for k,(p,h,cx) in enumerate(zip(pezzi,hh,dd)):
        x,y=k%col*W+2,k//col*H+2; im.paste(Image.fromarray(p),(x,y)); s=h/p.shape[0]
        if ancora=='testa': ax=testa_x(p)*s
        elif ancora=='piedi': q=np.where(p[-p.shape[0]//14:,:,3]>128)[1]; ax=(q.min()+q.max())/2*s
        else: ax=p.shape[1]*s/2
        C.append([x,y,p.shape[1],p.shape[0],round(cx-ax,2),round(piedi_y-h,2),round(p.shape[1]*s,2),round(h,2)])
    f=re.sub(r'\W','_',nome)+'.webp'; im.save(O+f,quality=92,method=5); HD[nome]={'f':f,'c':C}; print(nome,im.size,os.path.getsize(O+f)//1024,'KB')
L=fig('lato',4,2); F=fig('fronte',4,2); M=fig('modello',3,1); Q=fig('pose',4,2); mi=specchia
sei=[L[6],L[0],L[1],L[2],L[4],L[5]]; sei2=[L[0],L[1],L[2],L[4],L[5],L[6]]
dino=[M[1]]+sei+[mi(M[1])]+[mi(f) for f in sei2]+[F[0],F[2],mi(F[2]),F[4],F[6],mi(F[6])]+L+[mi(f) for f in L]+[F[1],mi(F[1]),F[5],mi(F[5])]; assert len(dino)==40
posa('dino',dino,62.5,24,63.5)
HD['cammina']['dino']={'fermi':[0,7,14,17],'passi':[list(range(20,28)),list(range(28,36)),[36,15,37,16],[38,18,39,19]],'lungo':64}
posa('dinor',[M[1]]+sei+[F[0],F[4]],62.5,24,63.5)
va4=[F[1],F[2],mi(F[1]),mi(F[2])]*2; vd4=[F[5],F[6],mi(F[5]),mi(F[6])]*2
for n,p in(('dinopa',va4),('dinop',vd4),('dinoing',[F[0]]*6)):
    b=[box(f) for f in orig('sprite',n)]; posa(n,p,[float(q[3]-q[1]) for q in b],[(q[0]+q[2])/2 for q in b],64 if n!='dinoing' else 60)
# pose: lo stemma pieno della terza posa va sulla seconda per il quarto fotogramma
A=celle(chiave(S3+'pose.png'),4,2); su=A[1].copy(); r=(170,120,260,196); fibbia=lambda f:int(np.median(np.where((f[205:225,:,3]>200))[1])); d=fibbia(A[2])-fibbia(A[1])
e=A[2][r[1]:r[3],r[0]+d:r[2]+d]; w=np.dstack([pezza(e[...,:3],(0,0,e.shape[1],e.shape[0]),6)])[...,3:]/255.; z=su[r[1]:r[3],r[0]:r[2]]; z[...,:3]=(z[...,:3]*(1-w)+e[...,:3]*w).astype(np.uint8)
posa('superdino',[Q[0],Q[1],Q[2],taglia(pezzi_interi(np.hstack([su]),1,1)[0])],62.5,32,64)
posa('pufpuf',[Q[3],Q[4],Q[5]],63.,30,64,'piedi'); posa('dinopugno',[Q[6]],61.,29,63,'piedi'); posa('dinoseduto',[F[3]],61.,21,61)
posa('sposta',[F[7],Q[7],mi(F[7]),mi(Q[7])],[59.,57.5,59.,57.5],16,63)
# direttore: 0-2 verso destra, 3-5 verso sinistra, 6-9 di spalle, 10-11 secondo passo lungo
g=fig('direttore',4,2); posa('guardiano',[g[0],g[1],g[2]]+[mi(f) for f in g[:3]]+[mi(g[4]),mi(g[5]),mi(g[6]),mi(g[7])]+[g[3],mi(g[3])],60.,24.5,62)
HD['passo']['guardiano']={'n':3,'g':[[2,1,10,1],[5,4,11,4],[6,6,6,6],[9,9,9,9]],'c':48}
R=pezzi_interi(chiave(S3+'ritratti.png'),3,3)
for n,p in(('dino.talk',R[:7]),('guardiano.talk',R[7:])): atlante(n,[quadro(f) for f in p],[(0,0,96,96)]*len(p),96.,'centro')
# sfondo: la mano d'oro si puo' portare via, quindi sta su una pezza a parte
mu=rgb('../gen3/museo'); W3,H3=mu.shape[1],mu.shape[0]; buco=np.zeros((H3,W3),np.uint8); cv2.fillPoly(buco,[np.array([(687,215),(709,215),(711,220),(710,234),(700,237),(686,236)])],255); vuoto=cv2.inpaint(mu,buco,4,cv2.INPAINT_TELEA)
pil=[('p',[(137,0),(237,0),(237,500),(137,500)]),('p',[(0,428),(30,412),(125,410),(152,428),(174,437),(174,500),(22,500),(22,937),(0,937)])]
lam=[('l',[(357,0),(357,156)],10),('p',[(347,152),(367,152),(370,180),(398,206),(396,213),(318,213),(317,206),(345,180)]),('l',[(536,0),(536,135)],10),('p',[(526,131),(547,131),(550,162),(592,195),(590,203),(485,203),(483,195),(523,162)]),('l',[(819,0),(819,135)],13),('p',[(804,131),(836,131),(839,176),(918,228),(914,238),(730,238),(728,230),(801,176)]),('l',[(1270,0),(1270,55)],22),('p',[(1239,50),(1301,50),(1305,120),(1435,205),(1430,218),(1112,218),(1108,207),(1234,120)])]
por=[('p',[(983,8),(1095,8),(1092,500),(984,500)]),('p',[(1060,428),(1200,428),(1365,365),(1548,428),(1586,430),(1586,905),(1507,902),(1507,530),(1412,488),(1365,480),(1250,512),(1200,500),(1060,500)])]
stanza('disk2/museum','museo',vuoto,[pil+lam+por,pil+lam+por,pil])
b='disk2/museum/'; K=W3/320
fissi(b+'manina',mu,[(684,211,713,240)],(139,43))
def tasto(n,x,y,px,py):   # pezze ritagliate dal pannello dipinto: rosso = spento, verde = acceso
    fissi(b+n,mu,[(103,704,128,732),(77,704,102,732)],(0,0))
    for c in HD[b+n]['c']: c[4],c[5]=round(px/K-x,3),round(py*200/H3-y,3)
for n,x,y,px,py in(('int1',18,145,77,704),('int2',23,145,103,704),('int3',18,151,77,737),('int4',23,151,103,737)): tasto(n,x,y,px,py)
C3=fig('cose',3,2)
def appoggia(nome,pezzi,rett,pos):   # rett in pixel del dipinto
    atlante(nome,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,r in zip(HD[nome]['c'],rett): c[4:]=[round(r[0]/K-pos[0],3),round(r[1]*200/H3-pos[1],3),round((r[2]-r[0])/K,3),round((r[3]-r[1])*200/H3,3)]
appoggia(b+'caveau',C3[:2],[(1503,40,1576,361),(1503,40,1529,361)],(298,6)); appoggia(b+'esti',[C3[2]],[(78,694,117,782)],(14,147)); appoggia(b+'pannello',[C3[4]],[(62,688,138,781)],(14,142))
# statue
HD['ombre']=['guardiano']+[f'disk2/{t}{n}' for t in ('sarc','rotto') for n in range(1,6)]
st=fig('statue',5,1); bs=[box(orig('sprite','sarc%d'%n)[0]) for n in range(1,6)]; largo=[1,1,1,.8,1]
def stringi(f,q): return f if q==1 else np.asarray(Image.fromarray(f).resize((round(f.shape[1]*q),f.shape[0]),1))
st=[stringi(f,q) for f,q in zip(st,largo)]
def inclina(f,g):
    a=f.astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[:2]; l=int((h*h+w*w)**.5)+4; M=cv2.getRotationMatrix2D((w/2,h/2),g,1); M[:,2]+=[l/2-w/2,l/2-h/2]; r=cv2.warpAffine(a,M,(l,l),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC); r[...,:3]=r[...,:3]/np.maximum(r[...,3:]/255,.02); return taglia(np.clip(r,0,255).astype(np.uint8))
for n in range(5):
    q=bs[n]; h=float(q[3]-q[1]); posa(f'disk2/sarc{n+1}',[st[n]],h,(q[0]+q[2])/2,q[3],'centro')
    i=inclina(st[n],27); o=box(orig('sprite',f'sarc{n+1}inc')[0]); posa(f'disk2/sarc{n+1}inc',[i],i.shape[0]*h/st[n].shape[0],(o[0]+o[2])/2,o[3],'centro')
if os.path.exists(S3+'rotte.png'):
    ro=fig('rotte',5,2)
    for n in range(5):
        o=box(orig('sprite',f'sarc{n+1}giu')[0]); f=ro[n]; l=o[2]-o[0]; posa(f'disk2/sarc{n+1}giu',[f],l*f.shape[0]/f.shape[1],(o[0]+o[2])/2,o[3],'centro')
        o=box(orig('sprite',f'testa{n+1}')[0]); f=ro[5+n]; p=[np.rot90(f,q).copy() for q in range(4)] if n==3 else [f]; k=(o[3]-o[1])/f.shape[0]; posa(f'disk2/testa{n+1}',p,[x.shape[0]*k for x in p],(o[0]+o[2])/2,o[3],'centro')
if os.path.exists(S3+'incollate.png'):
    ri=[stringi(f,q) for f,q in zip(fig('incollate',5,1),[1,1,1,.85,1])]
    for n in range(5): o=box(orig('sprite',f'rotto{n+1}')[0]); posa(f'disk2/rotto{n+1}',[ri[n]],float(o[3]-o[1]),(o[0]+o[2])/2,o[3],'centro')
# ===== ufficio e caveau (prova-hd/gen4) =====
S4='prova-hd/gen4/'
def fig4(n,nx,ny):
    """come fig(), ma toglie solo le zone di blu puro: gemme, palle e vetri azzurri restano interi"""
    c=np.asarray(Image.open(S4+n+'.png').convert('RGB')).astype(np.float32); m=c[...,:2].max(2); k,lab,q,_=cv2.connectedComponentsWithStats(((c[...,2]>225)&(m<45)).astype(np.uint8)); buono=np.array([False]+[v[4]>300 for v in q[1:]]); f=buono[lab]
    orlo=cv2.dilate(f.astype(np.uint8),np.ones((7,7)))>0; a=1-np.clip((c[...,2]-m-8)/232,0,1); a=np.where(a<.06,0,a); a=np.where(orlo,a,1); col=np.where(orlo[...,None],np.clip((c-(1-a[...,None])*np.array([0,0,254.]))/np.maximum(a[...,None],.05),0,255),c)
    b=orlo&(a<.98); col[...,2]=np.where(b,np.minimum(col[...,2],col[...,:2].max(2)),col[...,2]); return [taglia(x) for x in pezzi_interi(np.dstack([col,a*255]).astype(np.uint8),nx,ny)]
def pulisci(f): d=f[...,2].astype(int)-f[...,:2].max(2); f=f.copy(); f[...,3]=np.where((d>60)&(f[...,:2].max(2)<60),0,f[...,3]); return taglia(f)     # ombre blu rimaste
O1=fig4('opere1',4,2); O2=fig4('opere2',4,2); QD=fig4('quadri',4,2); IC=fig4('icone',2,2); G4=[pulisci(f) for f in fig4('gente',4,1)]; BU=fig4('busto',1,1)[0]
# --- ufficio
uf=rgb('../gen4/ufficio')
divano=[('p',[(340,870),(343,800),(393,712),(425,698),(450,708),(453,745),(752,747),(762,762),(762,870)])]+[('l',[p,q],11) for p,q in (((355,930),(465,872)),((380,872),(490,930)),((615,930),(730,872)),((640,872),(750,930)),((440,900),(665,900)))]
scaffale=[('p',[(1418,357),(1500,205),(1586,200),(1586,992),(1500,992),(1418,862)])]
stanza('disk2/ufficio','ufficio',uf,[divano+scaffale]*3)
dq=G4[1]; k4=.072; atlante('disk2/direttore',[dq],[(0,0,1,1)],1.); alto=(537-163)*k4; HD['disk2/direttore']['c'][0][4:]=[134-135,round(104.6-alto-80,2),round(dq.shape[1]*k4,2),round(dq.shape[0]*k4,2)]
atlante('disk2/direttore.talk',[quadro(mi(G4[0]))],[(0,0,96,96)],96.,'centro')
# --- caveau: il dipinto e' 55 pixel piu' in alto dell'originale, si allunga il soffitto
cv=rgb('../gen4/caveau'); giu=55; H4,W4=cv.shape[:2]; cv=np.vstack([np.asarray(Image.fromarray(cv[:180]).resize((W4,180+giu),1)),cv[180:H4-giu]])
stanza('disk2/caveau','caveau',cv,[[('p',[(1573,180),(1586,180),(1586,830),(1573,818)])]]*3)
b='disk2/caveau/'; K4=W4/320; Z4={z['n']:z for z in json.loads(open('gioco/dati.js',encoding='utf8').read().split('DATI=',1)[1].rstrip().rstrip(';'))['stanze']['dinoit/caveau']['z']}
def su(n,pezzi,w,h,cx,base):
    """dentro w x h unita', proporzioni salve, centrato in cx e appoggiato a base"""
    z=Z4[n]; ox,oy=(z.get('p') or z['r'])[:2]; pezzi=pezzi if isinstance(pezzi,list) else [pezzi]; atlante(b+n,pezzi,[(0,0,1,1)]*len(pezzi),1.); g=min(min(w/p.shape[1],h/p.shape[0]) for p in pezzi)
    for c,p in zip(HD[b+n]['c'],pezzi): c[4:]=[round(cx-p.shape[1]*g/2-ox,2),round(base-p.shape[0]*g-oy,2),round(p.shape[1]*g,2),round(p.shape[0]*g,2)]
cima=[(q[0]/K4,(q[1]+giu)*200/H4+1.6) for q in ((80,500),(201,436),(307,518),(409,435),(507,503),(617,366),(722,484),(829,367),(928,503),(1033,437),(1164,493),(1265,437),(1372,524))]
opere=[('mo1',O1[0]),('minestra',O2[3]),('mo2',BU),('apriscatole',O1[2]),('mo8',O1[3]),('mo6',O1[4]),('mo3',O1[5]),('mo5',O1[6]),('mo7',O1[7]),('mo10',O2[0]),('mo9',O2[1]),('mo4',O2[2])]
for (n,f),(x,y) in zip(opere,cima): su(n,f,*((12,14) if n=='minestra' else (20,16) if n=='mo7' else (23,22)),x,y)
x,y=cima[12]; su('cubo',[O2[4],O2[5]],21,21,x,y); su('accendino',O2[6],7,7.5,x-1,y-3.5); su('termo',O2[7],8,17,290,96)
def cassa(f,l): return np.asarray(Image.fromarray(f).resize((round(f.shape[0]*l),f.shape[0]),1))
fronte_c,lato_c=cassa(QD[4],1.08),cassa(QD[5],1.2)
for i,(x,y) in enumerate(cima): su(f'cassa{i+1}',{'cassa1':lato_c,'cassa2':mi(lato_c),'cassa3':fronte_c}[Z4[f'cassa{i+1}']['img']],30,23.5,x,y+.4)
for n,f,w,h,x,y in (('quadro1',QD[0],20,24,235.5,87),('quadro2',QD[1],27,22,99,86),('quadro3',QD[2],27,22,34,86),('quadro4',QD[3],24,24,136,86)): su(n,f,w,h,x,y)
can=QD[6]; appoggia(b+'porta2',[can],[(1405,372,1576,803)],(272,75))
g0=can.astype(np.float32); g0[...,:3]*=g0[...,3:]/255; h0,w0=can.shape[:2]; T=cv2.getPerspectiveTransform(np.float32([(0,0),(w0,0),(w0,h0),(0,h0)]),np.float32([(2,38*3),(2+85*3,2),(2+85*3,2+413*3),(2,38*3+348*3)])); g0=cv2.warpPerspective(g0,T,(85*3+4,413*3+4),flags=cv2.INTER_AREA); g0[...,:3]/=np.maximum(g0[...,3:]/255,.02)
appoggia(b+'porta',[np.clip(g0,0,255).astype(np.uint8)],[(1487,322+giu,1573,736+giu)],(301,75))
# --- schede da vicino: ogni opera intera su 64x55
for n,f in dict(working=O1[0],jagoo=BU,bobo=O1[2],jewel=O1[3],untiled=O1[4],oro=O1[5],fishy=O1[6],dentiero=O1[7],broken=O2[0],zagon=O2[1],noze=O2[2],zoop=O2[3],kubo=O2[4],gioconda=QD[0],handtracin=QD[1],zeeu=QD[2],maxm=QD[3]).items():
    g=min(61/f.shape[1],52/f.shape[0]); posa('disk2/'+n,[f],f.shape[0]*g,32,27+f.shape[0]*g/2,'centro')
# --- Dino che spacca il cubo: il ricciolo sulla nuca non ci va
def nuca(f):
    h=f.shape[0]; t=f[:int(h*.16)].copy(); x=np.arange(t.shape[1]); scuro=(t[...,:3].max(2)<75)&(t[...,3]>200); k,lab,q,ce=cv2.connectedComponentsWithStats(scuro.astype(np.uint8)); m=np.zeros(scuro.shape,np.uint8); hx=testa_nuca(f)
    for i in range(1,k):
        if abs(ce[i][0]-hx)<14 and q[i][4]>40 and q[i][2]<40: m[lab==i]=1
    m=cv2.dilate(m,np.ones((5,5)))*(t[...,3]>0).astype(np.uint8); f=f.copy(); f[:t.shape[0],:,:3]=cv2.inpaint(t[...,:3],m*255,5,cv2.INPAINT_TELEA); return f
def testa_nuca(f): q=np.where(f[int(f.shape[0]*.1),:,3]>200)[0]; r=np.split(q,np.where(np.diff(q)>6)[0]+1); return r[0].mean()
posa('colpisce',[nuca(G4[2]),nuca(G4[3])],[64.7,63.5],24.5,64,'piedi')
# --- icone della borsa
for n,f in dict(MINESTRACLOSE=O2[3],MINESTRAOPEN=QD[7],ACCENDINO=O2[6],ACCENDINOACCESO=IC[0],TERMOMETRO=O2[7],SUPERFAGIOLI=IC[2],QUADROBRUCIA=IC[1],MANIGLIA=IC[3],MO1=O1[0],MO2=BU,MO3=O1[5],MO4=O2[2],MO5=O1[6],MO6=O1[4],MO7=O1[7],MO8=O1[3],MO9=O2[1],MO10=O2[0],QUADRO1=QD[0],QUADRO2=QD[1],QUADRO3=QD[2],QUADRO4=QD[3],APRISCATOLE=O1[2]).items(): I.append(f); nomi.append(n)
atlante('icone',[icona(f) for f in I],[(0,0,24,24)]*len(I),24.,'centro'); HD['icone']['nomi']=nomi
HD['v']=hashlib.md5(json.dumps(sorted(impronte.items())).encode()).hexdigest()[:8]     # cambia quando cambia un'immagine
open(O+'hd.js','w',encoding='utf8').write('(typeof window!=="undefined"?window:globalThis).HD='+json.dumps(HD,separators=(',',':'))+';\n')
