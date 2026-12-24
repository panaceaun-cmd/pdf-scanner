// Настоящее распознавание (tesseract.js) в раскладке «как в APK»: модели распакованы и без «.gz»,
// режим Android-приложения (PanaceaApp). Ловит «пустое окно» из-за ненайденных файлов.
// Нужен npm (сборка настоящей офлайн-версии); без него — SKIP.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),zlib=require('zlib'),path=require('path');
const B='/tmp/hf_real',APK='/tmp/hf_apk/pdf-scanner-app';
try{fs.rmSync(B,{recursive:true,force:true});fs.cpSync(path.join(L.ROOT,'app'),B,{recursive:true});cp.execFileSync('node',['setup.js'],{cwd:B,stdio:'ignore',timeout:600000})}catch(e){console.log('SKIP: нет npm для настоящей сборки');process.exit(0)}
const langs=fs.readdirSync(path.join(B,'dist/lib/lang')).filter(f=>f.endsWith('.gz'));if(!langs.length){console.log('SKIP: языковые модели не скачались');process.exit(0)}
fs.rmSync('/tmp/hf_apk',{recursive:true,force:true});fs.cpSync(path.join(B,'dist'),APK,{recursive:true});
for(const f of langs){const p=path.join(APK,'lib/lang',f);fs.writeFileSync(p.slice(0,-3),zlib.gunzipSync(fs.readFileSync(p)));fs.unlinkSync(p)}  // как делает сборщик Android
{const DD=path.join(APK,'lib/dict');if(fs.existsSync(DD))for(const f of fs.readdirSync(DD).filter(f=>f.endsWith('.gz'))){const p=path.join(DD,f);fs.writeFileSync(p.slice(0,-3),zlib.gunzipSync(fs.readFileSync(p)));fs.unlinkSync(p)}}  // словари — так же
cp.execFileSync('python3',[path.join(__dirname,'ocr_doc_make.py')],{env:{...process.env,TEST_DATA:L.DATA}});
const T={js:'text/javascript',html:'text/html',json:'application/json',wasm:'application/wasm',ttf:'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join('/tmp/hf_apk',decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
(async()=>{await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({url,wait:1500,viewport:{width:420,height:860},init:()=>{window.PanaceaApp={pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.x',saveFile(){},clearShare(){},addShare(){},share(){},clearPending(){}}}});
 const src='data:image/png;base64,'+fs.readFileSync(path.join(L.DATA,'ocr_doc.png')).toString('base64');
 const r=await page.evaluate(async s=>{const im=await loadImg(s),c=cv(im.width,im.height);c.getContext('2d').drawImage(im,0,0);const u=c.toDataURL('image/jpeg',.95),p=mkPage(u);p.view=u;p.src=u;const t0=performance.now();await ocrPage(p);return{ms:performance.now()-t0,n:p.ocr?p.ocr.lines.length:0,err:p.ocrErr,txt:p.txt||''}},src);
 console.log('   настоящий tesseract.js: строк',r.n,'· время',(r.ms/1000).toFixed(1),'с'+(r.err?' · ошибка: '+r.err:''));
 ok('в раскладке «как в APK» текст распознан (не пустое окно)',r.n>=12&&!r.err);
 ok('распознаны русский, испанский, числа таблицы',['Гипсокартон','Almacén','manipulación','95,85','25.12.2026'].every(w=>r.txt.includes(w)));
 ok('распознавание быстрое (< 30 с на проверочном сервере)',r.ms<30000);
 const dk=await page.evaluate(async()=>{DICT.ru=undefined;DICT.es=undefined;const R=await dictLoad('ru'),E=await dictLoad('es');return{ru:R?R.off.length:0,es:E?E.off.length:0,f:R?dictF(R,'первый'):0,a:E?dictF(E,'acústica'):0}});
 ok('словари загружаются из раскладки «как в APK» (распакованные .dic)',dk.ru>500000&&dk.es>500000&&dk.f>0&&dk.a>0,JSON.stringify(dk));
 srv.close();await done()})();
