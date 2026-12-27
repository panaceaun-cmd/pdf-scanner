// Поворот листа: этикетка с фото посередине не переворачивается; перевёрнутая — ставится прямо. Рукопись определяется (не рисуется «каша» и клетки тетради).
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');
cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
(async()=>{await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({url,wait:1500});
 const r=await page.evaluate(async()=>{const W=1300,H=1700,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';
   x.font='700 34px "DejaVu Sans",sans-serif';['SK. Automobilový ventilátor','HU. Autó elektromos ventilátor','PL. Wentylator elektryczny samochodowy'].forEach((t,i)=>x.fillText(t,80,110+i*60));
   let s=5;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let k=0;k<3;k++)for(let y=430;y<800;y+=6)for(let X=80+k*400;X<440+k*400;X+=6){const g=rnd()*255|0;x.fillStyle='rgb('+g+','+(rnd()*255|0)+','+g+')';x.fillRect(X,y,6,6)}
   x.fillStyle='#000';x.font='30px "DejaVu Sans",sans-serif';['Ventilador eléctrico para automóvil','Uso en el sector de automóvil, camiones, autobuses','Barco, uso de vehículos recreativos','RO. Ventilator auto electric','DE. Elektrischer Autoventilator'].forEach((t,i)=>x.fillText(t,80,930+i*70));
   const up=c.toDataURL('image/jpeg',.92),c2=document.createElement('canvas');c2.width=W;c2.height=H;const y=c2.getContext('2d');y.translate(W/2,H/2);y.rotate(Math.PI);y.drawImage(c,-W/2,-H/2);const dn=c2.toDataURL('image/jpeg',.92);
   const a=await pageOrient(up),sa=window.__orSc,b=await pageOrient(dn),sb=window.__orSc;
   const mk=(c,n)=>({lines:[{words:Array.from({length:n},(_,i)=>({text:['Однажды','утром','пришёл','человек','домой'][i%5],confidence:c}))}]});
   const h1=await handCheck(mk(31,20)),h2=await handCheck(mk(90,20)),h3=await handCheck({lines:[{words:Array.from({length:20},()=>({text:'Xzqwrt',confidence:52}))}]});
   return{a,b,sa,sb,h1,h2,h3}});
 ok('этикетка с фотографиями посередине — не переворачивается',r.a===0,JSON.stringify(r.sa));
 ok('этикетка, снятая вверх ногами, — ставится прямо (поворот на 180°)',r.b===2,JSON.stringify(r.sb));
 ok('рукопись (слова читаются неуверенно) — определяется; печатный текст — нет',r.h1===true&&r.h2===false&&r.h3===true,JSON.stringify([r.h1,r.h2,r.h3]));
 srv.close();await done()})();
