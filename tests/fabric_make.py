# Трудный снимок, как у пользователя: белый лист с таблицей в верхней части на светлой мятой ткани
# (почти тот же цвет), наклон и перспектива, неравный свет, размытие, шум. Пишет fabric_<n>.jpg и углы листа.
import os, json, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(D,exist_ok=True)
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def sheet():
    W,H=1240,1754;im=Image.new('L',(W,H),246);d=ImageDraw.Draw(im);f=ImageFont.truetype(F,22);fb=ImageFont.truetype(FB,24)
    d.text((90,70),'Solo si no lo tienes en casa / Купить, только если нет дома',font=fb,fill=25)
    x0,x1,y=80,1160,120;cols=[80,130,760,1160]
    for r in range(9):
        d.line((x0,y,x1,y),fill=30,width=2)
        d.text((140,y+6),['Producto / Товар','Cúter profesional de 18 o 25 mm','Cuchillas de repuesto para cúter','Punta PH2 con tope para pladur','Tijeras de chapa','Espátula de 25–30 cm','Lija grano 120','Cinta de carrocero','Lápiz'][r],font=fb if r==0 else f,fill=25)
        d.text((150,y+34),['','Нож для резки листов','Запасные лезвия','Бита PH2 с ограничителем','Ножницы по металлу','Широкий шпатель','Наждачная бумага 120','Малярная лента','Карандаш'][r],font=ImageFont.truetype(F,17),fill=40)
        d.text((775,y+8),['Cantidad / Кол-во','1','1 paquete / 1 упаковка','2','1','1','2–3 hojas','1 rollo / 1 рулон','1'][r],font=f,fill=25);y+=62
    d.line((x0,y,x1,y),fill=30,width=2)
    for x in cols:d.line((x,120,x,y),fill=30,width=2)
    d.text((80,y+25),'Эти товары не входят в сумму 350,17 €. Краску и грунтовку покупаем позже.',font=f,fill=30)
    return im
def make(n,seed,ang,persp,bg,cover):
    random.seed(seed);W,H=3000,4000
    # мятая ткань: мягкие складки
    bgim=Image.new('L',(W//8,H//8),bg);px=bgim.load()
    for y in range(H//8):
        for x in range(W//8):
            v=bg+8*math.sin(x/9+2*math.sin(y/23))+6*math.sin((x+y)/17)+random.uniform(-2,2);px[x,y]=int(max(0,min(255,v)))
    bgim=bgim.resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(6)).convert('RGB')
    s=sheet().convert('RGB');sw=int(W*cover);sh=int(sw*1.4142);s=s.resize((sw,sh),Image.LANCZOS)
    cx,cy=W/2+random.uniform(-80,80),H/2+random.uniform(-60,120);a=math.radians(ang)
    corn=[(-sw/2,-sh/2),(sw/2,-sh/2),(sw/2,sh/2),(-sw/2,sh/2)];Q=[]
    for i,(x,y) in enumerate(corn):
        k=1+persp*(-1 if i<2 else 1)*.5;x*=k
        Q.append((cx+x*math.cos(a)-y*math.sin(a),cy+x*math.sin(a)+y*math.cos(a)))
    # перспективная вклейка листа
    import numpy as np
    def coeffs(pa,pb):
        M=[];
        for p1,p2 in zip(pa,pb):M.append([p1[0],p1[1],1,0,0,0,-p2[0]*p1[0],-p2[0]*p1[1]]);M.append([0,0,0,p1[0],p1[1],1,-p2[1]*p1[0],-p2[1]*p1[1]])
        A=np.array(M,float);B=np.array(pb).reshape(8);return np.linalg.solve(A,B).tolist()
    c=coeffs(Q,[(0,0),(sw,0),(sw,sh),(0,sh)])
    warped=s.transform((W,H),Image.PERSPECTIVE,c,Image.BICUBIC,fillcolor=(0,0,0))
    mask=Image.new('L',(sw,sh),255).transform((W,H),Image.PERSPECTIVE,c,Image.BICUBIC,fillcolor=0)
    out=Image.composite(warped,bgim,mask)
    yy,xx=np.mgrid[0:H:8,0:W:8];L=(.84+.16*np.clip((xx*.6+yy*.8)/(W*.6+H*.8)+random.uniform(-.1,.1),0,1)).astype('float32')
    Lm=Image.fromarray((L*255).astype('uint8')).resize((W,H),Image.BICUBIC);a2=np.asarray(out).astype('float32')*(np.asarray(Lm).astype('float32')[...,None]/255.)
    out=Image.fromarray(np.clip(a2,0,255).astype('uint8'))
    out=out.filter(ImageFilter.GaussianBlur(2.2)).resize((W//2,H//2),Image.LANCZOS)
    out.save(os.path.join(D,'fabric_%d.jpg'%n),quality=85)
    return [[x/W,y/H] for x,y in Q]
T={}
T[1]=make(1,1,-2.5,.06,222,.78)
T[2]=make(2,2,4,.1,230,.72)
T[3]=make(3,3,1,.03,214,.85)
json.dump(T,open(os.path.join(D,'fabric_truth.json'),'w'))
print('ok')
