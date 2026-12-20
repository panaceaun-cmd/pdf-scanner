// Камера без разрешения: понятное окно с советами и кнопки «Повторить» / «Системная камера».
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open();
 const deny=()=>page.evaluate(()=>{window._gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('denied','NotAllowedError'))});
 const allow=()=>page.evaluate(()=>{navigator.mediaDevices.getUserMedia=window._gum});
 const sheetShown=()=>page.evaluate(()=>!document.getElementById('sheet').hidden&&!!document.getElementById('cr1'));
 await deny();await page.locator('#fab').click();await page.waitForTimeout(500);
 ok('нет разрешения → окно «Нет доступа к камере» с советами',await sheetShown()&&await page.evaluate(()=>/плавающие/.test(document.getElementById('sc').textContent)));
 ok('системная камера не открывается сама',await page.evaluate(()=>document.getElementById('cin').dataset.act!=='camf'));
 await allow();await page.locator('#cr1').click();await page.waitForTimeout(1200);
 ok('«Повторить» после разрешения → камера работает',await page.evaluate(()=>document.getElementById('sheet').hidden&&!document.getElementById('cam').hidden&&!!document.getElementById('vid').srcObject));
 await page.evaluate(()=>{stopCam();show('home')});await deny();
 await page.locator('#qrb').click();await page.waitForTimeout(500);
 ok('QR-сканер без разрешения → то же окно с «Повторить»',await sheetShown());
 await done()})();
