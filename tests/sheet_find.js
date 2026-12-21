// Поиск листа A4: белый лист на светлом дереве; снимок с полосой стола сбоку; лист с тенью.
// Лист найден целиком, стол срезан, пропорции A4 сохранены; автоснимок в режиме A4 ждёт рамку A4.
const L=require('./lib'),fs=require('fs');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800}});
 const run=f=>page.evaluate(async s=>{const n=await norm(s,4032),q=await findDocImg(n,false),p=mkPage(n,q);p.f='auto';await build(p,true);
   const im=await loadImg(p.src),c=cv(200,Math.round(200*im.height/im.width)),x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data,W=c.width,H=c.height;
   const band=(x0,x1,y0,y1)=>{let s=0,k=0;for(let y=y0;y<y1;y++)for(let X=x0;X<x1;X++){const i=(y*W+X)*4;s+=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]);k++}return s/k};
   return{q:p.q,ratio:im.height/im.width,edge:Math.max(band(0,5,20,H-20),band(W-5,W,20,H-20),band(20,W-20,0,5),band(20,W-20,H-5,H)),center:band(60,140,60,H-60)}},
   'data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,f)).toString('base64'));
 let r=await run('wood_photo.jpg');const T=[[.06,.055],[.893,.075],[.927,.965],[.04,.945]],e=Math.max(...r.q.map((a,i)=>Math.hypot(a[0]-T[i][0],a[1]-T[i][1])));
 console.log('   дерево: ошибка углов',e.toFixed(3),'края',r.edge.toFixed(1),'центр',r.center.toFixed(1),'пропорция',r.ratio.toFixed(3));
 ok('белый лист на светлом дереве найден (ошибка углов < 1,5%)',e<.015);
 ok('по краям скана нет дерева (цвет краёв как у бумаги)',r.edge<r.center+6);
 ok('пропорции A4 сохранены (1,414 ± 1%)',Math.abs(r.ratio-1.4142)<.015);
 r=await run('table_strip.jpg');console.log('   полоса стола: правый край рамки',r.q[1][0].toFixed(3),'края',r.edge.toFixed(1),'пропорция',r.ratio.toFixed(3));
 ok('снимок с полосой стола справа: полоса срезана, правый край по краю листа (≈0,91)',r.q[1][0]<.93&&r.q[1][0]>.88&&r.edge<5);
 ok('после среза пропорции A4 (1,414 ± 1%)',Math.abs(r.ratio-1.4142)<.015);
 ok('автоснимок в режиме A4 ждёт рамку A4: широкая рамка (лист + стол) не проходит',await page.evaluate(()=>{ratioMode='a4';/* кадр 300×400: лист 180×255 px (A4); тот же лист + полоса стола 50 px */const h=180*1.4142/400,a4=[[.2,.1],[.8,.1],[.8,.1+h],[.2,.1+h]],wide=[[.2,.1],[.9667,.1],[.9667,.1+h],[.2,.1+h]];return paperLike(a4,300,400)&&!paperLike(wide,300,400)}));
 await done()})();
