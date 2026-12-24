// Автофокус перед снимком: точка резкости — середина листа, single-shot фокус, ожидание резкости; камера в режиме постоянного автофокуса;
// размытое фото переснимается после повторного фокуса, берётся более резкое.
const L=require('./lib'),fs=require('fs');
const photo='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,'scan_photo.jpg')).toString('base64');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800}});
 await page.evaluate(src=>{window.__ac=[];window.__shots=0;
   const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   navigator.mediaDevices.getUserMedia=async c=>{const s=await g(c);const tr=s.getVideoTracks()[0];tr.getCapabilities=()=>({focusMode:['continuous','single-shot','manual'],pointsOfInterest:{},exposureMode:['continuous']});
     tr.applyConstraints=async x=>{__ac.push({t:performance.now(),x:JSON.parse(JSON.stringify(x))})};return s};
   /* первое фото размыто, второе резкое */
   window.ImageCapture=class{constructor(t){}async getPhotoCapabilities(){return{imageWidth:{min:640,max:4032}}}
     async takePhoto(o){__shots++;window.__shotT=window.__shotT||[];__shotT.push(performance.now());const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=1500;c.height=2000;const x=c.getContext('2d');if(__shots===1)x.filter='blur(14px)';x.drawImage(im,0,0,1500,2000);return await new Promise(r=>c.toBlob(r,'image/jpeg',.92))}}},photo);
 await page.locator('#fab').click();await page.waitForTimeout(1800);
 ok('камера включена с постоянным автофокусом',await page.evaluate(()=>__ac.some(a=>a.x.advanced&&a.x.advanced[0].focusMode==='continuous')));
 await page.evaluate(()=>{__ac.length=0;window.sharpOf0=sharpOf;let n=0;sharpOf=(src,q)=>src.tagName==='VIDEO'?300:sharpOf0(src,q)});
 await page.evaluate(()=>capture([[.2,.2],[.8,.2],[.8,.8],[.2,.8]]));await page.waitForTimeout(9000);
 const r=await page.evaluate(()=>({ac:__ac.map(a=>({t:a.t,f:a.x.advanced[0].focusMode,p:a.x.advanced[0].pointsOfInterest})),shots:__shots,st:__shotT,n:ed.pages.length}));
 const f1=r.ac.find(a=>a.f==='single-shot');
 ok('перед снимком — фокус single-shot в середину листа',!!f1&&f1.p&&Math.abs(f1.p[0].x-.5)<.01&&Math.abs(f1.p[0].y-.5)<.01,JSON.stringify(r.ac.slice(0,2)));
 ok('снимок сделан после фокусировки (ожидание резкости ≥ 0,35 с)',!!f1&&r.st[0]-f1.t>=350,f1?Math.round(r.st[0]-f1.t)+' мс':'нет фокуса');
 ok('размытое фото переснято после повторного фокуса',r.shots===2&&r.ac.filter(a=>a.f==='single-shot').length>=2,JSON.stringify({shots:r.shots}));
 ok('страница добавлена',r.n===1);
 await done()})();
