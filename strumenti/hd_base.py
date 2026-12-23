"""Libreria comune per ritagliare i disegni HD. Ogni parte del lavoro ha il suo script (strumenti/hd/parte_N.py) e scrive il suo gioco/hd/hd_N.js:
    import sys; sys.path.insert(0,'strumenti'); from hd_base import *
    parte(3)                       # cartella dei disegni: prova-hd/parte3/
    a=fig('monaci',4,2)            # ritaglia prova-hd/parte3/monaci.png (griglia 4x2, fondo blu puro)
    ...
    icone({'PALA':a[0]})           # icone della borsa
    fine()
Si lancia dalla cartella principale:  python -I strumenti/hd/parte_3.py"""
import json,os,re,hashlib,sys
import numpy as np, cv2
from PIL import Image,ImageFilter,ImageDraw
G='indagine/grafica/'; O='gioco/hd/'; cat=json.load(open(G+'catalogo.json',encoding='utf8'))['immagini']
HD={'stanze':{},'passo':{},'cammina':{},'ombre':[]}; N=None; S=None; impronte={}; _save=Image.Image.save
def parte(n):
    global N,S,impronte
    N=n; S=f'prova-hd/parte{n}/'; os.makedirs(S,exist_ok=True); p=S+'impronte.json'; impronte=json.load(open(p)) if os.path.exists(p) else {}
def salva(im,f,**k):       # non ricomprime le immagini rimaste uguali
    h=hashlib.md5(im.tobytes()+repr((im.size,im.mode,sorted(k.items()))).encode()).hexdigest()
    if not str(f).startswith(O): return _save(im,f,**k)
    if impronte.get(f)!=h or not os.path.exists(f): _save(im,f,**k); impronte[f]=h
Image.Image.save=salva
def rgb(n): return np.asarray(Image.open(S+n+'.png').convert('RGB'))
def chiave(path):
    c=np.asarray(Image.open(path).convert('RGB')).astype(np.float32); m=c[...,:2].max(2)
    a=1-np.clip((c[...,2]-m-8)/232,0,1); a=np.where(a<.06,0,a); col=(c-(1-a[...,None])*np.array([0,0,254.]))/np.maximum(a[...,None],.05); col=np.clip(col,0,255)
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
    H,W=a.shape[:2]; n,lab,st,ce=cv2.connectedComponentsWithStats((a[...,3]>60).astype(np.uint8)); r=[]
    casa=[-1]+[int(ce[k][1]//(H/ny))*nx+int(ce[k][0]//(W/nx)) if st[k][4]>40 else -1 for k in range(1,n)]; casa=np.array(casa)[lab]
    for q in range(nx*ny):
        b=a.copy(); m=cv2.dilate((casa==q).astype(np.uint8),np.ones((5,5)))>0; b[~m]=0; r.append(b)
    return r
def box(f,t=110):
    y,x=np.where(f[...,3]>t); return int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1
def taglia(f): b=box(f); return f[b[1]:b[3],b[0]:b[2]]
def specchia(f): return f[:,::-1]
mi=specchia
def orig(tipo,nome):
    i=[k for k in cat if k['tipo']==tipo and os.path.basename(k['png'])[:-4]==nome][0]; im=np.asarray(Image.open(G+i['png']).convert('RGBA')); c=i.get('colonne',1)
    return [im[n//c*i['h']:(n//c+1)*i['h'],n%c*i['w']:(n%c+1)*i['w']] for n in range(i['frames'])]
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
def quadro(f):
    b=box(f); l=b[2]-b[0]; h=b[3]-b[1]; q=max(l,h); c=np.zeros((q,q,4),np.uint8); c[q-h:,(q-l)//2:(q-l)//2+l]=f[b[1]:b[3],b[0]:b[2]]; return np.asarray(Image.fromarray(c).resize((400,400),1))
def icona(f): q=max(f.shape[:2])+8; c=np.zeros((q,q,4),np.uint8); y,x=(q-f.shape[0])//2,(q-f.shape[1])//2; c[y:y+f.shape[0],x:x+f.shape[1]]=f; return np.asarray(Image.fromarray(c).resize((256,256),1))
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
def stringi(f,q): return f if q==1 else np.asarray(Image.fromarray(f).resize((round(f.shape[1]*q),f.shape[0]),1))
def inclina(f,g):
    a=f.astype(np.float32); a[...,:3]*=a[...,3:]/255; h,w=a.shape[:2]; l=int((h*h+w*w)**.5)+4; M=cv2.getRotationMatrix2D((w/2,h/2),g,1); M[:,2]+=[l/2-w/2,l/2-h/2]; r=cv2.warpAffine(a,M,(l,l),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC); r[...,:3]=r[...,:3]/np.maximum(r[...,3:]/255,.02); return taglia(np.clip(r,0,255).astype(np.uint8))
def fig(n,nx,ny,blu=False):
    """figure ritagliate dal foglio S+n.png, in ordine di lettura. blu=True: conserva i blu saturi dentro gli oggetti (gemme, vetri); False: toglie i resti di blu negli spazi chiusi"""
    if not blu:
        a=chiave(S+n+'.png'); d=a[...,2].astype(int)-a[...,:2].max(2); a[...,3]=np.where(d>95,0,a[...,3]); return [taglia(f) for f in pezzi_interi(a,nx,ny)]
    c=np.asarray(Image.open(S+n+'.png').convert('RGB')).astype(np.float32); m=c[...,:2].max(2); k,lab,q,_=cv2.connectedComponentsWithStats(((c[...,2]>225)&(m<45)).astype(np.uint8)); buono=np.array([False]+[v[4]>300 for v in q[1:]]); f=buono[lab]
    orlo=cv2.dilate(f.astype(np.uint8),np.ones((7,7)))>0; a=1-np.clip((c[...,2]-m-8)/232,0,1); a=np.where(a<.06,0,a); a=np.where(orlo,a,1); col=np.where(orlo[...,None],np.clip((c-(1-a[...,None])*np.array([0,0,254.]))/np.maximum(a[...,None],.05),0,255),c)
    b=orlo&(a<.98); col[...,2]=np.where(b,np.minimum(col[...,2],col[...,:2].max(2)),col[...,2]); return [taglia(x) for x in pezzi_interi(np.dstack([col,a*255]).astype(np.uint8),nx,ny)]
def appoggia(nome,pezzi,rett,pos,misura):
    """pezzi posati su rettangoli del dipinto (pixel); misura = (larghezza,altezza) del dipinto; pos = dove il gioco mette l'oggetto (p o r[:2])"""
    W,H=misura; k=W/320; atlante(nome,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,r in zip(HD[nome]['c'],rett): c[4:]=[round(r[0]/k-pos[0],3),round(r[1]*200/H-pos[1],3),round((r[2]-r[0])/k,3),round((r[3]-r[1])*200/H,3)]
def dentro(nome,pezzi,w,h,cx,base,pos=(0,0)):
    """ogni pezzo sta in w x h unita' con le proporzioni salve, centrato in cx e appoggiato a base (coordinate di stanza); pos come sopra"""
    pezzi=pezzi if isinstance(pezzi,list) else [pezzi]; atlante(nome,pezzi,[(0,0,1,1)]*len(pezzi),1.)
    for c,p in zip(HD[nome]['c'],pezzi): g=min(w/p.shape[1],h/p.shape[0]); c[4:]=[round(cx-p.shape[1]*g/2-pos[0],2),round(base-p.shape[0]*g-pos[1],2),round(p.shape[1]*g,2),round(p.shape[0]*g,2)]
def vicino(nome,f,w=64,h=55):
    """scheda da vicino (EXAMINE): disegno intero dentro w x h"""
    dentro(nome,f,w-3,h-3,w/2,h-1.5)
def ritratti(nome,figure): atlante(nome,[quadro(f) for f in figure],[(0,0,96,96)]*len(figure),96.,'centro')
def icone(d):
    n=f'icone_{N}'; atlante(n,[icona(f) for f in d.values()],[(0,0,24,24)]*len(d),24.,'centro'); HD[n]['nomi']=list(d)
def fine():
    v=hashlib.md5(json.dumps(sorted(impronte.items())).encode()).hexdigest()[:6]
    js='(function(p,v){var g=typeof window!=="undefined"?window:globalThis,H=g.HD;["stanze","passo","cammina"].forEach(function(k){H[k]=Object.assign(H[k]||{},p[k]);delete p[k]});H.ombre=(H.ombre||[]).concat(p.ombre);delete p.ombre;Object.assign(H,p);H.v=(H.v||"")+v})('+json.dumps(HD,separators=(',',':'))+',"'+v+'");\n'
    open(O+f'hd_{N}.js','w',encoding='utf8',newline='\n').write(js); json.dump(impronte,open(S+'impronte.json','w')); print('scritto',O+f'hd_{N}.js',len(HD)-4,'disegni',len(HD['stanze']),'stanze')
