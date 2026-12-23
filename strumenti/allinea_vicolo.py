"""Riporta il vicolo dipinto sulle posizioni originali (la porta, la finestra e i rifiuti devono stare dove li cerca il gioco)."""
import numpy as np,cv2
S='prova-hd/gen2/'
a=cv2.imread(S+'vicolo.png'); H,W=a.shape[:2]; ux,uy=W/320,H/200
def f(d,c,n):                                   # curva a tratti, con gli angoli smussati
    m=n//40; v=np.interp(np.linspace(0,d[-1],n),d,c); e=np.concatenate([2*v[0]-v[m:0:-1],v,2*v[-1]-v[-2:-m-2:-1]]); w=np.hanning(2*m+1); return np.convolve(e,w/w.sum(),'valid')
X=f([0,91,97,121,148,155,227,239,246,320],[0,77.7,83,112,145,155,243,260,267,320],W)
L=f([0,17,31,45,80,104,114,122,194,200],[0,14,26,42,64,91,96,108,182,190],H)
R=f([0,17,31,45,81,185,200],[0,14,26,42,74.6,178,193],H)
xo=np.linspace(0,320,W); t=np.clip((xo-128)/30,0,1); t=t*t*(3-2*t)
Y=L[:,None]*(1-t)+R[:,None]*t
g=cv2.resize(a,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
o=cv2.remap(g,(np.tile(X,(H,1))*ux*2).astype(np.float32),(Y*uy*2).astype(np.float32),cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(S+'vicolo_all.png',o)
r=cv2.resize(cv2.imread(S+'rif_vicolo.png'),(W,H),interpolation=0); cv2.imwrite(S+'misto_vicolo.png',cv2.addWeighted(o,.5,r,.5,0))
