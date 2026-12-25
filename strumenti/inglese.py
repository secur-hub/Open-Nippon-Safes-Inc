"""Pronuncia inglese per strumenti/voci.py (voci.py en ...): parole -> fonemi, fonemi -> bocche, primo allineamento.
python strumenti/inglese.py dizionario <cmudict.dict>    rifa' strumenti/lingue/pronuncia.en.txt con le sole parole del copione (dizionario della Carnegie Mellon + NOSTRE)
Un fonema = una lettera, come in voci.py. I dittonghi sono due bocche: la seconda parte arriva dopo il 55%.
Il primo allineamento lo fa pocketsphinx (pip install pocketsphinx, licenza BSD), che conosce gia' l'inglese; serve una volta sola per battuta e per addestrare i nostri modelli."""
import os, re, sys, json
H = os.path.dirname(os.path.abspath(__file__)); DIZ = H+'/lingue/pronuncia.en.txt'
CMU = dict(AA='a', AE='q', AH='A', AH0='x', AO='o', AW='W', AY='Y', EH='e', ER='R', EY='E', IH='i', IY='I', OW='O', OY='X', UH='U', UW='u', B='b', CH='C', D='d', DH='D', F='f', G='g', HH='h', JH='G', K='k', L='l', M='m', N='n', NG='N', P='p', R='r', S='s', SH='S', T='t', TH='T', V='v', W='w', Y='y', Z='z', ZH='Z')
ARPA = {v: k for k, v in CMU.items()}; FONEMI = ''.join(CMU.values()); VOCALI = 'aqAxoWYeREiIOXUu'
# bocche: le otto forme gia' disegnate. th = lingua fra i denti (L); r prima di vocale e' arrotondata (U), dopo vocale non si vede; h prende la bocca della vocale che segue
FORMA = {**dict.fromkeys('mbp', 'M'), **dict.fromkeys('fv', 'F'), **dict.fromkeys('aqA', 'A'), **dict.fromkeys('xeRiIEy', 'E'), 'o': 'O', **dict.fromkeys('Uuwr', 'U'), **dict.fromkeys('lntdTD', 'L'), **dict.fromkeys('szSZCGkgN', 'S'), 'W': 'AU', 'Y': 'AE', 'X': 'OE', 'O': 'OU', 'h': 'E', '-': 'X'}
# ritocchi dei confini in ms (vedi ritocca in voci.py), misurati su voci vere segnate a mano (campione TIMIT di NLTK, usato solo come metro): qui coi nostri modelli, _PRIMO col riconoscitore pronto
_K = dict(ptk='ptk', bdg='bdg', S='szSZCG', f='fvTDh', n='mnN', r='lrwy')
def _ms(**d): return {f: v for k, v in d.items() for f in _K[k]}
INIZIO = _ms(ptk=8, bdg=5, S=14, f=5, n=8, r=9); FINALE = _ms(ptk=8, bdg=2, S=2, f=2, n=2, r=-4)
INIZIO_PRIMO = _ms(ptk=7, bdg=8, S=12, f=10, n=14, r=11); FINALE_PRIMO = _ms(ptk=18, bdg=6, S=7, f=7, n=3, r=1)
AVVIO = {**dict.fromkeys('aqAoWYeREOX', (.8, .3)), **dict.fromkeys('xiIUuwy', (.4, .5)), **dict.fromkeys('mnN', (-.1, .9)), **dict.fromkeys('lrvDdbgG', (-.2, .5)), **dict.fromkeys('sSzZC', (-.5, -2.)), **dict.fromkeys('fTh', (-1.2, -.8)), **dict.fromkeys('ptk', (-1.6, -.2))}

# parole del gioco che il dizionario non ha, o che qui si dicono in un altro modo (francese di Figaro, spagnolo, nomi). Piu' modi separati da /
NOSTRE = {k.strip(): [x.strip() for x in v.split('/')] for k, v in (r.split('=') for r in """aaagh=AA G/AA|aitch=EY1 CH|armoured=AA R M ER D|arsène=AA R S EH N|baudeses=B AW D EY Z EH S/B OW D IY Z IY Z|beetleman=B IY T AH0 L M AE N|bergerac=B EH R ZH ER AE K|boh=B OW|boudini=B UW D IY N IY|breadway=B R EH D W EY|
brr=B R ER/B ER|buoz=B W OW Z/B UW OW Z|buta=B UW T AH0|butotta=B UW T OW T AH0|capisce=K AH0 P IH SH/K AH0 P IY SH EY|certainement=S ER T EH N M AA N|cga=S IY JH IY EY|cheopippo=K IY OW P IH P OW|coulomb=K UW L AA M|cra=K R AA|d'œuvre=D ER V R AH0/D ER V|difficile=D IH F IH S IY L|dinero=D IH N EH R OW|
dynabyte=D AY N AH0 B AY T|ehm=EH M/AH M|eimin=EY M IH N/AY M IH N|elettra=EH L EH T R AH0|fagioli=F AH0 JH OW L IY|fanfa=F AE N F AE|nophren=N AH0 F R EH N|fanfanophren=F AE N F AE N AH0 F R EH N|fatale=F AH0 T AA L|favoured=F EY V ER D|flavoured=F L EY V ER D|futotta=F UW T OW T AH0/F UW T AA T AH0|futotta's=F UW T OW T AH0 Z/F UW T AA T AH0 Z|girandola=JH IH R AE N D OW L AH0/JH IH R AH0 N D OW L AH0|
grog's=G R AA G Z|hablo=AA B L OW|handreoptis=HH AE N D R IY AA P T IH S|hayawara=HH AY AH0 W AA R AH0|hayo=HH AY OW|heeelp=HH EH L P|heisenberg's=HH AY Z AH0 N B ER G Z|hollywould=HH AA L IY W UH D|inestimable=IH N EH S T IH M AH0 B AH0 L|innoceeeent=IH N AH0 S EH N T/IH N AH0 S IY N T|jinxed=JH IH NG K S T|
josko=Y AO S K OW/JH AA S K OW|kaiten=K AY T EH N|kinza=K IH N Z AH0|kos=K AA S/K AO S|layabout=L EY AH0 B AW T|loburano=L OW B ER AA N OW|looove=L AH1 V|là=L AA|magilla=M AH0 G IH L AH0|magnetoscopic=M AE G N IY T OW S K AA P IH K/M AE G N EH T AH0 S K AA P IH K|margherita=M AA R G ER IY T AH0|mashita=M AH0 SH IY T AH0|
matsugami=M AA T S UW G AA M IY|minsk's=M IH N S K S|mitsushino=M IH T S UW SH IY N OW|mitsushita=M IH T S UW SH IY T AH0/M IH T S UW SH T AH0|n'est=N EH/N EH S|ninok=N IH N AA K/N IY N OW K|nooo=N OW|nutcase=N AH1 T K EY S|obelisks=AA B AH0 L IH S K S|ohhh=OW|ohohohhh=OW HH OW HH OW|ohohoho=OW HH OW HH OW HH OW|
ohoohoo=OW HH UW HH UW|oohohhho=UW HH OW HH OW|organises=AO R G AH0 N AY Z IH Z|oric=AO R IH K|osiris=OW S AY R IH S|osiris's=OW S AY R IH S IH Z|ouoummmoummmooooo=OW AH1 M UW M UW/OW UW M OW M OW|parachutist=P EH R AH0 SH UW T IH S T|perm=P ER M|philanthropophagist=F IH L AE N TH R AH0 P AA F AH0 JH IH S T|
picciotto=P IH CH OW T OW|pornoshow=P AO R N OW SH OW|prudes=P R UW D Z|psst=P S T|puci=P UW CH IY|raphaella=R AE F AY EH L AH0|saku=S AA K UW|sarcophagi=S AA R K AA F AH0 G AY/S AA R K AA F AH0 JH AY|saviour=S EY V Y ER|savour=S EY V ER|secondo=S EH K AA N D OW/S EH K OW N D OW|sento=S EH N T OW|
shinjuku=SH IH N JH UW K UW|shinpui=SH IH N P UW IY|stimul=S T IH M AH0 L/S T IH M Y UW L|sua=S UW AH0|subu=S UW B UW|suis=S W IY|sukinai=S UW K IH N AY|superdrill=S UW P ER D R IH L|tetris=T EH T R IH S|theban=TH IY B AH0 N|tiengo=T Y EH NG G OW|tozaiku=T OW Z AY K UW|tutankhamen=T UW T AH0 NG K AA M AH0 N|
tutankraxis=T UW T AH0 NG K R AE K S IH S|très=T R EY|tyoko=T Y OW K OW/T IY OW K OW|tyoko's=T Y OW K OW Z/T IY OW K OW Z|vais=V EY|veeery=V EH R IY|voilà=V W AA L AA|votive=V OW T IH V|xeroks=Z IH R AA K S|yong's=Y AO NG Z|yong=Y AO NG|zushi=Z UW SH IY|
je=ZH AH0|sais=S EY|mais=M EY|oui=W IY|pour=P UH R/P AO R|pas=P AA|ce=S AH0|nez=N EY|le=L AH0|et=EY|est=EH/EH S T|va=V AA|la=L AA|de=D IY/D AH0/D EY|chef=SH EH F/SH EY|faire=F EH R|hombre=AA M B R EY|hasta=AA S T AH0/HH AA S T AH0|vista=V IY S T AH0|senora=S EH N Y AO R AH0|lingua=L IH NG G W AH0|ki=K IY|
doug=D AH1 G|dino=D IY N OW|donna=D AA N AH0|chan=CH AE N/CH AA N|kos's=K AA S IH Z|pico=P IY K OW|della=D EH L AH0|vinci=V IH N CH IY|susy=S UW Z IY|sniff=S N IH F|shh=SH|uh=AH1|hmm=HH M/M|bah=B AA|ow=AW|hee=HH IY|ha=HH AA|ooh=UW|oooh=UW|ahh=AA|yuck=Y AH1 K|wow=W AW|whew=HH W UW/F Y UW|psst=P S T""".replace('\n', '').split('|'))}
def _togli(f):
    """la r dopo vocale: gli inglesi non la dicono, gli americani si'. Si offrono tutte e due e sceglie il suono"""
    return re.sub(f'(?<=[aoeiEIYWUuOX])r(?![{VOCALI}])', '', f)
def in_lettere(arpa):
    return ''.join(CMU['AH0' if s == 'AH0' else re.sub(r'\d', '', s)] for s in arpa.split())
_D = None
def modi(parola):
    """una parola -> [modi di dirla, una lettera per fonema]"""
    global _D
    if _D is None: _D = {k: v.split('/') for k, v in (r.rstrip('\n').split('=') for r in open(DIZ, encoding='utf8') if r.strip() and r[0] != '#')}
    k = parola.lower().replace('’', "'")
    if k not in _D: raise SystemExit(f'"{parola}" manca in strumenti/lingue/pronuncia.en.txt: aggiungerla a NOSTRE in strumenti/inglese.py')
    v = [in_lettere(a) for a in _D[k]]; return list(dict.fromkeys(v+[_togli(f) for f in v]))[:6]
def parole(testo): return re.findall(r"[^\W_]+(?:['’][^\W_]+)*", re.sub(r'\[[^\]]*\]', ' ', testo))
def dizionario(cmu):
    D = {}
    for r in open(cmu, encoding='utf8'):
        w, *f = r.split('#')[0].split(); D.setdefault(re.sub(r'\(\d+\)$', '', w), []).append(' '.join('AH0' if s == 'AH0' else re.sub(r'\d', '', s) for s in f))
    W = set()
    for r in open(H+'/lingue/copione.en.tsv', encoding='utf8').read().split('\n')[1:]:
        if r: W |= {w.lower().replace('’', "'") for w in parole(r.split('\t')[4])}
    for r in open(H+'/lingue/regia.en.txt', encoding='utf8').read().split('\n'):      # la recitazione puo' spezzare le parole
        if r and r[0] != '#': W |= {w.lower().replace('’', "'") for w in parole(r.split('|', 1)[1])}
    manca = sorted(w for w in W if w not in NOSTRE and w not in D)
    if manca: raise SystemExit('senza pronuncia: '+' '.join(manca))
    with open(DIZ, 'w', encoding='utf8', newline='\n') as h:
        lic = open(os.path.join(os.path.dirname(os.path.abspath(cmu)), 'LICENSE'), encoding='utf8').read().strip().split('\n')
        h.write("# Pronuncia delle parole del copione inglese. Generato da strumenti/inglese.py: non modificare a mano, le aggiunte vanno in NOSTRE\n# Dal dizionario CMUdict, con questa licenza:\n"+''.join(('# '+r).rstrip()+'\n' for r in lic))
        for w in sorted(W): h.write(w+'='+'/'.join(dict.fromkeys(NOSTRE.get(w) or D[w]))+'\n')
    return len(W)

def forme(seg):
    """[(fonema, inizio, fine, ...)] -> per ognuno [[bocca, inizio, fine], ...]: dittonghi in due tempi, h con la bocca della vocale dopo, r dopo vocale come la vocale"""
    out = []; prima = 'X'
    for i, (f, a, b, *_) in enumerate(seg):
        dopo = seg[i+1][0] if i+1 < len(seg) else '-'; b0 = FORMA.get(f, 'X')
        if f == 'h' and dopo in VOCALI: b0 = FORMA[dopo][0]
        if f == 'r' and dopo not in VOCALI: b0 = prima if prima in 'AEOU' else 'E'
        if len(b0) == 2: m = a+(b-a)*.55; out.append([[b0[0], a, m], [b0[1], m, b]])
        else: out.append([[b0, a, b]])
        prima = b0[-1]
    return out

# ---------- primo allineamento ----------
_dec = {}
def _riconosci(x16, W, tutti=None):
    """x16 = suono a 16 kHz, interi a 16 bit. Ritorna [(fonema, inizio, fine)] in secondi, '-' = silenzio; None se non riesce"""
    import tempfile, pocketsphinx as ps
    if not W or len(x16) < 3200: return None
    f = tempfile.NamedTemporaryFile('w', suffix='.dict', delete=False, encoding='utf8')
    with f:
        for i, w in enumerate(dict.fromkeys(W)):
            for j, m in enumerate((tutti or modi)(w)): f.write(f'w{i}'+(f'({j+1})' if j else '')+' '+' '.join(re.sub(r'\d', '', ARPA[c]) for c in m)+'\n')
    n = {w: f'w{i}' for i, w in enumerate(dict.fromkeys(W))}
    def prova(**largo):
        d = ps.Decoder(lm=None, dict=f.name, loglevel='FATAL', **largo); d.set_align_text(' '.join(n[w] for w in W)); b = x16.astype('<i2').tobytes()
        d.start_utt(); d.process_raw(b, full_utt=True); d.end_utt()
        if d.hyp() is None: return None
        # il modo di dire scelto distingue la vocale debole (x) da quella piena (A), che il modello di partenza non separa
        if sum(s.word[0] == 'w' for s in d.seg()) != len(W): return None      # si e' perso per strada: ritornerebbe silenzi al posto delle parole
        d.set_alignment(); d.start_utt(); d.process_raw(b, full_utt=True); d.end_utt(); out = []; inv = {v: k for k, v in n.items()}; p = .01
        for w in d.get_alignment():
            m = re.match(r'(w\d+)(?:\((\d+)\))?$', w.name); L = (tutti or modi)(inv[m[1]])[int(m[2] or 1)-1] if m else None
            for i, q in enumerate(w): out.append((L[i] if L else '-', q.start*p, (q.start+q.duration)*p))
        return out
    try:
        for largo in (dict(beam=1e-80, wbeam=1e-60, pbeam=1e-80), dict(beam=0, wbeam=0, pbeam=0, maxhmmpf=-1), dict(beam=0, wbeam=0, pbeam=0, maxhmmpf=-1, lw=1., silprob=.1, fillprob=.05)):      # la ricerca stretta e' piu' veloce, quella larga riesce quasi sempre
            try: r = prova(**largo)
            except RuntimeError: r = None
            if r: return r
        return None
    finally: os.unlink(f.name)
def tempi_parole(testo, lettere):
    """lettere = [[carattere, inizio, fine], ...] come li da' ElevenLabs (with-timestamps), testo compreso di indicazioni fra quadre -> [[parola, inizio, fine]]"""
    s = ''.join(z[0] for z in lettere)
    if len(s) != len(lettere): return None
    s = re.sub(r'\[[^\]]*\]', lambda m: ' '*len(m[0]), s); out = [[m[0].lower().replace('’', "'"), lettere[m.start()][1], lettere[m.end()-1][2]] for m in re.finditer(r"[^\W_]+(?:['’][^\W_]+)*", s)]
    return out if [z[0] for z in out] == [w.lower().replace('’', "'") for w in parole(testo)] else None
def primo(x16, testo, tempi=None, da=0, tutti=None):
    """x16 = suono a 16 kHz, interi a 16 bit. Ritorna [(fonema, inizio, fine)] in secondi, '-' = silenzio; None se non riesce.
       Con i tempi delle parole [(inizio, fine)] (da = secondi tagliati in testa) si riconosce una frasetta alla volta; dove il riconoscitore si perde, i suoni si dividono il tempo della parola"""
    W = [w.lower().replace('’', "'") for w in parole(testo)]; T = [(w, a, b) for w, (a, b) in zip(W, tempi)] if tempi and len(tempi) == len(W) else None
    if not T: return _riconosci(x16, W, tutti)
    n = len(x16)/16000; T = [[w, min(max(a-da, 0), n), min(max(b-da, 0), n)] for w, a, b in T]; out = []
    def pezzo(G, da, a):
        r = _riconosci(x16[int(da*16000):int(a*16000)], [g[0] for g in G], tutti)
        if r:
            r = [(f, x+da, min(y+da, a)) for f, x, y in r]; suoni = [z for z in r if z[0] != '-']
            if abs(suoni[0][1]-G[0][1]) < .25 and abs(suoni[-1][2]-G[-1][2]) < .35: return r      # d'accordo con la guida
        if len(G) > 1:                                        # si riprova a meta', tagliando nello stacco piu' largo
            k = max(range(1, len(G)), key=lambda i: (G[i][1]-G[i-1][2], -abs(i-len(G)/2))); m = (G[k-1][2]+G[k][1])/2; return pezzo(G[:k], da, m)+pezzo(G[k:], m, a)
        w, x, y = G[0]; m = (tutti or modi)(w)[0]; L = [1.6 if c in VOCALI else 1 for c in m]; y = max(y, min(a, x+.03*len(m))); r = [('-', da, x)]; u = x
        for c, l in zip(m, L): r.append((c, u, u+(y-x)*l/sum(L))); u = r[-1][2]
        return r+[('-', u, a)]
    G = [[T[0]]]
    for p, q in zip(T, T[1:]):
        if q[1]-p[2] > .12: G.append([])
        G[-1].append(q)
    da_ = 0
    for i, g in enumerate(G):
        a = (g[-1][2]+G[i+1][0][1])/2 if i+1 < len(G) else n; out += pezzo(g, da_, a); da_ = a
    r = []
    for f, x, y in out:
        if y-x < 1e-6: continue
        if r and f == r[-1][0] == '-': r[-1] = ('-', r[-1][1], y)
        else: r.append((f, x, y))
    return r
if __name__ == '__main__' and sys.argv[1:2] == ['dizionario']: print(dizionario(sys.argv[2]), 'parole')
