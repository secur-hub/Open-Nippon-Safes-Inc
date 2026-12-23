import sys; sys.path.insert(0,'strumenti'); from hd_base import *
cv2.setNumThreads(1)
parte(4); S='prova-hd/parte4/'
D=json.loads(open('gioco/dati.js',encoding='utf8').read().split('DATI=',1)[1].rstrip().rstrip(';'))
def c_e(n): return os.path.exists(S+n+'.png')
class Tela:
    """dipinto raddrizzato sulle posizioni originali: x e y a tratti. a = pixel del dipinto grezzo, da = unita' originali"""
    def __init__(s,n,ax=None,dax=None,ay=None,day=None):
        im=rgb(n); s.H,s.W=im.shape[:2]; s.kx,s.ky=s.W/320,s.H/200
        s.ax=[0]+(ax or [])+[s.W]; s.dx=[0]+[v*s.kx for v in dax or []]+[s.W]; s.ay=[0]+(ay or [])+[s.H]; s.dy=[0]+[v*s.ky for v in day or []]+[s.H]
        mx,my=np.meshgrid(np.interp(np.arange(s.W),s.dx,s.ax),np.interp(np.arange(s.H),s.dy,s.ay)); s.im=cv2.remap(im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        s.mis=(s.W,s.H)
    def p(s,x,y): return (float(np.interp(x,s.ax,s.dx)),float(np.interp(y,s.ay,s.dy)))
    def P(s,*q): return ('p',[s.p(x,y) for x,y in q])
    def R(s,x0,y0,x1,y1): return s.P((x0,y0),(x1,y0),(x1,y1),(x0,y1))
    def r(s,x0,y0,x1,y1): return s.p(x0,y0)+s.p(x1,y1)                                      # rettangolo per appoggia()
    def u(s,x0,y0,x1,y1): return ('p',[(x*s.kx,y*s.ky) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))])   # rettangolo in unita' originali
def scatole(n,tipo='sprite'):
    r=[]
    for f in orig(tipo,n):
        y,x=np.where(f[...,3]>110); r.append((int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1) if len(x) else None)
    return r
def su_scatole(nome,pezzi,sc,misura='h',base=True):
    """ogni pezzo grande quanto il riquadro originale (h = altezza, w = larghezza, tutto = deformato), centrato; None = casella vuota"""
    q=[(p,b) for p,b in zip(pezzi,sc) if b]; atlante(nome,[p for p,_ in q],[(0,0,1,1)]*len(q),1.,'centro')
    for c,(p,b) in zip(HD[nome]['c'],q):
        w,h=b[2]-b[0],b[3]-b[1]; g=h/p.shape[0] if misura=='h' else w/p.shape[1]; W,H=(w,h) if misura=='tutto' else (p.shape[1]*g,p.shape[0]*g)
        c[4:]=[round((b[0]+b[2])/2-W/2,2),round((b[3]-H) if base else (b[1]+b[3])/2-H/2,2),round(W,2),round(H,2)]
    it=iter(HD[nome]['c']); HD[nome]['c']=[next(it) if b else 0 for b in sc]
def prosp(f,punti,W,H):
    """disegno frontale messo in prospettiva: punti = angoli (alto sin, alto des, basso des, basso sin) in pixel di un foglio W x H"""
    a=f.astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[:2]; T=cv2.getPerspectiveTransform(np.float32([(0,0),(w,0),(w,h),(0,h)]),np.float32(punti))
    r=cv2.warpPerspective(a,T,(W,H),flags=cv2.INTER_AREA); r[...,:3]=r[...,:3]/np.maximum(r[...,3:]/255,.02); return np.clip(r,0,255).astype(np.uint8)
def tinta(f,q): f=f.copy(); f[...,:3]=np.clip(f[...,:3]*np.array(q,float),0,255).astype(np.uint8); return f
R1=fig('ritr1',3,3); C1=fig('cose1',4,2); TG=fig('torre_gente',6,2); G2=fig('gente2',6,2)
# ===== torre TV: atrio
t=Tela('tvtower',[585,765,890,1190],[119,155.5,180.5,240],[357,470,797],[73,97,156.5])
muro=t.P((0,60),(420,60),(490,445),(295,410),(295,862),(250,905),(0,992))
stanza('disk2/tvtower','tvtower',t.im,[[t.R(537,275,598,803),t.R(597,275,758,477),t.R(757,275,817,803),muro],[muro],[]])
r=t.r(596,476,759,802); aperta=prosp(tinta(C1[0],(.72,.7,.7)),[(2,2),(118,22),(118,560),(2,520)],122,564)
appoggia('disk2/portatower',[C1[0],taglia(aperta)],[r,t.r(597,476,660,820)],(119,97),t.mis)
dentro('disk2/maniglia',mi(C1[7]),7,6,150.5,131.5,(148,127))
appoggia('disk2/kara',[C1[2]],[t.r(891,384,1191,608)],(184,78),t.mis)
posa('disk2/scassa',[TG[11],TG[11]],[63,62.4],[23.5,22.6],64)
# ===== terrazza della torre
t=Tela('towertop',[270,752,1455],[62,154,292],[192,330,500,935],[43,70,109,192])
stanza('disk2/towertop','towertop',t.im,[[t.u(45,146,277,163)],[],[]])
dentro('disk2/cappello',C1[5],14,9,166.5,58.5,(160,50)); posa('disk2/pacco',[C1[6]],10,6,11,'centro')
posa('disk2/suicida',TG[:5],[62,62.5,62,61.5,61.5],24,63.5)
posa('disk2/pacca',TG[9:11],62.5,36,63)
for n in range(1,8): su_scatole(f'disk2/cade{n}',(TG[5:9]*2)[:len(scatole(f'cade{n}'))],scatole(f'cade{n}'),'w',False)
ritratti('disk2/suicida.talk',[mi(R1[0]),mi(R1[1])])
# ===== bagno pubblico: sala della vasca
t=Tela('sento',[350,1232],[84,237],[92,400,656,768,850],[19,95,143,163,180])
stanza('disk2/sento','sento',t.im,[[],[],[]])
dentro('disk2/sento',G2[5],26,17.5,145,157.5,(128,140)); ritratti('disk2/sento.talk',[mi(R1[2])])
# ===== bagno pubblico: ingresso
t=Tela('sentoantic2',[435,667,917,1145],[97,140,188,230],[245,390,745],[61,92.5,157])
buco=[t.R(0,0,1586,388),t.R(0,380,669,992),t.R(915,380,1586,992),t.R(660,716,925,992),t.P((667,385),(917,385),(917,440),(905,418),(870,402),(793,391),(715,402),(680,418),(667,440))]
stanza('disk2/sentoantic','sentoantic',t.im,[buco,[],[]])
su_scatole('disk2/portasento',[C1[3],C1[3]],scatole('portasento'),'tutto'); posa('disk2/gong',[C1[4]],41.5,24.7,43.4,'centro')
# ===== ristorante
t=Tela('ristoint',[95,447,1131,1500],[31,97,222,289],[137,523,590,642,815],[35,107,115,127,157])
stanza('disk4/ristoint','ristoint',t.im,[[],[],[]])
su_scatole('disk4/cuoco',[G2[0],G2[1],G2[2],G2[3],mi(G2[0]),G2[0]],[(b[0],b[1],b[2],31) for b in scatole('cuoco')])
ritratti('disk4/cuoco.talk',[mi(R1[3])])
# ===== arena del sumo
t=Tela('arenasumo',None,None,[650,888],[134,181])
stanza('disk4/arenasumo','arenasumo',t.im,[[t.P((0,711),(110,690),(230,666),(345,650),(1245,650),(1370,672),(1586,712),(1586,992),(0,992))],[],[]])
posa('disk4/ominosumo',[mi(G2[4])],31,7.5,31,'centro'); ritratti('disk4/ominos.talk',[mi(R1[4])])
# ===== grande magazzino: la cassiera sta nello sfondo, dietro il banco
t=Tela('market',[255,400,796,1191,1333],[57,86,159,235,260],[225,412,605,700,952],[47,88,126,146,190])
ca=Image.fromarray(mi(R1[5])); ca=ca.resize((60,round(60*ca.height/ca.width)),1); z=Image.fromarray(rgb('market')); z.paste(ca,(990,800-ca.height),ca); z=np.asarray(z)
mx,my=np.meshgrid(np.interp(np.arange(t.W),t.dx,t.ax),np.interp(np.arange(t.H),t.dy,t.ay)); t.im=cv2.remap(z,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
sbarre=[t.R(387,25,413,608),t.R(783,25,810,608),t.R(1178,25,1205,560),t.R(376,200,1216,206),t.R(376,387,1216,392)]
scala=t.P((452,830),(455,790),(480,765),(630,757),(935,547),(960,535),(1165,535),(1205,553),(1216,580),(1205,610),(1170,628),(1045,628),(715,845),(480,865))
banco=t.P((440,900),(458,865),(560,843),(1020,840),(1050,900),(1050,955),(440,955)); uscio=t.P((1165,640),(1586,640),(1586,992),(1318,972),(1316,800),(1300,735),(1255,706),(1215,718),(1190,760),(1165,760))
stanza('disk4/market','market',t.im,[sbarre+[scala,banco,uscio],[scala,banco,uscio],[banco,uscio]])
ritratti('disk4/cassiera.talk',[mi(R1[5])])

# ===== attrezzi per le stanze della TIOKO
def meno(f,h): return np.asarray(Image.fromarray(f).resize((max(1,round(f.shape[1]*h/f.shape[0])),h),1))
def insieme(w,h,s,pezzi):
    """foglio di w x h unita' (s pixel per unita') con i pezzi [(disegno,x,y,larghezza,altezza)] sovrapposti"""
    o=Image.new('RGBA',(round(w*s),round(h*s)))
    for f,x,y,a,b in pezzi: o.alpha_composite(Image.fromarray(np.ascontiguousarray(f)).resize((max(1,round(a*s)),max(1,round(b*s))),1),(round(x*s),round(y*s)))
    return np.asarray(o)
def foglio(nome,fogli,s,dx=0,dy=0):
    """fotogrammi gia' composti in unita' del gioco, con l'angolo in (dx,dy)"""
    atlante(nome,fogli,[(0,0,1,1)]*len(fogli),1.,'centro')
    for c,f in zip(HD[nome]['c'],fogli): c[4:]=[dx,dy,round(f.shape[1]/s,2),round(f.shape[0]/s,2)]
def porta(nome,t,quad,fasi,anta,pos):
    """porta scorrevole a due ante dentro il vano quad (alto sin, alto des, basso des, basso sin; pixel del dipinto); fasi = per ogni fotogramma le ante (da,a) lungo il vano"""
    q=np.float32([t.p(*z) for z in quad]); o=np.floor(q.min(0)).astype(float)-2; W,H=[int(v) for v in np.ceil(q.max(0)-o)+4]; q=q-o; F=[]
    for f in fasi:
        im=Image.new('RGBA',(W,H))
        for a,b in f: im.alpha_composite(Image.fromarray(prosp(anta,[q[0]+(q[1]-q[0])*a,q[0]+(q[1]-q[0])*b,q[3]+(q[2]-q[3])*b,q[3]+(q[2]-q[3])*a],W,H)))
        F.append(np.asarray(im))
    appoggia(nome,F,[(float(o[0]),float(o[1]),float(o[0])+W,float(o[1])+H)]*len(F),pos,t.mis)
def cavo(punti,w,h,s,spess=1.1):
    """cavo nero lucido lungo i punti (unita' del gioco)"""
    P=np.array([punti[0]]+punti+[punti[-1]],float); L=[]
    for i in range(1,len(P)-2):
        for u in np.linspace(0,1,24): L.append(tuple(.5*(2*P[i]+(P[i+1]-P[i-1])*u+(2*P[i-1]-5*P[i]+4*P[i+1]-P[i+2])*u*u+(3*P[i]-P[i-1]-3*P[i+1]+P[i+2])*u**3)))
    k=s*4; im=Image.new('RGBA',(round(w*k),round(h*k))); d=ImageDraw.Draw(im)
    for sp,c,g in((spess*1.35,(14,13,12,255),0),(spess,(48,46,44,255),0),(spess*.3,(130,126,118,255),-.22*spess)):
        for x,y in L: d.ellipse([(x-sp/2)*k,(y+g-sp/2)*k,(x+sp/2)*k,(y+g+sp/2)*k],fill=c)
    return np.asarray(im.resize((round(w*s),round(h*s)),1))
if c_e('cose2') and c_e('icone1'):
    C2=fig('cose2',5,3); IC=fig('icone1',6,4,blu=False)
    # ricercatori: 0 fermo e 1-2 passi verso destra, 3-5 verso sinistra
    for n,f,h in(('rice1',G2[6:9],61),('rice2',G2[9:12],58)):
        q=list(f)+[mi(x) for x in f]; posa('disk4/'+n,q,h,[25.5,25,25.5,22,23,22.5],63,'centro'); HD['passo']['disk4/'+n]={'d':[1,0,2,0],'s':[4,3,5,3],'c':40}; HD['ombre'].append('disk4/'+n)
    ritratti('disk4/rice1.talk',[mi(R1[6]),mi(R1[7])])
    # ===== ingresso della TIOKO
    t=Tela('corpohall',[67,230,541,647,1110,1365,1527],[24,58,119,136,214,270,302],[152,437,575,716,840,943],[41,91,109.5,135,157,175])
    stanza('disk4/corpohall','corpohall',t.im,[[t.P((0,200),(67,378),(101,398),(102,930),(67,945),(0,992)),t.P((1586,200),(1527,378),(1494,398),(1493,930),(1527,945),(1586,992))],[],[]])
    b='disk4/corpohall/'
    for n,y0,y1,z in(('cassetto1',450,515,93),('cassetto2',522,585,105),('cassetto3',592,655,117)):
        x0,Y0=t.p(546,y0); x1,Y1=t.p(638,y1); a=(x1-x0)*1.12; h=a*C2[5].shape[0]/C2[5].shape[1]*.86; appoggia(b+n,[C2[5]],[(x0-a*.03,Y1+8-h,x0+a*.97,Y1+8)],(116,z),t.mis); HD[b+n]['c'].insert(0,0)      # chiuso = quello dipinto
    dentro('disk4/fiori',C2[3],15,17,128.5,91.6,(124,76)); dentro('disk4/sacco',C2[4],13,12,126.5,121.5,(116,117))
    ferma=lambda f:insieme(32,53,16,[(f,1.5,.5,25,25*f.shape[0]/f.shape[1])]); gambe=insieme(32,53,16,[(C2[2],8,32,14.4,19.5)]).copy(); g=Image.new('L',gambe.shape[1::-1]); ImageDraw.Draw(g).polygon([(v[0]*16,v[1]*16) for v in((13.3,30),(14.7,30),(34,53),(-8,53))],fill=255); gambe[...,3]=np.minimum(gambe[...,3],np.asarray(g))
    def sopra(a,b): return np.asarray(Image.alpha_composite(Image.fromarray(a),Image.fromarray(b)))
    foglio('disk4/segretaria',[sopra(gambe,ferma(mi(C2[0]))),sopra(gambe,ferma(mi(C2[1])))],16)
    fasi=[[(0,.5),(.5,1)],[(0,.24),(.62,1)],[(.84,1)]]; anta=IC[21]
    porta('disk4/corportal',t,[(100,417),(188,423),(188,838),(102,930)],fasi,anta,(29,88)); porta('disk4/corportar',t,[(1410,423),(1495,417),(1493,930),(1411,838)],[[(1-b_,1-a_) for a_,b_ in f] for f in fasi],anta,(264,87))
    ritratti('disk4/segretaria.talk',[mi(R1[8])])
    # ===== laboratorio del robot
    t=Tela('labo1'); stanza('disk4/labo1','labo1',t.im,[[t.P((1467,420),(1512,375),(1586,330),(1586,992),(1467,876))],[],[]])
    vano=(452,539,601,851); appoggia('disk4/portalab2',[C2[6],taglia(prosp(tinta(C2[6],(.86,.86,.86)),[(2,20),(70,2),(70,372),(2,332)],74,376))],[t.r(*vano),t.r(452,525,522,890)],(95,110),t.mis)
    fx=lambda u:452+149*u; fy=lambda v:539+312*v; appoggia('disk4/labgrata',[C2[7]],[t.r(fx(.17),fy(.47),fx(.82),fy(.945))],(103,145),t.mis)
    dentro('disk4/magnete',C2[8],13,6.5,18.5,140.6,(12,135)); su_scatole('disk4/palla',[C2[9]],scatole('palla'))
    appoggia('disk4/riduttore',[C2[14]],[t.r(1056,516,1241,851)],(215,106),t.mis)
    a=chiave(S+'robot.png'); H0,W0=a.shape[:2]; cw,ch=W0/4,H0/2; Z=.233; RB=[]
    for k,p in enumerate(pezzi_interi(a,4,2)): q=box(p,40); RB.append((p[q[1]:q[3],q[0]:q[2]],q[0]-k%4*cw,q[2]-k%4*cw,q[3]))
    atlante('disk4/robot',[r[0] for r in RB[:6]],[(0,0,1,1)]*6,1.,'centro')
    for c,(p,x0,x1,y1) in zip(HD['disk4/robot']['c'],RB): c[4:]=[round((x0-262)*Z+41,2),round(95-p.shape[0]*Z,2),round(p.shape[1]*Z,2),round(p.shape[0]*Z,2)]
    HD['ombre'].append('disk4/robot')
    p,x0,_,y1=RB[1]; piedi0=y1; v0,v1,w0,w1=228,298,84,138; vis=p[int(w0-(y1-p.shape[0])):int(w1-(y1-p.shape[0])),int(v0-x0):int(v1-x0)]; T=[]; yy,xx=np.mgrid[0:vis.shape[0],0:vis.shape[1]]; el=(((xx-vis.shape[1]/2)/(vis.shape[1]*.45))**2+((yy-vis.shape[0]/2)/(vis.shape[0]*.42))**2)<1
    for q in(.3,.55,.8,1.): f=vis.copy(); m=np.where(el&(yy>vis.shape[0]*(.92-q*.92)),255,0).astype(np.uint8); f[...,3]=np.minimum(f[...,3],cv2.GaussianBlur(m,(5,5),0)); T.append(f)
    atlante('disk4/robothead',T,[(0,0,1,1)]*4,1.,'centro')
    for c in HD['disk4/robothead']['c']: c[4:]=[round((v0-262)*Z+41-33,2),round(95-(piedi0-w0)*Z-14,2),round((v1-v0)*Z,2),round((w1-w0)*Z,2)]
    ritratti('disk4/robot.talk',[r[0] for r in RB[6:8]])
    # ===== laboratorio delle piante
    t=Tela('labo2',[283,453,648,1062,1250],[84,112,146,210,241],[381,404,552,680,824],[83,87.5,114,132,155])
    stanza('disk4/labo2','labo2',t.im,[[t.P((0,0),(283,240),(313,400),(313,828),(283,866),(0,992))],[],[]])
    q=[t.p(*z) for z in((313,402),(414,404),(414,776),(313,828))]; o=(q[0][0],q[0][1]); W,H=int(q[1][0]-o[0])+2,int(q[3][1]-o[1])+2; ch_=prosp(C2[13],[(x-o[0],y-o[1]) for x,y in q],W,H)
    appoggia('disk4/portalab2in',[ch_,C2[13]],[(o[0],o[1],o[0]+W,o[1]+H),(107.5*t.kx,87.5*t.ky,133*t.kx,147*t.ky)],(88,87),t.mis)
    su_scatole('disk4/pianta',C2[11:13],scatole('pianta')); su_scatole('disk4/fagiolo',[C2[10]],scatole('fagiolo'))
    # ===== sala dei test
    t=Tela('salatest',[74,267,340,474,550,843,982,1046,1121,1252],[17.5,57,73,100,116,172,200,215.5,230.5,255],[225,313,439,517,555,631,767,806],[53,71,99,115,121,137,163,167])
    stanza('disk4/salatest','salatest',t.im,[[t.P((0,225),(74,298),(109,341),(110,787),(74,790),(0,802))],[],[]])
    porta('disk4/portasala',t,[(109,340),(208,366),(208,772),(110,770)],fasi,anta,(24,80))
    appoggia('disk4/pannellosala',[IC[19]],[t.r(267,534,341,652)],(57,117),t.mis)
    spina=IC[21]; tappo=[(tinta(spina[:spina.shape[0]//3],(.55,.55,.55)),0,0,3.4,4.4)]
    foglio('disk4/cavo1',[sopra(cavo([(2.5,20.6),(1,19),(1.3,15.4),(5,13.6),(20,13.4),(37,13.2)],64,25,10),insieme(64,25,10,[(tappo[0][0],55.5,2,3.4,4.4)]))],10)
    foglio('disk4/cavo2',[sopra(cavo([(3,3),(12,12),(30,18.5),(60,24),(92,27.6),(128,27.4),(143,23),(149,12),(146.5,5.5),(141,4.4)],160,31,10),insieme(160,31,10,[(tappo[0][0],0,0,3.6,4.6),(tappo[0][0],138.6,1.8,3.2,4.6)]))],10)
    for n,x,y,verso in(('cont1',84,98,-1),('cont2',85,120,-1),('cont3',215,99,1),('cont4',214,121,1)):
        X0,Y0,X1,Y1=[(474,439,550,517),(474,555,550,631),(1046,439,1121,517),(1046,555,1121,631)][int(n[4])-1]; x0,y0=t.p(X0,Y0); x1,y1=t.p(X1,Y1); x0/=t.kx; x1/=t.kx; y0/=t.ky; y1/=t.ky; w,h=x1-x0,y1-y0
        chiuso=insieme(w,h,16,[(IC[20],0,0,w,h)]); ap=insieme(w*1.9,h,16,[(IC[22],w*.9 if verso<0 else 0,0,w,h),(IC[20],0 if verso<0 else w*.9,0,w,h)]); N='disk4/salatest/'+n; atlante(N,[chiuso,ap],[(0,0,1,1)]*2,1.,'centro')
        HD[N]['c'][0][4:]=[round(x0-x,2),round(y0-y,2),round(w,2),round(h,2)]; HD[N]['c'][1][4:]=[round(x0-x-(w*.9 if verso<0 else 0),2),round(y0-y,2),round(w*1.9,2),round(h,2)]
    # ===== icone della borsa
    bl=fig('icone1',6,4,blu=True)
    for i in(2,5,18): q=bl[i]; k=(q[:,:,2]>150)&(q[:,:,0]<60)&(q[:,:,1]<60); q[k,:3]=(24,24,32)  # fori: l'azzurro del foglio diventa buio
    icone(dict(BUONO=IC[0],BRUGOLA=IC[1],CPL=bl[2],MAX=IC[3],XXX=IC[4],NIPPON=bl[5],DISK1=IC[6],DISK2=IC[7],DISK3=IC[8],DISK4=IC[9],SACCHETTO=C2[4],FINOCCHIO=IC[10],SPAGHETTI=bl[11],FAGIOLI=IC[12],FIORI=IC[13],FIORIPIENO=C2[3],SUPERFAGIOLO=C2[10],CAPPELLO=C1[5],CAVO=IC[14],GIORNALE=IC[15],DROGA=IC[16],CANTA=IC[17],CD=bl[18]))
    # ===== scelta del personaggio: facce sullo sfondo dipinto
    if c_e('test'):
        t=Tela('test'); stanza('disk1/test','test',t.im,[[],[],[]]); from PIL import ImageFont
        def faccia(n): f=Image.open(O+n+'_talk.webp').convert('RGBA'); return np.asarray(f.crop((2,2,402,402)))
        volti=[faccia(n) for n in('dough','donna','dino')]; colori=((122,62,28),(88,112,220),(74,140,46)); fondi=((104,18,16),(96,150,205),(96,170,74))
        def quadretto(v,l,cornice,filo,centro):
            y,x=np.mgrid[0:l,0:l].astype(np.float32); m=np.full((l,l,3),26.,np.float32) if centro is None else np.ones((l,l,3),np.float32)*np.array(centro,float)*(1.12-.55*(y/l)[...,None])
            if centro is None:
                for cx in(0,l): m+=np.clip(1-np.hypot(x-cx,y)/(l*.45),0,1)[...,None]*190
            o=Image.fromarray(np.clip(m,0,255).astype(np.uint8)).convert('RGBA'); g=round(l*.045); u=l-g*2; o.alpha_composite(Image.fromarray(np.ascontiguousarray(v)).resize((u,u),1),(g,g+round(g*.2))); d=ImageDraw.Draw(o)
            for k in range(g): q=1.25-.6*k/g; d.rectangle([k,k,l-1-k,l-1-k],outline=tuple(min(255,int(c*q)) for c in (cornice if k<g*.62 else filo))+(255,))
            return np.asarray(o)
        atlante('disk1/ddd',[quadretto(v,510,c,(150,24,20),None) for v,c in zip(volti,colori)],[(0,0,1,1)]*3,1.,'centro')
        for c in HD['disk1/ddd']['c']: c[4:]=[0,0,85,85]
        penn=IC[23]; lum=penn[...,:3].mean(2,keepdims=True)/235.
        for n,v,c,f in zip(('doughf','donnaf','dinof'),volti,colori,fondi):
            z=penn.copy(); z[...,:3]=np.clip(lum*np.array(c,float)*1.15,0,255).astype(np.uint8); foglio('disk1/'+n,[insieme(48,88,12,[(z,1,1,41,85),(quadretto(v,504,(170,40,30),(150,24,20),f),.5,24.5,42,42)])],12)
        car=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',120); pic=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',92); T=[]
        for a,b_ in(('Dough','Nuts'),('Donna','Fatale'),('Dino','Fagioli')):
            o=Image.new('RGBA',(1500,220)); d=ImageDraw.Draw(o); x=60
            for w in(a,b_):
                for k,l in enumerate(w.upper()): F_=car if k==0 else pic; d.text((x,160),l,font=F_,anchor='ls',fill=(250,248,240,255),stroke_width=7,stroke_fill=(22,20,18,255)); x+=d.textlength(l,font=F_)+3
                x+=34
            T.append(taglia(np.asarray(o.transform(o.size,Image.AFFINE,(1,.22,-30,0,1,0),Image.BICUBIC))))
        su_scatole('disk1/names',T,scatole('names'),'w',False)
# ===== Dino piccolo: la figura gia' fatta, rimpicciolita
if c_e('karaoke'): ritratti('disk2/karaoke.talk',fig('karaoke',3,1))
import hd_base; hd_base.S='prova-hd/gen3/'; L=fig('lato',4,2); F=fig('fronte',4,2); M=fig('modello',3,1); hd_base.S=S
sei=[L[6],L[0],L[1],L[2],L[4],L[5]]; sei2=[L[0],L[1],L[2],L[4],L[5],L[6]]
dino=[M[1]]+sei+[mi(M[1])]+[mi(f) for f in sei2]+[F[0],F[2],mi(F[2]),F[4],F[6],mi(F[6])]+L+[mi(f) for f in L]+[F[1],mi(F[1]),F[5],mi(F[5])]; assert len(dino)==40
posa('minidino',[meno(f,250) for f in dino],31.2,8,31.8); HD['cammina']['minidino']={'fermi':[0,7,14,17],'passi':[list(range(20,28)),list(range(28,36)),[36,15,37,16],[38,18,39,19]],'lungo':32}
fine()
