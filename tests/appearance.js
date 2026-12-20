// Настройки → Оформление: стиль цвета, тёмный режим (запоминаются), сброс оформления и всех настроек.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open();
 const st=()=>page.evaluate(()=>[document.documentElement.dataset.style,document.documentElement.dataset.theme||'auto',document.querySelector('meta[name="theme-color"]').content]);
 ok('по умолчанию стиль Panacea (как баннер)',(await st())[0]==='panacea');
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(200);
 ok('в настройках 5 стилей цвета',await page.locator('#stl .sw').count()===5);
 await page.locator('#stl .sw[data-s="ocean"]').click();await page.locator('#sth').click();await page.locator('#sth').click();await page.waitForTimeout(100);
 let s=await st();ok('выбран «Океан», тёмный режим включён, цвет строки состояния сменился',s[0]==='ocean'&&s[1]==='dark'&&s[2]==='#0a3b8f',s.join(','));
 await page.evaluate(()=>{const d=newDoc(['data:image/gif;base64,R0lGODlhAQABAAAAACw=']);docs.unshift(d);persist();auto=false;localStorage.setItem('pdfs.auto','0')});await page.waitForTimeout(300);
 await page.reload();await page.waitForTimeout(600);s=await st();
 ok('после перезапуска стиль и тёмный режим сохранились',s[0]==='ocean'&&s[1]==='dark');
 await page.locator('nav button[data-t="set"]').click();await page.locator('#rsa').click();await page.waitForTimeout(100);s=await st();
 ok('«Сбросить оформление» → Panacea, как в системе',s[0]==='panacea'&&s[1]==='auto');
 ok('сброс оформления не трогает другие настройки',await page.evaluate(()=>localStorage.getItem('pdfs.auto')==='0'));
 page.once('dialog',d=>d.accept());await page.locator('#rss').click();await page.waitForTimeout(1500);
 ok('«Сбросить настройки» → автоснимок снова включён, документы на месте',await page.evaluate(()=>localStorage.getItem('pdfs.auto')===null&&auto===true&&docs.length>=1));
 await page.locator('#th').click();s=await st();ok('кнопка 🌓 в шапке переключает и запоминает режим',['dark','light'].includes(s[1])&&await page.evaluate(()=>localStorage.getItem('pdfs.theme'))===s[1]);
 await done()})();
