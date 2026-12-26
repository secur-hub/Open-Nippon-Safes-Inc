"""La fontana del parco: toglie il riquadro attorno alla colonnina.   python3 -I strumenti/disegni/fontana.py ENTRA.webp ESCE.webp
Nella pezza fatta da strumenti/hd/parte_5.py la colonnina e' incollata con un rettangolo di sfondo sette punti piu' basso del resto: catena, bordo e acqua non combaciavano.
Qui si rifanno solo le due strisce ai lati, con quello che c'e' subito accanto. Va passata una volta sola, sulla pezza appena ritagliata; poi strumenti/vivo.py disk4/fontana disk4/fontana2"""
import sys
import numpy as np
from PIL import Image
a = np.array(Image.open(sys.argv[1]).convert('RGBA')); v = a.copy(); assert a.shape[:2] == (157, 519)
for sx in (True, False):
    largo, su, fine = (13, 4, 32) if sx else (13, 5, 31); X = range(226, 239) if sx else range(277, 290)
    for y in range(0, 97):
        for x in X:
            d = x-226 if sx else 289-x                      # distanza dalla vecchia giunta
            if y >= 63 and d > (3 if y == 63 else 2 if y < 70 else 0): continue                                      # la pietra resta
            if y <= fine: v[y, x] = a[y+su, x-largo if sx else x+largo]                                       # la catena continua a salire fino alla colonnina
            else: v[y, x] = a[y, 451-x if sx else 579-x]                                                      # ghiaia, bordo e acqua: come allo specchio
    for y in range(82, 97):                                 # acqua sotto la base: si sfuma
        for d in range(6):
            x, q = (226+d, 225-d) if sx else (289-d, 290+d); f = 1-(d+.5)/6; v[y, x] = (a[y, q]*f+a[y, x]*(1-f)).round()
Image.fromarray(v).save(sys.argv[2], quality=96, method=6, exact=True)
