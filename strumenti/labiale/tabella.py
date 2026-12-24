"""Unisce i provini di piu' ritratti in una tabella sola.  python tabella.py uscita.png lato nome..."""
import sys; from PIL import Image, ImageDraw
g=int(sys.argv[2]); L=[]
for n in sys.argv[3:]:
    F=Image.open(f'prova-hd/labiale/fogli/{n}.png')
    for k in range(F.height//260):
        r=F.crop((0,k*260,2600,k*260+260))
        if r.crop((0,0,260,260)).getextrema()!=((226,226),(190,190),(128,128)): L.append((n+str(k),r))
T=Image.new('RGB',(10*g,len(L)*g)); d=ImageDraw.Draw(T)
for j,(n,r) in enumerate(L): T.paste(r.resize((10*g,g),Image.LANCZOS),(0,j*g)); d.text((3,j*g+3),n,fill=(255,0,255))
T.save('prova-hd/labiale/fogli/'+sys.argv[1])
