"""Costruisce gioco/lingue/{en,fr,de}.js. Testi della storia: traduzioni originali (inglese, francese, tedesco) dalla versione internazionale.
Menu, nomi degli oggetti e aiuti, che allora non c'erano, stanno in strumenti/lingue/*.txt.
python -I strumenti/lingue.py <archivi estratti>     solo testi: la logica resta quella di gioco/dati.js"""
import sys, os, re, json, glob, importlib.util
H = os.path.dirname(os.path.abspath(__file__))
def analizzatore():
    s = importlib.util.spec_from_file_location('nsparse', os.path.join(H, '..', 'indagine', 'script', 'nsparse.py')); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
def base():
    t = open(os.path.join(H, '..', 'gioco', 'dati.js'), encoding='utf8').read(); return json.loads(t[t.index('DATI=')+5:].rstrip().rstrip(';'))
def fai(L, sigla, D, N):
    out = {}; avvisi = []; conto = dict(stanze=0, testi=0, uguali=0)
    for f in sorted(glob.glob(f'{L}/{sigla}/*/*.loc')):
        q = N.loc(f)[0]; car, st = os.path.basename(os.path.dirname(f)).lower(), os.path.basename(f)[:-4].lower(); c = car[:-2]; k = (c+'it' if c else 'it')+'/'+st; S = D['stanze'].get(k)
        if not S: avvisi.append((k, 'stanza non presente')); continue
        conto['stanze'] += 1; R = {}; usati = {}
        for i, z in enumerate(S['z']):
            stesse = [w for w in q['zones'] if (w['name'] or '').lower() == z['n'] and (w['kind'] == 'ANIMATION') == (z['k'] == 'A')]; j = usati.get((z['n'], z['k']), 0); usati[(z['n'], z['k'])] = j+1
            if j >= len(stesse):
                if any(z.get(a) for a in ('l', 'd', 'st', 'dg')): avvisi.append((k, z['n'], 'zona assente'))
                continue
            w = stesse[j]; r = {}
            for a, b in (('label', 'l'), ('desc', 'd'), ('slidetext', 'st')):
                if z.get(b):
                    if w.get(a): r[b] = w[a]; conto['testi'] += 1; conto['uguali'] += w[a] == z[b]
                    else: avvisi.append((k, z['n'], 'manca '+a))
            if z.get('dg'):
                G = []; W = {(d['name'] or '').lower(): d for d in w.get('dialogue') or []}
                for u, d in enumerate(z['dg']):
                    e = (W.get(d['n']) if d['n'] else None) or ((w.get('dialogue') or [])+[None]*99)[u]
                    if not e: avvisi.append((k, z['n'], d['n'], 'domanda assente')); G.append(None); continue
                    A = e['answers']
                    if len(A) != len(d['r']): avvisi.append((k, z['n'], d['n'], f"risposte {len(d['r'])} / {len(A)}", [a['t'][:40] for a in d['r']], [a['text'][:40] for a in A]))
                    elif [(a.get('nx') or '') for a in d['r']] != [(a.get('next') or '').lower() for a in A]: avvisi.append((k, z['n'], d['n'], 'seguiti diversi', [a.get('nx') for a in d['r']], [a.get('next') for a in A]))
                    G.append([e['text'], [a['text'] for a in A][:len(d['r'])]]); conto['testi'] += 1+len(A)
                r['dg'] = G
            if r: R[i] = r
        o = {'z': R} if R else {}
        for a, b in (('comment', 'com'), ('endcomment', 'fine')):
            if S.get(b):
                if q.get(a): o[b] = q[a]; conto['testi'] += 1
                else: avvisi.append((k, 'manca '+a))
        if o: out[k] = o
    manca = [k for k in D['stanze'] if k not in out and (any(z.get(a) for z in D['stanze'][k]['z'] for a in ('l', 'd', 'st', 'dg')) or D['stanze'][k].get('com'))]
    return out, avvisi, conto, manca
def tabella(f): return [l.rstrip('\n').split('|') for l in open(os.path.join(H, 'lingue', f+'.txt'), encoding='utf8') if l.strip() and l[0] != '#']
def francese(t): return re.sub(r' (?=[:;?!»])|(?<=«) ', '\u00a0', t)      # in francese lo spazio prima di : ; ? ! non va a capo
def pulisci(o):
    if isinstance(o, str): return o.replace('\t', ' ').replace('\x8d', '').replace('`', "'").replace('¢', '¥')
    return [pulisci(x) for x in o] if isinstance(o, list) else {k: pulisci(v) for k, v in o.items()} if isinstance(o, dict) else o
def completa(t, D, C, n):
    """dove la versione internazionale non aveva la traduzione, o aveva lasciato l'italiano"""
    fatte = 0
    for k, S in D['stanze'].items():
        for i, z in enumerate(S['z']):
            for b in ('l', 'd', 'st'):
                v = z.get(b); w = t.get(k, {}).get('z', {}).get(i, {}).get(b); c = '/'.join(x.strip() for x in v) if isinstance(v, list) else v
                if c in C and (w is None or w == v): x = C[c][n]; t.setdefault(k, {}).setdefault('z', {}).setdefault(i, {})[b] = x.split('/') if isinstance(v, list) else x; fatte += 1
    return fatte
if __name__ == '__main__':
    sys.path.insert(0, H); import correggi                 # le sviste del 1992: lingue/correzioni.txt
    L = sys.argv[1]; D = base(); N = analizzatore(); O = os.path.join(H, '..', 'gioco', 'lingue'); os.makedirs(O, exist_ok=True); M, G, C = tabella('menu'), tabella('oggetti'), {r[0]: r[1:] for r in tabella('completa')}
    for n, (sigla, cod) in enumerate((('EN', 'en'), ('FR', 'fr'), ('GE', 'de'))):
        t, a, c, m = fai(L, sigla, D, N); t = pulisci(t); f = completa(t, D, C, n); correggi.applica(t, D, cod); u = dict(cod=cod, stanze=t, nomi={r[0]: r[n+1] for r in G}, menu={r[0]: francese(r[n+1]) if cod == 'fr' else r[n+1] for r in M})
        with open(f'{O}/{cod}.js', 'w', encoding='utf8', newline='\n') as q: q.write('(typeof window!=="undefined"?window:globalThis).LINGUA_TESTI='+json.dumps(u, ensure_ascii=False, separators=(',', ':'))+';\n')
        print('==', cod, c, 'completate', f, 'senza traduzione', m)
        for x in a: print('  ', *x)
