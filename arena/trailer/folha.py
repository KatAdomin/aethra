import sys,os
from PIL import Image,ImageDraw
O=os.path.join(os.path.dirname(__file__),'../dist/trailer/prova'); L=[(p,f'{O}/{p}/{int(k):04d}.jpg') for a in sys.argv[1:] for p,ks in [a.split(':')] for k in ks.split(',')]; L=[x for x in L if os.path.exists(x[1])]
W=960 if len(L)<=4 else 800 if len(L)<=8 else 640 if len(L)<=24 else 320; n=1 if len(L)==1 else 2 if len(L)<=8 else 3 if len(L)<=24 else 6; I=[Image.open(f).convert('RGB') for _,f in L]; H=int(W*I[0].height/I[0].width); s=Image.new('RGB',(W*n,H*-(-len(L)//n)))
for i,m in enumerate(I): m=m.resize((W,H)); ImageDraw.Draw(m).text((6,4),L[i][0]+' '+L[i][1][-8:-4],fill='white'); s.paste(m,(i%n*W,i//n*H))
s.save(f'{O}/folha.jpg',quality=88)
