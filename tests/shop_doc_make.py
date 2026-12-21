# Документ как у пользователя: список покупок — таблица, в ячейке испанская строка и под ней русская мельче,
# числа в соседних колонках на своей высоте; затем «фото»: поворот, неравный свет, размытие, шум, JPEG.
import os, json, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(D,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/';random.seed(7)
def fn(s,b=False):return ImageFont.truetype(F+('DejaVuSans-Bold.ttf' if b else 'DejaVuSans.ttf'),s)
W,H=1240,1754;im=Image.new('RGB',(W,H),(250,250,247));d=ImageDraw.Draw(im);truth=[]
def T(x,y,t,s,b=False):
    f=fn(s,b);d.text((x,y),t,font=f,fill=(20,20,20));bb=d.textbbox((x,y),t,font=f);truth.append({'b':b,'t':t,'x':bb[0],'y':bb[1],'w':bb[2]-bb[0],'h':bb[3]-bb[1],'s':s})
T(70,60,'Lista de compra / Список покупок',34)
d.line((70,112,1170,112),fill=(30,30,30),width=2)
T(70,135,'Obramat Castellon, Ronda Circunvalacion 8 · обновлено: 20.12.2026',20)
d.rectangle((70,175,1170,290),outline=(30,30,30),width=2)
T(90,188,'IMPORTANTE: CORTAR LAS PLACAS POR LA MITAD, 1250x1200 MM.',22,True)
T(90,222,'ВАЖНО: ВСЕ ЛИСТЫ ПОРЕЗАТЬ ПОПОЛАМ НА 1250x1200 ММ.',22,True)
T(90,256,'Всего 14 кусков.',20)
HARD=os.environ.get('SHOP_HARD')=='1'
cols=[70,560,700,830,1170] if HARD else [70,690,880,1020,1170];top=320
rows=[('Producto / Товар',None,'Ref.','Cant.','€ con IVA',None)]
items=[('Placa de yeso laminado acústica PPH','Акустический гипсокартон 15 мм','25031223','7 placas','151,55'),
 ('Panel de lana de roca Sonorock','Каменная вата, плита 60 мм','25101896','3 paq.','95,85'),
 ('Montante Ingeperfil 70 mm, 2,5 m','Стойка, вертикальный профиль 70 мм','25078684','12 uds','29,40'),
 ('Canal Placo 70 mm, 3 m','Направляющий профиль 70 мм','10927126','3 uds','9,18'),
 ('Banda estanca Placo 45 mm, 30 m','Уплотнительная лента под профиль','25050071','1 rollo','11,03'),
 ('Taco universal de nylon 6x40 mm','Дюбель 6x40 с саморезом','10121181','2 cajas','3,00'),
 ('Tornillos placa-metal TTPC 25 mm','Саморезы 25 мм, первый слой','10546676','1 caja','5,50'),
 ('Masilla acrílica para juntas, 300 ml','Акриловый герметик, белый','10682826','10 cart.','19,00'),
 ('Pasta de juntas Placo, 10 kg','Шпаклёвка для швов, 10 кг','10974922','1 saco','8,95')]
y=top;d.line((70,y,1170,y),fill=(30,30,30),width=2)
hy=y+12
for i,t in enumerate(['Producto / Товар','Ref.','Cant.','€ IVA']):T(cols[i]+12,hy,t,20,True)
y+=48;d.line((70,y,1170,y),fill=(30,30,30),width=2)
for es,ru,ref,q,pr in items:
    T(cols[0]+12,y+10,es,20);T(cols[0]+30,y+40,ru,17)
    T(cols[1]+12,y+10,ref,20);T(cols[2]+12,y+10,q,20);T(cols[3]+12,y+24,pr,20)
    y+=72;d.line((70,y,1170,y),fill=(30,30,30),width=2)
T(cols[0]+12,y+12,'TOTAL / ИТОГО',22,True);T(cols[3]+12,y+12,'350,17',22,True);y+=50;d.line((70,y,1170,y),fill=(30,30,30),width=2)
for x in cols:d.line((x,top,x,y),fill=(30,30,30),width=2)
T(70,y+40,'Para el personal: ¿Dónde está el banco de trabajo para cortar?',19)
T(70,y+72,'Перевод: «Где у вас рабочий стол для резки? Я сам разрежу листы».',19)
im.save(os.path.join(D,'shop_clean.png'))
# «фото»: лёгкий поворот, свет, размытие, шум, JPEG
import math
ANG=1.0 if HARD else 0.5;SC=.72 if HARD else 1.0
ph=im.rotate(ANG,resample=Image.BICUBIC,fillcolor=(250,250,247))
a=math.radians(ANG);cx,cy=W/2,H/2
for t in truth:
    X,Y=t['x']+t['w']/2-cx,t['y']+t['h']/2-cy;nx=cx+X*math.cos(a)+Y*math.sin(a);ny=cy-X*math.sin(a)+Y*math.cos(a)
    t['x']=(nx-t['w']/2)*SC;t['y']=(ny-t['h']/2)*SC;t['w']*=SC;t['h']*=SC;t['s']*=SC
g=Image.linear_gradient('L').resize((W,H)).rotate(90);ph=Image.composite(ph,Image.eval(ph,lambda v:int(v*.86)),g)
ph=ph.filter(ImageFilter.GaussianBlur(1.3 if HARD else .9))
if SC!=1:
    ph=ph.resize((int(W*SC),int(H*SC)),Image.LANCZOS);W,H=ph.size
px=ph.load()
for _ in range(60000):
    X,Y=random.randrange(W),random.randrange(H);r,g2,b=px[X,Y];n=random.randint(-18,18);px[X,Y]=(max(0,min(255,r+n)),max(0,min(255,g2+n)),max(0,min(255,b+n)))
ph.save(os.path.join(D,'shop_photo.jpg'),quality=72)
json.dump(truth,open(os.path.join(D,'shop_truth.json'),'w'),ensure_ascii=False)
print('ok',len(truth))
