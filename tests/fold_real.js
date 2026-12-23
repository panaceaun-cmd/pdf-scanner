// Настоящий tesseract.js (как на телефоне) на скане владельца с согнутым листом: распознаются все строки таблицы,
// включая нижнюю «TOTAL / ИТОГО» (раньше её выбрасывала чистка повторов из-за слишком высокой рамки соседней строки).
// Нужны: сборка «как в APK» от tests/apk_ocr.js (/tmp/hf_apk) и личный скан tests/real_fold_scan.jpg — иначе SKIP.
const L=require('./lib'),fs=require('fs'),http=require('http'),path=require('path');
const IMG=path.join(__dirname,'real_fold_scan.jpg'),APP='/tmp/hf_apk';
if(!fs.existsSync(IMG)){console.log('SKIP: нет скана владельца tests/real_fold_scan.jpg');process.exit(0)}
if(!fs.existsSync(APP+'/pdf-scanner-app/index.html')){console.log('SKIP: сначала tests/apk_ocr.js');process.exit(0)}
const T={js:'text/javascript',html:'text/html',json:'application/json',wasm:'application/wasm',ttf:'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join(APP,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
(async()=>{await new Promise(r=>srv.listening?r():srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({url,wait:1500,viewport:{width:420,height:860},init:()=>{window.PanaceaApp={pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.x',saveFile(){},clearShare(){},addShare(){},share(){},clearPending(){}}}});
 const src='data:image/jpeg;base64,'+fs.readFileSync(IMG).toString('base64');
 const r=await page.evaluate(async s=>{const p=mkPage(s);p.view=s;p.src=s;await ocrPage(p);const o=p.ocr;return o.lines.map(l=>({t:l.t,base:l.base,fs:l.fs}))},src);
 const has=re=>r.some(l=>re.test(l.t));
 ok('нижняя строка «TOTAL / ИТОГО» распознана',has(/TOTAL\s*\/\s*ИТОГО/));
 ok('итог 350,17 распознан',has(/350,17/));
 const names=['Placa de yeso','Panel de lana','Montante','Canal','Banda','Taco','Masilla','Pasta','Cinta'];
 const miss=names.filter(n=>!r.some(l=>l.t.includes(n)));ok('все товары таблицы распознаны',!miss.length&&r.filter(l=>/Tornillos/.test(l.t)).length===2,miss.join(', '));
 await done();srv.close()})();
