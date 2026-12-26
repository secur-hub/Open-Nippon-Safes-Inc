"""Applica strumenti/lingue/correzioni.txt e parlato.<lingua>.txt a gioco/lingue/{en,fr,de}.js. Si puo' ripetere quante volte si vuole.   python -I strumenti/correggi.py"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '..', 'gioco')
def leggi(f): t = open(f, encoding='utf8').read(); i = t.index('DATI=')+5 if f.endswith('dati.js') else t.index('LINGUA_TESTI=')+13; return t[:i], json.loads(t[i:].rstrip().rstrip(';'))
def parlato(stanze, D, cod):
    """lingue/parlato.<lingua>.txt: una battuta per codice di voce, in tutti i punti dove compare"""
    f = os.path.join(H, 'lingue', f'parlato.{cod}.txt'); n = 0
    if not os.path.exists(f): return 0
    P = {}; t = open(os.path.join(G, 'voci', 'posti.js'), encoding='utf8').read(); i = t.index('.posti=')+7
    for posto, codice in json.JSONDecoder().raw_decode(t[i:])[0].items(): P.setdefault(codice, []).append(posto)
    for r in open(f, encoding='utf8'):
        if not r.strip() or r[0] == '#': continue
        codice, testo = r.rstrip('\n').split('|', 1)
        for posto in P[codice]:
            k, zona, nodo, parte = (posto.split('|')+['', ''])[:4]; S = D['stanze'][k]; W = stanze.setdefault(k, {}); n += 1
            if not zona: W[nodo] = testo; continue
            fatto = False
            for i, z in enumerate(S['z']):
                if fatto or (z['n'] != zona and zona != 'slide'): continue
                Z = W.setdefault('z', {}); j = i if i in Z else str(i)
                if nodo in ('esame', 'vignetta'):
                    q = 'd' if nodo == 'esame' else 'st'
                    if not z.get(q) or (q == 'st' and z['n'] != 'slide'): continue
                    Z.setdefault(j, {})[q] = [testo] if isinstance(z[q], list) else testo; fatto = True; continue
                for h, d in enumerate(z.get('dg') or []):
                    if (d['n'] or '-') != nodo or fatto: continue
                    g = Z[j]['dg'][h]; fatto = True
                    if parte == 'd': g[0] = testo
                    else: g[1][int(parte[1:])] = testo
            if not fatto: raise SystemExit(f'{codice}: {posto} non trovato')
    return n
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
    n += parlato(stanze, D, cod)
    if cod == 'fr':                                        # nel 1992 molte cifre avevano la lettera O al posto dello zero: "1OO yen"
        zeri = lambda v: re.sub(r'\b\d[\dO]*O[\dO]*\b', lambda m: m.group().replace('O', '0'), v) if isinstance(v, str) else [zeri(x) for x in v] if isinstance(v, list) else {k: zeri(x) for k, x in v.items()} if isinstance(v, dict) else v
        for k in stanze: stanze[k] = zeri(stanze[k])
    return n
if __name__ == '__main__':
    D = leggi(G+'/dati.js')[1]
    for cod in ('en', 'fr', 'de'):
        f = f'{G}/lingue/{cod}.js'; testa, u = leggi(f); n = applica(u['stanze'], D, cod)
        with open(f, 'w', encoding='utf8', newline='\n') as q: q.write(testa+json.dumps(u, ensure_ascii=False, separators=(',', ':'))+';\n')
        print(cod, n, 'correzioni')
