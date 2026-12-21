# Тестовый документ с мелким шрифтом: сноски 11 и 9 px (≈ 6 и 5 pt на A4 при 1240 px), мелкая таблица.
import os,json
from PIL import Image, ImageDraw, ImageFont
D=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(D,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/'
fb=ImageFont.truetype(F+'DejaVuSans-Bold.ttf',40);f=ImageFont.truetype(F+'DejaVuSans.ttf',26)
s11=ImageFont.truetype(F+'DejaVuSans.ttf',11);s9=ImageFont.truetype(F+'DejaVuSans.ttf',9);s12=ImageFont.truetype(F+'DejaVuSans.ttf',12)
im=Image.new('RGB',(1240,1754),(253,253,251));d=ImageDraw.Draw(im)
d.text((90,100),'ДОГОВОР ПОСТАВКИ № 77',font=fb,fill=(15,15,15))
d.text((90,180),'Поставщик обязуется передать товар покупателю.',font=f,fill=(20,20,20))
small11=['Гарантийный срок составляет двенадцать месяцев с даты поставки товара.','La garantía no cubre daños causados por uso indebido o transporte.','Претензии принимаются в письменной форме в течение десяти рабочих дней.','El comprador debe verificar la mercancía en el momento de la entrega.']
small9=['Настоящий договор составлен в двух экземплярах, имеющих одинаковую силу.','Todos los precios incluyen IVA salvo indicación contraria por escrito.']
y=300
for t in small11:d.text((90,y),t,font=s11,fill=(25,25,25));y+=20
y+=14
for t in small9:d.text((90,y),t,font=s9,fill=(25,25,25));y+=16
# мелкая таблица
y0=y+30;cols=[90,420,520,640];rows=[y0+i*22 for i in range(5)]
for yy in rows:d.line((cols[0],yy,cols[-1],yy),fill=(40,40,40),width=1)
for xx in cols:d.line((xx,rows[0],xx,rows[-1]),fill=(40,40,40),width=1)
cells=[['Артикул','Кол.','Сумма'],['Saco cemento 25 kg','14','86,10'],['Мешок песка 40 кг','9','31,50'],['Malla electrosoldada','6','118,20']]
for r,row in enumerate(cells):
    for c,t in enumerate(row):d.text((cols[c]+6,rows[r]+5),t,font=s12,fill=(25,25,25))
d.text((90,rows[-1]+60),'Итого: 235,80 €',font=f,fill=(20,20,20))
# как снимок телефона: меньше точек, лёгкая размытость, сжатие JPEG
from PIL import ImageFilter
import io
SW=int(os.environ.get('SMALL_W','1000'));im=im.resize((SW,int(1754*SW/1240)),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.75))
b=io.BytesIO();im.save(b,'JPEG',quality=78);b.seek(0);Image.open(b).convert('RGB').save(os.path.join(D,'small_doc_%d.png'%SW))
json.dump({'small':small11+small9,'table':[c for r in cells for c in r]},open(os.path.join(D,'small_truth.json'),'w'),ensure_ascii=False)
print('ok')
