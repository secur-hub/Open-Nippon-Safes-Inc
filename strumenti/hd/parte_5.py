import sys; sys.path.insert(0,'strumenti'); from hd_base import *
parte(5); S='prova-hd/parte5/'
import hd_base; _taglia=taglia; hd_base.taglia=lambda f:_taglia(f) if (f[...,3]>110).any() else f[:1,:1]     # una cella vuota non ferma il ritaglio
MIS=(1586,992); K=1586/320
def dip(n):
    """dipinto portato alla misura comune"""
    im=Image.open(S+n+'.png').convert('RGB'); return np.asarray(im if im.size==MIS else im.resize(MIS,1))
def ritaglio(nome,ims,forme,pos,sfuma=6):
    """pezze di forma libera prese da un dipinto gemello: forme = poligono in pixel (None = casella vuota), pos = dove il gioco mette l'oggetto, sfuma = bordo morbido"""
    pz=[]; rr=[]
    for im,p in zip(ims,forme):
        if p is None: continue
        m=np.zeros((MIS[1],MIS[0]),np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],255)
        if sfuma: e=cv2.erode(cv2.copyMakeBorder(m,20,20,20,20,cv2.BORDER_REPLICATE),np.ones((sfuma+1,sfuma+1),np.uint8)); m=cv2.blur(e,(sfuma+1,sfuma+1))[20:-20,20:-20]
        y,x=np.where(m>0); r=(int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1); pz.append(np.dstack([im[r[1]:r[3],r[0]:r[2]],m[r[1]:r[3],r[0]:r[2]]])); rr.append(r)
    appoggia(nome,pz,rr,pos,MIS); it=iter(HD[nome]['c']); HD[nome]['c']=[next(it) if p is not None else 0 for p in forme]
def rett(x0,y0,x1,y1): return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def sopra(base,im,p,sfuma=8):
    """copia nel dipinto base la zona p del dipinto gemello"""
    m=np.zeros(base.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(p,np.int32)],255); m=cv2.blur(cv2.erode(m,np.ones((sfuma+1,)*2,np.uint8)),(sfuma+1,)*2)[...,None]/255.; return (base*(1-m)+im*m).astype(np.uint8)
def u(P): return [(x*K,y*K*200/198.25*.9913) for x,y in P]        # unita' del gioco -> pixel
# ===== parchi: un solo prato con le siepi, sopra ci vanno le pezze (panchina, viale, fontana, galleria, ristorante, estremita') =====
P2,P3,P4,GA,RI,FI=[dip(n) for n in ('p2','p3','p4','gall','rist','fini')]
banco=rett(600,612,990,742); intera=[('p',[(0,739),(1586,739),(1586,842),(0,842)])]; aperta=[('p',[(0,739),(652,739),(650,825),(636,842),(0,842)]),('p',[(923,739),(1586,739),(1586,842),(946,842),(924,825)])]
vasca=[('p',[(0,739),(559,739),(557,825),(548,842),(0,842)]),('p',[(1025,739),(1586,739),(1586,842),(1034,842),(1026,825)]),('p',[(587,748),(630,748),(632,798),(953,798),(953,748),(998,748),(998,828),(587,828)])]
vuote=[[],[]]
def maschera(nome,forme):
    """maschera in piu' per uno sfondo che ne usa diverse"""
    for l in range(3):
        m=Image.new('L',(MIS[0]*2,MIS[1]*2)); d=ImageDraw.Draw(m)
        for z in forme[l]: d.polygon([(x*2,y*2) for x,y in z[1]],fill=255)
        t=Image.new('RGBA',MIS); t.putalpha(m.resize(MIS,1)); t.save(O+f'{nome}_maschera_{l}.webp',lossless=True)
maschera('parco_viale',[aperta]+vuote); maschera('parco_vasca',[vasca]+vuote)
MA={'parcod':'parco_viale_maschera_','parcoud':'parco_viale_maschera_',**{s:'parco_vasca_maschera_' for s in ('it/parco6','donnait/parco6','dinoit/parco25','donnait/parco25','doughit/parco25')}}
for n,b in (('parco2',P2),('parco3',P3),('parco4',P4)): stanza('disk4/'+n,n,b if b is P4 else sopra(b,P4,banco),[intera]+vuote,maschere=MA)
for n in ('siepel','sieper'): HD['disk4/'+n]={'f':'disk4_siepe.webp','c':[0]}
ritaglio('disk4/siepe',[P2],[rett(618,616,960,742)],(112,130),6)
ritaglio('disk4/sieped',[GA],[[(640,700),(934,700),(936,830),(1040,992),(520,992),(636,830)]],(112,130),8)
fo=RI.copy(); pil=cv2.resize(RI[684:792,760:824],(64,92),interpolation=cv2.INTER_AREA); fo[684:700,760:824]=P4[684:700,760:824]; fo[700:792,760:824]=pil     # il pilastro resta sotto la siepe di dietro
ritaglio('disk4/fontana',[fo],[[(536,700),(1050,700),(1050,852),(536,852)]],(112,130),6)      # poi va passata UNA volta in strumenti/disegni/fontana.py (toglie il riquadro attorno alla colonnina)
ritaglio('disk4/galleria',[GA],[[(340,190),(1240,190),(1240,700),(340,700)]],(112,70),16)
rs=sopra(RI,P4,rett(560,692,1030,760),4); ritaglio('disk4/ristorante',[rs],[[(320,190),(1210,190),(1210,704),(990,704),(990,741),(600,741),(600,704),(320,704)]],(92,51),6)
ritaglio('disk4/endsiepel',[FI],[[(-20,580),(480,580),(480,1012),(-20,1012)]],(32,130),16)
ritaglio('disk4/endsieper',[FI],[[(1100,580),(1606,580),(1606,1012),(1100,1012)]],(208,130),16)

# --- parco1 (cancello rosso)
stanza('disk4/parco1','parco1',dip('parco1'),[[('p',[(0,831),(661,831),(662,880),(645,915),(0,915)]),('p',[(924,831),(1586,831),(1586,915),(940,915),(923,880)])]]+vuote)
# --- chi passeggia: donne in kimono e monaco; carretto, ramo e seghetto
def rimpicciolisci(f,h):
    q=h/f.shape[0]; return f if q>=1 else np.asarray(Image.fromarray(f).resize((max(1,round(f.shape[1]*q)),h),1))
G=fig('passeggio',6,2,blu=True); G=[rimpicciolisci(f,300) for f in G]
for n in range(3):
    a,b=G[2*n],G[2*n+1]; posa(f'disk4/pazza{n+1}',[a,b,mi(b),mi(a)],30.,[13.5,16.5,15.5,18.5] if n<2 else [14,16,16,18],32); HD['passo'][f'disk4/pazza{n+1}']={'n':2,'g':[[1,0,1,0],[2,3,2,3]],'c':30}
a,b,c,d,e,f=G[6:]; posa('disk4/minimonaco2',[a,b,c,mi(a),mi(b),mi(c),d,d,mi(d),e,f,mi(f)],30.,8,31); HD['passo']['disk4/minimonaco2']={'n':3,'g':[[1,0,2,0],[4,3,5,3],[7,6,8,6],[10,9,11,9]],'c':32}
C=fig('parco_cose',2,2,blu=True); posa('disk4/hotdog',[fig('parco_cose',2,2)[0]],45.,23.5,46,'centro'); ritratti('disk4/hotdog.talk',[C[3]])
posa('disk4/sega',[inclina(C[2],-8)],11.5,4,13,'centro'); posa('disk4/ramo',[fig('parco_cose',2,2)[1]],9.,19,20,'centro')
for s in ('it/parco16','it/parco18','dinoit/parco19','donnait/parco19','doughit/parco19'): HD[s+'/center']={'f':'disk4_siepe.webp','c':[0]}      # niente panchina davanti alla galleria d'alberi
# ===== piazza con l'arena =====
A,B_=dip('plaza4'),dip('plaza_b')
insegna=[(1464,1000),(1464,250),(1480,228),(1600,238),(1600,1000)]; davanti=[('p',insegna),('p',[(770,975),(1586,832),(1586,992),(770,992)]),('p',[(0,736),(268,850),(238,818),(318,783),(337,792),(337,992),(0,992)]),('p',[(370,992),(372,945),(398,929),(427,929),(427,912),(733,912),(733,929),(764,930),(786,968),(786,992)])]
tende=[('p',[(186,313),(255,313),(255,468),(186,468)]),('p',[(293,460),(330,440),(400,437),(500,446),(582,468),(581,512),(540,532),(440,541),(350,535),(294,517)])]
stipiti=[('p',[(1244,560),(1326,548),(1326,808),(1246,808)]),('p',[(1097,556),(1132,560),(1132,735),(1097,750)])]
stanza('disk4/plaza4','plaza4',A,[stipiti+tende+davanti,tende+davanti,davanti])
ritaglio('disk4/porta1',[B_]*2,[None,[(1085,556),(1282,570),(1244,572),(1252,812),(1070,812),(1068,770),(1100,745)]],(233,114),2)
ritaglio('disk4/porta2',[B_]*2,[None,rett(752,494,848,684)],(159,104),4)
p3=[(333,524),(440,542),(545,532),(550,698),(333,668)]; ritaglio('disk4/porta3',[B_]*2,[None,p3],(95,108),2); ritaglio('disk4/plaza4/torre',[B_]*2,[None,p3],(98,110),2)
# --- Donna piccola (dai disegni di prova-hd/gen)
def foglio_gen(n,nx,ny): return [taglia(f) for f in celle(chiave('prova-hd/gen/'+n+'.png'),nx,ny)]
def schiera(lato,fr,fermi):
    """i 24 fotogrammi di Donna + 2 passi intermedi, nello stesso ordine di ritaglia_hd.py; fermi = fronte, lato destro, spalle"""
    d=[fermi[1]]+lato; return d+[mi(f) for f in d]+[fermi[0],fr[0],mi(fr[0]),fermi[2],fr[4],mi(fr[4]),fr[1],fr[5]]
CAMMINA={'fermi':[0,9,18,21],'passi':[list(range(1,9)),list(range(10,18)),[24,19,24,20],[25,22,25,23]]}
def mini(nome,serie,h=30.): posa(nome,[rimpicciolisci(f,260) for f in serie],h,8,31.5); HD['cammina'][nome]={**CAMMINA,'lungo':25.5}
donna=schiera(foglio_gen('donna_lato',4,2),foglio_gen('donna_fronte',4,2),foglio_gen('rif',3,1)); mini('minidonna',donna)
posa('disk4/minipassa2',[rimpicciolisci(taglia(celle(chiave('prova-hd/gen/passanti.png'),6,2)[3]),260)],29.5,8,30.5)

# ===== panchina dei punk =====
stanza('disk4/punks','punks',dip('punks'),[[('p',[(0,926),(400,926),(1586,924),(1586,992),(0,992)])]]+vuote)
Q=fig('punks_fig',4,3,blu=True); Q[:8]=fig('punks_fig',4,3)[:8]
posa('disk4/punka',Q[:3],42.,32,42,'centro'); posa('disk4/punko',[Q[3],Q[4],Q[5]],41.,34,42,'centro')
posa('disk4/punkosu',[Q[6]],60.,13,61,'centro'); posa('disk4/punkoehi',[Q[7]],50.,18.5,51,'centro')
libro=[Q[9],inclina(Q[9],-90),Q[10],inclina(Q[10],-90)]; dentro('disk4/fumetto',[rimpicciolisci(f,220) for f in libro],16,16,8,16); dentro('disk4/fumettoget',Q[11],16,8,8,11.5)
VEC=json.loads(open(O+'hd.js',encoding='utf8').read().split('.HD=',1)[1].rstrip().rstrip(';')); HD['disk4/punk']=VEC['disk3/punk']; HD['passo']['disk4/punk']=VEC['passo']['disk3/punk']     # lo stesso punk che passa in piazza
def metti(nome,pezzi,rr):
    """ogni figura nel suo rettangolo: rr = (centro x, piedi y, altezza) in unita' del riquadro originale"""
    posa(nome,pezzi,[r[2] for r in rr],[r[0] for r in rr],0); [c.__setitem__(5,round(r[1]-r[2],2)) for c,r in zip(HD[nome]['c'],rr)]
# ===== portineria dell'hotel =====
co=dip('corrihotel'); banco=('p',[(945,547),(1057,535),(1326,572),(1326,834),(948,713)]); muri=[('p',rett(-5,-5,284,997)),('p',rett(1325,-5,1591,997))]; parete=('p',[(1090,256),(1112,250),(1330,150),(1330,600),(1090,545)])
stanza('disk4/corrihotel','corrihotel',co,[[banco,parete]+muri,[banco]+muri,muri])
def acciaio(im,p,mezzo):
    """ante d'acciaio dell'ascensore, chiuse"""
    H,W=im.shape[:2]; r=np.random.default_rng(5); righe=cv2.blur(r.normal(0,16,(H,W)).astype(np.float32),(1,41)); x=np.arange(W)[None]; luce=118+26*np.sin((x-p[0][0])/38.)-(np.arange(H)[:,None]-p[0][1])*.09; g=np.clip(luce+righe,30,210); d=np.dstack([g*.98,g,g*1.03]).astype(np.uint8)
    for a in (mezzo,): cv2.line(d,(a,0),(a,H),(18,18,20),3); cv2.line(d,(a+3,0),(a+3,H),(176,180,186),1); cv2.line(d,(a-4,0),(a-4,H),(70,72,76),2)
    q=np.array(p,np.int32); m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[q],255); o=im.copy(); o[m>0]=d[m>0]; cv2.polylines(o,[q],True,(22,18,18),3,cv2.LINE_AA); return o
po=[(973,286),(1090,277),(1090,537),(1057,534),(973,542)]; ritaglio('disk4/portasce',[acciaio(co,po,1031)]*2,[po,None],(199,61),1)
E_=fig('hotel_fig',4,2); metti('disk4/portiere',E_[:4],[(0,0,25)]*4)
for c in HD['disk4/portiere']['c']: c[4]=round(25.5-c[6],2); c[5]=4.
metti('disk4/corre',E_[4:7],[(23.5,63.5,62),(23,55.5,52),(23.5,60,58.6)]); posa('disk4/telefona',[E_[7]],62.,24,63,'centro')
bi=np.full((90,36,4),255,np.uint8); bi[...,:3]=np.linspace(244,212,90)[:,None,None]*np.array([1,.98,.92]); bi[:3]=bi[-3:]=(40,30,25,255); bi[:,:3]=bi[:,-3:]=(40,30,25,255); dentro('disk4/messaggio',bi,4,8.2,3,4.4)
# ===== corridoio dei loculi =====
ho=dip('hotel'); stanza('disk4/hotel','loculi',ho,[[],[],[]]); posa('disk4/portaloculo',[taglia(pezza(ho,(1168,517,1369,719),3))],32.,16,30,'centro')
# ===== salone di bellezza =====
stanza('disk4/salonbeaute','salonbeaute',dip('salonbeaute'),[[('p',rett(-5,-5,108,997))]]+vuote)
F=fig('salon_fig',5,2); posa('disk4/sedia',[F[0]],41.5,11.5,44,'centro'); metti('disk4/figaro',F[6:10],[(24,63,61)]*4)
s=56/F[1].shape[0]; COLLO=330; corpo=taglia(F[2][F[2].shape[0]-COLLO:]); teste=[]
for f in (F[4],F[3],F[2],F[2]): t_=f[:f.shape[0]-COLLO+5].copy(); teste.append(t_)
atlante('disk4/seduta',[F[1],corpo],[(0,0,1,1)]*2,1.)
for c in HD['disk4/seduta']['c']: c[4:]=[.6,round(56.5-c[3]*s,2),round(c[2]*s,2),round(c[3]*s,2)]
atlante('disk4/testina',teste,[(0,0,1,1)]*4,1.); x0=[box(f)[0] for f in teste]
for c,f in zip(HD['disk4/testina']['c'],(F[4],F[3],F[2],F[2])): c[4:]=[.6-8,round(56.5-f.shape[0]*s,2),round(c[2]*s,2),round(c[3]*s,2)]
# ===== ritratti =====
R=fig('ritr',4,3,blu=True); g_=fig('ritr',4,3)[0].copy(); g_[...,2]=np.minimum(g_[...,2],g_[...,:2].max(2)); ritratti('disk4/punks.talk',[g_,R[1]]); ritratti('disk4/figaro.talk',R[2:4]); ritratti('disk4/portiere.talk',R[4:6]); ritratti('disk2/imperatore.talk',R[6:11])
# ===== salone dell'imperatore =====
OG=fig('oggetti',4,4,blu=True); SA,A1,A2=dip('salone'),dip('salone_a'),dip('salone_b')
stanza('disk2/salone','salone',SA,[[('p',[(1290,500),(1345,520),(1368,500),(1508,500),(1508,895),(1540,905),(1591,920),(1591,40),(1260,258)])]]+vuote)
def cerchio(x,y,r): return [(x+r*np.cos(a),y+r*np.sin(a)) for a in np.linspace(0,6.283,60)]
ritaglio('disk2/cassaarmadio',[A2]*2,[cerchio(774,771,76),None],(146,148),4)
def sagoma(n,P):
    """pezzo del foglio n dentro un poligono (pixel del foglio)"""
    a=chiave(S+n+'.png'); m=np.zeros(a.shape[:2],np.uint8); cv2.fillPoly(m,[np.array(P,np.int32)],255,cv2.LINE_AA); a[...,3]=np.minimum(a[...,3],m); return _taglia(a)
sp=sagoma('oggetti',[(x/2+205,y/2+940) for x,y in [(1228,22),(1300,14),(1380,40),(1425,290),(1385,520),(1310,565),(1240,552),(1205,532),(1206,455),(1172,455),(1172,405),(1200,400),(1192,325),(1156,325),(1156,275),(1190,272),(1195,212),(1162,212),(1162,165),(1200,162),(1206,124),(1188,124),(1188,82),(1228,76)]])
at=[A2[695:848,698:850],sp]; m=np.zeros((153,152),np.uint8); cv2.fillPoly(m,[np.array(cerchio(76,76,75),np.int32)],255); at[0]=np.dstack([at[0],cv2.blur(m,(5,5))])
appoggia('disk2/cassaarmadio',at,[(698,695,850,848),(833,700,898,848)],(146,148),MIS)
ritaglio('disk2/armadiocassa',[A1]*2,[cerchio(774,771,76),None],(132,146),4)
ritaglio('disk2/armadietto',[A1,A2],[rett(988,718,1240,850),[(972,714),(1300,714),(1300,876),(972,876)]],(199,151),4)
ritaglio('disk2/salone/sopra1',[A1],[rett(712,530,836,594)],(146,114),4); HD['disk2/sopra1']=HD.pop('disk2/salone/sopra1')
ritaglio('disk2/salone/sopra2',[A1],[[(910,430),(945,490),(945,508),(882,508),(882,490)]],(178,93),3); ritaglio('disk2/salone/sopra3',[A1],[[(631,430),(665,490),(665,508),(602,508),(602,490)]],(123,92),3)
ritaglio('disk2/importa',[A1],[[(1412,440),(1455,460),(1490,490),(1510,535),(1510,873),(1500,872),(1338,862),(1336,535),(1360,475)]],(272,108),3)
dentro('disk2/autografo',OG[13],9,3,5.5,2.4); vicino('disk2/susy',OG[15],128,80)
I_=fig('imperatore',4,1); metti('disk2/imperatore',I_,[(24,60,55),(22,60,55),(24,59.5,54.5),(24,59.5,54.5)])
# ===== stanza dell'imperatore =====
SO,Z1,Z2=dip('stanz_ok'),dip('stanz_a'),dip('stanz_b')
stanza('disk2/stanzimp','stanzimp',SO,[[('p',[(1322,512),(1322,470),(1345,455),(1345,300),(1591,300),(1591,997),(1322,997)])]]+vuote)
ritaglio('disk2/armadiol',[Z1,Z2],[rett(484,588,608,838),[(382,552),(484,588),(484,840),(470,848),(382,868)]],(82,117),3)
ritaglio('disk2/armadior',[Z1,Z2],[rett(1014,588,1144,838),[(1132,590),(1212,554),(1212,862),(1150,848),(1132,840)]],(197,117),3)
def anta(im,q,w,h):
    """raddrizza un battente dipinto di scorcio"""
    M=cv2.getPerspectiveTransform(np.float32(q),np.float32([(2,10),(w-2,2),(w-2,h-2),(2,h-12)])); o=cv2.warpPerspective(im,M,(w,h),flags=cv2.INTER_CUBIC); m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[np.array([(2,10),(w-2,2),(w-2,h-2),(2,h-12)],np.int32)],255,cv2.LINE_AA); cv2.polylines(o,[np.array([(2,10),(w-2,2),(w-2,h-2),(2,h-12)],np.int32)],True,(35,8,5),3,cv2.LINE_AA); return np.dstack([o,m])
appoggia('disk2/portaclose',[anta(Z1,[(1235,562),(1319,526),(1330,890),(1237,871)],152,372)],[(1165,520,1317,892)],(233,104),MIS)
ritaglio('disk2/portaopen',[Z2],[[(1258,548),(1326,520),(1328,896),(1270,880),(1258,872)]],(233,104),2)
dentro('disk2/sgonfia',OG[9],15,9,8,7.4); dentro('disk2/bombo',[inclina(OG[10],90)],13,5,8,3.7)
# ===== Donna travestita =====
def foglio(n,nx,ny): return [_taglia(f) for f in celle(chiave(S+n+'.png'),nx,ny)]
tras=schiera(foglio('tras_lato',4,2),foglio('tras_fronte',4,2),foglio('tras_rif',3,1)); q=[box(b) for b in orig('personaggi','donnatras')]; piedi=int(np.median([b[3] for b in q])); print('donnatras',len(tras),len(q),piedi,orig('personaggi','donnatras')[0].shape)
atlante('donnatras',[rimpicciolisci(f,420) for f in tras],[(16,piedi-62,32,piedi)]*26,62.); HD['cammina']['donnatras']={**CAMMINA,'lungo':52.8}; mini('minidonnatras',tras)
T_=[f[:int(f.shape[0]*.86)] for f in foglio('tras_ritr',3,2)]; ritratti('donnatras.talk',T_)
ICONE={'FUMETTO':Q[8],'HOTCON':OG[0],'VICE':OG[1],'VICEPIENO':OG[2],'ROSSETTO':OG[3],'SMALTO':OG[4],'DEODORANTE':OG[5],'DEPILATORE':OG[6],'SOPRA2':OG[7],'SGONFIA':OG[9],'BOMBOLETTA':OG[10],'SCATOLA':OG[11],'BIGLIETTOSUMO':OG[12]}

if ICONE: icone(ICONE)
fine()
