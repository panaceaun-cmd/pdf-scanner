// «Идентично оригиналу»: линии таблицы — только те, что есть на снимке (достроенные убираются); строки вне таблиц не переезжают;
// крупная фирменная надпись, прочитанная мусором, остаётся картинкой; текст в таблице — всегда текстом.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({});
 const r=await page.evaluate(()=>{const W=1000,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.strokeStyle='#000';x.lineWidth=3;
   x.strokeRect(100,100,800,150);x.strokeRect(100,400,800,300);x.beginPath();x.moveTo(500,400);x.lineTo(500,700);x.stroke();
   const d=x.getImageData(0,0,W,H).data;
   /* правила: левая вертикаль продлена через промежуток 250..400 (как «достроенная»), лишняя вертикаль 500 вверх до 100, лишняя горизонталь посередине пустого места */
   const R=[{x0:100,y0:100,x1:100,y1:700,t:3},{x0:500,y0:100,x1:500,y1:700,t:3},{x0:100,y0:550,x1:900,y1:550,t:3},{x0:100,y0:100,x1:900,y1:100,t:3}];
   const out=ruleCheck(d,W,H,R);
   const L1={t:'Descripción larga del producto',x:100,y:300,w:500,h:20,fs:20,base:318,off:.835,sx:1},L2={t:'30,7300 €',x:520,y:300,w:120,h:20,fs:20,base:318,off:.835,sx:1};
   const o={W:1000,H:1000,rules:[],lines:[L1,L2]};ocrFit(o);
   const lg={lines:[...Array(6)].map((_,i)=>({t:'Texto normal '+i,x:100,y:500+i*30,w:300,h:20,c:90})).concat([{t:'Bic Al! 1',x:600,y:50,w:300,h:80,c:40},{t:'Ortopantomografía',x:110,y:420,w:300,h:20,c:35}]),
     rules:[{x0:100,y0:400,x1:100,y1:700},{x0:500,y0:400,x1:500,y1:700},{x0:100,y0:400,x1:900,y1:400},{x0:100,y0:700,x1:900,y1:700}]};ocrLogo(lg);
   return{v100:out.filter(q=>q.x0===100&&q.x1===100).map(q=>[q.y0,q.y1].map(Math.round)),v500:out.filter(q=>q.x0===500).map(q=>[q.y0,q.y1].map(Math.round)),mid:out.some(q=>q.y0===550&&q.y1===550),top:out.some(q=>q.y0===100&&q.y1===100),
     b1:L1.base,b2:L2.base,lg:lg.lines.map(l=>l.t)}});
 ok('продлённая вертикаль разрезана по настоящим рамкам (промежуток между рамками убран)',r.v100.length===2&&r.v100[0][1]<270&&r.v100[1][0]>380,JSON.stringify(r.v100));
 ok('лишняя вертикаль вверх через пустое место обрезана до настоящей',r.v500.length===1&&r.v500[0][0]>380,JSON.stringify(r.v500));
 ok('горизонталь, которой нет на снимке, убрана; настоящая осталась',!r.mid&&r.top);
 ok('строки вне таблицы не переезжают на строку ниже (колонка цен на месте)',r.b1===318&&r.b2===318,r.b1+' '+r.b2);
 ok('мусорная крупная надпись (логотип) остаётся картинкой, текст в таблице — текстом',!r.lg.includes('Bic Al! 1')&&r.lg.includes('Ortopantomografía'),JSON.stringify(r.lg));
 // две рамки с узким промежутком (20 точек) не соединяются; линия с разрывом без поперечных линий (сгиб) — не разрывается
 const bx=await page.evaluate(()=>{const W=1000,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.strokeStyle='#000';x.lineWidth=3;
   x.strokeRect(100,100,800,200);x.strokeRect(100,320,800,300);x.beginPath();x.moveTo(950,100);x.lineTo(950,400);x.lineTo(965,405);x.lineTo(965,420);x.lineTo(950,425);x.lineTo(950,700);x.stroke();
   const R=[{x0:100,y0:100,x1:100,y1:620,t:3},{x0:900,y0:100,x1:900,y1:620,t:3},{x0:100,y0:100,x1:900,y1:100,t:3},{x0:100,y0:300,x1:900,y1:300,t:3},{x0:100,y0:320,x1:900,y1:320,t:3},{x0:100,y0:620,x1:900,y1:620,t:3},{x0:950,y0:100,x1:950,y1:700,t:3}];
   const out=ruleCheck(x.getImageData(0,0,W,H).data,W,H,R);return{v100:out.filter(q=>q.x0===100&&q.x1===100).map(q=>[q.y0,q.y1].map(Math.round)),v950:out.filter(q=>q.x0===950).map(q=>[q.y0,q.y1].map(Math.round))}});
 ok('рамки с промежутком 20 точек не соединены вертикалью',bx.v100.length===2&&bx.v100[0][1]<=305&&bx.v100[1][0]>=315,JSON.stringify(bx.v100));
 ok('линия, у сгиба уходящая в сторону на 15 точек, — одна',bx.v950.length===1,JSON.stringify(bx.v950));
 // картинка (фото/баннер): находится, края точные, строка текста вплотную под ней — не часть картинки
 const pc=await page.evaluate(()=>{const W=1200,H=1600,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
   let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};for(let y=800;y<1100;y+=4)for(let X=100;X<1100;X+=4){const g=Math.floor(rnd()*200);x.fillStyle='rgb('+g+','+g+','+g+')';x.fillRect(X,y,4,4)}
   x.fillStyle='#000';x.font='28px sans-serif';x.fillText('En cumplimiento de lo establecido en el RGPD, sobre Proteccion de Datos',100,1128);for(let i=0;i<5;i++)x.fillText('Texto normal de la pagina numero '+i,100,300+i*50);
   const P=picRegions(x.getImageData(0,0,W,H).data,W,H);return P.map(r=>[r.x0,r.y0,r.x1,r.y1].map(Math.round))});
 ok('картинка найдена одна, края точные (±40 точек)',pc.length===1&&Math.abs(pc[0][0]-100)<40&&Math.abs(pc[0][1]-800)<40&&Math.abs(pc[0][2]-1100)<40&&Math.abs(pc[0][3]-1100)<40,JSON.stringify(pc));
 ok('строка текста вплотную под картинкой и обычный текст — не картинка',pc.length===1&&pc[0][3]<1108,JSON.stringify(pc));
 await done()})();
