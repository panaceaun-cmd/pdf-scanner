// Живая камера недоступна (Chrome запретил): камера телефона САМА не открывается; на экране причина,
// кнопка «Скачать приложение с автосъёмкой» и запасная «Снять камерой телефона». Переключатель «Автосъёмка | Вручную».
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open();
 let chooser=0;page.on('filechooser',async fc=>{chooser++;await fc.setFiles(L.path.join(L.DATA,'A2.jpg'))});
 await page.evaluate(()=>{window._gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('denied','NotAllowedError'))});
 await page.locator('#fab').click();await page.waitForTimeout(1200);
 ok('нет разрешения → обычная камера телефона сама НЕ открывается',chooser===0);
 ok('на экране причина и кнопка «Скачать приложение с автосъёмкой»',await page.evaluate(()=>!document.getElementById('sysc').hidden&&/в приложении/.test(document.getElementById('syst').textContent)&&/Скачать приложение/.test(document.getElementById('sysf').textContent)&&/NotAllowedError/.test(document.getElementById('sysd').textContent)));
 ok('наверху переключатель «⚡ Автосъёмка | ✋ Вручную», выбрана автосъёмка',await page.evaluate(()=>[...document.querySelectorAll('#cmode button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')).join('|')==='⚡ Автосъёмка*|✋ Вручную'));
 await page.locator('#sysb').click();await page.waitForTimeout(2500);
 ok('«Снять камерой телефона» → снимок добавлен, остаёмся на экране съёмки',chooser===1&&await page.evaluate(()=>!document.getElementById('cam').hidden&&ed.pages.length===1&&/ещё/.test(document.getElementById('sysb').textContent)));
 await page.locator('#shut').click();await page.waitForTimeout(2500);
 ok('большая кнопка затвора тоже снимает → 2 страницы',chooser===2&&await page.evaluate(()=>ed.pages.length===2));
 await page.locator('#cmode [data-m="0"]').click();
 ok('«Вручную» выбирается и сохраняется в настройках',await page.evaluate(()=>!auto&&localStorage.getItem('pdfs.auto')==='0'&&document.getElementById('sau').textContent==='Выключен'));
 await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=window._gum});await page.locator('#cmode [data-m="1"]').click();await page.waitForTimeout(1800);
 ok('«Автосъёмка» при доступной камере включает живую камеру с автоснимком',await page.evaluate(()=>auto&&camOn&&!sysCam&&document.getElementById('sysc').hidden&&document.getElementById('vid').videoWidth>0));
 await page.locator('#cdone').click();await page.waitForTimeout(500);
 ok('«Готово» → редактор с 2 страницами',await page.evaluate(()=>!document.getElementById('ed').hidden&&ed.pages.length===2));
 await page.evaluate(()=>{navigator.permissions.query=async()=>({state:'denied'});show('home')});
 await page.locator('#fab').click();await page.waitForTimeout(1200);
 ok('запрет запомнен в Chrome → сразу экран с причиной, без попытки камеры',await page.evaluate(()=>!stream&&sysCam&&/ChromeDenied/.test(document.getElementById('sysd').textContent)));
 await page.evaluate(()=>{stopCam();show('home');navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('d','NotAllowedError'))});
 page.removeAllListeners('filechooser');let qa='';page.on('filechooser',async fc=>{qa=await page.evaluate(()=>document.getElementById('cin').dataset.act);await fc.setFiles(L.path.join(L.DATA,'A2.jpg'))});
 await page.locator('#qrb').click();await page.waitForTimeout(1500);
 ok('QR без камеры → фото QR-кода камерой телефона',qa==='qrimg');
 ok('на фото без QR → окно «QR-код не найден» с повтором',await page.evaluate(()=>!document.getElementById('sheet').hidden&&/не найден/.test(document.getElementById('sc').textContent)&&!!document.getElementById('qp1')));
 await done()})();
