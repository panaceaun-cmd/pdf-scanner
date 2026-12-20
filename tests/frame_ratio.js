// Поиск листа A4 на столах разной светлоты и пропорции результата (режимы A4/Авто/Как снято).
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:390,height:800}});
 const res=await page.evaluate(async()=>{
  const sw=1600,sh=1200,f=.6*Math.hypot(sw,sh),out=[];
  const rot=(rx,ry,rz)=>{const c=Math.cos,s=Math.sin;const Rx=[[1,0,0],[0,c(rx),-s(rx)],[0,s(rx),c(rx)]],Ry=[[c(ry),0,s(ry)],[0,1,0],[-s(ry),0,c(ry)]],Rz=[[c(rz),-s(rz),0],[s(rz),c(rz),0],[0,0,1]];const mul=(A,B)=>A.map((r,i)=>B[0].map((_,j)=>r.reduce((q,_,k)=>q+A[i][k]*B[k][j],0)));return mul(Rz,mul(Ry,Rx))};
  const proj=(w,h,R,t,u,v)=>{const p=[(u-.5)*w,(v-.5)*h,0],X=R[0][0]*p[0]+R[0][1]*p[1]+t[0],Y=R[1][0]*p[0]+R[1][1]*p[1]+t[1],Z=R[2][0]*p[0]+R[2][1]*p[1]+t[2];return[f*X/Z+sw/2,f*Y/Z+sh/2]};
  for(const[name,rx,ry,rz,desk,z]of[['наклон 25°+поворот 8°, светлое дерево',25,0,8,'#e1cdaa',420],['наклон 20/-15°, среднее дерево',20,-15,-5,'#be9664',400],['наклон 35°, очень светлый стол',35,10,0,'#e8e2d4',430]]){
   const R=rot(rx*Math.PI/180,ry*Math.PI/180,rz*Math.PI/180),t=[0,0,z],w=210,h=297,c=document.createElement('canvas');c.width=sw;c.height=sh;const x=c.getContext('2d');
   x.fillStyle=desk;x.fillRect(0,0,sw,sh);for(let i=0;i<60;i++){x.strokeStyle='rgba(120,80,40,.07)';x.beginPath();x.moveTo(0,i*20+Math.random()*10);x.lineTo(sw,i*20+Math.random()*10);x.stroke()}
   const P=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>proj(w,h,R,t,u,v));
   x.fillStyle='rgba(0,0,0,.18)';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0]+8,p[1]+10):x.moveTo(p[0]+8,p[1]+10));x.fill();
   x.fillStyle='#f4f4f0';x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();
   x.strokeStyle='#333';x.lineWidth=3;for(let k=1;k<40;k++){const v=.06+k*.022,a=proj(w,h,R,t,.1,v),b=proj(w,h,R,t,.9-(k%4)*.1,v);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
   const url=c.toDataURL('image/jpeg',.92),exp=P.map(p=>[p[0]/sw,p[1]/sh]),q=await findDocImg(url,false),r={name,found:!!q};
   if(q){r.err=Math.max(...q.map((p,i)=>Math.hypot(p[0]-exp[i][0],p[1]-exp[i][1])));r.modes={};for(const m of['a4','auto','free']){ratioMode=m;const o=await warp(url,q),im=await loadImg(o);r.modes[m]=im.width/im.height}}
   out.push(r)}
  ratioMode='a4';return out});
 for(const r of res){console.log('  ',r.name,JSON.stringify({found:r.found,err:r.err&&+r.err.toFixed(4),modes:r.modes&&Object.fromEntries(Object.entries(r.modes).map(([k,v])=>[k,+v.toFixed(3)]))}));
  ok('рамка найдена: '+r.name,r.found&&r.err<.01);ok('  A4: пропорции 0.707',r.found&&Math.abs(r.modes.a4-.7071)<.006);ok('  «Как снято» ближе 3% к A4',r.found&&Math.abs(r.modes.free/.7071-1)<.03)}
 await done()})();
