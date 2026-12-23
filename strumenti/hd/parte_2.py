import sys,math; sys.path.insert(0,'strumenti'); from hd_base import *
parte(2); S='prova-hd/parte2/'
def c_e(*n): return all(os.path.exists(S+x+'.png') for x in n)      # disegno gia' pronto
def nomi(t,n): return [k for k in cat if k['tipo']==t and k['nome'].split('@')[0]==n][0]
# ===== Dough =====
def lettera_d(f,soglia=140):
    """riquadro della D sul maglione"""
    h,w=f.shape[:2]; c=f[...,:3].astype(int); m=(c.min(2)>soglia)&(c.max(2)-c.min(2)<34)&(cv2.erode((f[...,3]>250).astype(np.uint8),np.ones((9,9)),borderValue=0)>0); m[:int(h*.2)]=0; m[int(h*.42):]=0
    m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5))); k,_,q,_=cv2.connectedComponentsWithStats(m); i=1+int(np.argmax(q[1:,4])); x,y,a,b,_=[int(v) for v in q[i]]; return x,y,x+a+(0 if a>b*.6 else round(b*.17)),y+b      # di lato il bordo della D arriva al profilo
def mi_d(f):
    """specchia la figura ma lascia dritta la D"""
    x0,y0,x1,y1=lettera_d(f); p=4; x0-=p;y0-=p;x1+=p;y1+=p; w=f.shape[1]; x0=max(x0,0); x1=min(x1,w); r=mi(f).copy(); z=r[y0:y1,w-x1:w-x0]; o=f[y0:y1,x0:x1]; a=pezza(o[...,:3],(0,0,o.shape[1],o.shape[0]),3)[...,3:]/255.*cv2.GaussianBlur(cv2.erode(np.minimum(o[...,3],z[...,3]),np.ones((3,3))),(5,5),0)[...,None]/255.; z[...,:3]=(z[...,:3]*(1-a)+o[...,:3]*a).astype(np.uint8); return r
L=fig('dough_lato',4,2); F=fig('dough_fronte',4,2); M=fig('modello_dough',3,1); Lm=[mi_d(f) for f in L]; Fm=[mi_d(f) for f in F[:4]]+[mi(f) for f in F[4:]]
sei=[L[6],L[0],L[1],L[2],L[4],L[5]]; sei2=[Lm[i] for i in (0,1,2,4,5,6)]
dough=[M[1]]+sei+[mi_d(M[1])]+sei2+[F[0],F[2],Fm[2],F[4],F[6],Fm[6]]+L+Lm+[F[1],Fm[1],F[5],Fm[5]]; assert len(dough)==40
CAM={'fermi':[0,7,14,17],'passi':[list(range(20,28)),list(range(28,36)),[15,36,16,37],[18,38,19,39]],'lungo':52.8}
posa('dough',dough,61.5,24,63.5); HD['cammina']['dough']=CAM
def meno(f,h): return np.asarray(Image.fromarray(f).resize((max(1,round(f.shape[1]*h/f.shape[0])),h),1))
posa('minidough',[meno(f,250) for f in dough],30.7,8,31.7); HD['cammina']['minidough']={**CAM,'lungo':26.4}
va8=[F[1],F[2],Fm[1],Fm[2]]*2; vd8=[F[5],F[6],Fm[5],Fm[6]]*2
for n,p in (('disk3/doughpa',va8),('disk3/doughp',vd8)):
    b=[box(f) for f in orig('sprite',n[6:])]; posa(n,p,[float(q[3]-q[1]) for q in b],[(q[0]+q[2])/2 for q in b],64)

R=pezzi_interi(chiave(S+'ritr_dough.png'),3,2); ritratti('dough.talk',R[:5])
A=pezzi_interi(chiave(S+'ritr_altri.png'),3,2)
for n,f in (('disk3/secondo.talk',A[:2]),('disk2/giocatore.talk',[A[2]]),('disk2/segretario.talk',[A[3]]),('disk3/bemutsu.talk',[A[4]]),('disk3/tele.talk',[A[5]])): ritratti(n,f)
# ===== attrezzi per gli sfondi =====
class Dipinto:
    """riporta un dipinto sulle posizioni originali: xs, ys = coppie (unita' originale, pixel del dipinto)"""
    def __init__(s,W,H,xs=((0,0),(320,1586)),ys=((0,0),(200,992))): s.W,s.H=W,H; s.xu,s.xp=np.array(xs,float).T; s.yu,s.yp=np.array(ys,float).T; s.k=W/320; s.q=H/200
    def raddrizza(s,im):
        if im.shape[:2]!=(s.H,s.W): im=np.asarray(Image.fromarray(im).resize((s.W,s.H),1))
        mx=np.interp((np.arange(s.W)+.5)/s.k,s.xu,s.xp)-.5; my=np.interp((np.arange(s.H)+.5)/s.q,s.yu,s.yp)-.5; X,Y=np.meshgrid(mx,my); return cv2.remap(im,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    def p(s,*pp): return [(float(np.interp(x,s.xp,s.xu)*s.k),float(np.interp(y,s.yp,s.yu)*s.q)) for x,y in pp]       # punti del dipinto -> pixel raddrizzati
    def r(s,x0,y0,x1,y1): (a,b),(c,d)=s.p((x0,y0),(x1,y1)); return tuple(round(v) for v in (a,b,c,d))
    def u(s,*pp): return [(x*s.k,y*s.q) for x,y in pp]                                                              # unita' originali -> pixel
def quad(im,da,a,m=2):
    """porta il quadrilatero da (4 punti in senso orario) sul quadrilatero a; rende il pezzo RGBA e il suo rettangolo"""
    a=np.float32(a); x0,y0=np.floor(a.min(0))-m; x1,y1=np.ceil(a.max(0))+m; w,h=int(x1-x0),int(y1-y0); f=im if im.shape[2]==4 else np.dstack([im,np.full(im.shape[:2],255,np.uint8)]); T=cv2.getPerspectiveTransform(np.float32(da),a-np.float32([x0,y0]))
    c=cv2.warpPerspective(f[...,:3],T,(w,h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); al=cv2.warpPerspective(f[...,3],T,(w,h),flags=cv2.INTER_AREA); g=np.zeros((h*4,w*4),np.uint8); cv2.fillPoly(g,[np.int32((a-np.float32([x0,y0]))*4)],255); g=cv2.resize(g,(w,h),interpolation=cv2.INTER_AREA)
    return np.dstack([c,np.minimum(al,g)]),(int(x0),int(y0),int(x1),int(y1))

def ri(D,x0,y0,x1,y1): return round(x0*D.k),round(y0*D.q),round(x1*D.k),round(y1*D.q)
def ritaglio(im,r): return im[r[1]:r[3],r[0]:r[2]]
def scala(im,w,h): return np.asarray(Image.fromarray(im).resize((max(1,round(w)),max(1,round(h))),1))
# ===== stanze =====
# --- casa di Dough: nello sfondo tutto e' aperto, la variante _b ha tende, porta e cassapanca chiuse
C=Dipinto(1586,992,((0,0),(34,130),(92,428),(115,547),(140,677),(164,790),(227,1132),(267,1352),(290,1478),(320,1586)),((0,0),(26,118),(45,185),(69.5,314),(77,355),(102,484),(119,570),(137,678),(142,697),(172,857),(200,992)))
ca,cb=C.raddrizza(rgb('casadough')),C.raddrizza(rgb('casadough_b')); mis=(C.W,C.H)
tv=('p',C.u((163,109.5),(188.5,109.5),(188.7,126),(191.5,127),(191.5,137),(161,137),(161,126.5),(164.5,126)))
cuc=('p',C.u((276,60),(286,60),(286,67.5),(320,60),(320,200),(270,200),(270,172),(265.3,163),(265,127),(275.5,126),(275.5,97),(271,95),(271,69),(275,66)))
sofa=('p',C.u((142.5,145),(147,141.2),(230,141.2),(234,145),(234.5,148.5),(240,147.8),(244.5,150),(244.5,154),(239,156),(236,160),(236.5,172.5),(232.5,172.5),(231.5,169.5),(145.5,169.5),(144.5,172.5),(140,172.5),(140.5,160),(137,155.5),(131.5,154),(131.5,152.6),(142.5,152.6)))
panca=('p',C.u((37,140),(55,137),(66,151),(66,169.5),(44,172),(37,153)))
stanza('disk3/casadough','casadough',ca,[[tv,cuc,sofa,panca],[cuc,sofa,panca],[sofa,panca]])
b='disk3/casadough/'
def tenda(n,r,rac,pos,al):      # r = tenda tirata, rac = tenda raccolta (strizzata), al = altezza del telo da strizzare
    r=ri(C,*r); q=ri(C,*rac); t=ritaglio(cb,ri(C,*al)); appoggia(b+n,[pezza(cb,r),pezza(scala(t,q[2]-q[0],q[3]-q[1]),(0,0,q[2]-q[0],q[3]-q[1]),1)],[r,q],pos,mis)
tenda('bagno',(110,73,140.3,138),(134.2,74.5,139.8,137),(111,78),(112,74.5,139.5,137))
tenda('dispensa2',(161,71.5,197,137.5),(162.8,73,168.2,109.5),(164,76),(164,73,194,109.5))
tenda('dispensa',(195,71.5,228,137.5),(221,73,226.6,136),(196,76),(197,73,226,136))
foglia=C.u((253.3,74.6),(264.7,73.2),(264.7,140.5),(253.3,139)); piatta=cv2.warpPerspective(cb,cv2.getPerspectiveTransform(np.float32(foglia),np.float32([(0,0),(120,0),(120,680),(0,680)])),(120,680),flags=cv2.INTER_CUBIC); ang=[(0,0),(120,0),(120,680),(0,680)]
chiusa=cb.copy(); f,r=quad(piatta[:,::-1],ang,foglia); z=chiusa[r[1]:r[3],r[0]:r[2]]; a=f[...,3:]/255.; z[...]=(z*(1-a)+f[...,:3]*a).astype(np.uint8); r0=ri(C,249,70,267,144)
f1,r1=quad(piatta,ang,C.u((237.8,74.8),(250.6,73),(250.6,141.2),(237.8,137.4))); appoggia(b+'porta',[pezza(chiusa,r0),f1],[r0,r1],(236,73),mis)
legno=scala(ritaglio(cb,ri(C,46,154,65,169)),220,220).copy(); coper=scala(ritaglio(cb,ri(C,44,143,54,149)),220,220); m=np.zeros((220,220),np.uint8); m[18:-18,18:-18]=1; vasc=np.where(m[...,None]>0,(legno*.62).astype(np.uint8),coper); cv2.rectangle(vasc,(18,18),(201,201),(45,14,8),4); cv2.rectangle(vasc,(1,1),(218,218),(45,14,8),5)
r0=ri(C,34,139.6,67.5,173); f1,r1=quad(np.ascontiguousarray(vasc),[(0,0),(220,0),(220,220),(0,220)],C.u((17,141.5),(33.5,140),(38.7,157.5),(20.5,161.5))); appoggia(b+'cassapanca',[pezza(cb,r0),f1],[r0,r1],(13,135),mis)

# --- pose di Dough
P=fig('pose',4,2); hb=62.3; posa('disk3/bacio',P[:4],hb,[45.5-f.shape[1]*hb/f.shape[0]/2 for f in P[:4]],63.5,'centro')
posa('disk3/botte1',[P[4]],55.,24,57,'centro'); posa('disk3/botte2',P[5:8],41.,[60-f.shape[1]*41/f.shape[0]/2 for f in P[5:8]],42,'centro')

# --- oggetti piccoli (radio, telecomando, cuori, pacco, lettera, pallina, katana)
def su(nome,pezzi,rif,**k):
    """ogni pezzo dentro il riquadro del fotogramma originale (proporzioni salve, appoggiato in basso); rif = riquadri nel fotogramma"""
    atlante(nome,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,p,b in zip(HD[nome]['c'],pezzi,rif): w,h=b[2]-b[0],b[3]-b[1]; g=min(w/p.shape[1],h/p.shape[0]) if not k.get('riempi') else max(w/p.shape[1],h/p.shape[0]); c[4:]=[round((b[0]+b[2])/2-p.shape[1]*g/2,2),round((b[3]-p.shape[0]*g) if not k.get('mezzo') else (b[1]+b[3])/2-p.shape[0]*g/2,2),round(p.shape[1]*g,2),round(p.shape[0]*g,2)]
K1=fig('cose1',4,3); piccolo=lambda f,h=200: meno(f,h) if f.shape[0]>h else f
su('disk3/radio',[K1[0]],[(.5,.5,21.5,9.6)]); su('disk3/teletv',[K1[1]],[(0,-1,9,5.5)]); su('disk3/cuoricino',[piccolo(f) for f in K1[2:8]],[box(f) for f in orig('sprite','cuoricino')],mezzo=1)

# --- esterno del carcere: nello sfondo l'anta sinistra del portone e' aperta
E=Dipinto(1586,992,((0,0),(76,341),(79,357),(102,495),(112.5,545),(129,647),(150,763),(163,817),(242,1245),(320,1586)),((0,0),(11,44.6),(52,258),(81,387),(93,439),(114,521),(152,724),(170,823),(200,992)))
er=rgb('estcarc'); ec=E.raddrizza(er)
lati=[('p',E.u((0,0),(76.2,0),(76.2,200),(0,200))),('p',E.u((242,0),(320,0),(320,200),(242,200)))]
muro=[('p',E.p((341,300),(640,300),(640,390),(602,402),(570,421),(549,448),(545,460),(545,868),(500,880),(341,893),(341,620),(358,620),(358,708),(376,712),(483,703),(483,556),(462,533),(432,525),(400,529),(374,543),(358,562),(358,620),(341,620)))]
ferri=[('l',E.p(*q),w) for q,w in ([[(x,524),(x-1,712)],7] for x in (377,404,431,458))]+[('l',E.p(*q),w) for q,w in (([(358,583),(483,582)],7),([(358,630),(483,628)],7),([(358,672),(402,672)],6),([(448,670),(483,670)],6))]+[('l',E.p(*[(425.5+24*np.cos(t),667+25*np.sin(t)) for t in np.linspace(0,6.4,40)]),6)]
stanza('disk3/estcarc','estcarc',ec,[lati+muro+ferri+[('p',E.p((341,500),(500,500),(500,745),(341,745)))],lati+muro+ferri,lati])
anta=er.copy(); anta[580:650,692:748]=anta[655:725,692:748]; m=np.zeros(anta.shape[:2],np.uint8); cv2.fillPoly(m,[np.int32([(647,406),(676,411),(706,422),(735,441),(755,466),(762,490),(762,812),(647,823)])],255); anta=np.dstack([anta,cv2.GaussianBlur(m,(3,3),0)]); da=[(762,406),(647,406),(647,823),(762,812)]
f0,r0=quad(anta,da,E.p((545,402),(649,406),(649,823),(545,835))); f1,r1=quad((anta*np.array([.72,.72,.72,1])).astype(np.uint8),da,E.p((545,402),(598,424),(598,812),(545,835)))
def dentro_arco(f,r):      # l'anta non esce dal vano del portone
    g=np.zeros((E.H,E.W),np.uint8); cv2.fillPoly(g,[np.int32(E.p((545,850),(545,458),(549,446),(570,419),(602,400),(640,389),(655,388),(655,850)))],255); f=f.copy(); f[...,3]=np.minimum(f[...,3],cv2.GaussianBlur(g,(3,3),0)[r[1]:r[3],r[0]:r[2]]); return f
appoggia('disk3/estcarc/portone',[dentro_arco(f0,r0),dentro_arco(f1,r1)],[r0,r1],(112,84),(E.W,E.H))
def luce(f,g): f=f.copy(); f[...,:3]=np.clip(f[...,:3]*g,0,255).astype(np.uint8); return f
su('disk3/secondo',[luce(meno(f,330),1.3) for f in fig('secondo',3,1)],[(2,1.5,29,25.5)]*3)
# --- tangenziale: uno sfondo per 13 stanze
T=Dipinto(1586,992,((0,0),(88.3,423),(156.5,790),(224.5,1145),(320,1586)),((0,0),(21,97),(57.5,250),(99,440),(121.3,566),(131.7,612),(133.5,625),(161,757),(190.5,927),(191.5,940),(200,992)))
stanza('disk3/tgz','tgz',T.raddrizza(rgb('tgz')),[[],[],[]])
def veicolo(n,pezzi):      # stessa larghezza e stesse ruote dell'originale
    B=[box(f) for f in orig('sprite',n)]; atlante('disk3/'+n,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,p,b in zip(HD['disk3/'+n]['c'],pezzi,B): g=(b[2]-b[0])/p.shape[1]; c[4:]=[b[0],round(b[3]-p.shape[0]*g,2),b[2]-b[0],round(p.shape[0]*g,2)]
V=fig('auto',3,4)
def grigia(f): f=f.copy(); l=f[...,:3].astype(float)@[.3,.55,.15]; b=(f[...,2].astype(int)-f[...,0])>8; g=np.clip(l*1.45+18,0,235)[...,None]*np.array([1,1,1.01]); f[...,:3]=np.where(b[...,None]&(l[...,None]>45),g,f[...,:3]).clip(0,255).astype(np.uint8); return f
veicolo('auto4',V[:3]); veicolo('auto1',V[3:6]); veicolo('auto2',V[6:9]); veicolo('auto3',[mi(grigia(f)) for f in V[:3]]); veicolo('auto',V[9:]+[mi(f) for f in V[9:]])
if c_e('cosetgz'):
    Z=fig('cosetgz',3,3); B=lambda n:box(orig('sprite',n)[0])
    for n,i in (('cestino',0),('albero',1),('erba',2),('telefono',3),('palo',4),('lastfood',6),('rifiuti',7)): su('disk3/'+n,[Z[i]],[B(n)])
    cc=Z[5]; y=np.where(cc[...,3].max(1)>0)[0]; t=np.split(y,np.where(np.diff(y)>3)[0]+1); su('disk3/tioko',[taglia(cc[t[0][0]:t[0][-1]+1])],[B('tioko')],mezzo=1); su('disk3/prison',[taglia(cc[t[-1][0]:t[-1][-1]+1])],[B('prison')],mezzo=1)
su('disk3/pacchetto',[K1[8]],[box(orig('sprite','pacchetto')[0])]); su('disk3/lettera',[K1[9]],[box(orig('sprite','lettera')[0])]); su('disk2/pallina',[piccolo(K1[10],160)],[box(orig('sprite','pallina')[0])],mezzo=1)

# --- taxi: le espressioni sono pezze prese da tre varianti dello stesso dipinto
X=Dipinto(1586,992,((0,0),(320,1586)),((0,0),(54,238),(74,342),(154,764),(200,992))); tx=[X.raddrizza(rgb(n)) for n in ('taxint','taxint_1','taxint_2','taxint_3')]
stanza('disk3/taxint','taxint',tx[0],[[],[],[]])
def volti(n,q,r,pos):      # q = varianti (None = come nello sfondo)
    v=[i for i in q if i is not None]; appoggia(n,[pezza(tx[i],r,8) for i in v],[r]*len(v),pos,(X.W,X.H)); it=iter(HD[n]['c']); HD[n]['c']=[0 if i is None else next(it) for i in q]
capo=X.r(425,330,650,578); volti('disk3/occhi',[None,1,None],X.r(440,410,630,475),(92,73)); volti('disk3/bocca',[2],capo,(92,102)); volti('disk3/testa',[3],capo,(86,72)); volti('disk3/testadough',[None,1,2],X.r(910,330,1095,572),(186,83))

Q=lambda *c: tuple((a,b*4.956) for a,b in c)
# --- ciondolo del taxi: lo stesso pupazzo ruotato attorno al cordino; pugno e muso del taxi per la piazza
B=fig('bambole',4,2); G4=fig('gente',4,2)
def appeso(f,gradi,px=27.5,h=38,W=48,k=8):
    f=np.asarray(Image.fromarray(f).resize((round(f.shape[1]*h*k/f.shape[0]),h*k),1)); ax=np.where(f[:12,:,3]>128)[1].mean(); m=20*k; t=np.zeros((h*k+2*m,W*k+2*m,4),np.uint8); x=round(m+px*k-ax); t[m:m+f.shape[0],x:x+f.shape[1]]=f
    a=t.astype(np.float32); a[...,:3]*=a[...,3:]/255; a=cv2.warpAffine(a,cv2.getRotationMatrix2D((m+px*k,m),gradi,1),a.shape[1::-1],flags=cv2.INTER_LINEAR); a[...,:3]/=np.maximum(a[...,3:],1)/255; a=np.clip(a,0,255).astype(np.uint8); b=box(a,20)
    return a[b[1]:b[3],b[0]:b[2]],[(b[0]-m)/k,(b[1]-m)/k,(b[2]-b[0])/k,(b[3]-b[1])/k]
S5=[appeso(B[7],g) for g in (-26,-9,0,9,18)]; atlante('disk3/sumino',[f for f,_ in S5],[(0,0,1,1)]*5,1.)
for c,(_,r) in zip(HD['disk3/sumino']['c'],S5): c[4:]=[round(v,2) for v in r]
pg=G4[6]; h,w=pg.shape[:2]; t=np.zeros((h+60,w+70,4),np.uint8); t[60:,:w]=pg; yp=60+int(np.where(pg[:,-w//12:,3]>128)[0].mean()); im=Image.fromarray(t); d=ImageDraw.Draw(im)
for i in range(10):
    a=i*math.pi/5; r0,r1=(34,62) if i%2 else (34,50); d.line([(w-4+r0*math.cos(a),yp+r0*math.sin(a)),(w-4+r1*math.cos(a),yp+r1*math.sin(a))],fill=(255,244,200,255),width=6)
su('disk3/pugno',[taglia(np.asarray(im))],[(3,2,64,63)])
tx1=mi(V[9]); tx1=tx1[:,round(tx1.shape[1]*.52):]; atlante('disk3/taxi',[tx1],[(0,0,1,1)],1.); hh=48*tx1.shape[0]/tx1.shape[1]; HD['disk3/taxi']['c'][0][4:]=[0,round(45-hh,2),48,round(hh,2)]
# --- sala dei pachinko
P=Dipinto(1586,992,Q((0,0),(50,35),(79,68),(110,103),(131,126),(222,222),(234,237),(271,278),(283,290),(320,320)),Q((0,0),(48,39),(62,52),(81,74),(121,121),(145,149),(157,163),(161,167),(200,200)))
muro_p=[('p',P.u((283.3,0),(320,0),(320,200),(283.3,200)))]; stanza('disk2/pacinko','pacinko',P.raddrizza(rgb('pacinko')),[muro_p]*3)
posa('disk2/giocatore',G4[4:6],53,18,54,'centro')
# --- la macchina da vicino: la pallina passa dietro ai chiodini
M=Dipinto(1586,992,Q((0,0),(62,62),(81,79),(100,97),(166,161),(232,224),(258,245),(275,264),(320,308)),Q((0,0),(7.5,5.5),(27,25.5),(54,53.5),(80,79),(110,107.5),(132.5,129),(146,141),(160,156),(188,183),(200,195)))
mp=M.raddrizza(rgb('pacinkoexa')); q=[k for k in cat if k['tipo']=='maschere' and k['nome'].lower()=='pacinkoexa'][0]; mv=np.asarray(Image.open(G+q['png']).convert('L') if Image.open(G+q['png']).mode not in('L','P') else Image.open(G+q['png']))
grigio=cv2.GaussianBlur(mp.min(2).astype(np.float32),(0,0),2.2); fo=[('p',M.u((95,143),(239,143),(239,200),(95,200)))]; n,_,st,ce=cv2.connectedComponentsWithStats(((mv==1)&(np.arange(mv.shape[0])[:,None]<138)).astype(np.uint8)); mossi=0
for (x,y,w,h,a),(cx,cy) in zip(st[1:],ce[1:]):
    X,Y=M.u((cx+.5,cy+.5))[0]; r=max(w,h)/2*4.956
    if a<14 and w<5: v=grigio[max(0,int(Y)-11):int(Y)+12,max(0,int(X)-11):int(X)+12]; j,i=np.unravel_index(v.argmax(),v.shape); X,Y,r=max(0,int(X)-11)+i,max(0,int(Y)-11)+j,5; mossi+=1
    fo.append(('p',[(X+r*math.cos(t*math.pi/8),Y+r*math.sin(t*math.pi/8)) for t in range(16)]))
print('chiodini',mossi,'tondi',n-1-mossi); stanza('disk2/pacinkoexa','pacinkoexa',mp,[fo,[],[]])
# --- ingresso della residenza
R=Dipinto(1586,992,Q((0,0),(57,48.5),(68,60.5),(79,71.5),(106,101),(132,129),(157,154),(173,172),(203,202),(226,227),(240,245),(247,250),(265,270),(320,320)),Q((0,0),(21,17),(88,80),(117,109.5),(130,123.5),(150,146),(160,157),(171.5,170),(184.5,183),(200,200)))
stanza('disk2/resint','resint',R.raddrizza(rgb('resint')),[[('p',R.u((0,0),(58,0),(58,100),(67.5,108),(67.5,200),(0,200)))],[],[]])
K=fig('coseres',3,2); su('disk2/portaintres',[K[0]],[(.5,-1,27,40)],riempi=True); HD['disk2/portaintres']['c']+=[0]
def distorto(f,q):         # quadro visto di sbieco: q = quattro angoli in unita'
    k=8; h,w=f.shape[:2]; r,z=quad(f,[(0,0),(w,0),(w,h),(0,h)],[(x*k+80,y*k+80) for x,y in q]); return r,[(z[0]-80)/k,(z[1]-80)/k,(z[2]-z[0])/k,(z[3]-z[1])/k]
def sbieco(n,f,q):
    g,r=distorto(f,q); atlante(n,[g],[(0,0,1,1)],1.); HD[n]['c'][0][4:]=[round(v,2) for v in r]
for n in ('quadrocassa','quadrocripta'): sbieco('disk2/'+n,K[1],[(0,5),(10,2),(10,43),(0,43)])
sbieco('disk2/opencassa',K[2],[(3,1),(25,1),(25,36),(3,36)]); su('disk2/vasetto',[K[3]],[(-.5,-1.5,7.5,9)]); su('disk2/cripta',[K[4]],[(0,0,48,45)],riempi=True); su('disk2/katana',[inclina(K1[11],0)] if K1[11].shape[1]>K1[11].shape[0]*4 else [K1[11]],[(0,-2,43,5)],mezzo=True)
sg=[G4[0],G4[1],G4[3]]; posa('disk2/segretario',[meno(f,330) for f in sg]+[mi(meno(f,330)) for f in sg],62,[25]*3+[23]*3,63)
su('disk2/bambola1',B[:4],[(6,7,28,22),(6,3,31,22),(1,3,31,22),(1,3,31,22)]); su('disk2/bambola2',B[4:7],[(8,28,37,60),(3,12,45,58),(1,0,48,60)])
# --- davanti all'albergo
A=Dipinto(1586,992,Q((0,0),(103,97.5),(147,143),(167,167),(205,208),(213,221),(240,248),(280,286.5),(320,320)),Q((0,0),(28,23),(54,49),(113,106),(133,121.5),(147,139),(162,153),(194,190),(200,200)))
stanza('disk3/hotelest','hotelest',A.raddrizza(rgb('hotelest')),[[('p',A.u((92,143),(147,161),(147,200),(80,200))),('p',A.u((272,145),(320,149),(320,200),(273,200)))],[],[]])
# --- icone della borsa
I=fig('icone',5,4); N1='GESSO LETTERA LATTINA LINGUETTA PACCOLETTERA PACCO 1000Y KCASA PALLINE MAGNETE MANDATO CHIAVEING VASO VASOPALLE SIGARI BACCHETTE SOPRA1 GONFIA KRES CDROM'.split(); d=dict(zip(N1,I))
if c_e('yen'): d['1000Y']=fig('yen',1,1)[0]
d.update(VASINO=K[3],VASETTO=K[3],RADIO=K1[0],TVTELE=K1[1],PALLINA=K1[10],KATANA=K1[11]); icone(d)

fine()
