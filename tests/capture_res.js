// Качество снимка: используется полноценное фото камеры (ImageCapture), а не кадр видео; страница ≥ 3000 px;
// видоискатель запрашивает 4K; если фото не получилось — запасной кадр видео.
const L=require('./lib'),fs=require('fs');
const photo='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,'scan_photo.jpg')).toString('base64');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800}});
 await page.evaluate(src=>{window.__cons=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=c=>{__cons.push(c);return g(c)};
   window.__opt=[];window.ImageCapture=class{constructor(t){}async getPhotoCapabilities(){return{imageWidth:{min:640,max:12000}}}
     async takePhoto(o){__opt.push(o);const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=3000;c.height=4000;c.getContext('2d').drawImage(im,0,0,3000,4000);return await new Promise(r=>c.toBlob(r,'image/jpeg',.92))}}},photo);
 await page.locator('#fab').click();await page.waitForTimeout(1500);
 ok('видоискатель запрашивает 4K (3840×2160)',await page.evaluate(()=>{const v=__cons[0]&&__cons[0].video;return v&&v.width&&v.width.ideal===3840&&v.height.ideal===2160}));
 await page.evaluate(()=>capture(null));await page.waitForTimeout(6000);
 const r=await page.evaluate(async()=>{const p=ed.pages[0],im=await loadImg(p.view||p.src);return{w:im.width,h:im.height,opt:__opt[0]}});
 console.log('   страница:',r.w+'×'+r.h,'запрос фото:',JSON.stringify(r.opt));
 ok('снимок — фото камеры до ~12 Мп (imageWidth ≤ 4032)',r.opt&&r.opt.imageWidth===4032);
 ok('страница в высоком разрешении (длинная сторона ≥ 3000 px, было ~1470)',Math.max(r.w,r.h)>=3000);
 ok('подсказка с разрешением снимка показана',await page.evaluate(()=>/Снимок \d+×\d+ · фото камеры/.test(document.getElementById('toast').textContent)||capInfoShown));
 await page.evaluate(()=>{window.ImageCapture=class{constructor(){}async getPhotoCapabilities(){return{}}takePhoto(){return Promise.reject(new Error('nope'))}}});
 await page.evaluate(()=>capture(null));await page.waitForTimeout(4000);
 ok('если фото не удалось — запасной кадр видео, страница всё равно добавлена',await page.evaluate(()=>ed.pages.length===2));
 await done()})();
