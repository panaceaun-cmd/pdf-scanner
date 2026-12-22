// Белый лист с таблицей на светлой мятой ткани (почти тот же цвет), наклон и перспектива.
// Видоискатель (кадр 176 px) и снимок находят именно лист, а не таблицу на нём; быстро.
const L=require('./lib'),fs=require('fs'),cp=require('child_process');
cp.execFileSync('python3',[L.path.join(__dirname,'fabric_make.py')],{env:{...process.env,TEST_DATA:L.DATA}});
const T=JSON.parse(fs.readFileSync(L.path.join(L.DATA,'fabric_truth.json')));
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800}});
 const err=(q,t)=>q?Math.max(...q.map((p,i)=>Math.hypot(p[0]-t[i][0],p[1]-t[i][1]))):9;
 let liveBad=0,fullBad=0,tmax=0;
 for(const n of[1,2,3]){const src='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(L.DATA,'fabric_'+n+'.jpg')).toString('base64');
  const r=await page.evaluate(async s=>{const im=await loadImg(s),k=176/Math.max(im.width,im.height),c=cv(Math.round(im.width*k),Math.round(im.height*k)),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);
     const d=x.getImageData(0,0,c.width,c.height).data;const ql=detect(d,c.width,c.height,true);const ts=[];for(let i=0;i<5;i++){const t1=performance.now();detect(d,c.width,c.height,true);ts.push(performance.now()-t1)}ts.sort((p,q)=>p-q);const tl=ts[2];let t0;
     t0=performance.now();const qf=await findDocImg(s,false);return{ql,qf,tl,tf:performance.now()-t0}},src);
  const el=err(r.ql,T[n]),ef=err(r.qf,T[n]);tmax=Math.max(tmax,r.tl);if(el>.035)liveBad++;if(ef>.015)fullBad++;
  console.log('   фото',n,'видоискатель: ошибка',el.toFixed(3),Math.round(r.tl)+' мс','| снимок: ошибка',ef.toFixed(3),Math.round(r.tf)+' мс')}
 ok('видоискатель находит лист на светлой ткани (рамка-подсказка, ошибка углов < 3,5%) на всех 3 фото',liveBad===0,'('+(3-liveBad)+'/3)');
 ok('снимок: углы листа точно (ошибка < 1,5%) на всех 3 фото, таблица на листе не путается с листом',fullBad===0,'('+(3-fullBad)+'/3)');
 ok('поиск в видоискателе быстрый (< 90 мс на кадр на компьютере)',tmax<90,'('+Math.round(tmax)+' мс)');
 // настоящая сцена пользователя: белый лист со сгибом на тёмной ткани, нижний левый угол в тени (кадр видоискателя без рамки приложения)
 {const t=[[73/598,211/1062],[578/598,207/1062],[592/598,968/1062],[70/598,918/1062]],src='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,'real_fabric_fold.jpg')).toString('base64');
  const r=await page.evaluate(async s=>{ratioMode='a4';const im=await loadImg(s),k=176/Math.max(im.width,im.height),c=cv(Math.round(im.width*k),Math.round(im.height*k)),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);
    const ql=detect(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,true),qf=await findDocImg(s,false);return{ql,qf,shape:ql&&paperLike(ql,im.width,im.height)}},src);
  const el=err(r.ql,t),ef=err(r.qf,t);console.log('   сцена пользователя: видоискатель',el.toFixed(3),'снимок',ef.toFixed(3));
  ok('сцена пользователя (сгиб, тень на листе, тёмная ткань): рамка по краям листа, а не по тени (ошибка < 4,5%)',el<.045&&ef<.035,'('+el.toFixed(3)+' / '+ef.toFixed(3)+')');
  ok('сцена пользователя: рамка проходит проверку «лист A4» — автоснимок не ждёт зря',r.shape===true)}
 await done()})();
