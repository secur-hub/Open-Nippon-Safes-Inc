"""Voci del gioco: dalle battute registrate ricava l'audio leggero e la sequenza a tempo delle posizioni della bocca. Tutto sul computer: numpy e ffmpeg.
python -I strumenti/voci.py [passi] [chi ...] [secondi=N]      passi: ascolta audio modelli bocche indici    (nessun passo = tutti, nell'ordine; chi = doug dino donna ...)
  ascolta   voci/registrazioni/*.mp3 -> taglio dei silenzi, volume misurato, impronta del suono ogni 5 ms (in prova-hd/labiale/tempi)
  audio     -> gioco/voci/it/<codice>.ogg (Opus mono; -18 LUFS, sussurri un po' piu' piano e urla un po' piu' forti); se c'e' voci/effetti/<codice>.flac usa quello
  modelli   addestra i suoni dell'italiano: prima su doug, dino e donna insieme, poi adattati a ogni voce. Solo se mancano; "rifai" (senza secondi=N) li rifa'
  bocche    testo -> fonemi -> allineamento col suono -> posizioni della bocca; scrive anche dubbi.txt
  indici    -> gioco/voci/it.js e gioco/voci/posti.js
Si puo' interrompere e rilanciare quando si vuole: rifa' solo le battute nuove o cambiate (suono o testo). Con secondi=N si ferma da solo e dice "continua".
Le registrazioni finite da meno di 15 secondi aspettano il giro dopo. Precisione misurata sul suono (scoppi, sibilanti, chiusure): scarto mediano 6 ms, 86% entro 20 ms.
python strumenti/voci.py en [passi] ...   lo stesso per l'inglese: registrazioni in voci/en/registrazioni, uscita in gioco/voci/en e en.js; pronuncia in inglese.py (serve pip install pocketsphinx, quindi senza -I se sta nell'utente)
Bocca: coppie lettera+durata (0-9A-Za-z = 0-61 unita' da 20 ms). X riposo, M labbra chiuse, A, E = e i, O, U, F = f v, L = l n t d r, S = s z c g k."""
import os, sys, time
for _v in ('OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'OMP_NUM_THREADS'): os.environ[_v] = '2'
import re, json, hashlib, subprocess, unicodedata
import numpy as np
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); VOCI = BASE+'/voci'; USCITA = BASE+'/gioco/voci'; LAV = BASE+'/prova-hd/labiale/tempi'
SR = 48000; PRIMI = ['doug', 'dino', 'donna']; PASSO = .005; FINE = None; COD = 'it'; ALTRA = None      # ALTRA = il modulo di un'altra lingua

# ---------- file ----------
def leggi_json(f, senno=None):
    return json.load(open(f, encoding='utf8')) if os.path.exists(f) else ({} if senno is None else senno)
def scrivi(f, dati):
    """prima un file provvisorio, poi il cambio di nome: chi legge trova sempre un file intero"""
    os.makedirs(os.path.dirname(f), exist_ok=True); p = f+'.tmp'
    with open(p, 'w', encoding='utf8', newline='\n') as h: h.write(dati)
    sposta(p, f)
def sposta(p, f):
    for i in range(20):
        try: os.replace(p, f); return
        except PermissionError: time.sleep(.1)             # qualcuno lo sta leggendo proprio adesso
    os.replace(p, f)
def scrivi_json(f, d): scrivi(f, json.dumps(d, ensure_ascii=False, indent=0))
def impronta(b): return hashlib.md5(b).hexdigest()[:12]
def tempo_finito(): return FINE and time.time() > FINE

# ---------- suono ----------
def ffmpeg(*a): subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-y', '-threads', '1', *a], check=True)
def effetto(c): return f'{VOCI}/effetti/{c}.flac'
def segno(c, stato):
    """da che cosa nasce il file del gioco: la registrazione e, se c'e', la sua versione con l'effetto (citofono, porta, nastro...). Se una delle due cambia, il file si rifa'"""
    return stato[c]['mp3']+('+'+impronta(open(effetto(c), 'rb').read()) if os.path.exists(effetto(c)) else '')
def decodifica(codici, con_effetto=False):
    """piu' battute con un ffmpeg solo: avviarlo costa piu' che decodificare. con_effetto = al posto della registrazione pulita la sua versione con l'effetto, dove c'e' (stessa durata, stessi tempi)"""
    os.makedirs(LAV+'/tmp', exist_ok=True); D = [f'{LAV}/tmp/{i}.s16' for i in range(len(codici))]
    ffmpeg(*sum((['-i', effetto(c) if con_effetto and os.path.exists(effetto(c)) else f'{VOCI}/registrazioni/{c}.mp3'] for c in codici), []), *sum((['-map', f'{i}:a', '-f', 's16le', '-ac', '1', '-ar', str(SR), d] for i, d in enumerate(D)), []))
    for c, d in zip(codici, D):
        x = np.fromfile(d, '<i2').astype('f4')/32768; yield c, x
def filtra(x, risposta):
    n = ((len(x)+SR//5)//8192+1)*8192; return np.fft.irfft(np.fft.rfft(x, n)*risposta(np.fft.rfftfreq(n, 1/SR).astype('f4')).astype('f4'), n)[:len(x)].astype('f4')
def passa_alto(f, taglio=80): return 1/np.sqrt(1+(taglio/np.maximum(f, 1))**8)
def orecchio(f):
    """peso K delle norme sul volume (ITU BS.1770), come modulo in frequenza a 48 kHz"""
    z = np.exp((-2j*np.pi/SR)*f.astype('f8')); a = (1.53512485958697-2.69169618940638*z+1.19839281085285*z*z)/(1-1.69065929318241*z+.73248077421585*z*z)
    return np.abs(a*(1-2*z+z*z)/(1-1.99004745483398*z+.99007225036621*z*z))
def livelli(x, passo=.01):
    k = int(SR*passo); return 10*np.log10((x[:len(x)//k*k].reshape(-1, k).astype('f8')**2).mean(1)+1e-12)
def volume(x):
    """LUFS con le due soglie della norma; sotto i 3 secondi blocchi piu' corti, cioe' il livello medio di quando si parla"""
    y = filtra(x, orecchio); k = int(.1*SR); q = 4 if len(x) > 3*SR else 2; e = (np.pad(y, (0, max(0, q*k-len(y))))[:max(len(y), q*k)//k*k].reshape(-1, k).astype('f8')**2).mean(1); b = np.convolve(e, np.ones(q)/q, 'valid')
    b = b[b > 10**((-70+.691)/10)]; b = b[b > b.mean()*.1] if len(b) else b; return float(-.691+10*np.log10(b.mean())) if len(b) else -70.
def estremi(x):
    """primo e ultimo istante in cui c'e' voce: 60 ms prima, 150 ms dopo"""
    l = livelli(x); m = np.percentile(l, 98); s = max(m-42, min(np.percentile(l, 3)+9, m-25)); v = np.convolve(l > s, np.ones(3), 'same') >= 2; i = np.flatnonzero(v)
    return max(0, i[0]*.01-.06), min(len(x)/SR, i[-1]*.01+.01+.15)
def mel(x):
    """13 coefficienti cepstrali ogni 5 ms, finestra di 20 ms centrata sull'istante"""
    n = int(.02*SR); h = int(PASSO*SR); N = 1024; T = len(x)//h; y = np.append(x[:1], x[1:]-.97*x[:-1]); y = np.pad(y, (n//2, n)); w = np.hamming(n).astype('f4'); f = np.fft.rfftfreq(N, 1/SR)
    b = 700*(10**(np.linspace(np.log10(1+100/700), np.log10(1+9000/700), 30))-1); B = np.maximum(0, np.minimum((f[:, None]-b[:-2])/(b[1:-1]-b[:-2]), (b[2:]-f[:, None])/(b[2:]-b[1:-1]))).astype('f4')
    D = np.cos(np.pi*np.arange(13)[:, None]*(np.arange(28)+.5)/28)*np.sqrt(2/28); C = []
    for i in range(0, T, 400):
        c = np.arange(i, min(T, i+400))*h+h//2; S = np.abs(np.fft.rfft(y[c[:, None]+np.arange(n)]*w, N))**2; C.append(np.log(S@B+1e-9)@D.T)
    return np.concatenate(C).astype('f4')
def limita(x, tetto):
    """abbassa solo i colpi oltre il tetto, con 4 ms di anticipo e senza scalini"""
    k = SR//1000; n = len(x)//k+1; p = np.abs(np.pad(x, (0, n*k-len(x)))).reshape(n, k).max(1); g = np.minimum(1, tetto/np.maximum(p, 1e-9)); g = np.pad(g, 8, constant_values=1)
    g = np.lib.stride_tricks.sliding_window_view(g, 9).min(1); w = np.hanning(11)[1:-1]; g = np.convolve(g, w/w.sum(), 'valid'); g = g[:n]
    return x*np.interp(np.arange(len(x)), np.arange(n)*k+k/2, g).astype('f4')
def ascolta(codici, stato):
    da_fare = {}
    for c in codici:
        m = impronta(open(f'{VOCI}/registrazioni/{c}.mp3', 'rb').read())
        if stato.get(c, {}).get('mp3') != m or not os.path.exists(f'{LAV}/mel/{c}.npy'): da_fare[c] = m
    os.makedirs(LAV+'/mel', exist_ok=True); L = list(da_fare); fatti = 0
    for i in range(0, len(L), 16):
        if tempo_finito(): break
        for c, x in decodifica(L[i:i+16]):
            x = filtra(x, passa_alto); da, a = estremi(x); y = x[int(da*SR):int(a*SR)]; np.save(f'{LAV}/mel/{c}.npy', mel(y).astype('f2')); fatti += 1
            stato[c] = dict(mp3=da_fare[c], da=round(da, 4), a=round(a, 4), lufs=round(volume(y), 2), picco=round(float(20*np.log10(np.abs(y).max()+1e-9)), 1))
    return fatti, len(L)-fatti

# ---------- dal testo ai fonemi ----------
# parole che non seguono le regole dell'italiano: come si dicono, scritte all'italiana (piu' modi = si sceglie quello che si sente; "ç" = c dolce)
DETTI = {k: v.split('/') for k, v in (r.split('=') for r in """dug=dag/dug|doug=dag/dug|nuts=nats/nuts|max=macs/mecs|baby=bebi|bang=beng/bang|baudeses=baudeses/bodeses|bergerac=bergerac/bersgerac|bomb=bomb/bom|breadway=bredwei|
buoz=buoz/buots|byte=bait|cab=cheb/cab|cd=cidi|cp=cipi|dc=dici|certement=sertman/certement|chan=cian|chef=scef|computer=compiuter|corporation=corporescion|cray=crei|cyrano=sirano|cirano=sirano|dark=darc|design=disain|disc=disc|disk=disc|dyna=daina/dina|
dynabyte=dainabait/dinabait|einstein=ainstain|emulator=emulator/emiuleitor|entraineuse=antrenos/entreneus|faire=fer|fast=fast|game=gheim|gigabyte=gigabait|megabyte=megabait|megahertz=megaerz|good=gud|hajime=agime/aime|hayawara=aiawara|hayo=aio|heisenberg=aisenberg|
hobby=obbi|hollywould=olliwud|chirurche=chirurche/scirursce|intelligent=intelligent|je=ge/ie/sge|josko=iosco/giosco|lady=ledi|lapin=lapen/lapin|laser=laser/leiser|little=littol|look=luc|lucky=lachi/lucchi|mademoiselle=madmuasel|mais=me/mais|manager=maneger|mike=maic|
mitshushita=mitsuscita/mizuscita|mitsushita=mitsuscita/mizuscita|mitsushino=mitsuscino/mizuscino|murphy=marfi/murfi|musical=miusical/musical|network=netuorc|nez=ne/nez|n'est=nes|ce=ce/se|oeuvre=evr|d'oeuvre=devr/dovr|oops=ups/ops|ouch=auç/ouç|ohw=ou/o|oui=ui|pas=pa|
pornoshow=pornosciou/pornoscio|pour=pur|puzzles=pasols/puzzol|quartier=quartier/cartie|raphaella=raffaella|robin=robin|safes=seifs|sais=se|seum=seum/zeum|sexy=secsi|smart=smart|star=star|show=sciou/scio|shoot=sciut|shoot'em=sciutem|em=em|stimul=stimul|sucker=sacher|suis=sui|supercga=superciggia|
sushi=susci|zushi=zusci|technologies=tecnologis/tecnologies|très=tre|tyoko=tioco|unlimited=anlimited|up=ap|voilà=vualà|whew=fiu/uiu|wow=uau|xeroks=cserocs/zerocs|young=iang/iong|yong=iong|q=cu|x=ics|y=ipsilon|m=emme|b=bi|c=ci|p=pi|z=zeta|h=acca|shh=sh|v=vu|c'hai=ciai|pss=ps|brr=br|
chirurgia=chirurgìa|energia=energìa|bugia=bugìa|magia=magìa|señora=segnora|home=om|and=end|one=uan|the=de|hotdogs=otdogs|diav=diav|ok=ochei/oc|prison=prison/prisn|killer=chiller|san=san|ram=ram""".replace('\n', '').split('|'))}
REGOLE = [(re.compile(a), b) for a, b in (('gli(?=[aeou])', 'L'), ('gli', 'Li'), ('gn', 'N'), ('sci(?=[aou])', 'S'), ('sc(?=[eiì])', 'S'), ('sh', 'S'), ('ç', 'C'), ('ci(?=[aou])', 'C'), ('c(?=[eiì])', 'C'), ('gi(?=[aou])', 'G'), ('g(?=[eiì])', 'G'),
    ('ch|ck|c|k', 'k'), ('qu(?=[aeiì])', 'kw'), ('q', 'k'), ('gh', 'g'), ('gu(?=[aeiì])', 'gw'), ('ph', 'f'), ('th', 't'), ('h', ''), ('x', 'ks'), ('u(?=o)', 'w'), ('w', 'w'), ('[iyj](?=[aeou])', 'j'), ('[ìyj]', 'i'), ('.', None))]
def suoni(parola):
    """una parola -> fonemi, una lettera l'uno: C G = c g dolci, S = sc, N = gn, L = gl, j w = i u brevi; i suoni doppi sono scritti due volte"""
    p = ''.join(c for c in unicodedata.normalize('NFD', parola.lower().replace('ì', '\1')) if c == '\u0327' or not unicodedata.combining(c)).replace('\1', 'ì'); p = unicodedata.normalize('NFC', p).replace("'", '')
    p = re.sub(r'(.)\1\1+', r'\1', p); p = re.sub(r'([aeou])\1', r'\1', p); out = ''; i = 0
    while i < len(p):
        if i+1 < len(p) and p[i] == p[i+1] and p[i] in 'bcdfgklmnprstvz': doppia = True; i += 1
        else: doppia = p[i:i+2] == 'cq'; i += doppia
        for r, f in REGOLE:
            m = r.match(p, i)
            if m: break
        f = m[0] if f is None else f; f = ''.join(c for c in f if c in FONEMI); out += (f[0] if doppia and f else '')+f; i = m.end()
    return out
FONEMI = 'aeioujwmbpfvlLnNtdrsSzCGkg'; VOCALI = 'aeioujw'
FORMA = {**dict.fromkeys('mbp', 'M'), 'a': 'A', **dict.fromkeys('eij', 'E'), 'o': 'O', **dict.fromkeys('uw', 'U'), **dict.fromkeys('fv', 'F'), **dict.fromkeys('lnLNtdr', 'L'), **dict.fromkeys('szSCGkg', 'S'), '-': 'X'}
def pezzi(recita):
    """testo recitato -> [(stacco, parola, [modi di dirla]) ...] e lo stacco finale. Stacco: 0 niente, 1 punteggiatura, 2 indicazione fra quadre, inizio o fine"""
    out = []; s = 2
    for t in re.findall(r"\[[^\]]*\]|[^\W_]+(?:['’][^\W_]+)*|[^\w\s]", recita):
        if t[0] == '[': s = 2
        elif t[0].isalnum():
            k = t.lower().replace('’', "'"); q = ALTRA.modi(k) if ALTRA else [f for f in dict.fromkeys(suoni(d) for d in DETTI.get(k, [k])) if f]
            if q: out.append((s, t, q)); s = 0
        elif t not in "'’-": s = max(s, 1)
    return out, 2

# ---------- modelli dei suoni: tre stati per fonema, miscele di gaussiane ----------
STATI = len(FONEMI)*3+2; ZITTO = STATI-2; ALTRO = STATI-1      # ALTRO = risate, sospiri, urla: suono senza testo
class Rete:
    """la battuta come catena di stati: parole in fila, fra una e l'altra silenzi e suoni senza testo facoltativi"""
    def __init__(R, recita, costo=(None, 60, 25)):
        R.em = []; R.seg = []; R.prima = []; R.fonemi = []; R.parole = []; P, coda = pezzi(recita); U = [(-1, 0)]
        for s, t, modi in P:
            U = R.stacco(U, s, costo); fine = []; w = len(R.parole); R.parole.append(t)
            for f in modi:
                V = U; j = 0
                while j < len(f):
                    doppio = j+1 < len(f) and f[j] == f[j+1]; k = FONEMI.index(f[j])*3; g = R.segmento(f[j], w); V = R.catena(V, [k]*(4 if doppio else 1)+[k+1, k+2], g); j += 1+doppio
                fine += V
            U = fine
        R.fine = [u for u, _ in R.stacco(U, coda, costo)]; n = len(R.em); K = max(map(len, R.prima))+1; R.em = np.array(R.em); R.seg = np.array(R.seg)
        R.P = np.full((n, K), n+1); R.C = np.zeros((n, K), 'f4'); R.P[:, 0] = np.arange(n)
        for i, p in enumerate(R.prima):
            for j, (q, c) in enumerate(p): R.P[i, j+1] = n if q < 0 else q; R.C[i, j+1] = -c
    def segmento(R, f, w): R.fonemi.append((f, w)); return len(R.fonemi)-1
    def catena(R, U, stati, g):
        for e in stati: R.em.append(e); R.seg.append(g); R.prima.append(list(U)); U = [(len(R.em)-1, 0)]
        return U
    def stacco(R, U, s, costo):
        z0 = len(R.em); Z = R.catena(U, [ZITTO]*3, R.segmento('-', -1))
        if not s: return U+Z
        a0 = len(R.em); A = R.catena([(u, costo[s]) for u, _ in U+Z], [ALTRO]*8, R.segmento('*', -1)); R.prima[z0] += A; return U+Z+A
    def percorso(R, L):
        """Viterbi: L = verosimiglianze (istanti, STATI); ritorna lo stato di ogni istante e il punteggio"""
        n = len(R.em); L = L[:, R.em]; T = len(L); B = np.empty((T, n), 'u1'); v = np.full(n+2, -1e9, 'f4'); v[n] = 0; r = np.arange(n)
        for t in range(T):
            q = v[R.P]+R.C; b = q.argmax(1); B[t] = b; v[:n] = q[r, b]+L[t]; v[n] = -1e9
        s = max(R.fine, key=lambda i: v[i]); p = float(v[s]); S = np.empty(T, int)
        for t in range(T-1, -1, -1): S[t] = s; s = R.P[s, B[t, s]]
        return S, p
class Modello:
    def __init__(M, m, v, w): M.m, M.v, M.w = m, v, w; S, K, D = m.shape; M.a = (-.5/v).reshape(-1, D).T.astype('f4'); M.b = (m/v).reshape(-1, D).T.astype('f4'); M.c = (np.log(w+1e-9)-.5*(np.log(2*np.pi*v)+m*m/v).sum(2)).ravel().astype('f4')
    def miscele(M, X): return (X*X@M.a+X@M.b+M.c).reshape(len(X), *M.w.shape)
    def stima(M, X): q = M.miscele(X); g = q.max(2); return g+np.log(np.exp(q-g[:, :, None]).sum(2))
def tratti(c, media=None):
    """impronta della battuta con velocita' e accelerazione; il volume e' riferito al punto piu' forte della battuta, il timbro alla media della voce"""
    x = np.load(f'{LAV}/mel/{c}.npy').astype('f4'); x[:, 0] -= np.percentile(x[:, 0], 95)
    if media is None: return x
    x = (x-media[0])/media[1]; n = len(x); i = np.arange(n); q = lambda k: x[np.clip(i+k, 0, n-1)]; return np.concatenate([x, q(4)-q(-4), q(6)+q(-6)-2*x], 1)
def media_voce(L):
    X = np.concatenate([x[x[:, 0] > -50] for x in map(tratti, L)]); return X.mean(0), X.std(0)+1e-3
def carica(f):
    with np.load(f) as d: d = dict(d)
    return Modello(d['m'], d['v'], d['w']), d
def modello_iniziale():
    """partenza senza nulla di addestrato: si sa solo che le vocali sono forti e gravi, le s acute, le occlusive e i silenzi deboli"""
    m = np.zeros((STATI, 1, 39)); v = np.ones((STATI, 1, 39)); p = {**dict.fromkeys('aeo', (.8, .3)), **dict.fromkeys('iujw', (.4, .5)), **dict.fromkeys('mnN', (-.1, .9)), **dict.fromkeys('lLrvdbgG', (-.2, .5)), **dict.fromkeys('sSzC', (-.5, -2.)), 'f': (-1.2, -.8), **dict.fromkeys('ptk', (-1.6, -.2))}
    for f, (a, b) in (ALTRA.AVVIO if ALTRA else p).items(): i = FONEMI.index(f)*3; m[i:i+3, 0, 0] = a; m[i:i+3, 0, 1] = b
    m[ZITTO, 0, 0] = -3.5; v[ALTRO] = 3; return Modello(m, v, np.ones((STATI, 1)))
def guida(c, stato):
    m, _, x = TEMPI.get(c, '').partition('|')
    return [tuple(int(y)/100 for y in z.split('-')) for z in x.split()] if m == stato[c]['mp3'] else None
def grezzo(c, stato):
    """la battuta allineata dal riconoscitore gia' pronto dell'altra lingua, coi tempi contati dal taglio; si fa una volta sola"""
    f = f'{LAV}/primo/{c}.json'; q = leggi_json(f)
    if q.get('mp3') != stato[c]['mp3'] or q.get('testo') != REGIA[c]['recita'] or q.get('v') != 2:
        ffmpeg('-i', f'{VOCI}/registrazioni/{c}.mp3', '-f', 's16le', '-ac', '1', '-ar', '16000', f'{LAV}/tmp/{c}.s16'); x = np.fromfile(f'{LAV}/tmp/{c}.s16', '<i2')[int(stato[c]['da']*16000):int(stato[c]['a']*16000)]
        q = dict(v=2, mp3=stato[c]['mp3'], testo=REGIA[c]['recita'], seg=ALTRA.primo(x, REGIA[c]['recita'], guida(c, stato), stato[c]['da'])); scrivi_json(f, q)
    return q['seg']
def grezzi(codici, stato):
    """tutti insieme, un processo per core: e' il passo piu' lento"""
    from multiprocessing import get_context
    if len(codici) > 8 and hasattr(os, 'fork'):
        with get_context('fork').Pool(min(4, os.cpu_count() or 1)) as P: P.starmap(grezzo, [(c, stato) for c in codici], 4)
def modello_pronto(codici, medie, chi, stato):
    """partenza dal riconoscitore gia' pronto: media e varianza di ogni terzo di fonema"""
    M = modello_iniziale(); V = [[] for i in range(STATI)]
    for c in codici:
        X = tratti(c, medie[chi[c]])
        for f, a, b in grezzo(c, stato) or []:
            i, j = int(a/PASSO), min(len(X), int(b/PASSO))
            if f == '-': V[ZITTO].append(X[i:j]); continue
            for k, y in enumerate(np.array_split(X[i:j], 3)): V[FONEMI.index(f)*3+k].append(y)
    for s, L in enumerate(V):
        x = np.concatenate(L) if L else np.zeros((0, 39))
        if len(x) > 20: M.m[s, 0] = x.mean(0); M.v[s, 0] = np.maximum(x.var(0), .05)
    return Modello(M.m, M.v, M.w)
def conta(M, reti, medie, chi, passo=2):
    """un giro: allinea ogni battuta e raccoglie le somme per ricalcolare le miscele"""
    S, K, D = M.m.shape; n = np.zeros((S, K)); a = np.zeros((S*K, D)); b = np.zeros((S*K, D)); tot = quanti = 0
    for c, R in reti.items():
        X = tratti(c, medie[chi[c]])[::passo].astype('f4'); q = M.miscele(X); g = q.max(2); L = g+np.log(np.exp(q-g[:, :, None]).sum(2))
        if len(X) < 20: continue
        s, p = R.percorso(L)
        if p < -1e8: continue
        e = R.em[s]; r = np.arange(len(X)); G = np.zeros((len(X), S, K), 'f4'); G[r, e] = np.exp(q[r, e]-L[r, e][:, None]); G = G.reshape(len(X), -1); n += G.sum(0).reshape(S, K); a += G.T@X; b += G.T@(X*X); tot += p; quanti += len(X)
    return n, a.reshape(S, K, D), b.reshape(S, K, D), tot/quanti
def ricalcola(M, n, a, b, forza):
    """nuove miscele; forza = quante osservazioni vale il modello di partenza (poche per il comune, di piu' per adattarlo a una voce)"""
    N = n[:, :, None]+forza; m = (a+forza*M.m)/N; v = np.maximum((b+forza*(M.v+M.m**2))/N-m*m, .03); w = n+forza*M.w; return Modello(m, v, w/w.sum(1, keepdims=True))
def raddoppia(M): d = .2*np.sqrt(M.v); return Modello(np.concatenate([M.m-d, M.m+d], 1), np.concatenate([M.v]*2, 1), np.concatenate([M.w]*2, 1)/2)
def addestra(nome, reti, medie, chi, M, giri, forza):
    """giri = quante gaussiane a ogni giro; dopo ogni giro salva, cosi' si riprende da li'"""
    f = f'{LAV}/modelli/{nome}.npz'; g0 = 0; B = M if nome != 'comune' else None
    if os.path.exists(f):
        q, d = carica(f); g0 = int(d['giro']); M = q if g0 < len(giri) else M
    for g in range(g0, len(giri)):
        if tempo_finito(): return False
        while M.w.shape[1] < giri[g]: M = raddoppia(M)
        n, a, b, p = conta(M, reti, medie, chi); M = ricalcola(B or M, n, a, b, forza); os.makedirs(LAV+'/modelli', exist_ok=True); q = medie.get(nome, (0, 1))
        with open(f+'.tmp', 'wb') as h: np.savez(h, m=M.m, v=M.v, w=M.w, giro=g+1, media=q[0], scarto=q[1])
        sposta(f+'.tmp', f); print(f'modello {nome}: giro {g+1}/{len(giri)}, {giri[g]} gaussiane, punteggio {p:.2f}', flush=True)
    return True
def modelli(codici, regia, stato, rifai=False):
    chi = {c: regia[c]['chi'] for c in codici if c in stato}; voci = list(dict.fromkeys(chi.values())); d = LAV+'/modelli'; comuni = [c for c in chi if chi[c] in PRIMI]
    if rifai:
        for f in os.listdir(d) if os.path.isdir(d) else []: os.remove(f'{d}/{f}')
    def pronto(n, giri): return os.path.exists(f'{d}/{n}.npz') and int(carica(f'{d}/{n}.npz')[1]['giro']) >= giri
    G = [1]*2+[2]*3+[4]*3+[8]*4 if ALTRA else [1]*8+[2]*3+[4]*3+[8]*4
    if not pronto('comune', len(G)):
        medie = {v: media_voce([c for c in comuni if chi[c] == v]) for v in {chi[c] for c in comuni}}
        if not addestra('comune', {c: Rete(regia[c]['recita']) for c in comuni}, medie, chi, modello_pronto(comuni, medie, chi, stato) if ALTRA else modello_iniziale(), G, .5): return False
    for v in voci:
        if pronto(v, 4): continue
        if tempo_finito(): return False
        L = [c for c in chi if chi[c] == v]; M, _ = carica(d+'/comune.npz')
        if not addestra(v, {c: Rete(regia[c]['recita']) for c in L}, {v: media_voce(L)}, chi, M, [8]*4, 12): return False
    return True

# ---------- allineamento e posizioni della bocca ----------
# scarto sistematico dei confini, misurato sull'energia del suono (ms): inizio di una consonante dopo vocale, fine di una consonante. Le occlusive finiscono allo scoppio, non quando parte la voce
INIZIO = {**dict.fromkeys('ptkbdg', 20), 'm': 10, **dict.fromkeys('nN', 15), **dict.fromkeys('sz', 25), **dict.fromkeys('SCG', 30), 'f': 18, 'v': 14}; FINALE = {**dict.fromkeys('ptk', -28), **dict.fromkeys('bdg', -16), **dict.fromkeys('sz', 7), **dict.fromkeys('SCG', 5)}
def ritocca(s, inizio=None, finale=None):
    inizio = INIZIO if inizio is None else inizio; finale = FINALE if finale is None else finale
    s = [list(z) for z in s]
    for x, y in zip(s, s[1:]):
        if '-' in x[0]+y[0] or '*' in x[0]+y[0]: continue
        d = inizio.get(y[0], 0) if x[0] in VOCALI else finale.get(x[0], 0); x[2] = y[1] = min(max(x[2]+d/1000, x[1]+.015), max(y[2]-.015, x[2]))
    return s
def allinea(R, X, M):
    """[(fonema, inizio, fine)] in secondi e, per ogni fonema, quanto somiglia a quello che si sente (0 = non c'e' suono piu' adatto)"""
    L = M.stima(X); s, p = R.percorso(L); g = R.seg[s]; e = R.em[s]; t = np.r_[0, np.flatnonzero(np.diff(g))+1, len(g)]; q = L[np.arange(len(e)), e]-L[:, :ALTRO].max(1)
    return [(R.fonemi[g[a]][0], a*PASSO, b*PASSO, float(q[a:b].mean()), R.fonemi[g[a]][1]) for a, b in zip(t[:-1], t[1:])], p
CIFRE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
def unisci(B):
    out = []
    for f, n in B:
        if n <= 0: continue
        if out and out[-1][0] == f: out[-1][1] += n
        else: out.append([f, n])
    return out
def bocca(segmenti, forte, durata):
    """fonemi a tempo -> posizioni leggibili a video, in unita' da 20 ms; forte = volume (dB sotto il massimo) ogni 5 ms"""
    B = []; F = ALTRA.forme(segmenti) if ALTRA else None
    for i, (f, a, b, *_) in enumerate(segmenti):
        if f not in '-*': B += F[i] if ALTRA else [[FORMA[f], a, b]]; continue
        if b-a < (.1 if f == '*' else .3): B.append(['X', a, b]); continue
        p, q = (a+.08, b-.06) if f == '-' else (a, b)      # risate, sospiri, urla: la bocca segue il volume; il respiro piano resta riposo
        B.append(['X', a, p])
        for u in np.arange(p, q-.005, .06): w = min(q, u+.06); d = forte[int(u/PASSO):max(int(u/PASSO)+1, int(w/PASSO))].mean(); B.append(['A' if d > -8 else 'E' if d > -17 else 'X', u, w])
        B.append(['X', q, b])
    C = []
    for z in B:
        if z[2]-z[1] < 1e-6: continue
        if C and C[-1][0] == z[0] == 'X': C[-1][2] = z[2]
        else: C.append(z)
    B = C; C = []
    for i, (f, a, b) in enumerate(B):                      # un silenzio cortissimo non fa in tempo a chiudere la bocca: e' l'attacco del suono dopo
        if f == 'X' and b-a < .08 and 0 < i < len(B)-1: f = B[i+1][0] if B[i+1][0] in 'MLS' else C[-1][0]
        C.append([f, a, b])
    n = int(np.ceil(durata/.02-1e-6)); t = [0]+[min(n, int(b/.02+.5)) for _, _, b in C]; t[-1] = n; B = unisci([f, t[i+1]-t[i]] for i, (f, _, _) in enumerate(C)); minimo = {'M': 3, 'F': 3}
    # le chiuse cadute nell'arrotondamento vanno rimesse
    for i, (f, a, b) in enumerate(C):
        if f in 'MF' and t[i+1] == t[i]: B = metti(B, f, min(n-1, int((a+b)/.04)))
    while len(B) > 1:
        corti = [(k, i) for i, (f, k) in enumerate(B) if k < minimo.get(f, 2)]
        if not corti: break
        k, i = min(corti, key=lambda z: (B[z[1]][0] not in 'MF', z[0], z[1])); f = B[i][0]; vicini = [j for j in (i-1, i+1) if 0 <= j < len(B)]
        if f in 'MF' or f in 'AEOU' and any(B[j][0] in 'LSX' for j in vicini):       # cresce a spese dei vicini, mai di un'altra chiusura gia' al minimo
            V = [j for j in vicini if B[j][0] not in 'MF' or B[j][1] > 3]
            if V: j = max(V, key=lambda j: (B[j][0] in 'LSX' if f not in 'MF' else 0, B[j][1])); B[j][1] -= 1; B[i][1] += 1; B = unisci(B); continue
        if len(vicini) == 2: B[i-1][1] += k//2; B[i+1][1] += k-k//2
        else: B[vicini[0]][1] += k
        B[i][1] = 0; B = unisci(B)
    return ''.join(f+CIFRE[min(61, n-j)] for f, n in B for j in range(0, n, 61))
def metti(B, f, u):
    out = []; t = 0
    for g, n in B: out += [[g, 1] if t+i != u else [f, 1] for i in range(n)]; t += n
    return unisci(out)
def dentro(s, c, stato):
    """quota di vocali che cadono nelle parole secondo i tempi di chi ha generato la voce (margine 60 ms)"""
    v = [(z[1]+z[2])/2 for z in s if z[0] in VOCALI]; w = [(a-stato[c]['da'], b-stato[c]['da']) for a, b in guida(c, stato) or []]
    return sum(any(a-.06 <= x <= b+.06 for a, b in w) for x in v)/len(v) if v and w else 1
def bocche(codici, regia, stato, fatte):
    M = {}; medie = {}; fatti = 0
    for c in codici:
        v = regia[c]['chi']; f = f'{LAV}/modelli/{v}.npz'
        if c not in stato: continue
        if ALTRA and not os.path.exists(f):                   # poche registrazioni, niente modelli: bastano i tempi del riconoscitore pronto
            s = grezzo(c, stato)
            if not s: print(c, 'non allineata: serve piu' + "' materiale o un testo piu' vicino a quello che si sente", flush=True); continue
            s = ritocca(s, ALTRA.INIZIO_PRIMO, ALTRA.FINALE_PRIMO); x = tratti(c); n = stato[c]['a']-stato[c]['da']; fatte[c] = dict(chiave='primo', bocca=bocca(s, x[:, 0]*.58, n), fonemi=[[z[0], round(z[1], 3), round(z[2], 3), 0] for z in s], voto=0, peggio=0, altro=0); fatti += 1; continue
        chiave = impronta(repr((regia[c]['recita'], stato[c]['mp3'], os.path.getmtime(f), [ALTRA.modi(w) for w in ALTRA.parole(regia[c]['recita'])]+[ALTRA.FORMA] if ALTRA else DETTI, INIZIO, FINALE, 4 if ALTRA else 3)).encode())
        if fatte.get(c, {}).get('chiave') == chiave: continue
        if tempo_finito(): return fatti, False
        if v not in M: m, d = carica(f); M = {v: m}; medie = {v: (d['media'], d['scarto'])}
        x = tratti(c); s, p = allinea(Rete(regia[c]['recita']), tratti(c, medie[v]), M[v]); s = ritocca(s)
        if ALTRA and dentro(s, c, stato) < .93:                # i modelli si sono persi: vale il riconoscitore guidato
            g = grezzo(c, stato)
            if g and dentro(g, c, stato) > dentro(s, c, stato)+.03: s = [(*z, 0, 0) for z in ritocca(g, ALTRA.INIZIO_PRIMO, ALTRA.FINALE_PRIMO)]; print(c, 'tempi guidati', flush=True)
        durata = stato[c]['a']-stato[c]['da']; voce = [z for z in s if z[0] not in '-*']; q = np.array([z[3] for z in voce]+[0])
        fatte[c] = dict(chiave=chiave, bocca=bocca(s, x[:, 0]*.58, durata), fonemi=[[z[0], round(z[1], 3), round(z[2], 3), z[4]] for z in s], voto=round(float(q.mean()), 2), peggio=round(float(np.convolve(q, np.ones(8)/8, 'valid').min() if len(q) > 8 else q.mean()), 2), altro=round(sum(z[2]-z[1] for z in s if z[0] == '*'), 2)); fatti += 1
    return fatti, True

# ---------- audio per il gioco ----------
def audio(codici, regia, stato):
    """ogg Opus: volume attorno a -18 LUFS; meta' della differenza fra una battuta e le altre della stessa voce resta (da -4 a +3), colpi limitati sotto -1,5 dB"""
    os.makedirs(USCITA+'/'+COD, exist_ok=True); os.makedirs(LAV+'/tmp', exist_ok=True); rif = stato.setdefault('_volume', {}); V = {}
    for c in codici:
        if c in stato: V.setdefault(regia[c]['chi'], []).append(stato[c]['lufs'])
    for v in V: rif.setdefault(v, round(float(np.median(V[v])), 2))
    L = [c for c in codici if c in stato and (stato[c].get('ogg') != segno(c, stato) or not os.path.exists(f'{USCITA}/{COD}/{c}.ogg'))]; fatti = 0
    for i in range(0, len(L), 16):
        if tempo_finito(): break
        G = L[i:i+16]; A = []; B = []
        for j, (c, x) in enumerate(decodifica(G, True)):
            s = stato[c]; x = filtra(x, passa_alto)[int(s['da']*SR):int(s['a']*SR)]; meta = -18+np.clip(.5*(s['lufs']-rif[regia[c]['chi']]), -4, 3)
            y = x*10**((meta-volume(x))/20); y = limita(y, .79)*10**(min(1.5, max(0, meta-volume(limita(y, .79))))/20); y = limita(y, .79); k = SR//200; y[:k] *= np.linspace(0, 1, k); k = SR//25; y[-k:] *= np.linspace(1, 0, k)
            y.astype('<f4').tofile(f'{LAV}/tmp/{j}.f32'); A += ['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f'{LAV}/tmp/{j}.f32']; B += ['-map', f'{j}:a', '-map_metadata', '-1', '-fflags', '+bitexact', '-c:a', 'libopus', '-b:a', '40k', '-application', 'audio', '-f', 'ogg', f'{LAV}/tmp/{j}.ogg']
        ffmpeg(*A, *B)
        for j, c in enumerate(G): sposta(f'{LAV}/tmp/{j}.ogg', f'{USCITA}/{COD}/{c}.ogg'); stato[c]['ogg'] = segno(c, stato); fatti += 1
    return fatti, len(L)-fatti

# ---------- indici ----------
def indici(codici, regia, stato, fatte):
    J = lambda d: json.dumps(d, ensure_ascii=False, separators=(',', ':')); testa = '// generato da strumenti/voci.py: non modificare a mano\n'; p = {} if ALTRA else leggi_json(VOCI+'/posti.json')
    if not ALTRA: p['posti'] = {k.replace('donnait/casadough|dough|-#2|', 'donnait/casadough|dough|donna13|'): c for k, c in p['posti'].items()}      # il nodo senza nome del 1992 ora si chiama donna13 (prepara_dati.py)
    K = [c for c in codici if c in fatte and stato.get(c, {}).get('ogg') == segno(c, stato) and os.path.exists(f'{USCITA}/{COD}/{c}.ogg')]
    # l'inglese ha una traduzione sola per battuta (lingue/parlato.en.txt): niente varianti
    if not ALTRA: scrivi(USCITA+'/posti.js', testa+'(window.VOCI=window.VOCI||{}).posti='+J(p['posti']).replace('","', '",\n"')+';\nVOCI.varianti='+J({l: v for l, v in p['varianti'].items() if l != 'en'})+';\n')
    scrivi(USCITA+f'/{COD}.js', testa+f'(window.VOCI=window.VOCI||{{}}).{COD}='+'{\n'+',\n'.join(f'{J(c)}:[{stato[c]["a"]-stato[c]["da"]:.2f},"{fatte[c]["bocca"]}"]' for c in K)+'};\n')
    return len(K)
def dubbi(codici, regia, fatte):
    """battute in cui il testo potrebbe non essere quello che si sente: voto basso rispetto alle altre della stessa voce, tratti lunghi senza testo, parole tirate"""
    V = {}; righe = []; ascolto = leggi_json(VOCI+'/verifica.json')
    for c in codici:
        if c in fatte: V.setdefault(regia[c]['chi'], []).append(c)
    for v, L in V.items():
        for n in ('voto', 'peggio'):
            a = np.array([fatte[c][n] for c in L]); m = np.median(a); s = max(.6, 1.48*np.median(abs(a-m)))
            for c in L: fatte[c].setdefault('perche', []) if n == 'voto' else None; fatte[c]['z'+n] = (fatte[c][n]-m)/s
        for c in L:
            d = fatte[c]; q = []; suono = re.search(r'\[[^\]]*(sigh|laugh|chuckl|gigg|sob|cry|gasp|hal|breath|yawn|cough|snif|groan|scream|gulp|snort|sing)', regia[c]['recita']); d.pop('perche', None)
            if d['zvoto'] < -3: q.append(f'voto {d["voto"]}')
            if d['zpeggio'] < -3: q.append(f'tratto poco somigliante {d["peggio"]}')
            if d['altro'] > (3 if suono else 1): q.append(f'{d["altro"]} s di suono senza testo')
            lungo = max([(b-a, f) for f, a, b, _ in d['fonemi'] if f not in '-*aeiou'] or [(0, '')])
            if lungo[0] > (.9 if lungo[1] in 'mn' else .45): q.append(f'suono "{lungo[1]}" lungo {lungo[0]:.2f} s')
            if ascolto.get(c, {}).get('s', 1) < .8: q.append('riascolto: '+ascolto[c]['t'])
            d.pop('zvoto'); d.pop('zpeggio')
            if q: righe.append(f'{c}\t{"; ".join(q)}\t{regia[c]["recita"]}')
    scrivi(LAV+'/dubbi.txt', '\n'.join(righe)+'\n'); return len(righe)

REGIA = {}; TEMPI = {}; ABBASTANZA = 300                                    # secondi di parlato sotto i quali l'altra lingua non addestra modelli suoi
def lingua(cod):
    """passa all'altra lingua: cartelle, fonemi e bocche"""
    global COD, ALTRA, VOCI, LAV, FONEMI, VOCALI, FORMA, STATI, ZITTO, ALTRO, INIZIO, FINALE
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import inglese as m
    COD = cod; ALTRA = m; VOCI += '/'+cod; LAV += '/'+cod; FONEMI, VOCALI, FORMA, INIZIO, FINALE = m.FONEMI, m.VOCALI, m.FORMA, m.INIZIO, m.FINALE; STATI = len(FONEMI)*3+2; ZITTO = STATI-2; ALTRO = STATI-1
    os.makedirs(LAV+'/tmp', exist_ok=True); os.makedirs(VOCI+'/registrazioni', exist_ok=True)
def regia_dal_copione():
    """codice -> chi parla e testo da dire; voci/en/regia/regia.json, se c'e', ha la precedenza (li' stanno le indicazioni fra quadre)"""
    R = {}
    for r in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lingue', f'copione.{COD}.tsv'), encoding='utf8').read().split('\n')[1:]:
        if r: c, chi, _, _, dire, _ = r.split('\t'); R[c] = dict(chi=chi, recita=dire)
    for r in righe_lingua('regia'): c, x = r.split('|', 1); R[c]['recita'] = x
    return {**R, **leggi_json(VOCI+'/regia/regia.json')}
def righe_lingua(nome):
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lingue', f'{nome}.{COD}.txt')
    return [r for r in open(f, encoding='utf8').read().split('\n') if r and r[0] != '#'] if os.path.exists(f) else []
def salva_tempi(regia, stato):
    """dai tempi delle lettere (voci/en/tempi, grandi e fuori dal deposito) ai tempi delle parole in lingue/tempi.en.txt: codice|impronta dell'mp3|inizio-fine in centesimi, parola per parola"""
    T = dict(r.split('|', 1) for r in righe_lingua('tempi'))
    for c in regia:
        L = leggi_json(f'{VOCI}/tempi/{c}.json').get('lettere')
        if L and c in stato:
            w = ALTRA.tempi_parole(regia[c]['recita'], L)
            if w: T[c] = stato[c]['mp3']+'|'+' '.join(f'{round(a*100)}-{round(b*100)}' for _, a, b in w)
    if T: scrivi(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lingue', f'tempi.{COD}.txt'), '# tempi delle parole nelle registrazioni (ElevenLabs, with-timestamps). Generato da strumenti/voci.py\n'+''.join(f'{c}|{x}\n' for c, x in sorted(T.items())))
    return T

if __name__ == '__main__':
    A = sys.argv[1:]; N = ['ascolta', 'audio', 'modelli', 'bocche', 'indici']; passi = [a for a in A if a in N] or N
    if os.name == 'nt': import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)      # priorita' piu' bassa del gioco; la ereditano anche gli ffmpeg
    for a in A:
        if a.startswith('secondi='): FINE = time.time()+float(a[8:])
    if 'en' in A: lingua('en')
    regia = REGIA = regia_dal_copione() if ALTRA else leggi_json(VOCI+'/regia/regia.json'); stato = leggi_json(LAV+'/stato.json'); fatte = leggi_json(LAV+'/bocche.json')
    presenti = {f[:-4] for f in os.listdir(VOCI+'/registrazioni') if f.endswith('.mp3') and time.time()-os.path.getmtime(f'{VOCI}/registrazioni/{f}') > 15}; ordine = lambda c: (PRIMI.index(regia[c]['chi']) if regia[c]['chi'] in PRIMI else 9, regia[c]['chi'])
    tutti = sorted((c for c in regia if c in presenti), key=ordine); chi = {a for a in A if a in {r['chi'] for r in regia.values()}}; codici = [c for c in tutti if not chi or regia[c]['chi'] in chi]; finito = True
    if ALTRA: TEMPI = dict(r.split('|', 1) for r in righe_lingua('tempi'))
    for p in passi:
        if p == 'ascolta': n, m = ascolta(codici, stato); finito = m == 0; print(f'ascoltate {n}, restano {m}', flush=True)
        if p == 'audio': n, m = audio(codici, regia, stato); finito = m == 0; print(f'audio {n}, restano {m}', flush=True)
        if p in ('ascolta', 'audio') and ALTRA: TEMPI = salva_tempi(regia, stato)
        if p in ('ascolta', 'audio'): scrivi_json(LAV+'/stato.json', stato)
        if p == 'modelli' and ALTRA: grezzi([c for c in tutti if c in stato], stato)
        if p == 'modelli' and ALTRA and sum(stato[c]['a']-stato[c]['da'] for c in tutti if c in stato) < ABBASTANZA: print('poche registrazioni: uso il riconoscitore pronto', flush=True); continue
        if p == 'modelli': finito = modelli(tutti if not chi else [c for c in tutti if regia[c]['chi'] in chi | set(PRIMI)], regia, stato, 'rifai' in A)
        if p == 'bocche': n, finito = bocche(codici, regia, stato, fatte); scrivi_json(LAV+'/bocche.json', fatte); print(f'bocche {n}, da riascoltare {dubbi(tutti, regia, fatte)}', flush=True)
        if p == 'indici': print('battute negli indici:', indici(tutti, regia, stato, fatte), flush=True)
        if not finito: print('continua'); break
    else:
        for f in os.listdir(LAV+'/tmp') if os.path.isdir(LAV+'/tmp') else []: os.remove(f'{LAV}/tmp/{f}')
        print('finito')
