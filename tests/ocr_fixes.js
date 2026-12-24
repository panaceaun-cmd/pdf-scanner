// Исправление типичных ошибок букв после распознавания (по строке и по словам этого же листа).
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({});
 const r=await page.evaluate(()=>{const f=fixMix;const v=[{t:'Самопезы 25 мм',lw:[true,false,false]},{t:'Саморезы 45 мм',lw:null}];ocrVocab(v);
   return{a:f('Canal Р1асо 70 mm, 3 т'),b:f('Montante Ingeperfil 70 mm, 2,5 т'),c:f('12 wr'),d:f('Шпаклёвка для швов, 10 kr'),e:f('Самопезы 25 mM. первый слой'),
     keep:[f('Сахар и мука'),f('Акустический гипсокартон РРН 15 мм'),f('Pasta de juntas Placo, 10 kg'),f('Rockwool 1350x400x60 mm')],voc:v[0].t}});
 ok('«Р1асо» в испанской строке → «Placo», «3 т» → «3 m»',r.a==='Canal Placo 70 mm, 3 m',r.a);
 ok('«2,5 т» → «2,5 m»',r.b==='Montante Ingeperfil 70 mm, 2,5 m',r.b);
 ok('«12 wr» → «12 шт», «10 kr» → «10 кг»',r.c==='12 шт'&&r.d==='Шпаклёвка для швов, 10 кг',r.c+' | '+r.d);
 ok('«25 mM» в русской строке → «25 мм»',/25 мм\./.test(r.e),r.e);
 ok('правильные строки не меняются',JSON.stringify(r.keep)===JSON.stringify(['Сахар и мука','Акустический гипсокартон РРН 15 мм','Pasta de juntas Placo, 10 kg','Rockwool 1350x400x60 mm']),JSON.stringify(r.keep));
 ok('сомнительное «Самопезы» → «Саморезы» (слово есть на листе)',r.voc==='Саморезы 25 мм',r.voc);
 await done()})();
