// Второй проход после съёмки: слишком большая рамка (полоса стола) исправляется, хорошая и ручная рамки не трогаются.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:900,height:900}});
 const r=await page.evaluate(async()=>{
  const W=1200,H=1600,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  x.fillStyle='#30261f';x.fillRect(0,0,W,H);x.fillStyle='#e9d6ae';x.fillRect(240,60,180,1480);
  for(let i=0;i<40;i++){x.fillStyle='rgba(150,110,60,.18)';x.fillRect(240+Math.random()*170,60,2,1480)}
  x.fillStyle='#f1f1ec';x.fillRect(420,120,680,965);x.fillStyle='#333';for(let i=0;i<34;i++)x.fillRect(470,170+i*26,(i%7)*30+380,8);
  x.strokeStyle='#222';x.lineWidth=3;for(let r=0;r<=6;r++){x.beginPath();x.moveTo(470,600+r*55);x.lineTo(1050,600+r*55);x.stroke()}for(const vx of[470,760,1050]){x.beginPath();x.moveTo(vx,600);x.lineTo(vx,930);x.stroke()}
  const img=c.toDataURL('image/jpeg',.92),truth=[[420,120],[1100,120],[1100,1085],[420,1085]].map(p=>[p[0]/W,p[1]/H]);
  const err=q=>Math.max(...q.map((p,i)=>Math.hypot(p[0]-truth[i][0],p[1]-truth[i][1])));
  const wrong=[[250,70],[1120,80],[1125,1110],[245,1105]].map(p=>[p[0]/W,p[1]/H]);
  const a=mkPage(img,wrong);a.f='auto';await build(a,true);
  const b=mkPage(img,truth.map(v=>v.slice()));b.f='auto';await build(b,true);
  const m=mkPage(img,wrong);m.f='auto';await build(m);
  return{before:err(wrong),after:err(a.q),dirtyAfter:a.dirty,good:err(b.q),manual:err(m.q)}});
 console.log('   ошибка углов (доля кадра): до',r.before.toFixed(4),'после',r.after.toFixed(4));
 ok('слишком большая рамка исправлена (ошибка < 3% кадра)',r.after<.03&&r.after<r.before/3);
 ok('после исправления краёв «грязи» нет',r.dirtyAfter===false);
 ok('правильная рамка не изменилась',r.good<.002);
 ok('ручная рамка не изменяется',Math.abs(r.manual-r.before)<.002);
 await done()})();
