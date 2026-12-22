// Лицензии и авторы: каждый компонент приложения указан, у каждого есть полный текст лицензии внутри приложения;
// библиотеки и модели лежат копией в репозитории (app/vendor) и сверяются по контрольным суммам.
const L=require('./lib'),fs=require('fs'),crypto=require('crypto');
const V=L.path.join(__dirname,'..','app','vendor');
(async()=>{const{page,ok,done}=await L.open({});
 // страница открыта как file:// — отдаём файлы лицензий так же, как их отдаёт приложение
 await page.exposeFunction('licRead',n=>{const f=L.path.join(V,'licenses',n);return fs.existsSync(f)?fs.readFileSync(f,'utf8'):null});
 await page.evaluate(()=>{const f0=window.fetch;window.fetch=async(u,o)=>{const m=String(u).match(/lib\/licenses\/([^/?]+)$/);if(m){const t=await licRead(decodeURIComponent(m[1]));return t==null?new Response('',{status:404}):new Response(t)}return f0(u,o)}});
 const ids=await page.evaluate(()=>LIC.map(l=>l[0])),files=fs.readdirSync(L.path.join(V,'licenses')).map(f=>f.replace(/\.txt$/,''));
 ok('у каждого компонента есть файл лицензии, лишних файлов нет',ids.every(i=>files.includes(i))&&files.every(f=>ids.includes(f)),'('+ids.length+' / '+files.length+')');
 const man=JSON.parse(fs.readFileSync(L.path.join(V,'MANIFEST.json'),'utf8'));
 const bad=Object.entries(man.files).filter(([r,h])=>!fs.existsSync(L.path.join(V,r))||crypto.createHash('sha256').update(fs.readFileSync(L.path.join(V,r))).digest('hex')!==h);
 ok('копия библиотек и моделей в репозитории цела (контрольные суммы)',bad.length===0&&Object.keys(man.files).some(f=>/rus\.traineddata/.test(f))&&Object.keys(man.files).some(f=>/tesseract-core.*\.wasm$/.test(f)),'('+Object.keys(man.files).length+' файлов)');
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(300);
 await page.locator('#slic').click();await page.waitForTimeout(200);
 ok('в Настройках «Лицензии и авторы» — список всех компонентов',await page.evaluate(()=>document.querySelectorAll('#sc [data-l]').length===LIC.length&&/коммерческого/.test(document.getElementById('sc').innerText)));
 await page.locator('#sc [data-l="1"]').click();await page.waitForTimeout(300);
 ok('открывается полный текст лицензии (Apache 2.0 для Tesseract.js)',await page.evaluate(()=>/Apache License/.test(document.querySelector('#sc pre')?.innerText||'')));
 await page.locator('#lback').click();await page.waitForTimeout(150);
 ok('кнопка «← Ко всем лицензиям» возвращает к списку',await page.evaluate(()=>document.querySelectorAll('#sc [data-l]').length===LIC.length));
 ok('названия Word/Excel — только как совместимость форматов',await page.evaluate(()=>OFMT.some(f=>f[2]==='Таблица .xlsx (открывается в Excel)')&&OFMT.some(f=>f[2]==='Документ .docx (открывается в Word)')));
 await done()})();
