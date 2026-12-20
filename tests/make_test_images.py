"""Создаёт тестовые картинки в /tmp/hf_test (или $TEST_DATA): страница для OCR, страницы для проверки повторов, таблица."""
import os,io,json,random
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
OUT=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(OUT,exist_ok=True)
D='/usr/share/fonts/truetype/dejavu/'
def F(n,s):return ImageFont.truetype(D+n,s)
np.random.seed(1);random.seed(1)
# 1) OCR-страница с известными размерами шрифта
rows=[(80,70,'Annual Report 2026','DejaVuSans-Bold.ttf',58),(80,170,'Introduction','DejaVuSans-Bold.ttf',36),
 (80,240,'The quick brown fox jumps over the lazy dog near the river bank.','DejaVuSans.ttf',24),
 (80,284,'Pack my box with five dozen liquor jugs and send it today please.','DejaVuSans.ttf',24),
 (80,328,'NO DESCENDERS HERE ALL CAPS LINE 2026','DejaVuSans.ttf',24),
 (80,372,'Invoice 0012345 total 678.90 EUR paid by transfer yesterday.','DejaVuSans.ttf',24),
 (80,470,'Second section heading','DejaVuSans-Bold.ttf',36),(80,540,'Serif text line rendered in another font family for testing.','DejaVuSerif.ttf',28),
 (80,600,'Monospace line: value = 42; status = ok;','DejaVuSansMono.ttf',26),(80,700,'Small footnote text at the bottom of the page for scale check.','DejaVuSans.ttf',18)]
im=Image.new('RGB',(1000,1414),'white');d=ImageDraw.Draw(im);gt=[]
for x,y,t,f,s in rows:d.text((x,y),t,font=F(f,s),fill=(20,20,20));gt.append({'t':t,'em':s})
im.save(OUT+'/page.png');json.dump(gt,open(OUT+'/gt.json','w'))
# 2) страницы для проверки повторов
words="report invoice total payment date client address number amount service contract order delivery policy income pension minimum vital support office city street phone email".split()
def page(seed,layout='text'):
    random.seed(seed);im=Image.new('RGB',(1000,1414),'white');d=ImageDraw.Draw(im);f=F('DejaVuSans.ttf',22);fb=F('DejaVuSans-Bold.ttf',40)
    d.text((80,70),' '.join(random.choice(words) for _ in range(3)).title(),font=fb,fill=(20,20,20));y=170
    if layout=='text':
        for i in range(24):d.text((80,y),' '.join(random.choice(words) for _ in range(random.randint(8,13))),font=f,fill=(30,30,30));y+=44
    else:
        for r in range(8):
            for c in range(2):
                d.rectangle([80+c*420,y,500+c*420,y+110],outline=(20,20,20),width=2)
                for l in range(3):d.text((100+c*420,y+10+l*30),' '.join(random.choice(words) for _ in range(3)),font=f,fill=(30,30,30))
            y+=110
    return im
def photo(im,rot=.8,scale=1.015,dx=6,dy=-5,gamma=.9):
    w,h=im.size;i2=im.rotate(rot,resample=Image.BICUBIC,fillcolor=(235,235,235)).resize((int(w*scale),int(h*scale)),Image.BICUBIC)
    c=Image.new('RGB',(w,h),(235,235,235));c.paste(i2,(dx,dy));c=ImageEnhance.Brightness(c).enhance(gamma).filter(ImageFilter.GaussianBlur(.8))
    a=np.array(c).astype(float)+np.random.normal(0,5,(h,w,3));c=Image.fromarray(np.clip(a,0,255).astype('uint8'))
    b=io.BytesIO();c.save(b,'JPEG',quality=70);return Image.open(io.BytesIO(b.getvalue()))
A=page(1);A.save(OUT+'/A.png');photo(A).save(OUT+'/A2.jpg');photo(A,rot=-1.2,scale=.98,dx=-10,dy=8,gamma=1.05).save(OUT+'/A3.jpg')
page(2).save(OUT+'/B.png');page(3).save(OUT+'/B2.png')
T=page(4,'table');T.save(OUT+'/T.png');photo(T).save(OUT+'/T2.jpg');page(5,'table').save(OUT+'/T3.png')
# 3) документ с таблицей как на реальной странице (испанский текст), слегка повёрнутый, «фото»
f=F('DejaVuSans.ttf',21);fs=F('DejaVuSans.ttf',19);fb=F('DejaVuSans-Bold.ttf',21)
W,H=1000,1414;im=Image.new('RGB',(W,H),(250,250,248));d=ImageDraw.Draw(im)
d.text((120,60),'Si desea realizar alguna consulta, le facilitamos los teléfonos de información',font=f,fill=(25,25,25));d.text((120,92),'disponibles:',font=f,fill=(25,25,25))
d.text((160,150),'• Consultas en materia de pensiones y prestaciones económicas. Puede llamar de',font=fs,fill=(25,25,25))
d.text((190,178),'lunes a viernes, en horario de 9.00 a 20.00 h, a los siguientes números:',font=fs,fill=(25,25,25));d.text((230,206),'91 542 11 76 y 901 16 65 65',font=fb,fill=(25,25,25))
d.text((120,270),'Así mismo, puede presentar documentación por correo postal dirigiéndose a su CAISS',font=fs,fill=(25,25,25));d.text((120,298),'más próximo:',font=fs,fill=(25,25,25))
cells=[('Dirección Provincial del INSS (Registro)','Churruca, 26','03003 ALICANTE'),('CAISS Urbano 1','Dr. Ayela, 26-28','030013 ALICANTE'),('CAISS Urbano 3','Mayor, 3','03001 ALICANTE'),('CAISS comarcal Alcoy','Dr. Sempere, 28','03803 ALCOI'),
('CAISS comarcal Benidorm','Júpiter, 1','03501 BENIDORM'),('CAISS comarcal Denia','Paseo Saladar, 41','03700 DENIA'),('CAISS comarcal Elda','González Bueno, 2','03600 ELDA'),('CAISS comarcal Elx','Fra Jaume Torres, 32 AC','03204 ELCHE'),
('CAISS comarcal Jijona','Constitución, 39','03100 XIXONA'),('CAISS comarcal Orihuela','San Agustín, 20','03300 ORIHUELA'),('CAISS comarcal Torrevieja','Urbano Arregui, 8','03185 TORREVIEJA'),('CAISS comarcal La Vila','Constitución, 10','03570 VILLAJOYOSA'),('CAISS comarcal Villena','Av. Constitución, 177','03400 VILLENA'),('','','')]
x0,x1,x2=130,500,870;y=380;rh=100
for r in range(8):d.line([(x0,y+r*rh),(x2,y+r*rh)],fill=(30,30,30),width=2)
for xv in(x0,x1,x2):d.line([(xv,y),(xv,y+7*rh)],fill=(30,30,30),width=2)
for r in range(7):
    for c in range(2):
        for l,txt in enumerate(cells[r*2+c]):
            if txt:
                tw=d.textlength(txt,font=fs);cx=(x0+x1)/2 if c==0 else (x1+x2)/2;d.text((cx-tw/2,y+r*rh+10+l*28),txt,font=fs,fill=(25,25,25))
im.save(OUT+'/table_clean.png')
im2=im.rotate(.35,resample=Image.BICUBIC,fillcolor=(250,250,248)).filter(ImageFilter.GaussianBlur(.7))
a=np.array(im2).astype(float)+np.random.normal(0,4,(H,W,3));Image.fromarray(np.clip(a,0,255).astype('uint8')).save(OUT+'/table_photo.jpg',quality=75)
json.dump({'h':[y+r*rh for r in range(8)],'v':[x0,x1,x2]},open(OUT+'/truth.json','w'))
print('test images written to',OUT)
