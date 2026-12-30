# tira.py saida inicio fim passo colunas largura: folha de contato dos quadros montados
import sys,os
from PIL import Image,ImageDraw
D='/home/user/aethra/arena/dist/trailer/'+(sys.argv[7] if len(sys.argv)>7 else 'prova/q')+'/'; o,a,b,s,c,w=sys.argv[1],*map(int,sys.argv[2:7]); L=[f for f in range(a,b,s) if os.path.exists(f'{D}{f:05d}.jpg')]; h=w*9//16; S=Image.new('RGB',(w*c,h*-(-len(L)//c)))
for i,f in enumerate(L): m=Image.open(f'{D}{f:05d}.jpg').resize((w,h)); ImageDraw.Draw(m).text((4,2),str(f),fill='yellow'); S.paste(m,(i%c*w,i//c*h))
S.save(o,quality=86)
