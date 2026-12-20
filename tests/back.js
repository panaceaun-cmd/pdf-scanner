// Кнопка «Назад» на телефоне: закрывает экран/окно, а не приложение.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({url:'about:blank'});
 await page.goto(L.APP_URL);await page.waitForTimeout(500);
 const scr=()=>page.evaluate(()=>['home','cam','ed','qr','pdf'].find(x=>!document.getElementById(x).hidden));
 const back=async()=>{await page.goBack().catch(()=>{});await page.waitForTimeout(400)};
 const inApp=()=>page.url().includes('scanner.html');
 await page.locator('#fab').click();await page.waitForTimeout(1200);ok('камера открыта',await scr()==='cam');
 await back();ok('«Назад» в камере → главный экран, приложение открыто',await scr()==='home'&&inApp());
 await page.evaluate(()=>{sheet('<h3>test</h3>')});await page.waitForTimeout(100);await back();
 ok('«Назад» закрывает окно, главный экран остаётся',await page.evaluate(()=>document.getElementById('sheet').hidden)&&await scr()==='home'&&inApp());
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,300,400);const d=newDoc([c.toDataURL('image/jpeg')]);docs.unshift(d);persist();renderHome();openEd(d)});await page.waitForTimeout(500);
 ok('редактор открыт',await scr()==='ed');await back();ok('«Назад» в редакторе → главный экран',await scr()==='home'&&inApp());
 await page.evaluate(()=>openEd(docs[0]));await page.waitForTimeout(300);await page.evaluate(()=>openOut());await page.waitForTimeout(150);await back();
 ok('«Назад» закрывает окно сохранения, редактор остаётся',await page.evaluate(()=>document.getElementById('sheet').hidden)&&await scr()==='ed');
 await back();ok('второй «Назад» закрывает редактор',await scr()==='home');
 await back();ok('первый «Назад» на главном: остаёмся в приложении (подсказка)',inApp());
 await back();ok('второй «Назад» на главном: выход',page.url()==='about:blank');
 await done()})();
