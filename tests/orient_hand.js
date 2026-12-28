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
 // бумага в клетку (тетрадь): клетки — не таблица; документ с чёрной таблицей — не клетка
 const g=await page.evaluate(async()=>{const mk=(cell)=>{const W=1200,H=1650,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fdfdfb';x.fillRect(0,0,W,H);
     if(cell){x.strokeStyle='rgb(150,180,215)';x.lineWidth=2;for(let y=20;y<H;y+=42){x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke()}for(let X=20;X<W;X+=42){x.beginPath();x.moveTo(X,0);x.lineTo(X,H);x.stroke()}}
     else{x.strokeStyle='#111';x.lineWidth=3;for(let y=200;y<=1400;y+=60){x.beginPath();x.moveTo(100,y);x.lineTo(1100,y);x.stroke()}for(const X of[100,500,800,1100]){x.beginPath();x.moveTo(X,200);x.lineTo(X,1400);x.stroke()}}
     x.fillStyle='#1a2a8a';x.font='italic 34px "DejaVu Serif",serif';for(let i=0;i<10;i++)x.fillText('Строка текста номер '+i,130,250+i*60);return c.toDataURL('image/jpeg',.9)};
   const a=await paperGrid(await loadImg(mk(true))),b=await paperGrid(await loadImg(mk(false)));return{a,b}});
 ok('тетрадь в клетку определяется (клетки не рисуются таблицей), документ с таблицей — нет',g.a==='grid'&&g.b==='',JSON.stringify(g));
 // этикетка на многих языках: «EN.» — с английского, язык без модели на телефоне — остаётся как есть, метки не переводятся
 const m=await page.evaluate(async()=>(await trMixed(['Ventilador eléctrico para coche','EN. Car electric fan','PL. Wentylator elektryczny samochodu','RO. Ventilator electric auto'],'auto','ru')).lines);
 ok('многоязычная этикетка: каждая строка — со своего языка, метка «EN.» на месте, без модели — оригинал',/[а-я]/i.test(m[0])&&/^EN\. .*[а-я]/i.test(m[1])&&m[2]==='PL. Wentylator elektryczny samochodu'&&m[3]==='RO. Ventilator electric auto',JSON.stringify(m));
 // перевод тем же размером шрифта: длинная строка занимает свободное место справа, а не уменьшается
 const f=await page.evaluate(()=>{const o={W:1200,H:800,rules:[],lines:[{t:'Это намного более длинный перевод короткой строки',x:100,y:100,w:300,h:40,base:132,fs:34,off:.8,sx:1,b:false},{t:'Вторая строка блока',x:100,y:150,w:300,h:40,base:182,fs:34,off:.8,sx:1,b:false}]};fitTr(o);return o.lines.map(l=>[Math.round(l.fs),Math.round(l.w),+l.sx.toFixed(2)])});
 ok('перевод тем же размером шрифта: длинная строка заняла свободное место справа, шрифт блока не уменьшен',f[0][0]===34&&f[1][0]===34&&f[0][1]>300,JSON.stringify(f));
 // надпись белым на синей полосе (заголовок этикетки): распознаётся, в переводе — на полосе цветом надписи
 const bd=await page.evaluate(async()=>{const W=1400,H=1800,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
   const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'#1d8ef0');g.addColorStop(1,'#3aa6f5');x.fillStyle=g;x.fillRect(80,80,1240,190);
   x.fillStyle='#fff';x.font='italic 700 46px "DejaVu Sans",sans-serif';x.fillText('En el sector de automóvil, camiones, autobuses',140,160);x.fillText('barca, uso de vehículos recreativos',260,230);
   x.fillStyle='#000';x.font='40px "DejaVu Sans",sans-serif';['En clima frío puede proporcionar un mejor','descongelamiento del cristal del coche','En la temporada de calor, mejor enfriamiento'].forEach((t,i)=>x.fillText(t,120,520+i*70));
   const u=c.toDataURL('image/jpeg',.92),p={orig:u,src:u,view:u,q:null,f:'orig',txt:''};await ocrPage(p);const pl=p.ocr.lines.filter(l=>l.pic);trSrc='auto';trTgt='ru';await ocrTranslate(p);const TP=p.ocrTr.ocr.lines.filter(l=>l.pic).map(l=>[l.t,l.vis]),BGC=p.ocrTr.ocr.bg!==p.ocr.bg;
   window.__bp=p;ed={name:'b',pages:[p]};pi=0;show('ed');p.ocrTr=null;showOcr(p);await new Promise(r=>setTimeout(r,400));
   const d=document.querySelector('#olay .ol.olp'),cs0=d?getComputedStyle(d).color:'none';if(d){d.focus();d.textContent='Sector del automóvil corregido con un texto mucho más largo que la banda azul original';d.dispatchEvent(new InputEvent('input',{bubbles:true}))}
   const cs1=d?getComputedStyle(d).color:'none',bg1=d?getComputedStyle(d).backgroundColor:'none',L0=p.ocr.lines.find(l=>l.pic);d&&d.blur();
   window.__edc={cs0,cs1,bg1,t:d&&d.textContent,ed:L0&&L0.ed,inBand:L0&&L0.x+L0.w<=L0.pr+1,vis:L0&&L0.vis};
   const tp=(p.ocrTr?p.ocrTr.ocr:{lines:[]}).lines.filter(l=>l.pic);return{pl:pl.map(l=>[l.t,l.col,l.bgc]),tp:TP,bgChanged:BGC,edc:window.__edc,body:p.ocr.lines.filter(l=>!l.pic).map(l=>l.t)}});
 const lightOnBlue=bd.pl.length>=2&&bd.pl.every(([t,c,b])=>parseInt(c.slice(1,3),16)>180&&parseInt(b.slice(5,7),16)>parseInt(b.slice(1,3),16)+60);
 ok('надпись белым на синей полосе распознана (цвет надписи и полосы определены)',lightOnBlue&&bd.pl.some(([t])=>/camiones/i.test(t)),JSON.stringify(bd.pl));
 ok('надпись на полосе: старая закрашена, распознанная видна общим шрифтом цветом надписи (без подложки), правка видна и не выходит за полосу',bd.edc&&bd.edc.vis===1&&/rgb\(2[45]\d/.test(bd.edc.cs0)&&/rgb\(2[45]\d/.test(bd.edc.cs1)&&/, 0\)$/.test(bd.edc.bg1)&&bd.edc.ed===1&&bd.edc.inBand,JSON.stringify(bd.edc));
 ok('в переводе надпись на полосе переведена и видна, полоса закрашена под перевод',bd.tp.length>=2&&bd.tp.every(([t,v])=>v&&/[а-я]/i.test(t))&&bd.bgChanged,JSON.stringify(bd.tp));
 // этикетка на многих языках: окно «скачать языки» (названия и размер), после согласия — строки перечитываются своим языком (греческий)
 await page.evaluate(()=>{window.__tm=[];window.PanaceaApp={tmHave:()=>'[]',tmGet:(id,_,files)=>{__tm.push(JSON.parse(files).map(f=>f.pair));setTimeout(()=>nativeTmDone(id,true,''),20)}};
   window.__tessWorker=async lg=>{window.__tw=(window.__tw||[]).concat(lg);return{setParameters:async()=>{},recognize:async()=>({data:{text:lg==='ell'?'GR. Ηλεκτρικό ανεμιστήρα αυτοκινήτου':'PL. Wentylator elektryczny samochodu',confidence:90}})}};
   const L=(t,y)=>({t,x:100,y,w:600,h:40,base:y+32,fs:34,off:.8,sx:1,b:false});
   const cc=document.createElement('canvas');cc.width=1000;cc.height=800;cc.getContext('2d').fillRect(0,0,1,1);window.__pp={view:cc.toDataURL('image/png'),ocr:{W:1000,H:800,ang:0,rules:[],lines:[L('EN. Car electric fan',100),L('GR, НАЕКТРИКО ave JIOTT QUTOKIVITOU',150),L('PL. Wenty',200),L('DE. Auto elektrischer Ventilator',250)]}};
   trTgt='ru';window.__pfxDone=false;pfxPrep(__pp).then(()=>{__pfxDone=true},e=>{window.__pfxErr=String(e&&e.stack||e);__pfxDone=true})});
 await page.waitForSelector('#ayY',{timeout:20000}).catch(()=>{});
 const dlg=await page.evaluate(()=>document.getElementById('sc').innerText);
 const nm=await page.evaluate(()=>['el','pl','de'].map(trName));
 ok('окно «Этикетка на нескольких языках»: какие языки скачать и сколько МБ',nm.every(n=>dlg.includes(n))&&/МБ|MB/.test(dlg),nm.join(',')+' | '+dlg.replace(/\s+/g,' ').slice(0,200));
 await page.click('#ayY');await page.waitForFunction(()=>__pfxDone,null,{timeout:30000}).catch(()=>{});
 const pr=await page.evaluate(()=>({err:window.__pfxErr,tm:__tm,tw:window.__tw||[],lines:__pp.ocr.lines.map(l=>l.t)}));
 ok('после согласия: модели перевода скачаны, строка GR перечитана по-гречески, метки на месте',pr.tm.flat().includes('elen')&&pr.tm.flat().includes('plen')&&pr.tw.includes('ell')&&pr.lines[1]==='GR. Ηλεκτρικό ανεμιστήρα αυτοκινήτου'&&pr.lines[2]==='PL. Wentylator elektryczny samochodu',JSON.stringify(pr));
 srv.close();await done()})();
