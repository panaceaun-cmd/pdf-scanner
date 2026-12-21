// Собственное Android-приложение (мост PanaceaApp): сохранение, «Поделиться», приём файлов, живая камера без проверки Chrome.
const L=require('./lib');
const init=()=>{const log=[];window.__log=log;const pend=[{n:'входящий.png',t:'image/png',d:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='}];
  window.PanaceaApp={saveFile:(b,n,t)=>log.push(['save',n,t,b.length]),clearShare:()=>log.push(['clear']),addShare:(b,n,t)=>log.push(['add',n,t,b.length]),share:t=>log.push(['share',t]),
    pendingCount:()=>pend.length,cameraState:()=>window.__cam||'granted',version:()=>'1.9',checkUpdate:()=>{log.push(['upd']);setTimeout(()=>window.nativeLog('Установлена последняя версия'),50)},openSettings:()=>log.push(['settings']),pendingName:i=>pend[i].n,pendingType:i=>pend[i].t,pendingData:i=>pend[i].d,clearPending:()=>{pend.length=0;log.push(['cleared'])}};
  navigator.permissions.query=async()=>({state:'denied'})};
(async()=>{const{page,ok,done}=await L.open({init,wait:1500});
 const log=()=>page.evaluate(()=>window.__log);
 ok('при запуске приложение забрало входящий файл и открыло документ',await page.evaluate(()=>!document.getElementById('ed').hidden&&ed.pages.length===1&&__log.some(x=>x[0]==='cleared')));
 await page.evaluate(()=>dl(new Blob(['abc'],{type:'text/plain'}),'проба.txt'));await page.waitForTimeout(300);
 ok('сохранение идёт через приложение (в «Загрузки»)',(await log()).some(x=>x[0]==='save'&&x[1]==='проба.txt'&&x[2]==='text/plain'&&x[3]>0));
 await page.evaluate(async()=>{await shareFiles([new File(['%PDF'],'док.pdf',{type:'application/pdf'})],'Док')});
 const l=await log();ok('«Поделиться» идёт через приложение',l.some(x=>x[0]==='add'&&x[1]==='док.pdf')&&l.some(x=>x[0]==='share'&&x[1]==='Док'));
 await page.evaluate(()=>{goHome()});await page.locator('#fab').click();await page.waitForTimeout(1500);
 ok('в приложении живая камера запускается (запрет Chrome не мешает) → автоснимок работает',await page.evaluate(()=>camOn&&!sysCam&&document.getElementById('vid').videoWidth>0));
 await page.evaluate(()=>{stopCam();show('home');window.__cam='denied';window._g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('d','NotAllowedError'))});
 await page.locator('#fab').click();await page.waitForTimeout(1200);
 ok('в приложении без разрешения: кнопка «Разрешить камеру» открывает страницу разрешений Android',await page.evaluate(()=>/Разрешить камеру/.test(document.getElementById('sysf').textContent))&&(await page.locator('#sysf').click(),(await log()).some(x=>x[0]==='settings')));
 await page.evaluate(()=>{window.__cam='granted';navigator.mediaDevices.getUserMedia=window._g;nativeResume()});await page.waitForTimeout(1800);
 ok('после возврата из настроек камера с автоснимком включается сама',await page.evaluate(()=>camOn&&!sysCam&&document.getElementById('sysc').hidden));
 ok('в приложении: версия приложения в настройках, нет предложения «Установить» из браузера',await page.evaluate(()=>/приложение 1\.9/.test(document.getElementById('sver').textContent)&&document.getElementById('ibn').hidden));
 await page.evaluate(()=>{stopCam();show('home')});await page.locator('nav button[data-t="set"]').click();await page.locator('#upd').click();await page.waitForTimeout(400);
 ok('«Обновить программу» в приложении проверяет новую сборку через приложение (GitHub)',(await log()).some(x=>x[0]==='upd')&&await page.evaluate(()=>/последняя версия/.test(document.getElementById('ulog').textContent)));
 await done()})();
