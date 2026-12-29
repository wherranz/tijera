# Convierte USFX a {libro: [capítulos[versículos]]} comprimido. Uso: pack.py entrada.xml salida.bin
import re,sys,json,gzip
import xml.etree.ElementTree as ET
B="GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split()
old='1909' in sys.argv[1] or 'rv' in sys.argv[1]
t=ET.parse(sys.argv[1]).getroot(); out={}
SKIP={'f','x','s','h','toc','id','fig','ref','rem','cl','d','b','table'}
for bk in t.iter('book'):
    if bk.get('id') not in B: continue
    ch=[]; st={'v':None}
    def add(s):
        if s and st['v']:
            for v in st['v'][:1]: ch[-1][v-1]+=s
    def walk(e,top=False):
        if e.tag in('f','x','s','h','toc','id','fig','rem','cl','d') or (e.tag=='p' and re.match(r'(mt|ms|s|r|d|sp|cl|is|ip|imt|qa|qd)',e.get('sfm') or e.get('style') or '')): pass
        else:
            if e.tag=='c': ch.append([]); st['v']=None
            elif e.tag=='v':
                r=[int(x) for x in re.findall(r'\d+',e.get('id'))]; st['v']=[r[0]]
                while len(ch[-1])<r[-1]: ch[-1].append('')
            elif e.tag=='ve': st['v']=None
            add(e.text)
            for k in e:
                walk(k)
                add(k.tail)
    for k in bk: walk(k); add(k.tail)
    def clean(s):
        s=re.sub(r'\s+',' ',s).replace('¶','').strip(); s=re.sub(r' ([,.;:!?])',r'\1',s)
        if old:
            m=re.match(r'([^\wÁÉÍÓÚÑ]*)([A-ZÁÉÍÓÚÑ]{2,})\b',s)
            if m and m.group(2) not in('JEHOVÁ',): s=m.group(1)+m.group(2)[0]+m.group(2)[1:].lower()+s[m.end():]
            for a,b in(('á','a'),('é','e'),('ó','o'),('ú','u'),('Á','A'),('É','E'),('Ó','O'),('Ú','U')): s=re.sub(rf'(?<!\w){a}(?!\w)',b,s)
            for a,b in(('fué','fue'),('Fué','Fue'),('fuí','fui'),('Fuí','Fui'),('dió','dio'),('Dió','Dio'),('vió','vio'),('Vió','Vio'),('ví','vi'),('Ví','Vi'),('dí','di'),('pié','pie'),('fé','fe'),('Fé','Fe'),('dé','dé')): s=re.sub(rf'(?<!\w){a}(?!\w)',b,s)
        return s
    R=[[clean(v) for v in c] for c in ch]
    if old:
        for c in R:
            for i,v in enumerate(c): c[i]=re.sub(r'JEHOVÁ','Jehová',v)
            if c:
                ms=[m for m in re.finditer(r'[^\W\d_]{2,}',c[0]) if m.group().isupper() and m.group() not in('SOY','YO','II','III')]
                if ms:
                    m=ms[0]; w=m.group(); a=m.start()
                    if c[0][:a].strip()=='Y': w=w.lower()
                    if bk.get('id')=='PSA' and a>4 and c[0][:a].rstrip(' ¡¿(')[-1:] in '.:': a0=len(c[0][:a].rstrip(' ¡¿(')); lead=c[0][a0:a].strip(); c[0]=lead+w[0]+w[1:].lower()+c[0][m.end():]
                    else: c[0]=c[0][:a]+w[0]+w[1:].lower()+c[0][m.end():]
                if bk.get('id')=='PSA': c[0]=re.sub(r'^((Salmo|Al Músico|Masquil|Canción|Oración|Michtam|Cántico|Sigaión)[^.]*\.\s*)+(?=.{15})','',c[0])
    out[bk.get('id')]=R
assert list(out)==B or sorted(out)==sorted(B),set(B)-set(out)
out=[out[b] for b in B]
j=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode(); open(sys.argv[2],'wb').write(gzip.compress(j,9,mtime=0))
n=sum(len(c) for b in out for c in b); e=[(B[i],ci+1,vi+1) for i,b in enumerate(out) for ci,c in enumerate(b) for vi,v in enumerate(c) if not v]
print(sys.argv[2],len(gzip.compress(j,9)),'versos',n,'vacíos',len(e),e[:12],'caps',sum(len(b) for b in out))
for b,c,v in(('JHN',3,16),('PSA',23,1),('ROM',8,28),('GEN',1,1),('REV',22,21),('PSA',3,1),('1CO',13,4),('MAT',28,19),('PSA',51,1),('PSA',121,1),('PSA',100,1),('PSA',90,1),('EXO',3,14),('LEV',1,1)): print(b,c,v,out[B.index(b)][c-1][v-1][:150])
print('mayus raras',[x for x in {w for b in out for c in b for v in c for w in re.findall(r'\b[A-ZÁÉÍÓÚÑ]{3,}\b',v)}][:20], 'marcas',sum(('<' in v or '[' in v) for b in out for c in b for v in c))
