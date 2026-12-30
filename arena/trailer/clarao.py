# Uso: clarao.py [pasta]. Mede o brilho de cada quadro: acusa quadro preto solto e piscadas (mais de 3 idas e vindas de brilho num segundo).
import os,sys
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),sys.argv[1] if len(sys.argv)>1 else '../dist/trailer/quadros/'); F=sorted(os.listdir(D)); K=[int(f[:5]) for f in F]
def m(f): im=Image.open(D+f).convert('L'); im.draft('L',(240,135)); return np.asarray(im.resize((48,27)),float)/255
with ThreadPoolExecutor(4) as p: A=np.array(list(p.map(m,F)))**2.2
g=dict(zip(K,A)); Y={k:a.mean() for k,a in g.items()}
for k in K:
    if k-1 in Y and k+1 in Y and Y[k]<.004 and min(Y[k-1],Y[k+1])>.02: print('preto solto',k)
ev=[]; 
for k in K:
    if k-1 in g: d=g[k]-g[k-1]; up=(d>.1).mean(); dn=(d<-.1).mean(); 
    else: continue
    if up>.25: ev.append((k,1))
    if dn>.25: ev.append((k,-1))
c=[ev[0]] if ev else []
for e in ev[1:]:
    if e[1]!=c[-1][1]: c.append(e)
for i in range(len(c)):
    n=[e for e in c[i:] if e[0]<c[i][0]+24]
    if len(n)>=7: print('piscada em',[e[0] for e in n])
print(len(K),'quadros,',len(c),'trocas grandes de brilho')
