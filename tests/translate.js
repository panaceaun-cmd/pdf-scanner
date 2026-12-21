// Перевод распознанного текста (ML Kit в приложении; здесь — мок моста PanaceaApp.translate).
const L=require('./lib');
const init=()=>{window.__tr=[];const D={'Привет мир':'Hello world','Итого':'Total','Цена 25 €':'Price 25 €'};
  window.PanaceaApp={saveFile:()=>{},clearShare:()=>{},addShare:()=>{},share:()=>{},pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.9',checkUpdate:()=>{},openSettings:()=>{},
    translate:(id,js,s,t)=>{__tr.push([s,t]);const a=JSON.parse(js);setTimeout(()=>{nativeTrMsg(id,'Готовлю перевод…');nativeTr(id,true,JSON.stringify(a.map(x=>D[x]||x)),s==='auto'?'ru':s)},80)},
    trDownload:(id,s,t)=>{__tr.push(['dl',s,t]);setTimeout(()=>nativeTrMsg(id,'Готово: языки скачаны'),50)}}};
(async()=>{const{page,ok,done}=await L.open({init,wait:1200});
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(300);
 const st=await page.evaluate(()=>({s:document.getElementById('trs').options.length,t:document.getElementById('trt').options.length,v:[trs.value,trt.value],a:trs.options[0].value,note:/вручную, переводятся быстрее/.test(document.body.innerText)}));
 ok('в Настройках «Язык оригинала»: Авто + 59 языков, «Язык перевода»: 59 языков',st.s===60&&st.t===59&&st.a==='auto','('+st.s+'/'+st.t+')');
 ok('по умолчанию Авто → Русский, есть комментарий «выбранные вручную переводятся быстрее»',st.v[0]==='auto'&&st.v[1]==='ru'&&st.note);
 await page.evaluate(()=>{__tr.length=0});
 await page.selectOption('#trt','en');await page.reload();await page.waitForTimeout(1200);await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(300);
 ok('выбор языка перевода сохраняется после перезапуска',await page.evaluate(()=>trt.value==='en'&&trTgt==='en'));
 ok('при запуске пакеты не скачиваются (только после ручного выбора)',await page.evaluate(()=>!__tr.some(x=>x[0]==='dl')));
 await page.selectOption('#trs','auto');await page.waitForTimeout(150);
 ok('выбор «Авто» ничего не скачивает',await page.evaluate(()=>!__tr.some(x=>x[0]==='dl')));
 await page.selectOption('#trs','ru');await page.waitForTimeout(200);
 ok('ручной выбор языка оригинала сам скачивает его пакет и показывает «Готово»',await page.evaluate(()=>__tr.some(x=>x[0]==='dl'&&x[1]==='ru')&&/✅ Готово/.test(trst.textContent)));
 await page.selectOption('#trt','de');await page.waitForTimeout(200);
 ok('ручной выбор языка перевода сам скачивает его пакет',await page.evaluate(()=>__tr.some(x=>x[0]==='dl'&&x[1]==='de')));
 await page.evaluate(()=>{trt.value='en';trt.onchange()});
 await page.evaluate(()=>{const mk=(t,y)=>({t,x:50,y,w:300,h:30,base:y+24,fs:30,off:.8,sx:1,b:0});
   const c=document.createElement('canvas');c.width=1000;c.height=1414;const u=c.toDataURL();
   window.__p={view:u,txt:'Привет мир\nИтого\nЦена 25 €',ocr:{W:1000,H:1414,rules:[],bg:null,lines:[mk('Привет мир',100),mk('Итого',200),mk('Цена 25 €',300)]}};
   ed={name:'Проба',pages:[__p]};showOcr(__p)});await page.waitForTimeout(300);
 await page.locator('#ttl').click();await page.waitForTimeout(500);
 const r=await page.evaluate(()=>({h:document.querySelector('.sheet h3,h3').textContent,ls:[...document.querySelectorAll('#olay .ol')].map(d=>d.innerText),pos:[...document.querySelectorAll('#olay .ol')].map(d=>d.style.top),orig:__p.ocr.lines.map(l=>l.t).join('|'),tr:__tr.filter(x=>x[0]!=='dl').pop()}));
 ok('«🌐 Перевести»: строки переведены и стоят на тех же местах',r.ls.join('|')==='Hello world|Total|Price 25 €'&&r.pos.length===3,'('+r.ls.join('|')+')');
 ok('заголовок показывает языки, оригинал не испорчен',/Русский → Английский/.test(r.h)&&r.orig==='Привет мир|Итого|Цена 25 €'&&r.tr[0]==='ru'&&r.tr[1]==='en');
 await page.evaluate(()=>{document.querySelector('#olay .ol').innerText='Hello, world!'});await page.locator('#ts').click();
 ok('перевод можно править, правка сохраняется в переводе',await page.evaluate(()=>__p.ocrTr.ocr.lines[0].t==='Hello, world!'&&__p.ocrTr.txt.startsWith('Hello, world!')));
 await page.locator('#tbk').click();await page.waitForTimeout(200);
 ok('«↩ Оригинал» возвращает распознанный текст',await page.evaluate(()=>[...document.querySelectorAll('#olay .ol')].map(d=>d.innerText).join('|')==='Привет мир|Итого|Цена 25 €'));
 await page.locator('#tx2').click();await page.waitForTimeout(200);
 ok('сохранение / «Поделиться» доступно (PDF, Word, JPEG, TXT)',await page.evaluate(()=>/Word|DOCX/i.test(document.body.innerText)&&/TXT|Блокнот/i.test(document.body.innerText)));
 await done()})();
