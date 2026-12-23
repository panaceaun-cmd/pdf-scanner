// «⚖️ Сравнить с оригиналом»: экран пополам (сверху выровненная страница, снизу снимок), увеличение и перемещение на любой половине повторяется на другой.
// Окно «Подождите, идёт распознавание текста…» видно, пока идёт распознавание.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:390,height:800}});
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,600,800);x.fillStyle='#000';x.fillRect(40,60,300,20);const u=c.toDataURL('image/jpeg');
   const d=newDoc([u]);docs.unshift(d);openEd(d);const p=d.pages[0];p.ocr={W:600,H:800,ang:0,bg:u,fit:OCRFITV,lines:[{t:'Первая строка',x:40,y:40,w:300,h:30,base:64,fs:24,sx:1,off:.9}]};p.txt='Первая строка';
   window.__slow=new Promise(r=>window.__go=r);const op=ocrPage;window.ocrPage=async q=>{await window.__slow;q.ocr=p.ocr;q.txt=p.txt}});
 // ожидание
 const pr=page.evaluate(()=>ocr(true));await page.waitForTimeout(300);
 ok('во время распознавания видно «Подождите, идёт распознавание текста…»',await page.evaluate(()=>{const w=$('owait');return w&&!w.hidden&&/Подождите, идёт распознавание текста/.test(w.textContent)}));
 await page.evaluate(()=>window.__go());await pr;await page.waitForTimeout(300);
 ok('после распознавания окно ожидания исчезает, открыт текст',await page.evaluate(()=>$('owait').hidden&&!$('sheet').hidden));
 ok('рядом с «Сохранить / Поделиться» — «⚖️ Сравнить с оригиналом»',await page.evaluate(()=>{const a=$('tx2'),b=$('tcmp');return b&&a.nextElementSibling===b}));
 await page.locator('#tcmp').click();await page.waitForTimeout(400);
 const g=()=>page.evaluate(()=>[...document.querySelectorAll('#ocmp .cmpg')].map(e=>e.style.transform));
 ok('экран пополам: сверху выровненная страница с текстом, снизу оригинал',await page.evaluate(()=>{const P=[...document.querySelectorAll('#ocmp .cmp')];return P.length===2&&P[0].querySelector('.ol')&&!P[1].querySelector('.ol')&&P[0].getBoundingClientRect().bottom<=P[1].getBoundingClientRect().top+4}));
 const pe=(k,type,id,x,y)=>page.evaluate(([k,type,id,x,y])=>{const c=document.querySelectorAll('#ocmp .cmc')[k];c.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}))},[k,type,id,x,y]);
 const box=k=>page.evaluate(k=>{const b=document.querySelectorAll('#ocmp .cmc')[k].getBoundingClientRect();return{x:b.left+b.width/2,y:b.top+b.height/2}},k);
 let r=await box(0);await pe(0,'pointerdown',1,r.x-30,r.y);await pe(0,'pointerdown',2,r.x+30,r.y);for(let i=1;i<=5;i++){await pe(0,'pointermove',1,r.x-30-i*15,r.y);await pe(0,'pointermove',2,r.x+30+i*15,r.y)}await pe(0,'pointerup',1,0,0);await pe(0,'pointerup',2,0,0);
 let t=await g();ok('увеличение верхней — нижняя увеличена так же (тот же участок)',/scale\((2\.|3)/.test(t[0])&&t[0]===t[1],t.join(' | '));
 r=await box(1);await pe(1,'pointerdown',1,r.x,r.y);for(let i=1;i<=5;i++)await pe(1,'pointermove',1,r.x-i*12,r.y-i*8);await pe(1,'pointerup',1,0,0);
 const t2=await g();ok('перемещение нижней — верхняя двигается так же',t2[0]!==t[0]&&t2[0]===t2[1],t2.join(' | '));
 for(let i=0;i<5;i++)await page.locator('#ocmp .cmp[data-k="1"] .ozb button[data-z="-"]').click();
 const t3=await g();ok('кнопки − на нижней уменьшают обе',t3[0]===t3[1]&&/scale\(1\)/.test(t3[0]),t3[0]);
 // правка на распознанной странице прямо при сравнении
 const lr=await page.evaluate(()=>{const d=document.querySelector('#ocmp .cmp[data-k="0"] .ol');const b=d.getBoundingClientRect();return{x:b.left+Math.min(20,b.width/2),y:b.top+b.height/2}});
 await pe(0,'pointerdown',1,lr.x,lr.y);await pe(0,'pointerup',1,lr.x,lr.y);await page.waitForTimeout(200);
 ok('касание строки — правка прямо на листе, в месте касания (без поля сверху)',await page.evaluate(()=>{const d=document.querySelector('#ocmp .cmp[data-k="0"] .ol');return d.isContentEditable&&document.activeElement===d&&!document.querySelector('#ocmp input')}));
 await page.keyboard.press('End');await page.keyboard.type(' ок');await page.waitForTimeout(100);
 ok('исправление сразу на месте строки',await page.evaluate(()=>document.querySelector('#ocmp .cmp[data-k="0"] .ol').textContent==='Первая строка ок'));
 await page.keyboard.press('Enter');
 ok('Enter заканчивает правку строки',await page.evaluate(()=>!document.querySelector('#ocmp .cmp[data-k="0"] .ol').isContentEditable));
 ok('«Назад» закрывает сравнение',await page.evaluate(()=>appBack()==='ok'&&!$('ocmp')&&!$('sheet').hidden));
 ok('правка сохранена: видна в окне текста и в документе',await page.evaluate(()=>[...document.querySelectorAll('#olay .ol')].some(d=>d.textContent==='Первая строка ок')&&ed.pages[0].txt.includes('Первая строка ок')));
 await done()})();
