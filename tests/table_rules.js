// Линии таблицы находятся точно (на «фото» документа с таблицей).
const L=require('./lib');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:1100,height:1600}});
 const truth=JSON.parse(L.fs.readFileSync(L.path.join(L.DATA,'truth.json'),'utf8'));
 const r=await page.evaluate(async url=>{const im=await loadImg(url),t=performance.now(),rules=pageRules(im);return{rules,ms:Math.round(performance.now()-t)}},L.dataUrl('table_photo.jpg'));
 const hs=r.rules.filter(x=>x.y0===x.y1).map(x=>Math.round(x.y0)).sort((a,b)=>a-b),vs=r.rules.filter(x=>x.x0===x.x1).map(x=>Math.round(x.x0)).sort((a,b)=>a-b);
 console.log('  горизонтальные:',hs.join(' '),'| ожидалось',truth.h.join(' '));console.log('  вертикальные:',vs.join(' '),'| ожидалось',truth.v.join(' '),'| время',r.ms,'мс');
 ok('найдено ровно 8 горизонтальных и 3 вертикальных линий',hs.length===8&&vs.length===3);
 ok('горизонтальные в пределах 2 пикселей',hs.length===8&&hs.every((y,i)=>Math.abs(y-truth.h[i])<=2));ok('вертикальные в пределах 2 пикселей',vs.length===3&&vs.every((x,i)=>Math.abs(x-truth.v[i])<=2));
 await done()})();
