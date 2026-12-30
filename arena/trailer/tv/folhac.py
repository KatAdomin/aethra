# folha de conferência: folhac.py saida.jpg colunas largura quadro...
import sys; from PIL import Image,ImageDraw
D='/home/user/aethra/arena/dist/tv/quadros/'; c,w=int(sys.argv[2]),int(sys.argv[3]); L=sys.argv[4].split(','); h=w*9//16; s=Image.new('RGB',(w*c,h*((len(L)+c-1)//c)))
for i,f in enumerate(L): m=Image.open(D+f'{int(f):05d}.jpg').resize((w,h)); ImageDraw.Draw(m).text((4,2),f,fill='magenta'); s.paste(m,(i%c*w,i//c*h))
s.save(sys.argv[1],quality=88)
