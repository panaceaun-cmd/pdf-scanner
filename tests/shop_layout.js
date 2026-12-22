// Макет как у пользователя: фото списка покупок (таблица, в ячейке испанская строка и русская под ней).
// Проверяем, что распознанный текст стоит «как будто там и был»: без наложений, тем же размером, на тех же местах.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),os=require('os');
try{cp.execFileSync('tesseract',['--version'],{stdio:'ignore'})}catch(e){console.log('SKIP: нет tesseract');process.exit(0)}
cp.execFileSync('python3',[L.path.join(__dirname,'shop_doc_make.py')],{env:{...process.env,TEST_DATA:L.DATA}});
const truth=JSON.parse(fs.readFileSync(L.path.join(L.DATA,'shop_truth.json'),'utf8'));
(async()=>{const{page,ok,done}=await L.open({viewport:{width:1000,height:1500},init:()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})}});
 let n=0;await page.exposeFunction('cliOcr',async(u,psm)=>{const f=L.path.join(os.tmpdir(),'sband'+(n++)+'.png');fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
   const tsv=cp.execFileSync('tesseract',[f,'stdout','-l','rus+spa+eng','--psm',String(psm||3),'tsv'],{maxBuffer:1e8,stdio:['ignore','pipe','ignore']}).toString().split('\n').slice(1).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]&&r[11].trim());
   const g={};for(const r of tsv){const k=r[2]+'_'+r[3]+'_'+r[4];(g[k]=g[k]||[]).push({text:r[11],confidence:+r[10],bbox:{x0:+r[6],y0:+r[7],x1:+r[6]+ +r[8],y1:+r[7]+ +r[9]}})}
   const lines=Object.values(g).map(W=>({text:W.map(w=>w.text).join(' ')+'\n',confidence:W.reduce((s,w)=>s+w.confidence,0)/W.length,bbox:{x0:Math.min(...W.map(w=>w.bbox.x0)),y0:Math.min(...W.map(w=>w.bbox.y0)),x1:Math.max(...W.map(w=>w.bbox.x1)),y1:Math.max(...W.map(w=>w.bbox.y1))},words:W}));
   return{lines,text:lines.map(l=>l.text).join('')}});
 await page.evaluate(()=>{window.Tesseract={createWorker:async()=>{const w={psm:3,setParameters:async p=>{if(p.tessedit_pageseg_mode)w.psm=+p.tessedit_pageseg_mode},terminate(){},recognize:async u=>({data:await cliOcr(u,w.psm)})};return w}}});
 const src='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(L.DATA,'shop_photo.jpg')).toString('base64');
 await page.evaluate(async s=>{const d=newDoc([s]);d.pages[0].view=s;d.pages[0].src=s;docs.unshift(d);openEd(d)},src);await page.waitForTimeout(600);
 await page.evaluate(()=>ocr(true));await page.waitForTimeout(500);
 const G=await page.evaluate(()=>{const o=ed.pages[0].ocr;return{ang:o.ang||0,W:o.W,H:o.H,rules:o.rules}});
 /* выпрямленный лист: координаты оригинала поворачиваем так же */
 {const a=G.ang*Math.PI/180,cx=G.W/2,cy=G.H/2;for(const t of truth){const X=t.x+t.w/2-cx,Y=t.y+t.h/2-cy,nx=cx+X*Math.cos(a)+Y*Math.sin(a),ny=cy-X*Math.sin(a)+Y*Math.cos(a);t.x=nx-t.w/2;t.y=ny-t.h/2}}
 console.log('   наклон листа:',G.ang+'°');if(process.env.DBG2)console.log(JSON.stringify(G.rules.map(r=>[r.x0,r.y0,r.x1,r.y1].map(v=>Math.round(v)))));
 const R=await page.evaluate(()=>{const o=ed.pages[0].ocr;return o.lines.map(l=>({b:!!l.b,t:l.t,base:l.base,x:l.x,y:l.y,w:l.w,h:l.h,fs:l.fs,sx:l.sx,base:l.base}))});
 await page.evaluate(()=>{const s=document.querySelector('#olay');s.scrollIntoView()});await page.waitForTimeout(300);
 await page.locator('#olay').screenshot({path:L.path.join(L.DATA,'shop_render.png')});
 // ожидаемый размер в шрифте приложения: при котором надпись занимает ту же ширину, что в оригинале
 const exp=await page.evaluate(T=>{const c=document.createElement('canvas').getContext('2d');c.font='100px '+OFNT;return T.map(t=>{const m=c.measureText(t.t);return t.w/((m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/100)})},truth);truth.forEach((t,i)=>t.e=exp[i]);
 // сопоставление с оригиналом
 const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),sim=(a,b)=>{a=norm(a);b=norm(b);if(!a||!b)return 0;let m=0;const B=b.split('');for(const ch of a){const i=B.indexOf(ch);if(i>=0){m++;B.splice(i,1)}}return 2*m/(a.length+b.length)};
 const box=l=>({x0:l.x,x1:l.x+l.w,y0:l.base-l.fs*.73,y1:l.base});
 let ovl=0;for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=box(R[i]),b=box(R[j]),ix=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),iy=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);
   if(ix>0&&iy>0&&ix*iy>.25*Math.min((a.x1-a.x0)*(a.y1-a.y0),(b.x1-b.x0)*(b.y1-b.y0))){ovl++;console.log('   наложение:',R[i].t,'|',R[j].t)}}
 const errs=[],pos=[];let miss=0,bOk=0,bAll=0,bFalse=0;
 for(const t of truth){const c=R.filter(l=>Math.abs(l.y+l.h/2-(t.y+t.h/2))<t.h*1.2+12&&l.x<t.x+t.w&&l.x+l.w>t.x).map(l=>({l,s:sim(l.t,t.t)})).sort((a,b)=>b.s-a.s)[0];
   if(!c||c.s<.6){miss++;console.log('   нет/плохо:',t.t,c?'→ '+c.l.t:'');continue}
   if(t.b){bAll++;if(c.l.b)bOk++}else if(c.l.b&&sim(c.l.t,t.t)>.8){bFalse++;console.log('   лишний жирный:',c.l.t)}
   if(process.env.DBG)console.log('   ',t.t.slice(0,28),'exp',t.e.toFixed(1),'fs',c.l.fs.toFixed(1),'sx',c.l.sx.toFixed(2),'h',t.h.toFixed(1),c.l.h.toFixed(1));errs.push(Math.min(Math.abs(c.l.fs/t.e-1),Math.abs(c.l.fs/t.s-1)));pos.push(Math.abs(c.l.x-t.x))}
 const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,big=errs.filter(e=>e>.2).length,sq=R.filter(l=>l.sx<.71||l.sx>1.4).length;
 console.log('   строк:',R.length,'наложений:',ovl,'нет:',miss,'ошибка размера ср.',(mean(errs)*100).toFixed(1)+'%','>20%:',big,'сжато/растянуто:',sq,'сдвиг x ср.',mean(pos).toFixed(1));
 const hz=G.rules.filter(r=>r.y0===r.y1),vt=G.rules.filter(r=>r.x0===r.x1),near=(a,b)=>Math.abs(a-b)<.6;
 const joined=hz.filter(h=>h.x1-h.x0>G.W*.3&&vt.some(v=>h.y0>=v.y0-1&&h.y0<=v.y1+1)).every(h=>vt.some(v=>near(v.x0,h.x0))&&vt.some(v=>near(v.x0,h.x1)));
 ok('линии таблицы строго горизонтальные и вертикальные, концы состыкованы',G.rules.length>=10&&hz.length+vt.length===G.rules.length&&joined,'('+hz.length+' гор., '+vt.length+' верт.)');
 if(process.env.SHOP_HARD)ok('наклонённый лист выпрямлен (наклон найден 0,8–1,2°)',Math.abs(G.ang)>.8&&Math.abs(G.ang)<1.2,'('+G.ang+'°)');
 if(process.env.DBG2)for(const ref of ['25031223','25101896','25078684']){const r=R.find(l=>l.t.includes(ref));if(r)console.log('   ряд',ref,R.filter(l=>Math.abs(l.base-r.base)<r.fs*.8).map(l=>l.t.slice(0,12)+'@'+l.base.toFixed(1)).join(' | '))}
 const rowOk=['25031223','25101896','25078684','10927126'].map(ref=>{const r=R.find(l=>l.t.includes(ref));if(!r)return true;const same=R.filter(l=>l!==r&&Math.abs(l.base-r.base)<r.fs*.3);return same.length>0&&same.every(l=>Math.abs(l.base-r.base)<.01)});
 ok('надписи одного ряда таблицы стоят ровно на одной линии',rowOk.filter(Boolean).length>=3,'('+rowOk.join(',')+')');
 const col=R.filter(l=>/^\d{8}$/.test(l.t.trim())).map(l=>l.x);
 ok('числа одной колонки начинаются ровно с одного отступа',col.length>=5&&Math.max(...col)-Math.min(...col)<.01,'('+col.length+', разброс '+(col.length?(Math.max(...col)-Math.min(...col)).toFixed(2):'-')+')');
 ok('строки не наезжают друг на друга',ovl===0,'('+ovl+')');
 ok('найдено ≥ 90% строк оригинала',miss<=truth.length*.1,'('+(truth.length-miss)+'/'+truth.length+')');
 ok('размер шрифта как в оригинале: средняя ошибка < 10%, ошибка > 20% не больше 3 строк',mean(errs)<.1&&big<=3,'('+(mean(errs)*100).toFixed(1)+'%, '+big+')');
 ok('буквы не сжаты и не растянуты (0,72–1,4)',sq<=1,'('+sq+')');
 ok('строки начинаются там же (сдвиг < 8 px на 1240)',mean(pos)<8,'('+mean(pos).toFixed(1)+')');
 ok('жирные строки найдены (≥ 4 из 6), лишних жирных ≤ 2',bOk>=Math.min(4,bAll)&&bFalse<=2,'('+bOk+'/'+bAll+', лишних '+bFalse+')');
  await page.locator('#olay .ol').nth(3).click();await page.waitForTimeout(150);
 const t0=await page.evaluate(()=>({v:document.getElementById('oein').value,t:document.querySelectorAll('#olay .ol')[3].innerText,vis:!document.getElementById('oebar').hidden}));
 await page.fill('#oein','Проверка правки 123');await page.waitForTimeout(100);
 const t1=await page.evaluate(()=>({t:document.querySelectorAll('#olay .ol')[3].innerText,o:ed.pages[0].ocr.lines[3].t}));
 await page.click('#oeok');await page.click('#ts');
 ok('нажатая строка открывается в большом поле, правка сразу встаёт на место и сохраняется',t0.vis&&t0.v===t0.t&&t1.t==='Проверка правки 123'&&await page.evaluate(()=>ed.pages[0].ocr.lines[3].t==='Проверка правки 123'&&document.getElementById('oebar').hidden));
 await page.evaluate(()=>showOcr(ed.pages[0]));await page.waitForTimeout(400);await page.locator('#olay').screenshot({path:L.path.join(L.DATA,'shop_orig.png')});
 // сомнительные слова
 const dbs=await page.evaluate(()=>{showOcr(ed.pages[0]);const n=document.querySelectorAll('#olay .ow').length,cnt=document.getElementById('odb');return{n,txt:cnt?cnt.innerText:'',all:ed.pages[0].ocr.lines.reduce((s,l)=>s+(l.lw?l.lw.filter(Boolean).length:0),0)}});
 console.log('   сомнительных слов:',dbs.all);
 if(dbs.all){await page.click('#onx');await page.waitForTimeout(150);
   const f=await page.evaluate(()=>{const d=document.activeElement;return{ol:!!(d&&d.classList.contains('ol')&&d.querySelector('.ow')),bar:!document.getElementById('oebar').hidden}});
   await page.fill('#oein',(await page.inputValue('#oein'))+'');await page.evaluate(()=>{const i=document.getElementById('oein');i.value=i.value+' ';i.dispatchEvent(new Event('input'))});
   const n2=await page.evaluate(()=>ed.pages[0].ocr.lines.reduce((s,l)=>s+(l.lw?l.lw.filter(Boolean).length:0),0));
   ok('сомнительные слова подчёркнуты, «Следующее ▶» открывает их в поле правки, после правки отметка снимается',dbs.n===dbs.all&&/Сомнительных слов/.test(dbs.txt)&&f.ol&&f.bar&&n2<dbs.all,'('+dbs.all+' → '+n2+')')}
 else ok('сомнительных слов нет — счётчик скрыт',!dbs.txt);
 // Excel
 const xb=await page.evaluate(async()=>{const z=ocrXlsx([ed.pages[0]]),u=new Uint8Array(z instanceof Blob?await z.arrayBuffer():z);let s='';for(const b of u)s+=String.fromCharCode(b);return btoa(s)});fs.writeFileSync(L.path.join(L.DATA,'shop.xlsx'),Buffer.from(xb,'base64'));
 const xr=JSON.parse(cp.execFileSync('python3',['-c',`
import openpyxl,json,sys
ws=openpyxl.load_workbook(sys.argv[1]).active
rows=[[c.value for c in r] for r in ws.iter_rows()]
print(json.dumps({'rows':rows,'bold':[c.coordinate for r in ws.iter_rows() for c in r if c.font and c.font.b and c.value]},default=str))`,L.path.join(L.DATA,'shop.xlsx')]).toString());
 const rr=xr.rows.find(r=>r.some(v=>String(v).includes('25031223')))||[],tot=xr.rows.find(r=>r.some(v=>/TOTAL/.test(String(v))))||[];
 if(process.env.DBG2)console.log(JSON.stringify(xr.rows.slice(0,8)));
 ok('Excel открывается, строка таблицы разложена по ячейкам: товар | Ref. | кол-во | цена',rr.length>=4&&/Placa/.test(rr[0])&&String(rr[1]).includes('25031223')&&/placas/.test(rr[2]||'')&&rr[3]===151.55,'('+JSON.stringify(rr).slice(0,120)+')');
 ok('в Excel цены — числа, артикулы — текст, итог и заголовок жирные',typeof rr[3]==='number'&&typeof rr[1]==='string'&&tot.includes(350.17)&&xr.bold.length>=3);
 await done()})();
