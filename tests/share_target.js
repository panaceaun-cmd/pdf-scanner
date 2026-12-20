// Приём файлов через «Поделиться»: service worker принимает POST /share-target, страница открывает файл. Нужна сборка: ./build_test.sh
const L=require('./lib'),http=require('http'),path=require('path'),fs=require('fs');
const DIST='/tmp/hf_build/dist';if(!fs.existsSync(DIST+'/index.html')){console.log('SKIP: сначала выполните tests/build_test.sh');process.exit(0)}
const types={'.html':'text/html','.js':'application/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p==='/')p='/index.html';const f=path.join(DIST,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});r.end(d)})});
srv.listen(0,async()=>{const port=srv.address().port,url='http://localhost:'+port+'/index.html';
 const{page,ok,done}=await L.open({url,viewport:{width:360,height:740},wait:800});
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:10000}).catch(()=>{});
 ok('service worker управляет страницей',await page.evaluate(()=>!!navigator.serviceWorker.controller));
 ok('подсказка «Установить» видна во вкладке браузера (офлайн-сборка)',await page.locator('#ibn').isVisible());
 await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=600;c.height=800;const x=c.getContext('2d');x.fillStyle='#eee';x.fillRect(0,0,600,800);x.fillStyle='#000';x.fillRect(50,50,400,20);
  const b=await new Promise(r=>c.toBlob(r,'image/png'));const fd=new FormData();fd.append('files',new File([b],'Фото документа.png',{type:'image/png'}));await fetch('./share-target',{method:'POST',body:fd})});
 await page.goto(url+'?shared=1');await page.waitForTimeout(1500);
 ok('отправленная картинка открылась как скан-документ',await page.evaluate(()=>!document.getElementById('ed').hidden&&ed.pages.length===1));
 ok('«?shared=» убран из адреса',!page.url().includes('shared='));
 await page.goto(url);await page.waitForTimeout(500);
 const pdf=fs.existsSync(L.path.join(L.DATA,'t.pdf'))?fs.readFileSync(L.path.join(L.DATA,'t.pdf')).toString('base64'):Buffer.from('%PDF-1.4\n%%EOF').toString('base64');
 await page.evaluate(async b64=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const fd=new FormData();fd.append('files',new File([u],'Файл.pdf',{type:'application/pdf'}));await fetch('./share-target',{method:'POST',body:fd})},pdf);
 await page.goto(url+'?shared=1');await page.waitForTimeout(1200);
 const t=await page.evaluate(()=>({v:!document.getElementById('sheet').hidden,s:document.getElementById('sc').innerText}));
 ok('для PDF предлагается «Открыть и править» или «Импортировать»',t.v&&/Файл\.pdf/.test(t.s)&&/Открыть и править PDF/.test(t.s)&&/Импортировать/.test(t.s));
 await done();srv.close()});
