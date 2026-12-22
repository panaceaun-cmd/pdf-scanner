// Кнопка «Назад» в Android-приложении (window.appBack, вызывает MainActivity): с любого экрана — главное меню, приложение не закрывается.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({init:()=>{window.PanaceaApp={pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1',saveFile(){},clearShare(){}}}});
 const scr=()=>page.evaluate(()=>['home','cam','ed','qr','pdf'].find(x=>!document.getElementById(x).hidden));
 const back=()=>page.evaluate(()=>appBack());
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=400;c.getContext('2d').fillRect(0,0,10,10);const d=newDoc([c.toDataURL('image/jpeg')]);docs.unshift(d);persist();renderHome();openEd(d)});await page.waitForTimeout(300);
 ok('редактор фото открыт',await scr()==='ed');let r=await back();await page.waitForTimeout(200);
 ok('«Назад» в редакторе фото → главное меню (не выход)',r==='ok'&&await scr()==='home',r);
 await page.locator('#fab').click();await page.waitForTimeout(1000);r=await back();await page.waitForTimeout(200);
 ok('«Назад» в камере → главное меню',r==='ok'&&await scr()==='home');
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(200);r=await back();
 ok('«Назад» в Настройках → Документы',r==='ok'&&await page.evaluate(()=>document.querySelector('nav button.on').dataset.t==='docs'));
 await page.evaluate(()=>sheet('<h3>x</h3>'));r=await back();ok('«Назад» закрывает окно',r==='ok'&&await page.evaluate(()=>document.getElementById('sheet').hidden));
 r=await back();ok('первый «Назад» на главном: подсказка, приложение не закрывается',r==='ok');
 r=await back();ok('второй «Назад» подряд: выход',r==='exit');
 await done()})();
