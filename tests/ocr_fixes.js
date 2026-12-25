// Исправление типичных ошибок букв после распознавания (по строке и по словам этого же листа).
const L=require('./lib'),zlib=require('zlib'),fs=require('fs');
(async()=>{const{page,ok,done}=await L.open({});
 const r=await page.evaluate(()=>{const f=fixMix;const v=[{t:'Самопезы 25 мм',lw:[true,false,false]},{t:'Саморезы 45 мм',lw:null}];ocrVocab(v);
   return{a:f('Canal Р1асо 70 mm, 3 т'),b:f('Montante Ingeperfil 70 mm, 2,5 т'),c:f('12 wr'),d:f('Шпаклёвка для швов, 10 kr'),e:f('Самопезы 25 mM. первый слой'),
     eur:[f('© con IVA'),f('151,55 ©'),f('Copyright © 2026')],keep:[f('Сахар и мука'),f('Акустический гипсокартон РРН 15 мм'),f('Pasta de juntas Placo, 10 kg'),f('Rockwool 1350x400x60 mm')],voc:v[0].t}});
 ok('«Р1асо» в испанской строке → «Placo», «3 т» → «3 m»',r.a==='Canal Placo 70 mm, 3 m',r.a);
 ok('«2,5 т» → «2,5 m»',r.b==='Montante Ingeperfil 70 mm, 2,5 m',r.b);
 ok('«12 wr» → «12 шт», «10 kr» → «10 кг»',r.c==='12 шт'&&r.d==='Шпаклёвка для швов, 10 кг',r.c+' | '+r.d);
 ok('«25 mM» в русской строке → «25 мм»',/25 мм\./.test(r.e),r.e);
 ok('«©» вместо «€» перед «con IVA» и после числа; в «Copyright © 2026» остаётся',r.eur[0]==='€ con IVA'&&r.eur[1]==='151,55 €'&&r.eur[2]==='Copyright © 2026',JSON.stringify(r.eur));
 ok('правильные строки не меняются',JSON.stringify(r.keep)===JSON.stringify(['Сахар и мука','Акустический гипсокартон РРН 15 мм','Pasta de juntas Placo, 10 kg','Rockwool 1350x400x60 mm']),JSON.stringify(r.keep));
 ok('сомнительное «Самопезы» → «Саморезы» (слово есть на листе)',r.voc==='Саморезы 25 мм',r.voc);
 // словари (как в приложении): исправление слов
 await page.exposeFunction('dictRead',l=>zlib.gunzipSync(fs.readFileSync(L.path.join(__dirname,'..','app','vendor','dict',l+'.dic.gz'))).toString('utf8'));
 const sp=await page.evaluate(async()=>{for(const l of['ru','es']){const t=await dictRead(l),off=[0];for(let i=0;i<t.length;i++)if(t.charCodeAt(i)===10)off.push(i+1);DICT[l]={t,off}}
   const L2=[{t:'Самопезы 25 мм. пеовый слой'},{t:'Напоавляющий профиль 70 мм (пол и потолок)'},{t:'Шпакпёвка для швов'},{t:'Уплотнительная лента под профиль'},
     {t:'Placa de yeso laminado acustica Placo PPH'},{t:'Obramat Castellon, Ronda Circunvalacion 8'},{t:'Masilla acrilica para juntas, lapiz'},{t:'Pasta de juntas Placo, Noutac, Ingeperfil'},{t:'TOTAL: 14 PIEZAS. ВАЖНО: BCE ЛИСТЫ'},{t:'ПОРЕЗАТЬ ПОПОЛАМ НА 1250x1200 MM.'},{t:'A 1250x1200 MM. TOTAL'},{t:'Перевод: «Где y вас рабочий стол'},{t:'Voy a cortar y mismo'}];await ocrSpell(L2);return L2.map(l=>l.t)});
 ok('русские слова по словарю: «пеовый» → «первый», «Самопезы» → «Саморезы», «Напоавляющий» → «Направляющий», «Шпакпёвка» → «Шпаклёвка»',sp[0]==='Саморезы 25 мм. первый слой'&&sp[1].startsWith('Направляющий профиль')&&sp[2]==='Шпаклёвка для швов',JSON.stringify(sp.slice(0,3)));
 ok('правильные русские слова не меняются',sp[3]==='Уплотнительная лента под профиль',sp[3]);
 ok('испанские знаки: acústica, Castellón, Circunvalación, acrílica, lápiz',sp[4]==='Placa de yeso laminado acústica Placo PPH'&&sp[5]==='Obramat Castellón, Ronda Circunvalación 8'&&sp[6]==='Masilla acrílica para juntas, lápiz',JSON.stringify(sp.slice(4,7)));
 ok('марки и названия не меняются (Placo, Noutac, Ingeperfil)',sp[7]==='Pasta de juntas Placo, Noutac, Ingeperfil',sp[7]);
 ok('латинские «BCE», «MM» среди русских слов → «ВСЕ», «ММ»; в испанском тексте «MM» остаётся',sp[8]==='TOTAL: 14 PIEZAS. ВАЖНО: ВСЕ ЛИСТЫ'&&sp[9]==='ПОРЕЗАТЬ ПОПОЛАМ НА 1250x1200 ММ.'&&sp[10]==='A 1250x1200 MM. TOTAL',JSON.stringify(sp.slice(8)));
 ok('одна латинская буква между русскими словами → русская («y вас» → «у вас»), в испанском «y» остаётся',sp[11]==='Перевод: «Где у вас рабочий стол'&&sp[12]==='Voy a cortar y mismo',JSON.stringify(sp.slice(11)));
 // цены сходятся с итогом
 const sm=await page.evaluate(()=>{const R=[];const h=y=>R.push({x0:100,y0:y,x1:900,y1:y,t:2}),v=x=>R.push({x0:x,y0:100,x1:x,y1:500,t:2});[100,180,260,340,420,500].forEach(h);[100,600,900].forEach(v);
   const ln=(t,x,base)=>({t,x,y:base-20,w:t.length*12,h:24,fs:24,base,off:.835,sx:1});
   const o={W:1000,H:700,rules:R,lines:[ln('Товар',110,150),ln('Цена',610,150),ln('Гипсокартон',110,230),ln('151,55',610,230),ln('Профиль',110,310),ln('‚18',630,310),ln('Лента',110,390),ln('1,25',610,390),ln('ИТОГО',110,470),ln('161,98',610,470)]};
   ocrSums(o);const a=o.lines[5].t;o.lines[7].t='‚25';o.lines[9].t='170,00';const b0=o.lines[7].t;ocrSums(o);return[a,o.lines[7].t]});
 ok('цена «‚18» восстановлена из итога: «9,18»',sm[0]==='9,18',sm[0]);ok('итог не сходится с прочитанным обрывком — цена не выдумывается',sm[1]==='‚25',sm[1]);
 await done()})();
