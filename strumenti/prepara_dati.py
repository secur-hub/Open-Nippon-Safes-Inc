"""Prepara gioco/dati.js + immagini e suoni originali per il motore. Uso: python -I strumenti/prepara_dati.py"""
import json,os,re,shutil,base64,collections
import numpy as np
from PIL import Image
G='indagine/grafica/'; A='indagine/audio/'; OUT='gioco/'
J=lambda p: json.load(open(p,encoding='utf8'))
cat=J(G+'catalogo.json'); loc=J('indagine/script/loc.json'); prog=J('indagine/script/prog.json'); aud=J(A+'catalogo.json')
avvisi=[]
def tab(p): 
    r=[]
    for l in open(p,encoding='latin1').read().replace('\r','\n').split('\n'):
        l=l.strip()
        if l.upper()=='ENDTABLE': break
        if l and not l.startswith('#'): r.append(l.upper())
    return r
oggetti={c:tab(f'estratti/DISK0/objs/{c}.table') for c in('dino','donna','dough','drki')}
glob=tab('estratti/DISK0/global.table')
CAR={'dinoit':'dino','donnait':'donna','doughit':'dough','drkiit':'drki','it':None}
# --- immagini
img={}; per_nome={}
for i in cat['immagini']:
    if i['tipo'] in('percorsi','maschere'): continue
    n=i['tipo']+'_'+re.sub(r'[^a-z0-9~_-]','_',os.path.basename(i['png']).lower()[:-4])+'.png'
    shutil.copyfile(G+i['png'],OUT+'orig/'+n)
    for s in i['sorgenti']: img[s.lower().replace('disk0/anims/','disk0/').replace('disk0/talk/','disk0/').replace('disk0/objs/','disk0/').replace('disk0/slides/','disk0/')]=[n,i['w'],i['h'],i['frames'],i.get('colonne',1)]
percorsi={}; maschere={}
for i in cat['immagini']:
    if i['tipo']=='percorsi':
        m=np.asarray(Image.open(G+i['png']))>0
        b=base64.b64encode(np.packbits(m.astype(np.uint8),axis=1).tobytes()).decode()
        assert abs(m.mean()*100-i['percento_camminabile'])<.1,(i['nome'],m.mean()*100,i['percento_camminabile'])
        for s in i['sorgenti']: percorsi[s.lower()[:-5]]=b
    if i['tipo']=='maschere':
        im=Image.open(G+i['png']); a=np.asarray(im) if im.mode=='P' else None
        if a is None:
            v=np.asarray(im.convert('L')); u=sorted(np.unique(v)); assert len(u)==len(i['livelli_usati']); a=np.zeros_like(v)
            for q,l in zip(u,sorted(i['livelli_usati'])): a[v==q]=l
        assert sorted(np.unique(a))==sorted(i['livelli_usati']),(i['nome'],np.unique(a),i['livelli_usati'])
        n='maschera_'+os.path.basename(i['png']).lower()[:-4]; liv=[]
        for l in range(3):
            q=(a>l); liv.append(bool(q.any()))
            if q.any(): Image.fromarray(np.dstack([q*0,q*0,q*0,q*255]).astype(np.uint8)).save(f'{OUT}orig/{n}_{l}.png',optimize=True)
        for s in i['sorgenti']: maschere[s.lower()[:-5]]={'img':n,'soglie':i['soglie_z'],'livelli':liv}
# --- stanze
def nomi_flag(args): return [x for a in args for x in re.split(r'\s*\|\s*',a) if x]
SPEC={'ENTER':'@ENTER','ENTERTRAP':'@ENTER','EXIT':'@EXIT','EXITTRAP':'@EXIT','VISITED':'VISITED'}
def cond(c,loc_f,dove):
    if not c: return None
    T=set(glob) if c.get('global') else set(loc_f)|set(SPEC); r=[]
    for f in nomi_flag(c['flags']):
        f=f.upper()
        if f in T: r.append([SPEC.get(f,f),1])
        elif f.startswith('NO') and f[2:] in T: r.append([SPEC.get(f[2:],f[2:]),0])
        else: avvisi.append(f'{dove}: condizione sconosciuta {f}')
    return {'g':1 if c.get('global') else 0,'f':r}
def comandi(cs,loc_f,dove):
    r=[]
    for c in cs or []:
        k=c['cmd'].upper(); a=list(c['args']); o={'c':k}
        if k in('SET','CLEAR','TOGGLE'):
            fs=[x.upper() for x in nomi_flag(a)]; o['a']=[]
            for f in fs:
                if f in loc_f and f in glob: avvisi.append(f'{dove}: {f} sia locale sia globale')
                if f in loc_f or f=='VISITED': o['a'].append([0,f])
                elif f in glob: o['a'].append([1,f])
                else: avvisi.append(f'{dove}: flag sconosciuto {f}')
        elif k=='DROP': o['a']=[a[0].upper()]
        elif k in('LOCATION',): o['a']=[x.lower() for x in a]
        elif k=='MOVE': o['a']=[int(a[0]),int(a[1])]
        elif k=='CALL': o['a']=[a[0].lower()]
        else: o['a']=[x.lower() for x in a]
        i=cond(c.get('if'),loc_f,f"{dove} riga {c['line']}")
        if i: o['i']=i
        r.append(o)
    return r
stanze={}
for r in loc:
    p=r['file'][3:-4].lower() if r['file'].upper().startswith('IT/') else r['file'][:-4].lower()
    if '/' not in p: p='it/'+p
    lf=[x.upper() for x in r['localflags']]; car=CAR[p.split('/')[0]]; Z=[]
    for z in r['zones']:
        q={'n':(z['name'] or '').lower(),'k':'A' if z['kind']=='ANIMATION' else 'Z','f':z.get('flags') or [],'t':(z.get('type') or 'NONE').replace('NULL','NONE')}
        for a,b in(('label','l'),('limits','r'),('moveto','m'),('position','p'),('desc','d'),('slidetext','st'),('freq','fr'),('sound','so'),('startpos','sp')):
            if z.get(a): q[b]=z[a]
        for a,b in(('file','img'),('type_file','tf'),('script','s'),('location','loc')):
            if z.get(a): q[b]=z[a].lower()
        for a,b in(('type_obj','o'),('icon','ic'),('obj1','o1'),('obj2','o2'),('newobj','o3')):
            if z.get(a):
                q[b]=z[a].upper()
                if car and q[b] not in oggetti[car]: avvisi.append(f"{p}/{q['n']}: oggetto {q[b]} non in tabella")
        if z.get('commands'): q['c']=comandi(z['commands'],lf,p+'/'+q['n'])
        if z.get('dialogue'):
            q['dg']=[{'n':(d['name'] or '').lower(),'t':d['text'],'m':d['mood'] or 0,'r':[{k:v for k,v in {'t':a['text'],'m':a['mood'] or 0,'nx':(a.get('next') or '').lower(),'i':cond(a.get('if'),lf,p+'/'+q['n']),'c':comandi(a.get('commands'),lf,p+'/'+q['n'])}.items() if v not in(None,[])} for a in d['answers']]} for d in z['dialogue']]
        Z.append(q)
    s={'z':Z,'lf':lf,'c':comandi(r['commands'],lf,p),'ac':comandi(r['acommands'],lf,p),'nodi':r['nodes']}
    for a,b in(('disk','disk'),('background','bg'),('mask','mask')):
        if r.get(a): s[b]=r[a].lower()
    if r.get('start'): s['start']=r['start']
    if r.get('sound'): s['suono']=r['sound'] if isinstance(r['sound'],str) else r['sound'][0]
    if r.get('music'): s['musica']=re.sub(r'^mod\.|\.snd$','',(r['music'] if isinstance(r['music'],str) else r['music'][0]).lower())
    if r.get('flags'): s['f0']=[x.upper() for x in nomi_flag(r['flags'])]
    for a,b in(('comment','com'),('endcomment','fine')):
        if r.get(a): s[b]=r[a]
    stanze[p]=s
# nell'originale l'ultima risposta di Doug a Donna e' senza nome, e chi la cerca (donna13) non la trova: qui lo riceve
q=next(z for z in stanze['donnait/casadough']['z'] if z['n']=='dough')['dg'][-1]; assert q['n']=='' and q['t'].startswith('un evasione?'); q['n']='donna13'
progr={x['file'].lower()[:-7]:{'v':{k.lower():[int(q) for q in v] for k,v in x['vars'].items()},'o':[[str(t).lower() if n else t.upper() for n,t in enumerate(o)] for o in x['ops']]} for x in prog}
suoni={}
for e in aud['effetti']:
    n=os.path.basename(e['wav']); shutil.copyfile(A+e['wav'],OUT+'audio/'+n)
    for c in e['copie']: suoni[os.path.basename(c).lower().replace('.snd','')]=[n,e['frequenza_hz']]
shutil.copyfile(A+'effetti/_bip_interno.wav',OUT+'audio/_bip.wav')
musiche={}
for f in os.listdir(A+'musica/gioco'): shutil.copyfile(A+'musica/gioco/'+f,OUT+'audio/musica_'+f); musiche[f[:-4]]='musica_'+f
D=dict(oggetti=oggetti,globali=glob,immagini=img,percorsi=percorsi,maschere=maschere,stanze=stanze,programmi=progr,suoni=suoni,musiche=musiche)
t='(typeof window!=="undefined"?window:globalThis).DATI='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n'
open(OUT+'dati.js','w',encoding='utf8').write(t)
# --- controlli: tutto cio' che una stanza nomina deve esistere
for p,s in stanze.items():
    d=s.get('disk')
    def trova(n): return next((k for k in([f'{d}/{n}'] if d else [])+[f'disk{q}/{n}' for q in(0,1,2,3,4)] if k in img),None)
    if s.get('bg') and not trova(s['bg']+'.bkgnd'): avvisi.append(f"{p}: sfondo {s['bg']}")
    if s.get('suono') and s['suono'].lower().replace('.snd','') not in suoni: avvisi.append(f"{p}: suono {s['suono']}")
    if s.get('musica') and s['musica'] not in musiche: avvisi.append(f"{p}: musica {s['musica']}")
    for z in s['z']:
        for k in('img','tf'):
            if z.get(k) and z[k]!='yourself' and not(trova(z[k]) or trova(z[k]+'.talk')): avvisi.append(f"{p}/{z['n']}: immagine {z[k]}")
        if z.get('s') and f"{d}/{z['s']}" not in progr: avvisi.append(f"{p}/{z['n']}: programma {z['s']}")
        if z.get('so') and z['so'][0].lower().replace('.snd','') not in suoni: avvisi.append(f"{p}/{z['n']}: suono {z['so']}")
print(len(stanze),'stanze',len(progr),'programmi',len(img),'immagini',len(percorsi),'percorsi',len(maschere),'maschere',len(suoni),'suoni; dati.js KB',len(t)//1024)
for a in avvisi: print('AVVISO',a)
