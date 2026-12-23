"""Parte 3: monastero e sotterranei (storia di Dough).  python -I strumenti/hd/parte_3.py
Gli sfondi si raddrizzano prima con prova-hd/parte3/allinea.py nome  (nome.png -> a_nome.png)."""
import sys; sys.path.insert(0,'strumenti'); from hd_base import *
cv2.setNumThreads(1); parte(3); S='prova-hd/parte3/'; W,H=1586,992; KX,KY=W/320,H/200
D=json.loads(open('gioco/dati.js',encoding='utf8').read().split('DATI=',1)[1].rstrip().rstrip(';'))['immagini']
def ce(n): return os.path.exists(S+n+'.png')
def og(n):                       # fotogrammi originali: og('disk2/monaco1')
    f,w,h,N,c=(D[n]+[1,1])[:5]; im=np.asarray(Image.open('gioco/orig/'+f).convert('RGBA')); return [im[q//c*h:(q//c+1)*h,q%c*w:(q%c+1)*w] for q in range(N)]
def masc(n):                     # maschera originale (valori 0-3) alla misura del dipinto
    m=[q for q in cat if q['tipo']=='maschere' and q['nome'].lower()==n]; return np.asarray(Image.open(G+m[0]['png']).resize((W,H),0)) if m else np.zeros((H,W),np.uint8)
def sagoma(im,z,largo=7):        # contorno vero dell'oggetto dipinto, partendo dalla zona della maschera originale
    y,x=np.where(z); a,b,c,d=max(0,y.min()-40),min(H,y.max()+40),max(0,x.min()-40),min(W,x.max()+40); q=z[a:b,c:d].astype(np.uint8); K=np.ones((3,3),np.uint8)
    m=np.full(q.shape,cv2.GC_BGD,np.uint8); m[cv2.dilate(q,K,iterations=largo)>0]=cv2.GC_PR_BGD; m[q>0]=cv2.GC_PR_FGD; m[cv2.erode(q,K,iterations=largo+3)>0]=cv2.GC_FGD
    cv2.setRNGSeed(3); cv2.grabCut(np.ascontiguousarray(im[a:b,c:d,::-1]),m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); r=np.zeros((H,W),bool); f=((m==1)|(m==3)).astype(np.uint8)
    f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); r[a:b,c:d]=f>0; return r
def forma(z):                    # da zona piena a poligoni per stanza()
    return [('p',[(int(a),int(b)) for a,b in k[:,0]]) for k in cv2.findContours(z.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0] if len(k)>5]
def u(*p): return ('p',[(round(x*KX),round(y*KY)) for x,y in p])       # poligono in unita' originali
def rett(x0,y0,x1,y1): return u((x0,y0),(x1,y0),(x1,y1),(x0,y1))
def px(x0,y0,x1,y1): return (round(x0*KX),round(y0*KY),round(x1*KX),round(y1*KY))
def su(n,pezzi,x0,y0,x1,y1,pos): pezzi=pezzi if isinstance(pezzi,list) else [pezzi]; appoggia(n,pezzi,[px(x0,y0,x1,y1)]*len(pezzi),pos,(W,H))    # riempie il rettangolo (unita')
M2='disk2/'; I={}
# ---------- monaci: destra, sinistra, fronte, spalle; ferma, passo, passo
if ce('monaci'):
    q=fig('monaci',6,2)
    for n,g,h,giro in ((M2+'monaco1',q[:6],62.,0),(M2+'minimonaco1',q[:6],30.5,0),(M2+'minimonaco2',q[6:],29.5,1)):
        f=[g[3],g[4],mi(g[4])]; s=[g[5],g[5],mi(g[5])]; b=[box(x) for x in og(n)]
        posa(n,[g[0],g[1],g[2],mi(g[0]),mi(g[1]),mi(g[2])]+(s+f if giro else f+s),h,[(x[0]+x[2])/2 for x in b],max(x[3] for x in b),'centro'); a,c=(9,6) if giro else (6,9)
        HD['passo'][n]={'n':3,'g':[[1,0,2,0],[4,3,5,3]]+([[c+1,c+1,c+2,c+2],[a+1,a,a+2,a]] if giro else [[a+1,a,a+2,a],[c+1,c+1,c+2,c+2]]),'c':44 if h>40 else 22}
# ---------- piazzale con la vasca
im=rgb('a_piazzale1'); m=masc('piazzale1'); l0=forma(sagoma(im,m==1))+forma(sagoma(im,m==2)); l1=forma(sagoma(im,m==2)); stanza(M2+'piazzale1','piazzale1',im,[l0,l1,[]])
if ce('lancio'):
    q=fig('lancio',3,2); b=[box(x) for x in og(M2+'lancio')]; k=(b[0][3]-b[0][1])/q[0].shape[0]; posa(M2+'lancio',q[:5],[x.shape[0]*k for x in q[:5]],[18,18,20,20,20],33,'piedi')
    b=box(og(M2+'balzo')[0]); posa(M2+'balzo',[q[5]],float(b[3]-b[1]),(b[0]+b[2])/2,b[3],'testa')
if ce('coseB'):
    B=fig('coseB',4,3); su(M2+'piazzale1/corda1',B[9],298,153.5,317.5,166,(298,153)); su(M2+'piazzale1/corda2',B[9],267.6,125.5,281.6,135,(268,125))
    I.update(COSSIGA=B[0],PALA=B[1],PARACADUTE=B[2],PLASTIC=B[3],TELE=B[4],SACCO=B[5],COLLA=B[6],KCRIPTA=B[7],UCCELLO=B[8])
# ---------- piazzale del tempio
im=rgb('a_piazzale2'); m=masc('piazzale2')>0; y=np.arange(H)[:,None]; alto=m&(y<100*KY); buio=np.zeros((H,W),bool); d=im.max(2)<30; buio[round(80*KY):round(100*KY),round(145*KX):round(173*KX)]=d[round(80*KY):round(100*KY),round(145*KX):round(173*KX)]; buio=cv2.morphologyEx(buio.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))>0
z=(sagoma(im,m&(y>=100*KY))|alto)&~buio; stanza(M2+'piazzale2','piazzale2',im,[forma(z)+[u((110.8,147),(114,146.2),(120.5,146.4),(121.3,150),(120.6,158.4),(111,158.4)),u((197.6,148),(206.5,148),(208.2,151),(207.8,159.5),(199,159.3))],[],[]])
def metti(n,pezzi,f=1.,su_=0.,dove=None):     # nello stesso posto del fotogramma originale: proporzioni salve, stessa base e stesso centro; f ingrandisce
    pezzi=pezzi if isinstance(pezzi,list) else [pezzi]; o=og(dove or n); b=[box(o[min(k,len(o)-1)]) for k in range(len(pezzi))]; atlante(n,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,p,q in zip(HD[n]['c'],pezzi,b): g=min((q[2]-q[0])*f/p.shape[1],(q[3]-q[1])*f/p.shape[0]); c[4:]=[round((q[0]+q[2]-p.shape[1]*g)/2,2),round(q[3]-p.shape[0]*g-su_,2),round(p.shape[1]*g,2),round(p.shape[0]*g,2)]
if ce('coseA'):
    A=fig('coseA',4,3); I.update(STUOIA=A[2],STUOIACOLLA=A[3],CIOTOLA=A[4],LENZUOLO=A[5],VELENO=A[6],SEXY=A[7],COLTELLO=A[8],BASTONE=A[9],CORDA=A[10],PESCI=A[11])
    metti(M2+'miniciotola',A[4],1.7); su(M2+'stuoiacolla',A[1],0,3.5,32,11,(0,0))
if ce('coseB'):
    metti(M2+'foglia',B[10],1.25); I['MEDITA']=B[11]
if ce('uccelli'):
    V=fig('uccelli',4,2); d=[V[0],V[1],V[2],V[3],V[4],V[3],V[2],V[7]]; d=d+[mi(f) for f in d]; b=[box(x) for x in og(M2+'uccellino')]; k=11.5/V[0].shape[0]
    posa(M2+'uccellino',d,[f.shape[0]*k for f in d],[(q[0]+q[2])/2 for q in b],10,'centro')
    for i,(c,q) in enumerate(zip(HD[M2+'uccellino']['c'],b)):
        if i%8 in (2,3,4,5,6): c[5]=round((q[1]+q[3])/2-c[7]*.62,2)         # in volo conta il centro del corpo
if ce('ritratti3'):
    T=fig('ritratti3',3,3); T[3]=fig('guru_r',1,1)[0] if ce('guru_r') else T[3]
    for n,f in ((M2+'mona',[T[0]]),(M2+'monaco1',[T[1]]),(M2+'monaco2',[T[2]]),(M2+'uccello',[T[4]]),('disk4/cameriera',[T[5]]),('disk1/police',T[6:9])): ritratti(n+'.talk',f)
    a=np.ascontiguousarray(quadro(T[3])[::-1,::-1]); atlante(M2+'guru.talk',[a],[(0,0,96,96)],96.,'centro')       # il guru fluttua a testa in giu'
# ---------- corridoio, celle, cucina
im=rgb('a_corrimon'); f=[u((0,58),(12.8,58),(12.8,134.6),(9,136),(0,137))]; stanza(M2+'corrimon','corrimon',im,[f,f,f])
im=rgb('a_cellamon'); f=[u((0,25),(72.4,25),(72.4,169.7),(65.5,171.5),(56,182),(0,182))]; stanza(M2+'cellamon','cellamon',im,[f,f,f])
if ce('coseA'):
    su(M2+'stuoia',np.ascontiguousarray(A[0]),0,1.2,72,9.5,(0,0)); metti(M2+'ciotola',A[4],1.25); metti(M2+'lenzuolo',A[5],1.35); metti(M2+'veleno',A[6],2.1); metti(M2+'coltello',A[8],1.6)
    g=A[7]; h,w=g.shape[:2]; e=.18; Tm=cv2.getPerspectiveTransform(np.float32([(0,0),(w,0),(w,h),(0,h)]),np.float32([(w*.30,0),(w*1.22,0),(w*1.05,h*e),(0,h*e)])); q=g.astype(np.float32); q[...,:3]*=q[...,3:]/255; q=cv2.warpPerspective(q,Tm,(int(w*1.25),int(h*e)+2),flags=cv2.INTER_AREA); q[...,:3]/=np.maximum(q[...,3:]/255,.02); metti(M2+'sexy',taglia(np.clip(q,0,255).astype(np.uint8)),1.3)     # la rivista sta stesa sul pavimento
im=rgb('a_cucinaref'); p1=u((49,83),(63,82),(69.5,88),(69.5,162),(64,167.5),(47.5,167.5)); p2=u((143,85),(165,85),(169,88),(169,163),(165,167.5),(143,167.5)); lati=[u((0,48),(18,56),(21.8,76),(18,167),(10,178),(0,178)),u((320,64),(309,74),(303.8,82),(308,165),(309.5,175),(320,177))]
stanza(M2+'cucinaref','cucinaref',im,[lati+[p1,p2],lati+[p2],lati])
# ---------- guru, sala del Buddha
stanza(M2+'guru','guru',rgb('a_guru'),[[],[],[]]); im=rgb('a_salabuddah')
f=[u((98,159.2),(131.5,159.2),(133.5,158.2),(138,161.2),(150,163.3),(168,164.2),(185,163.3),(197,161.2),(202.3,158.4),(204,159.2),(233,159.2),(238,200),(94,200))]; stanza(M2+'salabuddah','salabuddah',im,[f,[],[]])
if ce('statue3'):
    X=fig('statue3',2,2); I.update(BUDDA=X[1],BUDDINO=X[2]); x0=X[0]; blu=x0[...,2].astype(int)>x0[...,:2].max(2).astype(int)+25; x0[...,2]=np.where(blu,x0[...,:2].max(2),x0[...,2]); metti(M2+'buddone',X[0]); metti(M2+'budda',X[1],1.1); metti(M2+'buddino',X[2],1.15); metti(M2+'guru',np.ascontiguousarray(X[3][::-1,::-1]),1.05)
# ---------- ai piedi del monastero
stanza(M2+'basemon','basemon',rgb('a_basemon'),[[],[],[]])
def largo(n,pezzi,sy=1.):                      # larghezza dell'originale, appoggiati alla stessa base; sy schiaccia in altezza
    b=[box(x) for x in og(n)]; atlante(n,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,p,q in zip(HD[n]['c'],pezzi,b): l=q[2]-q[0]; h=p.shape[0]*l/p.shape[1]*sy; c[4:]=[q[0],round(q[3]-h,2),l,round(h,2)]
if ce('para'):
    P=fig('para',4,2); k=63.5/P[0].shape[0]
    for n,f in (('para1',[P[0]]*7),('para2',[P[0]]*3)): largo(M2+n,f)
    for n,f in (('para3',P[:5]),('para4',[P[5],P[6],P[7],mi(P[7])])): b=[box(x) for x in og(M2+n)]; posa(M2+n,f,[x.shape[0]*k for x in f],[(x[0]+x[2])/2 for x in b],max(x[3] for x in b),'centro')
if ce('plat'):
    Q=fig('plat',3,2); largo(M2+'plat1',[Q[0]]*3); largo(M2+'plat2',[Q[1]]*2); largo(M2+'plat3',[Q[1],Q[2],Q[2]]); largo(M2+'plat4',Q[3:6],.8)
# ---------- fogne
S1='disk1/'; S4='disk4/'
def giu(f): return np.ascontiguousarray(f[::-1,::-1])
def pezza_su(n,im,ff,pos):                     # pezze di sfondo: ff = disegni RGB gia' ritagliati, tutti grandi uguali, posati in pos
    h,w=ff[0].shape[:2]; atlante(n,[pezza(np.ascontiguousarray(f),(0,0,w,h),5) for f in ff],[(0,0,1,1)]*len(ff),1.)
    for c in HD[n]['c']: c[4:]=[0,0,round(w/KX,3),round(h/KY,3)]
def sopra(base,f,x,y,w,h):                     # incolla una figura trasparente su un pezzo di sfondo
    g=np.asarray(Image.fromarray(f).resize((w,h),1)).astype(np.float32); o=base.astype(np.float32).copy(); H_,W_=o.shape[:2]; x0,y0,x1,y1=max(0,x),max(0,y),min(W_,x+w),min(H_,y+h); g=g[y0-y:y1-y,x0-x:x1-x]; a=g[...,3:]/255; o[y0:y1,x0:x1]=o[y0:y1,x0:x1]*(1-a)+g[...,:3]*a; return o.astype(np.uint8)
if ce('a_fogne'):
    im=rgb('a_fogne'); m=masc('fogne'); muro=sagoma(im,m==1,4); pil=[rett(75.2,-1,135.3,201),rett(308.3,-1,321,201)]; mat=sagoma(im,(m==3)&(np.arange(W)[None]>180*KX)&(np.arange(W)[None]<260*KX),12)&(np.arange(H)[:,None]<161*KY)
    stanza(S1+'fogne','fogne',im,[forma(muro)+pil+forma(mat),pil+forma(mat),pil+forma(mat)])
if ce('coseB'):
    metti(S1+'cossiga',giu(B[0]),1.05); metti(S4+'cossiga',giu(B[0]),1.05); g=giu(B[1]); h=g.shape[0]; a,b=round(h*.15),round(h*.42); g=np.vstack([g[:a],np.asarray(Image.fromarray(g[a:b]).resize((g.shape[1],(b-a)*4),1)),g[b:]]); metti(S1+'pala',g,1.08)
    metti(S1+'tele',np.rot90(B[4]).copy(),1.2); metti(S1+'plastic',B[3],1.6)
if ce('gentefogne'):
    q=fig('gentefogne',4,2); b=[box(x) for x in og(S1+'police')]; k=(b[0][3]-b[0][1])/q[0].shape[0]; posa(S1+'police',q[:4],[f.shape[0]*k for f in q[:4]],[(x[0]+x[2])/2 for x in b],max(x[3] for x in b),'centro')
    c=q[4:]; f=[c[0],c[1],c[2],c[3]]; b=[box(x) for x in og(S4+'cameriera')]; posa(S4+'cameriera',f+[mi(x) for x in f],30.5,[(x[0]+x[2])/2 for x in b],31,'centro')
if ce('cosefogne'):
    Z=fig('cosefogne',4,2);
    for f in Z[4:]: f[...,2]=np.minimum(f[...,2],(f[...,:2].astype(int).sum(2)//2*.96).astype(np.uint8))
    metti(S1+'boom',Z[0],1.1); metti(S4+'boomino',Z[0],1.15)
    b=[box(x) for x in og(S1+'toolbox')]; k=(b[0][2]-b[0][0])*1.25/Z[1].shape[1]; posa(S1+'toolbox',Z[1:3],[f.shape[0]*k for f in Z[1:3]],[(b[0][0]+b[0][2])/2]*2,b[0][3]+1,'centro')
if ce('attrezzi'): dentro(S1+'attrezzi',fig('attrezzi',1,1),128,162,64,162)
if ce('fogne_b') and ce('a_fogne'):
    r=px(172,33,252,117); pezza_su(S1+'hole',None,[rgb('fogne_b')[r[1]:r[3],r[0]:r[2]]],(172,33))
# ---------- labirinto
for n in range(1,7):
    if ce(f'a_fognelab{n}'): stanza(S4+f'fognelab{n}',f'fognelab{n}',rgb(f'a_fognelab{n}'),[[],[],[]])
if ce('a_fognecelle'):
    im=rgb('a_fognecelle'); stanza(S4+'fognecelle','fognecelle',im,[[],[],[]])
    if ce('fognecelle_b') and ce('cosefogne'):
        r=px(165,119,229,177); a,b=im[r[1]:r[3],r[0]:r[2]],rgb('fognecelle_b')[r[1]:r[3],r[0]:r[2]]; h,w=a.shape[:2]; nu=lambda f,l,x,y:(f,round(x*w-l*w/2),round(y*h-l*w*f.shape[0]/f.shape[1]/2),round(l*w),round(l*w*f.shape[0]/f.shape[1]))
        pezza_su(S4+'explosion',None,[sopra(a,*nu(Z[4],.86,.46,.5)),sopra(a,*nu(Z[5],.9,.45,.5)),sopra(b,*nu(Z[5],.82,.5,.48)),sopra(b,*nu(Z[6],.62,.47,.48)),sopra(b,*nu(Z[7],.62,.5,.55)),b],(165,119))
if ce('a_metrolab'):
    im=rgb('a_metrolab'); stanza(S4+'metrolab','metrolab',im,[[],[],[]])
    if ce('metrolab_b'): r=px(156,87,236,136); pezza_su(S4+'fognedoor',None,[rgb('metrolab_b')[r[1]:r[3],r[0]:r[2]]],(156,87))
if ce('portello'):
    q=fig('portello',2,1); atlante(S4+'fogneporta',[q[0]],[(0,0,1,1)],1.); C=HD[S4+'fogneporta']['c']; C[0][4:]=[3.8,4.7,14.2,13.2]; C.append(0); b=q[1].copy(); h,w=b.shape[:2]; y,x=np.ogrid[:h,:w]; d=((x-w*.5)/(w*.46))**2+((y-h*.52)/(h*.47))**2; b[...,3]=(b[...,3]*np.clip((1-d)/.3,0,1)).astype(np.uint8); metti(S4+'buchetto',np.asarray(Image.fromarray(b).resize((200,round(200*h/w)),1)),1.35)

if I: icone(I)
fine()
