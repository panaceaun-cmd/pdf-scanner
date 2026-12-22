// Фокус по нажатию на видоискатель: точка резкости — там, куда нажали; кольцо фокуса показывается.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:400,height:800}});
 await page.locator('#fab').click();await page.waitForTimeout(1500);
 await page.evaluate(()=>{const tr=stream.getVideoTracks()[0];window.__ap=[];tr.getCapabilities=()=>({focusMode:['continuous','single-shot','manual'],exposureMode:['continuous'],pointsOfInterest:true});tr.applyConstraints=async c=>{__ap.push(c)}});
 const b=await page.evaluate(()=>{const v=$('vid').getBoundingClientRect();return{x:v.left+v.width/2,y:v.top+v.height/2}});
 await page.mouse.click(b.x,b.y);await page.waitForTimeout(120);
 const r=await page.evaluate(()=>({ap:__ap[0]&&__ap[0].advanced[0],ring:!!document.querySelector('#cwrap .fring')}));
 ok('нажатие на видоискатель — фокус и замер света в этой точке',r.ap&&r.ap.focusMode==='single-shot'&&r.ap.pointsOfInterest&&Math.abs(r.ap.pointsOfInterest[0].x-.5)<.05&&Math.abs(r.ap.pointsOfInterest[0].y-.5)<.05,JSON.stringify(r.ap));
 ok('показано кольцо фокуса',r.ring);
 await page.evaluate(()=>{const tr=stream.getVideoTracks()[0];tr.getCapabilities=()=>({});});await page.mouse.click(b.x,b.y-40);await page.waitForTimeout(100);
 ok('камера без фокусировки по точке — ничего не ломается, кольцо пунктиром',await page.evaluate(()=>!!document.querySelector('#cwrap .fring.no')&&__ap.length===1));
 await done()})();
