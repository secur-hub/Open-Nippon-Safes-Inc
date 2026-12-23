"""Materiale di studio di una stanza.  python -I strumenti/studio.py 3 disk2/guru
Scrive in prova-hd/parteN/: rif_NOME.png (sfondo originale 1280x800, da dare al disegnatore), studio_NOME.png (sinistra: maschera colorata per livello rosso=1 verde=2 blu=3; destra: originale con le zone e i nomi)."""
import sys,json,os
import numpy as np
from PIL import Image,ImageDraw
n,ch=sys.argv[1],sys.argv[2]; disk,b=ch.split('/'); G='indagine/grafica/'; cat=json.load(open(G+'catalogo.json',encoding='utf8'))['immagini']; D=json.loads(open('gioco/dati.js',encoding='utf8').read().split('DATI=',1)[1].rstrip().rstrip(';'))
i=[k for k in cat if k['tipo']=='sfondi' and os.path.basename(k['png'])[:-4].lower()==b.lower()]; im=Image.open(G+i[0]['png']).convert('RGB') if i else Image.open('gioco/orig/'+D['immagini'][ch][0]).convert('RGB')
out=f'prova-hd/parte{n}/'; k=4; g=im.resize((im.width*k,im.height*k),0); g.save(out+f'rif_{b}.png'); a=np.asarray(g).copy()
m=[q for q in cat if q['tipo']=='maschere' and q['nome'].lower()==b.lower()]
if m:
    v=np.asarray(Image.open(G+m[0]['png']).resize(g.size,0))
    for l,c in ((1,(255,0,0)),(2,(0,255,0)),(3,(0,0,255))): a[v==l]=(a[v==l]*.45+np.array(c)*.55).astype(np.uint8)
    print('maschera soglie',m[0].get('soglie_z'),'valori usati',sorted(set(v.ravel().tolist())))
o=Image.new('RGB',(g.width*2+8,g.height)); o.paste(Image.fromarray(a),(0,0)); z=g.copy(); d=ImageDraw.Draw(z)
for s in D['stanze']:
    S=D['stanze'][s]
    if S.get('bg')!=b: continue
    for q in S['z']:
        if q.get('p') and len(q['p'])>1 and q.get('img'):
            I=next((D['immagini'][x] for x in [f'{disk}/{q["img"]}','disk0/'+q['img']] if x in D['immagini']),None); w,h=(I[1],I[2]) if I else (20,20); r=[q['p'][0],q['p'][1],q['p'][0]+w,q['p'][1]+h]; c='cyan'
        elif q.get('r') and len(q['r'])>3 and q['r'][0]>=0: r=q['r']; c='yellow'
        else: continue
        if not all(isinstance(x,(int,float)) for x in r) or r[2]<r[0] or r[3]<r[1]: continue
        d.rectangle([x*k for x in r],outline=c); d.text((r[0]*k+2,r[1]*k+1),q['n'],fill=c); print(s,q['n'],q.get('t'),q.get('l',''),r,'z',(q.get('p')or[0,0,0])[2:],q.get('img',''),q.get('s',''))
o.paste(z,(g.width+8,0)); o.save(out+f'studio_{b}.png'); print(out+f'studio_{b}.png',o.size)
