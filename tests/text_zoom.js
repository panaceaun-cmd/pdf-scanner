// Android WebView увеличивает текст по системному «Размеру шрифта» (линии таблицы не увеличиваются).
// Текст на листе делится на измеренное увеличение: при 150 % шрифт листа в 1,5 раза меньше, при 100 % — без изменений.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({});
 const r=await page.evaluate(()=>{const el=document.createElement('div');el.style.cssText='position:relative;width:300px;height:100px';document.body.appendChild(el);const o={W:1000,H:400};
   setK(el,o);const k1=+el.style.getPropertyValue('--k');const z1=txtZoom(el);
   const st=document.createElement('style');st.textContent='span[style*="visibility: hidden"]{font-size:60px!important}';document.head.appendChild(st);setK(el,o);const k2=+el.style.getPropertyValue('--k');st.remove();
   return{z1,k1,k2}});
 ok('без увеличения поправки нет',r.z1===1&&Math.abs(r.k1-.3)<1e-6,JSON.stringify(r));ok('при увеличении 150 % шрифт листа уменьшается в 1,5 раза',Math.abs(r.k2-.2)<.005,JSON.stringify(r));
 await done()})();
