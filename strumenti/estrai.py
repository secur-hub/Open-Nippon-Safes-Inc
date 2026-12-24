"""Estrae gli archivi DISKn/IT di Nippon Safes Amiga e decomprime i file PowerPacker (PP20).
uso: python -I estrai.py <cartella gioco> <cartella uscita>"""
import sys, os, struct, json, re
from concurrent.futures import ProcessPoolExecutor

def unpp(d):
    assert d[:4]==b'PP20'
    eff=d[4:8]; out_len=int.from_bytes(d[-4:-1],'big'); skip=d[-1]
    src=d[8:-4]; total=len(src)*8
    val=int.from_bytes(src,'big'); pos=0          # si legge dalla fine, dal bit meno significativo
    # finestra a blocchi per velocita'
    buf=0; nb=0; p=len(src)
    def bits(n):
        nonlocal buf,nb,p
        while nb<n:
            if p<=0: raise ValueError('dati finiti')
            p-=1; buf|=src[p]<<nb; nb+=8
        r=0
        for _ in range(n):
            r=(r<<1)|(buf&1); buf>>=1
        nb-=n
        return r
    bits(skip)
    out=bytearray(out_len); o=out_len
    while o>0:
        if bits(1)==0:
            n=1
            while True:
                x=bits(2); n+=x
                if x!=3: break
            for _ in range(n):
                o-=1; out[o]=bits(8)
                if o==0: break
            if o==0: break
        x=bits(2); ob=eff[x]; n=x+2
        if x==3:
            if bits(1)==0: ob=7
            off=bits(ob)
            while True:
                y=bits(3); n+=y
                if y!=7: break
        else: off=bits(ob)
        for _ in range(n):
            if o<=0: raise ValueError('uscita troppo lunga')
            if o+off>=out_len: raise ValueError('offset fuori')
            out[o-1]=out[o+off]; o-=1
    return bytes(out)

def archivio(src,dst,a):
    man=[]; visti={}
    d=open(os.path.join(src,a),'rb').read(); i=0
    posti,tab,off=(180,0x1696,0x1966) if d[0x1966:0x196a]==b'PP20' else (384,0x3016,0x4000)      # la versione internazionale ha una testata piu' corta
    while i<posti and d[0x16+i*32]:
        name=d[0x16+i*32:0x36+i*32].split(b'\0')[0].decode('latin1')
        size=struct.unpack_from('>I',d,tab+i*4)[0]
        raw=d[off:off+size]; e=dict(arch=a,nome=name,offset=off,size=size,ok=len(raw)==size)
        parts=[re.sub(r'[^\w.\-+ ]','_',p) for p in name.split('/') if p not in('','.','..')]
        if raw[:4]==b'PP20':
            try: raw=unpp(raw); e['pp']=True
            except Exception as ex: e['errore']=repr(ex)
            if parts[-1].endswith('.pp') and 'errore' not in e: parts[-1]=parts[-1][:-3]
        # stesso nome (anche dopo aver tolto .pp): se il contenuto e' diverso si tengono entrambi
        base=parts[-1]; k=2
        while visti.get('/'.join(parts).lower(),raw)!=raw: parts[-1]=f'{base}~{k}'; k+=1
        visti['/'.join(parts).lower()]=raw
        e['len']=len(raw); e['magic']=raw[:12].hex()
        p=os.path.join(dst,a,*parts); os.makedirs(os.path.dirname(p),exist_ok=True)
        with open(p,'wb') as f: f.write(raw)
        e['file']=os.path.relpath(p,dst).replace('\\','/'); man.append(e); off+=size; i+=1
    return man

if __name__=='__main__':
    src,dst=sys.argv[1:3]; nomi=('DISK0','DISK1','DISK2','DISK3','DISK4','IT')
    with ProcessPoolExecutor(3) as ex: man=sum(ex.map(archivio,[src]*6,[dst]*6,nomi),[])
    json.dump(man,open(os.path.join(dst,'manifest.json'),'w'),indent=1)
    print(len(man),'file; errori:',[(e['nome'],e.get('errore')) for e in man if e.get('errore') or not e['ok']])
    print('nomi doppi con contenuto diverso:',[e['file'] for e in man if '~' in e['file']])
