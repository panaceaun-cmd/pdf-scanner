// Предупреждение о повторной странице: распознавание повтора и диалог «Да/Нет».
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open();
 const d={A:L.dataUrl('A.png'),B:L.dataUrl('B.png'),A2:L.dataUrl('A2.jpg'),B2:L.dataUrl('B2.png'),T:L.dataUrl('T.png'),T2:L.dataUrl('T2.jpg'),T3:L.dataUrl('T3.png')};
 const r=await page.evaluate(async d=>{ed=newDoc([d.A,d.B,d.T]);const o={};
  o.same=await findDup(mkPage(d.A2));o.sameTable=await findDup(mkPage(d.T2));o.otherText=await findDup(mkPage(d.B2));o.otherTable=await findDup(mkPage(d.T3));return o},d);
 console.log('  findDup (индекс совпавшей страницы, -1 = повтора нет):',JSON.stringify(r));
 ok('та же страница, снятая ещё раз → повтор страницы 1',r.same===0);
 ok('та же таблица, снятая ещё раз → повтор страницы 3',r.sameTable===2);
 ok('другой текст той же вёрстки не считается повтором',r.otherText===-1);
 ok('другая таблица не считается повтором',r.otherTable===-1);
 const run=async a=>{const pr=page.evaluate(()=>askDup(1));await page.waitForTimeout(150);const txt=await page.locator('#sc').innerText();
  if(a==='y')await page.locator('#dy').click();else if(a==='n')await page.locator('#dn').click();else await page.mouse.click(10,10);return{ans:await pr,txt}};
 const y=await run('y'),n=await run('n'),b=await run('b');
 ok('диалог: «Повторить снимок?»',/Повторить снимок\?/.test(y.txt));ok('«Да» оставляет снимок',y.ans===true);ok('«Нет» удаляет снимок',n.ans===false);ok('закрытие окна удаляет снимок',b.ans===false);
 await done()})();
