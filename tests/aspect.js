// Математика настоящих пропорций листа по четырём углам (перспектива): trueAspect.
const L=require('./lib'),src=L.fs.readFileSync(L.path.join(L.ROOT,'app','scanner.html'),'utf8');
const a=src.indexOf('function trueAspect('),b=src.indexOf('function paperLike(');if(a<0||b<0){console.log('FAIL не найдена функция trueAspect');process.exit(1)}
const trueAspect=new Function(src.slice(a,b)+';return trueAspect')();
const sw=4000,sh=3000,deg=d=>d*Math.PI/180;
function rot(rx,ry,rz){const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);const Rx=[[1,0,0],[0,cx,-sx],[0,sx,cx]],Ry=[[cy,0,sy],[0,1,0],[-sy,0,cy]],Rz=[[cz,-sz,0],[sz,cz,0],[0,0,1]];const mul=(A,B)=>A.map((r,i)=>B[0].map((_,j)=>r.reduce((s,_,k)=>s+A[i][k]*B[k][j],0)));return mul(Rz,mul(Ry,Rx))}
function proj(w,h,R,f){const pts=[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]];return pts.map(p=>{const X=R[0][0]*p[0]+R[0][1]*p[1]+R[0][2]*p[2],Y=R[1][0]*p[0]+R[1][1]*p[1]+R[1][2]*p[2],Z=R[2][0]*p[0]+R[2][1]*p[1]+R[2][2]*p[2]+420;return[f*X/Z+sw/2,f*Y/Z+sh/2]})}
const poses=[[0,0,0],[25,0,0],[40,0,0],[0,30,0],[20,20,0],[35,-25,10],[0,0,15],[50,0,0]];
for(const[f,tol,label]of[[3000,.012,'фокус как в расчёте'],[2400,.15,'фокус на 20% меньше (дальше «A4» всё равно подгоняет)'],[3600,.15,'фокус на 20% больше']]){let worst=0;
  for(const p of poses)for(const[w,h]of[[210,297],[297,210]]){const Q=proj(w,h,rot(deg(p[0]),deg(p[1]),deg(p[2])),f);worst=Math.max(worst,Math.abs(trueAspect(Q,sw,sh)/(w/h)-1))}
  const good=worst<tol;console.log((good?'PASS ':'FAIL ')+'пропорции A4 при наклонах до 50°, '+label+': худшая ошибка '+(worst*100).toFixed(1)+'% (допуск '+tol*100+'%)');if(!good)process.exitCode=1}
