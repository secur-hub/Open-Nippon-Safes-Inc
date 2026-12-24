"""Applica strumenti/lingue/correzioni.txt a gioco/lingue/{en,fr,de}.js. Si puo' ripetere quante volte si vuole.   python -I strumenti/correggi.py"""
import json, os
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', 'gioco')
def leggi(f): t = open(f, encoding='utf8').read(); i = t.index('DATI=')+5 if f.endswith('dati.js') else t.index('LINGUA_TESTI=')+13; return t[:i], json.loads(t[i:].rstrip().rstrip(';'))
def applica(stanze, D, cod):
    """stanze: le traduzioni, con le zone per numero (testo o intero)"""
    n = 0
    for r in open(os.path.join(H, 'lingue', 'correzioni.txt'), encoding='utf8'):
        if not r.strip() or r[0] == '#': continue
        c, k, zona, dg, q, testo = r.rstrip('\n').split('|')
        if c != cod: continue
        if k == '*':
            a, b = testo.split('=')
            for s in stanze.values():
                for w in s.get('z', {}).values():
                    if w and isinstance(w.get('l'), str) and w['l'].lower().startswith(a.lower()) or w and isinstance(w.get('l'), str) and a in w['l']: w['l'] = w['l'].replace(a, b).replace(a.capitalize(), b.capitalize()); n += 1
            continue
        i = next(i for i, z in enumerate(D['stanze'][k]['z']) if z['n'] == zona); z = D['stanze'][k]['z'][i]; Z = stanze.setdefault(k, {}).setdefault('z', {}); w = Z.setdefault(i if i in Z else str(i), {}); n += 1
        if q in ('l', 'd'): w[q] = [testo] if isinstance(z[q], list) else testo; continue
        g = w['dg'][next(j for j, d in enumerate(z['dg']) if (d['n'] or '-') == dg)]
        if q == '0': g[0] = testo
        else: g[1][int(q)-1] = testo
    return n
if __name__ == '__main__':
    D = leggi(G+'/dati.js')[1]
    for cod in ('en', 'fr', 'de'):
        f = f'{G}/lingue/{cod}.js'; testa, u = leggi(f); n = applica(u['stanze'], D, cod)
        with open(f, 'w', encoding='utf8', newline='\n') as q: q.write(testa+json.dumps(u, ensure_ascii=False, separators=(',', ':'))+';\n')
        print(cod, n, 'correzioni')
