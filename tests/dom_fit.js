// Страховка на экране: даже если расчётная подгонка не сработала (строки наложены, касаются линий, флажки разные),
// в окне текста строки каждой ячейки стоят друг под другом с промежутком и не касаются линий; все флажки — одинаковый ☐.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:390,height:800}});
 await page.evaluate(()=>{const W=1000,H=700,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);const u=c.toDataURL('image/jpeg');
   const rules=[];for(const y of[100,160,220,280,340])rules.push({x0:50,y0:y,x1:950,y1:y,t:3});for(const X of[50,110,700,950])rules.push({x0:X,y0:100,x1:X,y1:340,t:3});
   const ln=(t,x,base,fs)=>({t,x,y:base-fs*.8,w:t.length*fs*.5,h:fs,base,fs,sx:1,off:.93});
   const lines=[];for(let r=0;r<4;r++){const y0=100+r*60;lines.push(ln('Producto número '+r,115,y0+30,26),ln('Перевод строки '+r,115,y0+40,26),ln('1 caja',705,y0+30,26),ln(r%2?'□':'☐',62,y0+20,r%2?12:30))}
   const d=newDoc([u]);docs.unshift(d);openEd(d);const p=d.pages[0];p.ocr={W,H,ang:0,bg:null,fit:OCRFITV,rules,lines};p.txt='';showOcr(p)});
 await page.waitForTimeout(900);
 const r=await page.evaluate(()=>{const o=ed.pages[0].ocr,lay=$('olay'),lr=lay.getBoundingClientRect(),k=lr.width/o.W,B=ocrBox(o),bad=[],cells={};
   lay.querySelectorAll('.ol').forEach(d=>{const l=o.lines[+d.dataset.i];const C=ocrCell(o,l,B),q=d.getBoundingClientRect(),b={t:(q.top-lr.top)/k,b:(q.bottom-lr.top)/k,l:(q.left-lr.left)/k,r:(q.right-lr.left)/k,s:l.t};
     if(b.t<C.t+1.5||b.b>C.u-1.5)bad.push('линия: '+l.t);(cells[Math.round(C.a)+'|'+Math.round(C.t)]=cells[Math.round(C.a)+'|'+Math.round(C.t)]||[]).push(b)});
   for(const k2 in cells){const A=cells[k2];for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.l<b.r&&b.l<a.r&&a.t<b.b-.5&&b.t<a.b-.5)bad.push(a.s+' × '+b.s)}}
   const cb=o.lines.filter(l=>l.t==='☐').map(l=>Math.round(l.fs*10)/10);return{bad,cb}});
 ok('строки ячейки не касаются друг друга и линий таблицы',r.bad.length===0,r.bad.slice(0,4).join(' | '));
 // флажки: разного вида и размера → одинаковые ☐ одного размера, по центру колонки, на высоте первой строки ряда
 await page.evaluate(()=>{$('sheet').hidden=true;const p=ed.pages[0];p.ocr.fit=0;p.ocr.src='pdf';showOcr(p)});await page.waitForTimeout(800);
 const cb=await page.evaluate(()=>{const o=ed.pages[0].ocr,C=o.lines.filter(l=>l.t==='☐');return{n:C.length,fs:[...new Set(C.map(l=>Math.round(l.fs*10)))],xs:[...new Set(C.map(l=>Math.round(l.x)))]}});
 ok('все флажки одинаковые ☐ одного размера и в одном месте колонки',cb.n===4&&cb.fs.length===1&&cb.xs.length===1,JSON.stringify(cb));
 ok('размер текста задан без cqw (работает и в старом Android WebView): px = размер строки × масштаб листа × OLM, уменьшено transform-ом',await page.evaluate(()=>{const o=ed.pages[0].ocr,lay=$('olay'),k=lay.clientWidth/o.W;return[...lay.querySelectorAll('.ol')].every(d=>{const l=o.lines[+d.dataset.i];return !/cqw/.test(d.getAttribute('style'))&&Math.abs(parseFloat(getComputedStyle(d).fontSize)-l.fs*k*OLM)<.6*OLM&&/scale\(0.25\)/.test(d.style.transform)})}));
 await done()})();
