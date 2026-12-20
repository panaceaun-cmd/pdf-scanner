import json,os,numpy as np
from PIL import Image
D=os.environ.get('TEST_DATA','/tmp/hf_test');lay=json.load(open(D+'/layout.json'));gt=json.load(open(D+'/gt.json'))
o=np.array(Image.open(D+'/page.png').convert('L'));r=np.array(Image.open(D+'/render.png').convert('L'))
def ink(a,x0,y0,x1,y1):
    s=a[max(0,y0):y1,max(0,x0):x1]<140;ys,xs=np.nonzero(s)
    return None if len(xs)==0 else (xs.min()+max(0,x0),ys.min()+max(0,y0),xs.max()+max(0,x0),ys.max()+max(0,y0))
errs=[];off=[]
print('%-34s %5s %7s %6s | ink offsets L R T B (px)'%('line','em','est','err%'))
for l in lay:
    g=next((g for g in gt if g['t'][:8]==l['t'][:8]),None)
    a=ink(o,int(l['x'])-6,int(l['y'])-6,int(l['x']+l['w'])+6,int(l['y']+l['h'])+6);b=ink(r,int(l['x'])-6,int(l['y'])-6,int(l['x']+l['w'])+6,int(l['y']+l['h'])+6)
    d=tuple(int(b[i]-a[i]) for i in range(4)) if a and b else None
    e=(l['fs']/g['em']-1)*100 if g else None
    print('%-34s %5s %7.1f %6s | %s'%(l['t'][:34],g['em'] if g else '-',l['fs'],('%+.0f'%e) if e is not None else '-',d))
    if e is not None:errs.append(abs(e))
    if d:off.append(max(abs(v) for v in d))
print('mean_font_error=%.1f max_font_error=%.1f worst_offset=%d'%(np.mean(errs),max(errs),max(off)))
