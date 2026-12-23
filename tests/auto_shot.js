// Автоснимок на «живом» видео: лист с таблицей на ткани, кадр слегка дрожит (рука). Снимок должен сработать сам.
const L=require('./lib'),fs=require('fs'),cp=require('child_process');
if(!fs.existsSync(L.path.join(L.DATA,'fabric_1.jpg')))cp.execFileSync('python3',[L.path.join(__dirname,'fabric_make.py')],{env:{...process.env,TEST_DATA:L.DATA}});
const img='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(L.DATA,'fabric_1.jpg')).toString('base64');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800},init:`window.__IMG=${JSON.stringify(img)};
  navigator.mediaDevices.getUserMedia=async()=>{const im=new Image();im.src=window.__IMG;await im.decode();const c=document.createElement('canvas');c.width=720;c.height=960;const x=c.getContext('2d');
    let t=0;setInterval(()=>{t++;const dx=Math.sin(t/3)*5+Math.random()*4-2,dy=Math.cos(t/4)*5+Math.random()*4-2;x.fillStyle='#777';x.fillRect(0,0,720,960);x.drawImage(im,dx-10,dy-10,740,987)},66);
    return c.captureStream(15)};`});
 await page.evaluate(()=>{try{localStorage.setItem('pdfs.auto','1')}catch(e){}});
 await page.locator('#fab').click();
 let n=0,msgs=new Set();for(let i=0;i<40&&!n;i++){await page.waitForTimeout(500);const r=await page.evaluate(()=>({n:ed&&ed.pages?ed.pages.length:0,m:$('cst').textContent}));n=r.n;msgs.add(r.m)}
 console.log('   подсказки:',[...msgs].join(' | '));
 ok('рамка находит лист на дрожащем видео и автоснимок срабатывает (≤ 20 с)',n>=1,'(страниц: '+n+')');
 await done()})();
