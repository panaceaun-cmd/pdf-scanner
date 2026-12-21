// Камера без разрешения (или запрет запомнен в Chrome): сразу съёмка камерой телефона, без настроек и окон.
// Также QR-сканер: без камеры QR распознаётся с фото.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open();
 let chooser=0,act=[];page.on('filechooser',async fc=>{chooser++;act.push(await page.evaluate(()=>document.getElementById('cin').dataset.act));await fc.setFiles(L.path.join(L.DATA,'A2.jpg'))});
 const deny=()=>page.evaluate(()=>{window._gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('denied','NotAllowedError'))});
 await deny();await page.locator('#fab').click();await page.waitForTimeout(2500);
 ok('нет разрешения → сразу открылась камера телефона (без окон с настройками)',chooser===1&&act[0]==='camsys'&&await page.evaluate(()=>document.getElementById('sheet').hidden),act.join());
 ok('снимок добавлен, остаёмся на экране съёмки, кнопка «Снять ещё»',await page.evaluate(()=>!document.getElementById('cam').hidden&&ed.pages.length===1&&!document.getElementById('sysc').hidden&&/ещё/.test(document.getElementById('sysb').textContent)&&document.getElementById('cc').textContent==='1'));
 await page.locator('#shut').click();await page.waitForTimeout(2500);
 ok('большая кнопка затвора тоже снимает камерой телефона → 2 страницы',chooser===2&&await page.evaluate(()=>ed.pages.length===2));
 await page.locator('#cdone').click();await page.waitForTimeout(500);
 ok('«Готово» → редактор с 2 страницами',await page.evaluate(()=>!document.getElementById('ed').hidden&&ed.pages.length===2));
 await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=window._gum;navigator.permissions.query=async()=>({state:'denied'});show('home')});
 await page.locator('#fab').click();await page.waitForTimeout(2500);
 ok('запрет запомнен в Chrome → камера телефона открывается сразу, без попытки живой камеры',chooser===3&&await page.evaluate(()=>!stream&&sysCam));
 await page.evaluate(()=>{stopCam();show('home');navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('d','NotAllowedError'))});
 page.removeAllListeners('filechooser');let qa='';page.on('filechooser',async fc=>{qa=await page.evaluate(()=>document.getElementById('cin').dataset.act);await fc.setFiles(L.path.join(L.DATA,'A2.jpg'))});
 await page.locator('#qrb').click();await page.waitForTimeout(1500);
 ok('QR без камеры → фото QR-кода камерой телефона',qa==='qrimg');
 ok('на фото без QR → понятное окно «QR-код не найден» с повтором',await page.evaluate(()=>!document.getElementById('sheet').hidden&&/не найден/.test(document.getElementById('sc').textContent)&&!!document.getElementById('qp1')));
 await done()})();
