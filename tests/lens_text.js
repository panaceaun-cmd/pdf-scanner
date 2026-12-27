// Рукопись через Google Lens: снимок уходит в Lens, текст копируется, при возврате в приложение — лист А4 в окне распознанного текста,
// незнакомые слова подчёркнуты, текст правится, переводится, сохраняется.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');
cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
const init=()=>{try{localStorage.setItem('pdfs.ui','ru')}catch(e){}window.__clip='старый текст';window.__lens=0;
  window.PanaceaApp={saveFile:()=>{},clearShare:()=>{},addShare:()=>{},share:()=>{},pendingCount:()=>0,cameraState:()=>'granted',version:()=>'1.77',checkUpdate:()=>{},openSettings:()=>{},selfUpdate:()=>true,
    tmHave:()=>'[]',tmGet:(id)=>setTimeout(()=>nativeTmDone(id,true,''),30),clip:()=>__clip,lens:b=>{__lens=b.length}}};
(async()=>{await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({init,url,wait:1500});
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=1100;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,800,1100);const u=c.toDataURL('image/jpeg');
   window.__p={orig:u,src:u,view:u,q:null,f:'orig',txt:'',hand:true};ed={name:'Записка',pages:[__p]};pi=0;show('ed');handSheet(__p)});
 ok('окно рукописи: «Открыть в Google Lens» и «Вставить текст вручную»',await page.evaluate(()=>!!document.getElementById('hl1')&&!!document.getElementById('hl3')&&/Копировать/.test(document.getElementById('hl1').innerText)));
 await page.click('#hl1');await page.waitForTimeout(600);
 ok('снимок отправлен в Google Lens',await page.evaluate(()=>__lens>100));
 // пользователь скопировал текст в Lens и вернулся
 await page.evaluate(()=>{__clip='Один чудесный день я пошол гулять\nПо улице шёл человек\n\nКонец';lensT=Date.now()-5000;nativeResume()});
 await page.waitForFunction(()=>document.querySelectorAll('#olay .ol').length>0,null,{timeout:20000}).catch(()=>{});
 const r=await page.evaluate(()=>({n:document.querySelectorAll('#olay .ol').length,t:[...document.querySelectorAll('#olay .ol')].map(d=>d.innerText),txt:__p.txt,
   a4:__p.ocr&&__p.ocr.W===1240&&__p.ocr.H>=1754,doubt:__p.ocr.lines.flatMap(l=>l.lw?l.t.split(' ').filter((w,j)=>l.lw[j]):[]),body:document.getElementById('sc').innerText}));
 ok('текст из Lens — листом А4 в окне распознанного текста, абзацы на местах',r.n===3&&r.a4&&r.t[0].startsWith('Один чудесный')&&/Конец/.test(r.txt),JSON.stringify(r.t));
 ok('незнакомое слово «пошол» подчёркнуто как сомнительное, правильные — нет',JSON.stringify(r.doubt)==='["пошол"]'&&/Сомнительных слов: 1/.test(r.body),JSON.stringify(r.doubt));
 ok('в окне: Сохранить / Поделиться, Перевести, Сравнить с оригиналом',/Сохранить \/ Поделиться/.test(r.body)&&/Перевести/.test(r.body)&&/Сравнить/.test(r.body));
 // нет скопированного текста → окно вставки
 await page.evaluate(()=>{__clip='Один чудесный день я пошол гулять\nПо улице шёл человек\n\nКонец';lensClip0=__clip;lensP=__p;lensT=Date.now()-5000;nativeResume()});await page.waitForTimeout(800);
 ok('если текст не скопирован — окно «вставьте сюда» с полем',await page.evaluate(()=>!!document.getElementById('lpt')&&/не найден/.test(document.getElementById('sc').innerText)));
 srv.close();await done()})();
