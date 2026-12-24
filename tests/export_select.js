// Меню «Сохранить / Поделиться»: выбранный формат виден (яркий, рамка, галочка, надпись «Выбрано»), остальные бледнее;
// после выбора кнопки «Сохранить / Поделиться» прокручиваются в поле зрения; нажатие на кнопку видно (вдавливается).
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:369,height:800}});
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=200;c.height=280;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,280);const u=c.toDataURL('image/jpeg');const d=newDoc([u]);docs.unshift(d);openEd(d);ocrExport()});
 await page.waitForTimeout(400);
 const st=()=>page.evaluate(()=>[...document.querySelectorAll('#xfmt .act')].map(b=>{const s=getComputedStyle(b),a=getComputedStyle(b,'::after');return{f:b.dataset.f,on:b.classList.contains('on'),op:+s.opacity,ol:s.outlineStyle,chk:(b.querySelector('.xchk')&&getComputedStyle(b.querySelector('.xchk')).display!=='none')?'✓':''}}));
 let s=await st();const on=s.filter(x=>x.on);ok('выбран один формат, он заметен',on.length===1&&on[0].op===1&&on[0].ol==='solid'&&/✓/.test(on[0].chk),JSON.stringify(on));
 ok('невыбранные бледнее',s.filter(x=>!x.on).every(x=>x.op<.8),JSON.stringify(s.map(x=>x.op)));
 await page.locator('#xfmt [data-f=xlsx]').click();await page.waitForTimeout(900);s=await st();
 ok('после нажатия выбран нажатый (xlsx)',s.find(x=>x.on).f==='xlsx'&&s.filter(x=>x.on).length===1,JSON.stringify(s.filter(x=>x.on)));
 const t=await page.evaluate(()=>$('xsel').textContent);ok('надпись «Выбрано: … Таблица .xlsx»',/Выбрано/.test(t)&&/xlsx/.test(t),t);
 const vis=await page.evaluate(()=>{const r=$('xgo').getBoundingClientRect();return r.bottom<=innerHeight+2&&r.top>=0});ok('кнопки «Сохранить / Поделиться» видны на экране',vis);
 const pr=await page.evaluate(()=>[...document.styleSheets].some(ss=>{try{return[...ss.cssRules].some(r=>/:active/.test(r.selectorText||'')&&/#sc \.act/.test(r.selectorText)&&/scale/.test(r.style.transform))}catch(e){return false}}));ok('нажатие видно: кнопка вдавливается',pr);
 await done()})();
