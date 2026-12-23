// Окно распознанного текста: увеличение двумя пальцами, перемещение одним/двумя пальцами, кнопки −/+, двойное касание; касание без движения — правка строки.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:390,height:800}});
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,600,800);const u=c.toDataURL('image/jpeg');
   const d=newDoc([u]);docs.unshift(d);openEd(d);const p=d.pages[0];p.ocr={W:600,H:800,ang:0,bg:null,fit:OCRFITV,lines:[{t:'Первая строка',x:40,y:40,w:300,h:30,base:64,fs:24,sx:1,off:.9},{t:'Вторая строка',x:40,y:400,w:300,h:30,base:424,fs:24,sx:1,off:.9}]};p.txt='Первая строка\nВторая строка';showOcr(p)});
 await page.waitForTimeout(400);
 const st=()=>page.evaluate(()=>{const w=document.querySelector('.ozw'),l=$('olay');return{z:w._zoom.z,tr:l.style.transform,txt:document.querySelector('.ozb span').textContent}});
 ok('лист в окне с увеличением, кнопки − 100% +',await page.evaluate(()=>!!document.querySelector('.ozw #olay')&&document.querySelector('.ozb span').textContent==='100%'));
 const pe=(type,id,x,y)=>page.evaluate(([type,id,x,y])=>{const w=document.querySelector('.ozw');w.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch',isPrimary:id===1}))},[type,id,x,y]);
 const r=await page.evaluate(()=>{const b=document.querySelector('.ozw').getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}});
 await pe('pointerdown',1,r.x-40,r.y);await pe('pointerdown',2,r.x+40,r.y);
 for(let i=1;i<=5;i++){await pe('pointermove',1,r.x-40-i*16,r.y);await pe('pointermove',2,r.x+40+i*16,r.y)}
 await pe('pointerup',1,r.x-120,r.y);await pe('pointerup',2,r.x+120,r.y);
 let s=await st();ok('два пальца раздвинули — лист увеличен',s.z>2.5&&/scale/.test(s.tr),JSON.stringify(s));
 const tr1=s.tr;await pe('pointerdown',1,r.x,r.y);for(let i=1;i<=5;i++)await pe('pointermove',1,r.x+i*10,r.y+i*10);await pe('pointerup',1,r.x+50,r.y+50);
 s=await st();ok('один палец двигает увеличенный лист',s.tr!==tr1&&s.z>2.5,s.tr);
 await page.locator('.ozb button[data-z="-"]').click();await page.locator('.ozb button[data-z="-"]').click();await page.locator('.ozb button[data-z="-"]').click();await page.locator('.ozb button[data-z="-"]').click();
 s=await st();ok('кнопка − возвращает к 100%',s.z===1&&s.txt==='100%');
 await page.locator('.ozb button[data-z="+"]').click();s=await st();ok('кнопка + увеличивает',s.z>1.4);await page.evaluate(()=>document.querySelector('.ozw')._zoom.reset());
 await pe('pointerdown',1,r.x,r.y);await pe('pointerup',1,r.x,r.y);await pe('pointerdown',1,r.x,r.y);await pe('pointerup',1,r.x,r.y);
 s=await st();ok('двойное касание — увеличение ×2,5',Math.abs(s.z-2.5)<.01);
 await page.evaluate(()=>document.querySelector('.ozw')._zoom.reset());
 await page.locator('#olay .ol').first().click();
 ok('короткое касание строки открывает её на правку',await page.evaluate(()=>!$('oebar').hidden&&$('oein').value==='Первая строка'));
 await done()})();
