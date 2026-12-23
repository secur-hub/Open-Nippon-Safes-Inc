import sys; sys.path.insert(0,'strumenti'); from hd_base import *
parte(1); S='prova-hd/parte1/'
K=1586/320; KY=992/200; MIS=(1586,992)
C1=lambda *n: all(os.path.exists(S+x+'.png') for x in n)
def piena(n): return np.asarray(Image.fromarray(rgb(n)).resize(MIS,1)).copy()
def piega(im,px,py):
    """riporta il dipinto sulle posizioni originali: px, py = coppie (pixel nel dipinto, pixel giusto)"""
    H,W=im.shape[:2]; f=lambda q,n:np.interp(np.arange(n),[b for a,b in q],[a for a,b in q]).astype(np.float32); x,y=f(px,W),f(py,H)
    return cv2.remap(im,np.tile(x,(H,1)),np.tile(y[:,None],(1,W)),cv2.INTER_CUBIC)
def p(*q): return ('p',list(q))
def ret(x0,y0,x1,y1): return p((x0,y0),(x1,y0),(x1,y1),(x0,y1))
def come(nome,pezzi,spr=None,h=None,ancora='testa',chi=None):
    """figure al posto dei fotogrammi originali: stessa testa (o centro), stessi piedi, stessa altezza. chi = fotogrammi originali da imitare"""
    o=orig('sprite',spr or nome.split('/')[-1]); b=[box(o[i]) for i in (chi or range(len(o)))]; assert len(b)==len(pezzi),(nome,len(b),len(pezzi))
    cx=[testa_x(o[i][q[1]:q[3]])if ancora=='testa' else (q[0]+q[2])/2 for i,q in zip(chi or range(len(o)),b)]
    posa(nome,pezzi,h or [float(q[3]-q[1]) for q in b],cx,max(q[3] for q in b),ancora)
def unita(nome,pezzi,rett):
    """pezzi stesi su rettangoli in unita' originali relative alla figura (None = casella vuota)"""
    q=[(f,r) for f,r in zip(pezzi,rett) if r]; atlante(nome,[f for f,r in q],[(0,0,1,1)]*len(q),1.); C=HD[nome]['c']
    for c,(f,r) in zip(C,q): c[4:]=[round(r[0],3),round(r[1],3),round(r[2]-r[0],3),round(r[3]-r[1],3)]
    it=iter(C); HD[nome]['c']=[next(it) if r else 0 for r in rett]
def sfuma(f,px=6):
    f=f.copy(); h,w=f.shape[:2]; d=np.minimum(np.arange(w),np.arange(w)[::-1])[None]; f[...,3]=(f[...,3]*np.clip((d+1)/px,0,1)).astype(np.uint8); return f
def grosso(f):
    n,l,st,_=cv2.connectedComponentsWithStats((f[...,3]>60).astype(np.uint8)); k=1+int(np.argmax(st[1:,4])); f=f.copy(); f[cv2.dilate((l==k).astype(np.uint8),np.ones((5,5)))==0]=0; return taglia(f)
def alza(f,q): h=round(f.shape[0]*q); return f[:h]          # solo la parte che spunta
# ===== esterno del museo (plaza3): museo e portone chiusi sono pezze prese dalla variante plaza3_b =====
pz=piena('plaza3c')
torre=p((836,0),(836,250),(815,265),(803,300),(805,400),(835,455),(870,500),(872,560),(862,765),(846,782),(833,852),(1050,880),(1386,905),(1386,0))
chiosco=p((1383,212),(1586,172),(1586,978),(1388,940)); par=[p((22,572),(32,562),(52,562),(61,572),(60,600),(55,624),(49,628),(49,794),(62,800),(48,804),(30,802),(38,794),(38,628),(27,622)),p((583,572),(593,562),(612,562),(622,572),(621,598),(617,620),(609,624),(609,792),(620,797),(604,802),(590,798),(598,792),(598,624),(589,620))]
stanza('disk3/plaza3','plaza3',pz,[par+[torre,chiosco],[torre,chiosco],[]],maschere={'dinoit/plaza3':'plaza3auto_maschera_'})
sag=[p((20,790),(30,745),(60,735),(100,672),(200,655),(330,652),(470,655),(620,700),(720,745),(742,800),(745,870),(660,930),(560,925),(230,915),(130,930),(30,890))]
stanza('disk3/plaza3auto','plaza3auto',pz,[par+[torre,chiosco]+sag,[torre,chiosco],[]]); del HD['stanze']['disk3/plaza3auto']; os.remove(O+'plaza3auto.webp'); impronte.pop(O+'plaza3auto.webp',0)
if C1('plaza3_b'):
    pb=piena('plaza3_b'); fissi('disk3/portamuseo',pb,[(204,408,360,640)],(45,88)); fissi('disk3/portone',pb,[(1003,494,1237,884),None],(218,93))
g=fig('gente1',4,2)
come('disk3/volantino',[g[0],g[1],g[4],g[2],g[3]],h=48.)
come('disk3/taxista',[g[5],g[6],g[7]]+[mi(f) for f in g[5:8]],h=63.); HD['passo']['disk3/taxista']={'n':3,'g':[[1,0,2,0],[4,3,5,3]],'c':50}
l=fig('losco',4,2); R=[l[0],l[2],l[1],l[2],l[0],l[3],l[2]]
come('disk3/losco',R+[mi(f) for f in R]+[l[4],l[5],mi(l[5]),l[6],l[7],mi(l[7])],h=61.); HD['passo']['disk3/losco']={'n':7,'g':[[2,3,5,6],[9,10,12,13],[14,15,14,16]],'c':62}
z=rgb('auto'); Image.fromarray(z[:len(z)*2//3]).save(S+'auto_su.png'); a=fig('auto_su',2,2,True); van,aperto,auto,taxi=a[:4]
unita('disk3/furgone',[van],[(1,-1,127,64)]); w=aperto.shape[1]; x0,x1=int(w*.385),int(w*.755); u=lambda x:1+126*x/w
unita('disk3/furgone.door',[sfuma(aperto[:,x0:x1])],[(u(x0)-49,-1,u(x1)-49,64)])
unita('disk3/macchina',[auto],[(4,2,150,57)]); unita('disk3/taxi2',[taxi],[(0,0,48,45)])
if C1('auto2'):
    b=fig('auto2',1,1,True)[0]; H,W=b.shape[:2]; m=Image.new('L',(W*2,H*2)); PO=[(x-60,y-205) for x,y in ((610,343),(905,363),(1045,482),(1062,490),(1024,682),(668,678),(603,520),(638,475),(568,432))]
    ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in PO],fill=255); b=b.copy(); b[...,3]=np.minimum(b[...,3],np.asarray(m.resize((W,H),1))); q=box(b); unita('disk3/portiera',[taglia(b)],[(4+146*q[0]/W-60,2+55*q[1]/H+130-148,4+146*q[2]/W-60,2+55*q[3]/H+130-148)])
if C1('gente2'):
    g=fig('gente2',4,2); come('disk3/police',g[:4],h=[62.,62.,51.,62.]); come('disk3/scassa',g[4:6],h=62.5); unita('disk3/guardingo',g[6:8],[(6.9,-.2,24.1,14.1)]*2)
if C1('gadget'):
    c=fig('gadget',4,2,True); s1,s2,spento,lampo,lato=[grosso(f) for f in c[:5]]; s1,s2=[f[:int(len(f)*.8)] for f in (s1,s2)]
    sir=[alza(s1,.18),alza(s1,.5),alza(s1,.8),s1,s2]; q=25/s1.shape[1]; unita('disk3/sirena',[s1]+sir,[None]+[(16-f.shape[1]*q/2,32-f.shape[0]*q,16+f.shape[1]*q/2,32) for f in sir])
    k=9/spento.shape[1]; L=[(spento,.25),(spento,.5),(spento,.75),(lampo,1),(lato,1),(spento,1),(mi(lato),1),(lampo,1),(lato,1),(spento,1),(mi(lato),1)]; L=[alza(f,z) for f,z in L]
    unita('disk3/luce',[spento]+L,[None]+[(8-f.shape[1]*k/2,15-f.shape[0]*k,8+f.shape[1]*k/2,15) for f in L])
if C1('monaco'):
    g=fig('monaco',4,2); come('disk3/monaco2',[g[0],g[1],g[2],mi(g[0]),mi(g[1]),mi(g[2]),g[3],g[4],mi(g[4]),g[5],g[6],mi(g[6])],h=61.); HD['passo']['disk3/monaco2']={'n':3,'g':[[1,2,1,2],[4,5,4,5],[7,6,8,6],[10,9,11,9]],'c':44}
    unita('disk3/drkised',[g[7]],[(1,-1,24,32.5)])
HD['ombre']+=['disk3/'+n for n in 'volantino taxista losco police scassa monaco2'.split()]
if C1('rit1'):
    r=fig('rit1',3,3); ritratti('disk3/losco.talk',[r[0]]); ritratti('disk3/taxista.talk',r[1:4]); ritratti('disk3/police.talk',r[4:7]); ritratti('disk3/guanti.talk',[r[7]]); ritratti('disk3/barman.talk',[r[8]])
# ===== metropolitana =====
mt=piega(rgb('metro'),[(0,0),(240,290),(318,367),(418,455),(500,524),(541,560),(617,628),(643,655),(690,692),(805,793),(969,942),(1044,1015),(1238,1180),(1266,1203),(1346,1294),(1586,1586)],
    [(0,0),(95,164),(210,258),(236,283),(265,310),(325,362),(362,408),(470,484),(545,553),(603,610),(655,655),(828,808),(992,992)])
Image.fromarray(mt).save(S+'metro_giusto.png')
muri=[ret(0,0,297,992),ret(1293,0,1586,992)]; ali=[p((290,190),(368,224),(368,768),(290,790)),p((1296,190),(1203,218),(1203,768),(1296,790))]; pali=[ret(560,352,628,553),ret(942,352,1015,553)]
cassa=p((443,664),(443,638),(470,611),(520,609),(527,616),(527,790),(518,808),(455,808),(455,704)); posto=p((655,578),(665,564),(714,564),(714,592),(703,640),(692,644),(692,808),(655,808))
def li(x0,y0,x1,y1,s): return ('l',[(x0,y0),(x1,y1)],s)
tubi=[li(692,648,1180,648,12),li(400,648,455,648,12),li(315,612,400,648,12),li(1180,648,1268,612,12),li(315,657,395,694,9),li(318,698,395,735,9),li(1180,694,1265,657,9),li(1180,735,1265,697,9),ret(400,655,450,690),ret(692,655,1180,690)]+[li(395,y,455,y,9) for y in (694,733,772)]+[li(692,y,1180,y,9) for y in (694,733,772)]+[li(x,650,x,806,14) for x in (395,793,1180)]
barr=[cassa,posto]+tubi
stanza('disk3/metro','metro',mt,[pali+ali+muri+barr,ali+muri+barr,muri+barr])
def suq(nome,pezzo,r,pos): appoggia(nome,[pezzo],[r],pos,MIS)
if C1('treno'):
    t=rgb('treno'); h=len(t); Image.fromarray(t[:515]).save(S+'treno_su.png'); Image.fromarray(t[515:,:800]).save(S+'treno_giu.png'); c=fig('treno_su',1,1,True)[0]; testa,anta=fig('treno_giu',2,1,True)
    c=piega(c[...,:],[(0,0),(540,490),(975,979),(1485,1485)],[(0,0),(472,472)]); unita('disk3/metro',[c],[(0,0,176,68)]); unita('disk3/metrol',[testa],[(-11,0,48.3,68)]); unita('disk3/metror',[mi(testa)],[(-.3,0,59,68)])
    unita('disk3/portal',[anta],[(0,0,28,62)]); unita('disk3/portar',[mi(anta)],[(0,0,28,62)])
if C1('gadget'): b=c0=fig('gadget',4,2,True)[7]; b=b[int(len(b)*.2):int(len(b)*.36),int(b.shape[1]*.36):]; unita('disk3/barra',[b],[(16.5,7.5,44,13)])
if C1('insegne'):
    i=fig('insegne',2,4)
    for n,f in zip(('kinza','shuo','subu','tozaiku'),i): suq('disk3/'+n,f,(545,172,1027,249),(111,35))
    for n,f in zip(('pubmetro1','pubmetro2','pubmetro3'),i[4:]): suq('disk3/'+n,f,(640,411,932,481),(127,83))
if C1('uomini'):
    g=fig('uomini',4,2); come('disk3/guanti',g[:4],h=[60.,60.,60.,61.]); s0,s1,s2=g[4:7]; come('disk3/segretario',[mi(s0),mi(s1),mi(s2),s0,s1,s2] if 0 else [s0,s1,s2,mi(s0),mi(s1),mi(s2)],h=62.); HD['passo']['disk3/segretario']={'n':3,'g':[[1,0,2,0],[4,3,5,3]],'c':52}
HD['ombre']+=['disk3/guanti','disk3/segretario']
# ===== locale (night) =====
def ell(x,y,a,b,n=40): return ('p',[(x+a*np.cos(t),y+b*np.sin(t)) for t in np.linspace(0,2*np.pi,n)])
arco=[ret(480,0,1090,160),p((500,150),(600,150),(596,430),(560,470),(552,500),(552,600),(492,600),(492,340),(512,325),(512,200)),p((968,150),(1064,150),(1064,330),(1070,340),(1070,600),(1006,600),(1006,500),(972,460)),p((552,500),(596,526),(970,526),(1006,500),(1006,600),(985,628),(575,628),(552,605))]
G4=lambda x,y:(1426+x/4,260+y/4)
grata=[('l',[G4(x,87+x*.187),G4(x,1040+x*.25)],w) for x,w in ((67,9),(188,8),(309,8),(429,9),(556,9),(645,6))]+[('l',[G4(50,y-80*q),G4(650,y+520*q)],w) for y,q,w in ((108,.187,10),(237,.19,8),(368,.20,8),(503,.21,8),(635,.215,8),(770,.22,8),(905,.23,8),(1060,.25,9))]+[p((1431,524),(1440,519),(1586,560),(1586,657),(1540,655),(1431,628))]
fronte=[p((8,775),(34,727),(60,732),(70,818),(143,816),(147,905),(147,992),(45,992)),ell(261,812,111,74),ell(259,775,29,30),ret(243,870,282,992),ell(265,957,64,36),p((386,820),(455,817),(483,735),(508,738),(533,790),(492,992),(385,992)),
    p((560,880),(588,829),(612,833),(631,912),(712,918),(715,992),(598,992)),ell(832,921,118,78),ell(834,888,29,40),p((960,918),(1042,914),(1070,830),(1092,830),(1117,880),(1087,992),(962,992)),
    p((1178,992),(1192,920),(1210,860),(1240,800),(1290,745),(1350,700),(1420,672),(1500,659),(1586,656),(1586,690),(1500,700),(1440,745),(1400,800),(1388,880),(1388,992)),ell(1452,648,39,21),ell(1315,688,40,26),ell(1221,782,40,28),ell(1170,905,36,30),ret(1202,800,1218,880),ret(1155,930,1175,992)]
stanza('disk3/night','night',rgb('night'),[arco+grata+fronte,grata+fronte,fronte])
if C1('night2'):
    g=fig('night2',4,2)
    for f in g[2:4]:       # la schiena di Kos era tagliata dritta dal bordo del foglio
        h,w=f.shape[:2]; m=Image.new('L',(w,h)); ImageDraw.Draw(m).polygon([(0,0),(w-40,0),(w-40,h*.3),(w-18,h*.40),(w-6,h*.52),(w-2,h*.66),(w-8,h*.82),(w-26,h),(0,h)],fill=255); f[...,3]=np.minimum(f[...,3],np.asarray(m.filter(ImageFilter.GaussianBlur(2))))
    unita('disk3/max',g[:2],[(1.5,1,34.5,39)]*2); w=g[3].shape[1]/g[2].shape[1]*37; unita('disk3/kos',g[2:4],[(11,-.5,48,39),(48-w,-.5,48,39)])
    b=[mi(f).copy() for f in g[4:6]]
    for f in b: n=len(f)//5; f[-n:,:,3]=(f[-n:,:,3]*np.linspace(1,0,n)[:,None]).astype(np.uint8)
    q=40/b[0].shape[0]; unita('disk3/barman',b,[(40-f.shape[1]*q,-1,40,-1+f.shape[0]*q) for f in b]); q=55/g[7].shape[0]
    d=[g[6],g[7],mi(g[6])]; piede=lambda f:(lambda x:(x.min()+x.max())/2)(np.where(f[-12:,:,3]>128)[1])*q
    unita('disk3/balla',d,[(24-piede(f),63-f.shape[0]*q,24-piede(f)+f.shape[1]*q,63) for f in d]); HD['ombre']+=['disk3/balla']
if C1('porte'):
    o=fig('porte',3,2,True); unita('disk3/sipario',[o[0]],[(-3,.5,75,61)])
if C1('rit2'):
    r=fig('rit2',3,3); ritratti('disk3/maxkos.talk',r[:2])
    if C1('rit3'):
        z=fig('rit3',3,2,True); z[3:5]=fig('rit3',3,2)[3:5]; [ritratti(f'disk3/{n}.talk',[f]) for n,f in zip(('mitsu','autoradio','citofono','perdelook','donna0'),z)]
    for n,f in zip(('passa3','passa1','pazza1','pazza2','pazza3','drki','segretario'),r[2:]): ritratti(f'disk3/{n}.talk',[f])
# ===== via dei grandi magazzini (via2) =====
def lungo(px,py): f=lambda q:(lambda v:float(np.interp(v,[a for a,b in q],[b for a,b in q]))); X,Y=f(px),f(py); return lambda *z:('p',[(X(a),Y(b)) for a,b in z])
if C1('via2'):
    px=[(0,0),(392,466),(411,478),(553,600),(583,620),(643,678),(727,740),(772,775),(790,803),(872,886),(922,927),(1162,1142),(1180,1167),(1231,1214),(1282,1264),(1586,1586)]; py=[(0,0),(40,43),(292,310),(607,650),(648,689),(692,739),(855,890),(880,911),(900,952),(940,972),(992,992)]
    v2=piega(rgb('via2'),px,py); Image.fromarray(v2).save(S+'via2_giusto.png'); q=lungo(px,py)
    muro=[q((0,0),(417,0),(417,75),(405,82),(405,112),(393,120),(392,992),(0,992)),q((1281,0),(1281,195),(1272,205),(1272,312),(1284,305),(1284,992),(1586,992),(1586,0))]
    neg=[q((562,648),(1180,651),(1180,694),(562,692)),q((562,690),(643,690),(643,857),(612,880),(562,883)),q((640,690),(795,690),(795,704),(640,704)),q((790,690),(1174,690),(1174,866),(905,878),(852,875),(790,855))]
    stanza('disk3/via2','via2',v2,[neg+muro,muro,muro])
    if C1('porte'): o=fig('porte',3,2,True); appoggia('disk3/portamarket',[o[2]],[(672,740,809,893)],(135,148),MIS); HD['disk3/portamarket']['c'].append(0)
if C1('luci'):
    L=[taglia(f) for f in fig('luci',4,1,True)]
    for n,f in enumerate(L,1): dentro(f'disk3/light{n}',f,78,110,40,110.5)
    a0=lungo(px,py)((431,318),(536,331),(537,593),(431,591))[1]; x0,y0=min(x for x,y in a0),min(y for x,y in a0); x1,y1=max(x for x,y in a0),max(y for x,y in a0)
    for n,f in enumerate(L,1):
        h,w=f.shape[:2]; k=4; T=cv2.getPerspectiveTransform(np.float32([(0,0),(w,0),(w,h),(0,h)]),np.float32([((x-x0)*k,(y-y0)*k) for x,y in a0])); g=cv2.warpPerspective(f,T,(round((x1-x0)*k),round((y1-y0)*k)),flags=cv2.INTER_AREA); appoggia(f'disk3/lightpub{n}',[g],[(x0,y0,x1,y1)],(102,69),MIS)
if C1('pazze'):
    g=fig('pazze',3,2); chi={'pazza1':(0,3),'pazza2':(1,4),'pazza3':(2,5)}
    for n,(a_,b_) in chi.items(): come('disk3/'+n,[g[a_],g[b_],mi(g[a_]),mi(g[b_])],h=30.5); HD['passo']['disk3/'+n]={'n':2,'g':[[0,1,0,1],[2,3,2,3]],'c':22}; HD['ombre'].append('disk3/'+n)
# ===== residenza (resest) =====
if C1('resest'):
    def citofono(im):
        # il citofono scende dove il gioco lo fa toccare
        x0,y0,x1,y1=232,568,306,706; pz=im[y0:y1,x0:x1].copy(); M=Image.new('L',((x1-x0)*4,(y1-y0)*4)); ImageDraw.Draw(M).rounded_rectangle((4,4,(x1-x0)*4-8,(y1-y0)*4-10),radius=130,fill=255); ImageDraw.Draw(M).rectangle((8,280,(x1-x0)*4-12,(y1-y0)*4-12),fill=255)
        M=np.asarray(M.resize((x1-x0,y1-y0),1)).astype(float)[...,None]/255; q=im.copy(); q[y0:y1,x0:x1]=im[y0+150:y1+150,x0:x1]; dx,dy=10,48
        z=q[y0+dy:y1+dy,x0+dx:x1+dx]; q[y0+dy:y1+dy,x0+dx:x1+dx]=(z*(1-M)+pz*M).astype(np.uint8); return q
    rs=citofono(piena('resest')); por=[p((110,345),(655,345),(640,420),(612,466),(165,466),(150,425)),p((165,472),(292,472),(333,490),(333,893),(290,893),(195,903),(195,640),(165,612)),p((470,458),(628,470),(635,840),(565,863),(535,863),(470,818))]
    ins=[p((1485,60),(1586,18),(1586,880),(1487,880))]; pal=[p((1197,915),(1240,900),(1280,912),(1290,992),(1197,992)),p((1357,850),(1400,838),(1440,850),(1440,992),(1357,992)),p((1508,840),(1550,828),(1586,838),(1586,992),(1508,992)),('l',[(1285,968),(1325,955),(1362,915)],18),('l',[(1438,928),(1475,940),(1515,905)],18)]
    stanza('disk3/resest','resest',rs,[por+ins+pal,ins+pal,pal])
    if C1('resest_b'): fissi('disk3/portares',citofono(piena('resest_b')),[(228,452,642,905),None],(69,109))
if C1('donna'):
    z=rgb('donna'); t=len(z)*335//1024; Image.fromarray(z[:t]).save(S+'donna_su.png'); Image.fromarray(z[t:]).save(S+'donna_giu.png'); a=fig('donna_su',4,1); b=fig('donna_giu',4,1)
    q=.107; mani=a[0].copy(); mani[:, int(mani.shape[1]*.2):int(mani.shape[1]*.8)]=0; y=21.5+27*q
    def su(f): m=(f[-20:,:,3]>128); x=np.where(m)[1]; return 16-((x.min()+x.max())/2)*q
    l=[taglia(mani)]+a; unita('disk3/sgocciola',l,[(su(f),y-f.shape[0]*q,su(f)+f.shape[1]*q,y) for f in l])
    come('disk3/asciuga',b,h=62.); HD['ombre'].append('disk3/asciuga')
    n=[inclina(b[3],115),inclina(b[3],140)]; unita('disk3/nuota',n,[(5-f.shape[1]*.0095,3-f.shape[0]*.0095,5+f.shape[1]*.0095,3+f.shape[0]*.0095) for f in n])
    if C1('porte'): o=fig('porte',3,2,True); k=.055; [f.__setitem__((...,2),np.minimum(f[...,2],np.minimum(f[...,:2].max(2).astype(int)+55,255).astype(np.uint8))) for f in o[3:5]]; l=[(o[3],.03),(o[4],.034),(o[4],.042),(o[3],.04)]; unita('disk3/tuffo',[f for f,k in l],[(19-f.shape[1]*k/2,6-f.shape[0]*k,19+f.shape[1]*k/2,6) for f,k in l])
if C1('gadget'): c=fig('gadget',4,2,True); c[6]=fig('gadget',4,2)[6]; unita('disk3/giornale',[c[5]],[(0,0,14,19)]); unita('disk3/resign',[c[6]],[(.5,0,14.5,18.5)])
# ===== incrocio (plaza2) =====
if C1('plaza2'):
    px=[(0,0),(190,195),(248,270),(375,394),(494,513),(676,688),(805,816),(976,1000),(1088,1092),(1190,1190),(1586,1586)]; py=[(0,0),(992,992)]; pl=piega(piena('plaza2'),px,py); q=lungo(px,py); sem=[q((481,428),(507,428),(507,490),(499,490),(501,624),(486,624),(488,490),(481,490)),q((962,430),(990,430),(990,494),(981,494),(986,626),(968,626),(972,494),(962,494)),q((12,506),(47,506),(47,582),(34,582),(41,762),(14,762),(20,582),(12,582))]
    ang=[q((0,0),(190,0),(190,385),(223,402),(223,428),(47,526),(34,526),(34,740),(0,765))]; ins=[q((617,872),(935,872),(935,992),(617,992)),q((520,940),(617,940),(617,992),(500,992)),q((935,940),(1025,940),(1045,992),(935,992))]
    stanza('disk2/plaza2','plaza2',pl,[sem+ang+ins,ins,ins])
# ===== borsa =====
if C1('icone1'): i=fig('icone1',4,2,True); icone(dict(zip(['MONETA','VOLA1','VOLA2','VOLA3','VOLA4','VOLA5','VOLA6','BIRRA'],i)))
fine()
