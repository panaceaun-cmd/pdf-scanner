// Перевод без интернета и без сторонних служб: движок Mozilla Bergamot + модели Mozilla внутри приложения.
// Настоящая сборка (setup.js → app/dist) открывается по http, как в приложении; перевод настоящий.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');
cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
const init=()=>{try{localStorage.setItem('pdfs.ui','ru')}catch(e){}window.__tm=[];window.__have=[];
  window.PanaceaApp={saveFile:()=>{},clearShare:()=>{},addShare:()=>{},share:()=>{},pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.20',checkUpdate:()=>{},openSettings:()=>{},selfUpdate:()=>true,
    tmHave:()=>JSON.stringify(__have),tmGet:(id,msg,js,mb)=>{const f=JSON.parse(js);__tm.push({f,mb});setTimeout(()=>{for(const x of f)if(!__have.includes(x.pair))__have.push(x.pair);nativeTmDone(id,true,'')},60)}}};
(async()=>{await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({init,url,wait:1500});
 const ext=[];page.on('request',q=>{const u=q.url();if(!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u))ext.push(u)});
 await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(400);
 const st=await page.evaluate(()=>{const o=[...trs.options].map(x=>x.textContent),t=[...trt.options];return{n:o.length,nt:t.length,v:[trs.value,trt.value],a:trs.options[0].value,
   ok:['Русский ✓','Испанский ✓','Английский ✓'].every(x=>o.includes(x)),note:/без интернета и без сторонних служб/.test(document.body.innerText)}});
 ok('«Язык оригинала»: Авто + языки Mozilla; русский, испанский, английский — внутри приложения (✓)',st.n>=35&&st.nt>=35&&st.a==='auto'&&st.ok,'('+(st.n-1)+' / '+st.nt+' языков)');
 ok('по умолчанию Авто → Русский, комментарий про работу без интернета',st.v[0]==='auto'&&st.v[1]==='ru'&&st.note);
 ok('при запуске ничего не скачивается',await page.evaluate(()=>__tm.length===0));
 await page.selectOption('#trs','ru');await page.waitForTimeout(200);
 ok('русский выбран вручную — ничего не качается: он уже внутри приложения',await page.evaluate(()=>__tm.length===0&&/внутри приложения/.test(trst.textContent)));
 await page.selectOption('#trt','de');await page.waitForTimeout(400);
 const dl=await page.evaluate(()=>__tm[0]&&__tm[0].f);
 ok('немецкий выбран вручную — сам скачивается один раз, только из хранилища приложения, с контрольными суммами',dl&&dl.length===6&&dl.every(f=>f.url.startsWith('https://github.com/panaceaun-cmd/pdf-scanner/releases/download/translate-models/')&&/^[0-9a-f]{64}$/.test(f.sha256)&&/^[0-9a-f]{64}$/.test(f.gzSha256))&&new Set(dl.map(f=>f.pair)).size===2,'('+(dl?dl.length:0)+' файлов)');
 ok('после скачивания — «✅ … работает без интернета»',await page.evaluate(()=>/✅/.test(trst.textContent)&&[...trt.options].find(o=>o.value==='de').textContent.endsWith('✓')));
 await page.evaluate(()=>{trs.value='auto';trs.onchange();trt.value='ru';trt.onchange()});
 await page.evaluate(()=>{const mk=(t,y)=>({t,x:50,y,w:520,h:30,base:y+24,fs:30,off:.8,sx:1,b:0});const c=document.createElement('canvas');c.width=1000;c.height=1414;const u=c.toDataURL();
   window.__p={view:u,txt:'',ocr:{W:1000,H:1414,rules:[],bg:null,lines:[mk('Lista de compra',100),mk('Placa de yeso laminado acústica',200),mk('¿Dónde está el banco de trabajo?',300)]}};ed={name:'Проба',pages:[__p]};showOcr(__p)});
 await page.waitForTimeout(300);const t0=Date.now();await page.locator('#ttl').click();
 await page.waitForFunction(()=>document.querySelector('#sc h3')&&/→/.test(document.querySelector('#sc h3').textContent),null,{timeout:120000}).catch(()=>{});
 const r=await page.evaluate(()=>({h:document.querySelector('#sc h3').textContent,ls:[...document.querySelectorAll('#olay .ol')].map(d=>d.innerText),orig:__p.ocr.lines.map(l=>l.t).join('|')}));
 console.log('   ',r.ls.join(' | '),' —',Date.now()-t0,'мс');
 ok('настоящий перевод на телефоне: испанский определён сам, строки переведены на русский на своих местах',/Испанский → Русский/.test(r.h)&&r.ls.length===3&&r.ls.every(t=>/[а-яё]/i.test(t))&&/покуп/i.test(r.ls[0]),'('+r.h+')');
 ok('оригинал не испорчен',r.orig==='Lista de compra|Placa de yeso laminado acústica|¿Dónde está el banco de trabajo?');
 await page.evaluate(()=>{document.getElementById('oshow').checked=false;document.getElementById('oshow').onchange()});
 await page.locator('#olay .ol').first().click();await page.fill('#oein','Список покупок!');await page.click('#oeok');await page.click('#ts');
 ok('перевод можно править, правка сохраняется в переводе',await page.evaluate(()=>__p.ocrTr.ocr.lines[0].t==='Список покупок!'));
 await page.locator('#tbk').click();await page.waitForTimeout(200);
 ok('«↩ Оригинал» возвращает распознанный текст',await page.evaluate(()=>[...document.querySelectorAll('#olay .ol')].map(d=>d.innerText).join('|').startsWith('Lista de compra')));
 const r2=await page.evaluate(async()=>(await trLines(['Каменная вата, плита 60 мм'],'ru','es')).lines[0]);
 ok('русский → испанский (через английский, тоже без интернета)',/[a-záéíóúñ]/i.test(r2)&&!/[а-я]/i.test(r2),'('+r2+')');
 ok('ни одного обращения к сторонним серверам за всё время',ext.length===0,ext.slice(0,3).join(' '));
 srv.close();await done()})();
