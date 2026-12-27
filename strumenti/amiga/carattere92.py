"""Legge un carattere dell'Amiga (DiskFont) e restituisce {codice: (righe, passo, scarto)}. Usato da caratteri.py; da solo ne disegna una prova."""
import struct, sys
def leggi(f):
    b = open(f, 'rb').read(); p = b.index(b'\x00\x00\x03\xe9') + 8; c = b[p:]; W = lambda o: struct.unpack('>H', c[o:o + 2])[0]; L = lambda o: struct.unpack('>I', c[o:o + 4])[0]; S = lambda o: struct.unpack('>h', c[o:o + 2])[0]
    t = 4 + 14 + 4 + 2 + 2 + 4 + 32 + 20 - 4 + 0      # moveq/rts, DiskFontHeader, Message della TextFont
    o = next(o for o in range(54, 90, 2) if 5 <= W(o) <= 40 and c[o + 12] < c[o + 13] and L(o + 14) < len(c) and L(o + 20) < len(c) and 0 < W(o + 18) < 1000)
    h, lo, hi, dati, mod, loc, spa, ker = W(o), c[o + 12], c[o + 13], L(o + 14), W(o + 18), L(o + 20), L(o + 24), L(o + 28); g = {}
    for i in range(hi - lo + 2):
        x, w = W(loc + i * 4), W(loc + i * 4 + 2); r = [''.join('#' if c[dati + y * mod + (x + k) // 8] >> (7 - (x + k) % 8) & 1 else '.' for k in range(w)) for y in range(h)]
        g[lo + i if i <= hi - lo else -1] = (r, S(spa + i * 2) if spa else W(o + 4), S(ker + i * 2) if ker else 0)
    return h, W(o + 6), g
if __name__ == '__main__':
    h, base, g = leggi(sys.argv[1]); print('alto', h, 'base', base, 'da', min(k for k in g if k >= 0), 'a', max(g)); vuoti = [k for k in g if k >= 0 and not any('#' in r for r in g[k][0])]; print('vuoti', vuoti)
    for s in ('AaBbGgQy', 'àèéìòùß?', 'äöüÄçñêœ'): 
        for y in range(h): print(' '.join(g.get(ord(q), g[-1])[0][y] for q in s))
