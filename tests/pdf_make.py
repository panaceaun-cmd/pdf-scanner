import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from pypdf import PdfReader,PdfWriter
from PIL import Image,ImageDraw
D=os.environ.get('TEST_DATA','/tmp/hf_test');os.makedirs(D,exist_ok=True)
c=canvas.Canvas(D+'/base.pdf',pagesize=A4)
for p in range(2):
    c.setFont('Helvetica-Bold',14)
    for i in range(48):c.drawString(40,A4[1]-40-i*16,'Line %d  The quick brown fox jumps over the lazy dog 0123456789 page %d'%(i,p+1))
    c.showPage()
c.save()
r=PdfReader(D+'/base.pdf');w=PdfWriter()
for i,pg in enumerate(r.pages):
    if i==1:pg.rotate(90)
    w.add_page(pg)
w.write(open(D+'/t.pdf','wb'))
im=Image.new('RGBA',(400,160),(0,0,0,0));d=ImageDraw.Draw(im);d.rectangle([0,0,399,159],outline=(220,0,0,255),width=10);d.line([20,20,380,140],fill=(0,0,200,255),width=12);im.save(D+'/sig.png')
