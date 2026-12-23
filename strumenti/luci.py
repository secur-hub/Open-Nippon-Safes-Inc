"""Legge i colori degli sfondi e scrive gioco/hd/luci.js: per ogni sfondo una griglia 16x10 di colori medi, usata per intonare le figure alla stanza."""
import cv2, numpy as np, json, os, base64
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
def griglia(p):
    try: a = np.array(Image.open(p).convert('RGB').resize((320, 200), Image.BILINEAR)).astype(np.float32)
    except Exception as e: print('saltato', p, e); return None
    a = cv2.GaussianBlur(a, (0, 0), 14); g = cv2.resize(a, (16, 10), interpolation=cv2.INTER_AREA); return base64.b64encode(g.clip(0, 255).astype(np.uint8).tobytes()).decode()
if __name__ == '__main__':
    n = sorted(f for f in os.listdir('gioco/hd') if f.endswith('.webp') and os.path.exists('gioco/hd/' + f[:-5] + '_maschera_0.webp') or f == 'menu.webp')
    with ThreadPoolExecutor(3) as T: r = {f: g for f, g in zip(n, T.map(lambda f: griglia('gioco/hd/' + f), n)) if g}
    open('gioco/hd/luci.js', 'w', encoding='utf8', newline='\n').write('LUCI=' + json.dumps(r, separators=(',', ':')) + ';\n'); print(len(r), 'sfondi')
