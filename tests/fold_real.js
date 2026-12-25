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
 /* сомнительные места перечитаны по-крупному, проверены словарём и итогом: всё как на снимке (сумма позиций = 350,17) */
 {const J=r.map(l=>l.t).join('\n'),need=['Кол-','9,18','9,48','8,95','7,23','1 saco','10 кг','первый','Направляющий','Саморезы 25','Шпаклёвка','acústica','Castellón','Circunvalación','ВСЕ ЛИСТЫ','12 шт','у вас','Placo PPH'],miss=need.filter(w=>!J.includes(w));
  ok('трудные места распознаны правильно (цены, единицы, слова, знаки над буквами)',!miss.length,'нет: '+miss.join(', '));
  const pr=r.filter(l=>/^\d{1,3},\d{2}$/.test(l.t.trim())&&l.t.trim()!=='350,17').map(l=>+l.t.replace(',','.'));ok('сумма цен сходится с «ИТОГО» 350,17',Math.abs(pr.reduce((a,b)=>a+b,0)-350.17)<.005,pr.join(' + '))}
 const names=['Placa de yeso','Panel de lana','Montante','Canal','Banda','Taco','Masilla','Pasta','Cinta'];
 const miss=names.filter(n=>!r.some(l=>l.t.includes(n)));ok('все товары таблицы распознаны',!miss.length&&r.filter(l=>/Tornillos/.test(l.t)).length===2,miss.join(', '));
 // тот же лист в большем разрешении (как снимок камеры телефона): линии таблицы все прямые и сплошные, шрифт в таблице один
 const r2=await page.evaluate(async s=>{const im=await loadImg(s),k=2480/im.width,c=cv(2480,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const u=c.toDataURL('image/jpeg',.92);
   const p=mkPage(u);p.view=u;p.src=u;await ocrPage(p);const o=p.ocr,B=ocrBox(o);const tl=o.lines.filter(l=>{const C=ocrCell(o,l,B);return C.ra&&C.t>-1e8&&C.u<1e8&&C.b-C.a<o.W*.7});
   window.__tl=o.lines.map(l=>[l.t,Math.round(l.fs),Math.round(l.base),Math.round(l.x)]);return{V:o.rules.filter(r=>r.x0===r.x1&&r.y1-r.y0>o.H*.3).map(r=>[r.x0,r.y0,r.y1]),fs:tl.map(l=>l.fs),tot:o.lines.some(l=>/TOTAL\s*\/\s*ИТОГО/.test(l.t))}},src);
 const bot=Math.max(...r2.V.map(v=>v[2]));
 ok('большой снимок: 6 вертикалей таблицы, все от шапки до нижней линии',r2.V.length===6&&r2.V.every(v=>Math.abs(v[2]-bot)<3)&&(V=>{const xs=V.map(v=>v[0]),i=V.filter(v=>v[0]>Math.min(...xs)+5&&v[0]<Math.max(...xs)-5);return i.length===4&&i.every(v=>Math.abs(v[1]-i[0][1])<3)})(r2.V),JSON.stringify(r2.V.map(v=>v.map(Math.round))));
 if(process.env.DBG)console.log(JSON.stringify(await page.evaluate(()=>window.__tl.filter(x=>x[2]>2330))));ok('большой снимок: в таблице один размер шрифта',r2.fs.length>40&&Math.max(...r2.fs)/Math.min(...r2.fs)<1.05,r2.fs.length+' строк, '+Math.round(Math.min(...r2.fs))+'–'+Math.round(Math.max(...r2.fs)));
 ok('большой снимок: «TOTAL / ИТОГО» распознана',r2.tot);
 // как снимок телефоном: лист чуть наклонён (2,5°) и размыт — линии таблицы всё равно находятся все, надписи не лежат друг на друге
 const r4=await page.evaluate(async s=>{const im=await loadImg(s),k=2480/im.width,w=2480,h=Math.round(im.height*k),c=cv(w+200,h+200),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
   x.filter='blur(1.2px)';x.translate(c.width/2,c.height/2);x.rotate(2.5*Math.PI/180);x.drawImage(im,-w/2,-h/2,w,h);const u=c.toDataURL('image/jpeg',.85);
   const p=mkPage(u);p.view=u;p.src=u;window.__noOrient=1;await ocrPage(p);window.__noOrient=0;const o=p.ocr;const cc=document.createElement('canvas').getContext('2d'),R=[],bad=[];
   for(const l of o.lines){if(!l.t.trim())continue;cc.font=(l.b?'700 ':'')+'100px '+OFNT;const m=cc.measureText(l.t),ww=(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/100*l.fs*l.sx;R.push({t:l.t,x0:l.x,x1:l.x+ww,y0:l.base-l.fs*.75,y1:l.base+l.fs*.2})}
   for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>2&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>2)bad.push(a.t.slice(0,15)+'×'+b.t.slice(0,15))}
   return{V:o.rules.filter(r=>r.x0===r.x1&&Math.abs(r.y1-r.y0)>o.H*.3).length,H:o.rules.filter(r=>r.y0===r.y1&&r.x1-r.x0>o.W*.6).length,bad,tot:o.lines.some(l=>/TOTAL/.test(l.t))}},src);
 ok('наклонённый размытый снимок: все 6 вертикалей и строки таблицы найдены',r4.V===6&&r4.H>=16,JSON.stringify({V:r4.V,H:r4.H}));
 ok('наклонённый размытый снимок: надписи не лежат друг на друге',r4.bad.length===0&&r4.tot,r4.bad.slice(0,3).join(' | '));
 // лист снят боком (повёрнут на 90°) и вверх ногами: программа сама ставит его как надо и распознаёт
 for(const q of[1,2]){const r3=await page.evaluate(async([s,q])=>{let u=s;for(let i=0;i<q;i++)u=await rotImg(u);const p=mkPage(u);p.view=u;p.src=u;await ocrPage(p);return{k:p.rotAuto||0,tot:p.ocr&&p.ocr.lines.some(l=>/TOTAL\s*\/\s*ИТОГО/.test(l.t)),n:p.ocr?p.ocr.lines.length:0}},[src,q]);
   ok('лист повёрнут на '+q*90+'°: выровнен автоматически и распознан',r3.k===(4-q)%4&&r3.tot&&r3.n>70,JSON.stringify(r3))}
 await done();srv.close()})();
