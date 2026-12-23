// Стрелки ↶ (отменить) и ↷ (вернуть) сверху слева: в редакторе фото и в окне распознанного текста.
const L=require('./lib'),fs=require('fs');
(async()=>{const{page,ok,done}=await L.open({});
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,300,400);x.fillStyle='#000';x.fillRect(20,20,120,30);
   const d=newDoc([c.toDataURL('image/jpeg'),c.toDataURL('image/png')]);docs.unshift(d);persist();renderHome();openEd(d)});await page.waitForTimeout(800);
 const st=()=>page.evaluate(()=>({n:ed.pages.length,v:ed.pages.map(p=>p.view.length),f:ed.pages.map(p=>p.f),u:$('eun').disabled,r:$('ere').disabled}));
 const pos=await page.evaluate(()=>{const h=$('ed').querySelector('header'),b=[...h.children].filter(e=>!e.hidden);return b.slice(0,3).map(e=>e.id)});
 ok('стрелки ↶ ↷ сверху слева, сразу после «Назад»',pos.join()==='eb,eun,ere',pos.join());
 let s0=await st();ok('в начале отменять и возвращать нечего',s0.u&&s0.r);
 await page.locator('#rot').click();await page.waitForTimeout(1200);const s1=await st();
 ok('после поворота можно отменить',!s1.u&&s1.r&&s1.v[0]!==s0.v[0]);
 await page.locator('#delp').click();await page.waitForTimeout(500);const s2=await st();ok('удаление страницы',s2.n===1);
 await page.locator('#eun').click();await page.waitForTimeout(500);let s=await st();ok('↶ возвращает удалённую страницу',s.n===2&&!s.r);
 await page.locator('#eun').click();await page.waitForTimeout(500);s=await st();ok('↶ ещё раз отменяет поворот',s.n===2&&s.v[0]===s0.v[0]&&s.u);
 await page.locator('#ere').click();await page.waitForTimeout(500);s=await st();ok('↷ возвращает поворот',s.v[0]===s1.v[0]);
 await page.locator('#ere').click();await page.waitForTimeout(500);s=await st();ok('↷ возвращает удаление',s.n===1&&s.r);
 ok('изменения сохранены в документе',await page.evaluate(()=>docs[0]===ed&&docs[0].pages.length===1));
 // окно текста
 await page.evaluate(()=>{const p=ed.pages[0];p.ocr={W:300,H:400,ang:0,bg:null,lines:[{t:'Первая строка',x:20,y:20,w:150,h:20,base:36,fs:16,sx:1,off:0},{t:'Вторая строка',x:20,y:60,w:150,h:20,base:76,fs:16,sx:1,off:0}]};p.txt='Первая строка\nВторая строка';showOcr(p)});await page.waitForTimeout(400);
 ok('в окне текста тоже есть ↶ ↷ слева от заголовка',await page.evaluate(()=>{const u=$('oun'),h=document.querySelector('#sc h3');return u&&$('ore')&&u.getBoundingClientRect().x<h.getBoundingClientRect().x&&u.disabled}));
 await page.locator('#vt').click();await page.locator('#tx').fill('Первая строка\nИсправлено');await page.waitForTimeout(700);
 ok('после правки можно отменить',await page.evaluate(()=>!$('oun').disabled));
 await page.locator('#oun').click();ok('↶ отменяет правку строки',await page.evaluate(()=>$('tx').value==='Первая строка\nВторая строка'&&!$('ore').disabled));
 await page.locator('#ore').click();ok('↷ возвращает правку',await page.evaluate(()=>$('tx').value==='Первая строка\nИсправлено'));
 await page.locator('#vl').click();await page.locator('#oun').click();
 ok('↶ в виде «Макет» меняет строку на листе',await page.evaluate(()=>[...document.querySelectorAll('#olay .ol')].some(d=>d.textContent==='Вторая строка')));
 await done()})();
