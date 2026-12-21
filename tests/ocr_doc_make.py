# Тестовый документ для распознавания: жирный заголовок, логотип-рисунок, таблица с линиями, красная строка, текст.
import os
from PIL import Image, ImageDraw, ImageFont
D=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(D,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/'
f=ImageFont.truetype(F+'DejaVuSans.ttf',30);fb=ImageFont.truetype(F+'DejaVuSans-Bold.ttf',46);fs=ImageFont.truetype(F+'DejaVuSans.ttf',28)
im=Image.new('RGB',(1240,1754),(253,253,251));d=ImageDraw.Draw(im)
# логотип: рисунок без текста
d.ellipse((980,70,1150,240),fill=(40,90,200));d.polygon([(1065,95),(1125,200),(1005,200)],fill=(255,200,40))
d.text((90,110),'ПРЕСУПУЕСТО № 2026-118',font=fb,fill=(15,15,15))
d.text((90,190),'Almacén Burriana, Avinguda setze de juliol 19',font=f,fill=(20,20,20))
d.text((90,240),'Клиент: Иван Петров, телефон 964 776 014',font=f,fill=(20,20,20))
# таблица
x0,x1,cols=90,1150,[90,640,860,1150];rows=[330,400,470,540,610]
for y in rows:d.line((x0,y,x1,y),fill=(30,30,30),width=3)
for x in cols:d.line((x,rows[0],x,rows[-1]),fill=(30,30,30),width=3)
cells=[['Товар','Кол-во','Цена'],['Гипсокартон 15 мм','7','151,55'],['Каменная вата','3','95,85'],['Профиль 70 мм','12','29,40']]
for r,row in enumerate(cells):
    for c,t in enumerate(row):d.text((cols[c]+18,rows[r]+18),t,font=f,fill=(20,20,20))
d.text((90,680),'ВНИМАНИЕ: оплатить до 25.12.2026',font=f,fill=(210,20,20))
y=760
for t in['El transporte y manipulación no están incluidos.','Para su aprobación debe enviar el mismo firmado.','Документ действителен пять дней с даты выдачи.','Итого к оплате: 350,17 евро с НДС.']:
    d.text((90,y),t,font=fs,fill=(25,25,25));y+=62
im.save(os.path.join(D,'ocr_doc.png'))
print('ok')
