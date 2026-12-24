// Android WebView увеличивает текст по системному «Размеру шрифта» (линии таблицы не увеличиваются).
// Текст на листе делится на измеренное увеличение: при 150 % шрифт листа в 1,5 раза меньше, при 100 % — без изменений.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({});
 const r=await page.evaluate(()=>{const el=document.createElement('div');el.style.cssText='position:relative;width:300px;height:100px';document.body.appendChild(el);const o={W:1000,H:400};
   setK(el,o);const k1=+el.style.getPropertyValue('--k');const z1=txtZoom(el);
   const st=document.createElement('style');st.textContent='span[style*="visibility: hidden"]{font-size:60px!important}';document.head.appendChild(st);setK(el,o);const k2=+el.style.getPropertyValue('--k');st.remove();
   return{z1,k1,k2}});
 ok('без увеличения поправки нет',r.z1===1&&Math.abs(r.k1-.3)<1e-6,JSON.stringify(r));ok('при увеличении 150 % шрифт листа уменьшается в 1,5 раза',Math.abs(r.k2-.2)<.005,JSON.stringify(r));
 // минимальный размер шрифта Android WebView (8 px): строки листа рисуются крупнее и уменьшаются — настоящий шрифт не мельче 8 px, на экране размер прежний
 const m=await page.evaluate(()=>{const lay=document.createElement('div');lay.className='ocr';lay.style.cssText='position:relative;width:340px;height:480px';document.body.appendChild(lay);
   const o={W:2840,H:4015,rules:[],lines:[{t:'Нож для резки листов',x:300,y:900,w:500,h:40,fs:40,base:940,off:.835,sx:1}]};lay.innerHTML=ocrHtml(o);setK(lay,o);const d=lay.querySelector('.ol'),r=d.getBoundingClientRect();
   return{cfs:parseFloat(getComputedStyle(d).fontSize),h:r.height,exp:40*340/2840}});
 ok('настоящий шрифт строк не мельче 8 px (Android его не увеличит)',m.cfs>=8,JSON.stringify(m));ok('на экране строка прежнего размера',Math.abs(m.h-m.exp)<m.exp*.25,JSON.stringify(m));
 await done()})();
