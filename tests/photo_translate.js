// «Перевести»: вывеска/объявление на фото — надписи находятся и перевод пишется прямо на снимке; документ — как «Распознать текст» + перевод.
// QR-код на открытом снимке сразу предлагает перейти по ссылке; «Из файла» — выбор: галерея (фото и скриншоты) или файлы; настройки языка.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');
cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
const init=()=>{try{localStorage.setItem('pdfs.ui','ru');localStorage.setItem('pdfs.ocrlang','eng')}catch(e){}window.__have=[];
  window.PanaceaApp={saveFile:()=>{},clearShare:()=>{},addShare:()=>{},share:()=>{},pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.75',checkUpdate:()=>{},openSettings:()=>{},selfUpdate:()=>true,
    tmHave:()=>JSON.stringify(__have),tmGet:(id)=>setTimeout(()=>nativeTmDone(id,true,''),30)}};
(async()=>{await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({init,url,wait:1500});
 // настройки
 const st=await page.evaluate(()=>{const rows=[...document.querySelectorAll('.srow')].filter(r=>r.offsetParent!==null||true).map(r=>r.innerText);
   return{sol:document.getElementById('sol').hidden,rec:rows.some(t=>/^Язык распознавания/.test(t)&&document.getElementById('trs').closest('.srow').innerText.startsWith('Язык распознавания')),orig:rows.some(t=>/Язык оригинала/.test(t)),lang:ocrLang}});
 ok('настройки: кнопки RU+EN+ES нет, выбор языка называется «Язык распознавания», «Язык оригинала» нет',st.sol&&st.rec&&!st.orig,JSON.stringify(st));
 ok('распознавание всегда RU+EN+ES (старый выбор «только EN» не ухудшает точность)',st.lang==='rus+eng+spa');
 // фото вывески: синий фон, белые и жёлтые буквы, наклонный шрифт
 await page.evaluate(()=>{const W=1400,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#123f8c');g.addColorStop(1,'#0b2a63');x.fillStyle=g;x.fillRect(0,0,W,H);
   x.fillStyle='#fff';x.font='italic 700 96px "DejaVu Serif",serif';x.fillText('Salida de emergencia',110,260);x.fillStyle='#ffd21f';x.font='700 70px "DejaVu Sans",sans-serif';x.fillText('Horario de apertura',110,480);
   x.fillStyle='#fff';x.font='60px "DejaVu Sans",sans-serif';x.fillText('Lunes a viernes',110,650);
   const u=c.toDataURL('image/jpeg',.92);window.__p={orig:u,src:u,view:u,q:null,f:'orig',txt:''};ed={name:'Вывеска',pages:[__p]};pi=0;trSrc='auto';trTgt='ru'});
 const t0=Date.now();await page.evaluate(()=>trNow());
 await page.waitForFunction(()=>window.__p.phTr||/не найдены|Перевод:/.test(document.body.innerText),null,{timeout:300000}).catch(()=>{});
 const r=await page.evaluate(async()=>{const t=__p.phTr;if(!t)return{err:document.body.innerText.slice(-200)};const im=await loadImg(t.img),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
   // на месте английского/испанского текста: фон синий, есть светлые буквы перевода
   const reg=(x0,y0,x1,y1)=>{const d=x.getImageData(x0,y0,x1-x0,y1-y0).data;let lt=0,bl=0;for(let i=0;i<d.length;i+=4){if(d[i]>200&&d[i+1]>180)lt++;if(d[i+2]>70&&d[i]<60)bl++}return{lt:lt/(d.length/4),bl:bl/(d.length/4)}};
   return{src:t.src,tr:t.tr,det:t.det,r1:reg(110,180,1250,280),sheet:document.querySelector('#sc h3')&&document.querySelector('#sc h3').textContent}});
 console.log('   ',JSON.stringify(r.src),'→',JSON.stringify(r.tr),' —',Date.now()-t0,'мс');
 ok('фото (не документ) определено само, надписи найдены: белые, жёлтые и наклонные буквы',r.src&&r.src.some(t=>/emergencia/i.test(t))&&r.src.some(t=>/Horario/i.test(t))&&r.src.some(t=>/viernes/i.test(t)),JSON.stringify(r.src||r.err));
 ok('перевод на русский (язык из настроек), окно «🌐 Перевод: Испанский → Русский»',r.tr&&r.tr.every(t=>/[а-яё]/i.test(t))&&/Испанский → Русский/.test(r.sheet||''),JSON.stringify(r.tr));
 
 ok('перевод написан прямо на снимке на месте надписи: фон остался синим, буквы светлые',r.r1&&r.r1.bl>.5&&r.r1.lt>.03&&r.r1.lt<.5,JSON.stringify(r.r1));
 await page.click('#pta');
 ok('«➕ Добавить страницей» — перевод следующей страницей документа',await page.evaluate(()=>ed.pages.length===2&&pi===1&&ed.pages[1].view===__p.phTr.img));
 // QR на снимке из галереи
 const b64=fs.readFileSync(path.join(__dirname,'qr_menu.jpg')).toString('base64');
 await page.evaluate(async b=>{await qrScanImgs(['data:image/jpeg;base64,'+b])},b64);
 const q=await page.evaluate(()=>{const b=document.getElementById('qrban');return b?{t:b.innerText,go:!!document.getElementById('qbo')}:null});
 ok('QR-код на открытом снимке: сразу «QR-ссылка … Перейти»',q&&/example\.com\/menu/.test(q.t)&&q.go,JSON.stringify(q));
 // «Из файла»: выбор галерея / файлы
 await page.evaluate(()=>{show('ed');pickSrc('add')});
 const ps=await page.evaluate(()=>({a:!!document.getElementById('ps1')&&/скриншоты/i.test(document.getElementById('ps1').innerText),b:!!document.getElementById('ps2')}));
 let acc='';await page.exposeFunction('__acc',a=>{acc=a});await page.evaluate(()=>{const f=document.getElementById('fin');f.click=()=>__acc(f.accept);document.getElementById('ps1').click()});await page.waitForTimeout(100);
 ok('«Из файла»: «🖼 Фото и скриншоты» (галерея, только картинки) и «📁 Файлы»',ps.a&&ps.b&&acc==='image/*',JSON.stringify(ps)+' '+acc);
 srv.close();await done()})();
