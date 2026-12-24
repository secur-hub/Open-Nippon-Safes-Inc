"""Prepara i fogli 3x3 (nove volte lo stesso viso) e le richieste per il disegnatore.  python -I strumenti/labiale/fogli.py [nomeN...]   ->  prova-hd/labiale/rif_<nomeN>.png e <nomeN>.txt; senza nomi, solo i fogli che mancano"""
import sys, json
from PIL import Image
import os; BASE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); Q = BASE+'/gioco/hd/'; USCITA = BASE+'/prova-hd/labiale/'
VISI = {  # ritratto: file, caselle, riquadro del viso (x0,y0,lato) nella casella da 400, chi e'
 'dough': ('dough_talk', 5, (112, 82, 196), 'a skinny young man with round black glasses and red curly hair', ['calm and neutral', 'sly, crooked half smile', 'enthusiastic, broad smile', 'sceptical, displeased', 'scared, teeth clenched, sweating']),
 'dino': ('dino_talk', 7, (92, 48, 246), 'a huge kind-hearted former boxer with a stubbly square jaw and a gap in his teeth', ['bewildered, a turquoise lollipop in the corner of his mouth', 'happy grin, a turquoise lollipop in the corner of his mouth', 'sad, a turquoise lollipop in the corner of his mouth', 'straining to think, white lollipop stick in the corner of his mouth', 'sad, covered in soap foam and bubbles, a turquoise lollipop in the corner of his mouth', 'dreamy, blissful, laughing eyes, something green between his teeth', 'learned and puzzled, tiny round glasses on his nose']),
 'donna': ('donna_talk', 7, (184, 92, 176), 'an elegant adult woman with long red hair and dark red lipstick', ['charming', 'mischievous smile', 'irritated', 'pleading', 'surprised', 'theatrical, one eyebrow raised', 'in tears']),
 'donnatras': ('donnatras_talk', 6, (150, 92, 208), 'an elegant adult woman in stage make-up, black hair tied in a bun, a small red dot on the forehead, red lipstick', ['charming', 'mischievous', 'smiling', 'angry', 'embarrassed', 'suspicious']),
}
TESTO = """Use your built-in image generation tool exactly ONCE. One image only, no variants or retries, no shell commands, no code drawing, do not copy or save files. When done reply with one line.

The attached picture is a SQUARE 3 x 3 SHEET for lip-sync animation of an invented comic adventure game character ({chi}; expression: {umore}). The nine tiles are nine identical copies of the same finished face. EDIT THIS SHEET: keep every tile exactly where it is, same grid, same size, same thin grey lines, and repaint ONLY THE MOUTH (lips, teeth, tongue, and the chin and cheeks only as far as the jaw really moves) in tiles 1-8. Head position, outline of the head, nose, eyes, eyebrows, glasses, ears, hair, lollipop, skin colour, light and background stay IDENTICAL to the attached picture, not moved by a single pixel, not redrawn in another style. The mouth stays centred on the same spot of the face, seen from the same three-quarter angle, and keeps the mood of the expression ({umore}).

Tiles, left to right, top to bottom:
1. "M / B / P": lips fully closed and gently pressed together, no teeth visible, jaw up.
2. "AH": mouth wide open, jaw clearly dropped, upper teeth, tongue and dark mouth interior visible.
3. "EH / EE": mouth open a little and stretched wide, upper and a hint of lower teeth visible.
4. "OH": rounded open mouth, tall oval opening, lips pushed slightly forward.
5. "OO": lips strongly puckered forward, tiny round opening.
6. "F / V": lower lip tucked under the visible upper teeth.
7. "L / N / T": mouth slightly open, tip of the tongue raised behind the upper teeth.
8. "S / Z / CH": teeth almost closed together and visible, lips slightly parted.
9. EYES CLOSED: here the mouth is exactly as in the attached picture and instead BOTH EYES ARE CLOSED in a natural blink: upper eyelids fully down, painted skin eyelids with lashes line, eyebrows unchanged.

{extra}STYLE: exactly the same graphic-novel illustration as the attached picture: fine ink outlines, richly painted colour, soft shading, same light. No text, no numbers, no letters, no labels. Square format, highest resolution available."""
EXTRA = {'dino': 'The lollipop (or its stick, or the green thing) never moves and is held in the same corner of the mouth in all nine tiles; the lips move around it. The stubble stays the same. ', 'dough': 'Tile 9: the closed eyes are seen through the same round glasses, reflections unchanged. '}
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from altri import A, OPZ, TESTI
VISI.update(A)
def riq(n, i): q = VISI[n][2]; return q[i] if isinstance(q, list) else q
def opz(n, i, c, d=None): o = OPZ.get(n, {}); return o.get('speciali', {}).get(i, {}).get(c, o.get(c, d))
def richiesta(n, i):
    _, _, _, chi, umori = VISI[n]; chi = OPZ.get(n, {}).get('persone', {}).get(i, chi); t = opz(n, i, 'testo'); e = opz(n, i, 'extra', EXTRA.get(n, '')); s = TESTO.format(chi=chi, umore=umori[i], extra=e)
    if t:
        cosa, _, righe = TESTI[t]; a = s.index('repaint ONLY THE MOUTH'); b = s.index(' in tiles 1-8.', a); s = s[:a]+'repaint '+cosa+s[b:]; a = s.index('Head position, outline'); b = s.index('Tiles, left to right'); s = s[:a]+'Everything else stays IDENTICAL to the attached picture, not moved by a single pixel, not redrawn in another style. The mood stays the same.\n\n'+s[b:]; a = s.index('1. "M / B / P"'); b = s.index('STYLE: exactly'); s = s[:a]+righe+(e or '')+s[b:]
    return s
if __name__ == '__main__':
    for n, (f, k, *_) in VISI.items():
        im = Image.open(Q+f+'.webp').convert('RGBA')
        for i in range(k):
            if not riq(n, i) or (len(sys.argv) > 1 and f'{n}{i}' not in sys.argv[1:]) or (len(sys.argv) < 2 and os.path.exists(f'{USCITA}{n}{i}.png')): continue
            x, y, l = riq(n, i); c = Image.new('RGBA', (400, 400), (92, 96, 108, 255)); q = im.crop((i*404+2, 2, i*404+402, 402)); c.alpha_composite(q)
            if opz(n, i, 'ruota'): c = c.rotate(180)
            t = c.crop((x, y, x+l, y+l)).convert('RGB').resize((412, 412), Image.LANCZOS); F = Image.new('RGB', (1254, 1254), (150, 150, 150))
            for j in range(9): F.paste(t, (3+(j % 3)*418, 3+(j//3)*418))
            os.makedirs(USCITA, exist_ok=True); F.save(f'{USCITA}rif_{n}{i}.png'); open(f'{USCITA}{n}{i}.txt', 'w', encoding='utf8', newline='\n').write(richiesta(n, i)); print(f'{n}{i}')
