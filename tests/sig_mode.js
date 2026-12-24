// Подпись: лист на весь экран (без шапки, миниатюр и инструментов), меню подписи не закрывает лист, «✓ Поставить» читается полностью;
// «Поставить» и «Назад» возвращают обычное меню; повторная «Подпись» — подпись на прежнем месте, её можно передвинуть (ставится заново на чистый лист).
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:369,height:800}});
 await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=1000;c.height=1414;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1000,1414);x.fillStyle='#000';x.font='60px sans-serif';x.fillText('Договор',300,200);
   const u=c.toDataURL('image/jpeg',.9);const d=newDoc([u]);docs.unshift(d);openEd(d);
   const g=document.createElement('canvas');g.width=640;g.height=240;const y=g.getContext('2d');y.lineWidth=12;y.strokeStyle='#00c';y.beginPath();y.moveTo(40,200);y.bezierCurveTo(200,0,400,240,600,40);y.stroke();sig=g.toDataURL('image/png')});
 await page.waitForTimeout(1500);
 await page.locator('#sig').click();await page.waitForTimeout(900);
 const st=()=>page.evaluate(()=>{const vis=e=>!!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;const bar=document.querySelector('.sigbar'),ok=bar&&bar.querySelector('[data-k=ok]'),pv=$('pv').getBoundingClientRect(),br=bar?bar.getBoundingClientRect():null;
   return{sigm:$('ed').classList.contains('sigm'),hdr:vis(document.querySelector('#ed>header')),th:vis($('thumbs')),tb:vis($('etb')),bar:!!bar,okFit:ok?ok.scrollWidth<=ok.clientWidth+1&&ok.getBoundingClientRect().right<=innerWidth:false,okT:ok?ok.textContent:'',
     cover:br?pv.bottom<=br.top+1:false,pvH:pv.height,sgo:!!document.querySelector('.sigo')}});
 let s=await st();
 ok('лист на весь экран: шапки, миниатюр и инструментов нет',s.sigm&&!s.hdr&&!s.th&&!s.tb,JSON.stringify(s));
 ok('лист крупный (выше 450 точек) и меню его не закрывает',s.pvH>450&&s.cover,JSON.stringify(s));
 ok('«✓ Поставить» читается полностью',s.okFit&&/Поставить/.test(s.okT),JSON.stringify(s));
 await page.locator('.sigbar [data-k=zp]').click();await page.waitForTimeout(200);ok('лист увеличивается',await page.evaluate(()=>Z.s>1.2));
 await page.locator('.sigbar [data-k=z1]').click();
 // переносим подпись вверх-влево и ставим
 const b=await page.locator('.sigo').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2-60,b.y+b.height/2-150,{steps:6});await page.mouse.up();
 const pos1=await page.evaluate(()=>{const d=document.querySelector('.sigo'),im=$('pv');return{l:(d.offsetLeft-im.offsetLeft)/im.clientWidth,t:(d.offsetTop-im.offsetTop)/im.clientHeight}});
 await page.locator('.sigbar [data-k=ok]').click();await page.waitForTimeout(1500);
 s=await st();ok('после «Поставить» — обычное меню',!s.sigm&&s.hdr&&s.tb&&!s.bar,JSON.stringify(s));
 const sb=await page.evaluate(()=>{const p=ed.pages[pi];return p.sb?{l:p.sb.pos.l,t:p.sb.pos.t,src:p.sb.src.length,cur:p.src.length,same:p.sb.src===p.src}:null});
 ok('место подписи и лист без подписи запомнены',!!sb&&Math.abs(sb.l-pos1.l)<.01&&Math.abs(sb.t-pos1.t)<.01&&!sb.same,JSON.stringify(sb)+' '+JSON.stringify(pos1));
 // повторно: подпись на прежнем месте, на листе без подписи
 await page.locator('#sig').click();await page.waitForTimeout(900);s=await st();
 const pos2=await page.evaluate(()=>{const d=document.querySelector('.sigo'),im=$('pv');return{l:(d.offsetLeft-im.offsetLeft)/im.clientWidth,t:(d.offsetTop-im.offsetTop)/im.clientHeight,src:$('pv').src===ed.pages[pi].sb.view}});
 ok('повторная «Подпись»: снова на весь экран, подпись на прежнем месте',s.sigm&&Math.abs(pos2.l-pos1.l)<.01&&Math.abs(pos2.t-pos1.t)<.01,JSON.stringify(pos2));
 ok('показан лист без подписи (старая подпись не двоится)',pos2.src);
 // «Назад» возвращает обычное меню
 await page.evaluate(()=>window.appBack());await page.waitForTimeout(400);s=await st();ok('«Назад» — обычное меню, подпись осталась',!s.sigm&&s.hdr&&!s.bar&&await page.evaluate(()=>!!ed.pages[pi].sb));
 // повторно ставим чуть ниже — подпись ставится на чистый лист (не вторая)
 await page.locator('#sig').click();await page.waitForTimeout(900);await page.locator('.sigbar [data-k=ok]').click();await page.waitForTimeout(1500);
 const n=await page.evaluate(async()=>{const p=ed.pages[pi],im=await loadImg(p.src),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const D=x.getImageData(0,0,c.width,c.height).data;let b=0;for(let i=0;i<D.length;i+=4)if(D[i+2]>150&&D[i]<90)b++;return b});
 const n1=await page.evaluate(async()=>{const p=ed.pages[pi],im=await loadImg(p.sb.src),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);const D=x.getImageData(0,0,c.width,c.height).data;let b=0;for(let i=0;i<D.length;i+=4)if(D[i+2]>150&&D[i]<90)b++;return b});
 ok('повторная постановка — одна подпись на чистом листе',n1===0&&n>200,'синих точек: на листе '+n+', на чистом '+n1);
 await done()})();
