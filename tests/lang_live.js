// Язык меню меняется сразу (без перезапуска) и в любую сторону, в раскладке «как в приложении» (словари из lib/i18n).
const L=require('./lib'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');if(!fs.existsSync(path.join(D,'lib/i18n/de.json'))){console.log('SKIP: сначала node app/setup.js');process.exit(0)}
const T={js:'text/javascript',html:'text/html',json:'application/json',wasm:'application/wasm',ttf:'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join(D,decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,''));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
(async()=>{await new Promise(r=>srv.listening?r():srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({url,wait:1200,viewport:{width:390,height:800},init:()=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.setItem('pdfs.ui','ru')}window.PanaceaApp={pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.x',saveFile(){},clearShare(){},addShare(){},share(){},clearPending(){}}}});
 let nav=0;page.on('framenavigated',()=>nav++);
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(300);
 const txt=()=>page.evaluate(()=>document.querySelector('nav').innerText.replace(/\s+/g,' ')+' | '+$('upd').textContent);
 const exp={de:/Dokumente.*Einstellungen.*aktualisieren/,es:/Documentos.*Ajustes.*Actualizar/,uk:/Документи.*Налаштування/,ru:/Документы.*Настройки.*Обновить программу/,en:/Documents.*Settings.*Update/};
 for(const l of['de','es','uk','ru','en']){await page.selectOption('#uil',l);await page.waitForTimeout(700);const t=await txt();ok('язык меню «'+l+'» включается сразу',exp[l].test(t),t)}
 ok('без перезапуска страницы',nav===0,String(nav));
 await page.reload();await page.waitForTimeout(1500);const nt=await page.evaluate(()=>[localStorage.getItem('pdfs.ui'),UIL,document.querySelector('nav').innerText.replace(/\s+/g,' ')].join(' | '));ok('после перезапуска язык сохраняется (en)',/Documents.*Tools/.test(nt),nt);
 await done();srv.close()})();
