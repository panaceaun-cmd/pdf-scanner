// Телефон без Intl.DisplayNames (названия языков): список «Язык меню» всё равно полный, на родных названиях, выбор работает.
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({init:()=>{Intl.DisplayNames=function(){throw new RangeError('нет')}}});
 const r=await page.evaluate(()=>({n:$('uil').options.length,de:[...$('uil').options].find(o=>o.value==='de').textContent,err:JSON.parse(localStorage.getItem('pdfs.errlog')||'[]').filter(x=>/uil/.test(x))}));
 ok('список языков меню полный (54 + «Авто»)',r.n===55,String(r.n));ok('названия на самих языках (Deutsch)',/Deutsch/.test(r.de),r.de);ok('без ошибок',r.err.length===0,r.err.join(' | '));
 await done()})();
