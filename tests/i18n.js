// Меню на всех языках: настоящая сборка по http; на главном экране и в Настройках не остаётся русского текста.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');if(!fs.existsSync(path.join(D,'lib','i18n')))cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
const left=()=>{const out=[];const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const p=n.parentElement;if(!p||p.closest('[data-noi18n],script,style,#olay,textarea'))continue;
  if(!p.offsetParent&&getComputedStyle(p).position!=='fixed')continue;if(/[\u0400-\u04FF]/.test(n.nodeValue))out.push(n.nodeValue.trim().slice(0,40))}return out};
(async()=>{await new Promise(r=>srv.once('listening',r));const base='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 for(const lang of['de','en','es','ar']){const{page,ok,done}=await L.open({url:base,init:`localStorage.setItem('pdfs.ui','${lang}')`,wait:1500});
   const m=await page.evaluate(left);await page.locator('nav button[data-t="set"]').click();await page.waitForTimeout(500);const s=await page.evaluate(left);
   const set=await page.evaluate(()=>({sec:[...document.querySelectorAll('#settings .sec')].map(x=>x.textContent).slice(0,3).join(' | '),lang:document.documentElement.lang}));
   ok('меню '+lang+': на главном экране и в Настройках нет русского текста ('+set.sec+')',m.length+s.length<=1&&set.lang===lang,(m.concat(s)).slice(0,5).join(' ¦ '));
   if(lang==='de'){ok('язык перевода в списке — по-немецки',await page.evaluate(()=>[...trt.options].some(o=>o.textContent.startsWith('Russisch'))));
     await page.screenshot({path:path.join(L.DATA,'i18n_de.png')})}
   await done()}
 {const{page,ok,done}=await L.open({url:base,init:"localStorage.setItem('pdfs.trs','auto')",wait:1200});
  ok('у тех, кто уже пользовался приложением, меню остаётся русским',await page.evaluate(()=>UIL==='ru'&&localStorage.getItem('pdfs.ui')==='ru'));await done()}
 {const{page,ok,done}=await L.open({url:base,wait:1200});
  ok('новый пользователь: язык меню — как в телефоне',await page.evaluate(()=>localStorage.getItem('pdfs.ui')==='auto'&&UIL==='en'));
  await page.locator('nav button[data-t="set"]').click();ok('в Настройках выбор из '+54+' языков, названия на своём языке',await page.evaluate(()=>{const o=[...uil.options].map(x=>x.textContent);return o.length===55&&o.includes('Deutsch ·')&&o.includes('Español')&&o.includes('Русский')}));await done()}
 srv.close()})();
