import os,subprocess,numpy as np
from PIL import Image,ImageChops,ImageDraw
D=os.environ.get('TEST_DATA','/tmp/hf_test')
subprocess.run(['pdftoppm','-r','50','-png',D+'/t.pdf',D+'/orig'],check=True);subprocess.run(['pdftoppm','-r','50','-png',D+'/out.pdf',D+'/baked'],check=True)
res=[]
for p,rot in((1,0),(2,1)):
    o=Image.open(f'{D}/orig-{p}.png').convert('RGB');b=Image.open(f'{D}/baked-{p}.png').convert('RGB');W,H=o.size
    diff=np.array(ImageChops.difference(o,b)).max(axis=2)>25;dw,dh=(842,595) if rot else (595,842)
    exp=np.zeros((H,W),bool)
    def rect(x,y,w,h):exp[int(y*H):int((y+h)*H)+1,int(x*W):int((x+w)*W)+1]=True
    rect(.1,.1,.5,.05);rect(.1,.3,.3,.04);iw=.3;rect(.55,.8,iw,iw*dw*(160/400)/dh)
    im=Image.new('L',(W,H),0);ImageDraw.Draw(im).line([(.2*W,.6*H),(.5*W,.65*H),(.8*W,.7*H)],fill=255,width=5);exp|=np.array(im)>0
    res.append((diff&exp).sum()/max(1,diff.sum()))
print('overlap=%.2f,%.2f'%tuple(res))
