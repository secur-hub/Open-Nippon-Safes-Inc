"""Unisce le schermate di una prova: python strumenti/amiga/foglio.py USCITA.png colonne lato file..."""
import sys
from PIL import Image
u, c, l = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); a = [Image.open(f) for f in sys.argv[4:]]; a = [i.resize((l, l * 3 // 4), 0 if l >= i.width else 1) for i in a]; o = Image.new('RGB', (c * l, -(-len(a) // c) * l * 3 // 4))
for i, x in enumerate(a): o.paste(x, (i % c * l, i // c * l * 3 // 4))
o.save(u)
