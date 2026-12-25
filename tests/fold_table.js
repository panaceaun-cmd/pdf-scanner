// Скан пользователя: лист был согнут, левые вертикали таблицы кривые. После распознавания (вид «ровный лист»)
// все линии таблицы — прямые и сплошные, текст стоит ровными строками с одинаковыми отступами; сам скан остаётся как был.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),os=require('os');
if(!fs.existsSync(L.path.join(__dirname,'real_fold_scan.jpg'))){console.log('SKIP: нет скана пользователя tests/real_fold_scan.jpg (личный файл, в репозиторий не кладётся)');process.exit(0)}
try{cp.execFileSync('tesseract',['--version'],{stdio:'ignore'})}catch(e){console.log('SKIP: нет tesseract');process.exit(0)}
(async()=>{const{page,ok,done}=await L.open({viewport:{width:1000,height:1500},init:()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})}});
 let n=0;await page.exposeFunction('cliOcr',async(u,psm)=>{const f=L.path.join(os.tmpdir(),'fband'+(n++)+'.png');fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
   const tsv=cp.execFileSync('tesseract',[f,'stdout','-l','rus+spa+eng','--psm',String(psm||3),'tsv'],{maxBuffer:1e8,stdio:['ignore','pipe','ignore']}).toString().split('\n').slice(1).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]&&r[11].trim());
   const g={};for(const r of tsv){const k=r[2]+'_'+r[3]+'_'+r[4];(g[k]=g[k]||[]).push({text:r[11],confidence:+r[10],bbox:{x0:+r[6],y0:+r[7],x1:+r[6]+ +r[8],y1:+r[7]+ +r[9]}})}
   const lines=Object.values(g).map(W=>({text:W.map(w=>w.text).join(' ')+'\n',confidence:W.reduce((s,w)=>s+w.confidence,0)/W.length,bbox:{x0:Math.min(...W.map(w=>w.bbox.x0)),y0:Math.min(...W.map(w=>w.bbox.y0)),x1:Math.max(...W.map(w=>w.bbox.x1)),y1:Math.max(...W.map(w=>w.bbox.y1))},words:W}));
   return{lines,text:lines.map(l=>l.text).join('')}});
 await page.evaluate(()=>{window.Tesseract={createWorker:async()=>{const w={psm:3,setParameters:async p=>{if(p.tessedit_pageseg_mode)w.psm=+p.tessedit_pageseg_mode},terminate(){},recognize:async u=>({data:await cliOcr(u,w.psm)})};return w}}});
 const src='data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,'real_fold_scan.jpg')).toString('base64');
 await page.evaluate(async s=>{const d=newDoc([s]);d.pages[0].view=s;d.pages[0].src=s;docs.unshift(d);openEd(d)},src);await page.waitForTimeout(600);
 await page.evaluate(()=>ocr(true));await page.waitForTimeout(500);
 const G=await page.evaluate(()=>{const o=ed.pages[0].ocr;return{W:o.W,H:o.H,rules:o.rules,lines:o.lines.map(l=>({t:l.t,x:l.x,base:l.base,fs:l.fs,w:l.w}))}});
 if(process.env.DBG)fs.writeFileSync('/tmp/fold_lines.json',JSON.stringify(G));const V=G.rules.filter(r=>r.x0===r.x1),Hh=G.rules.filter(r=>r.y0===r.y1);
 ok('все линии таблицы прямые (строго вертикальные или горизонтальные)',G.rules.every(r=>r.x0===r.x1||r.y0===r.y1));
 {const ts=[...new Set(G.rules.map(r=>+r.t.toFixed(2)))].sort((a,b)=>a-b),xs=V.map(v=>v.x0),edge=V.filter(v=>v.x0===Math.min(...xs)||v.x0===Math.max(...xs)),inner=V.filter(v=>!edge.includes(v));
  ok('линии таблицы двух толщин: внутренние одинаковые тонкие, рамка и заголовок вдвое толще',ts.length===2&&Math.abs(ts[1]/ts[0]-2)<.01&&edge.every(v=>Math.abs(v.t-ts[1])<.02)&&inner.every(v=>Math.abs(v.t-ts[0])<.02)&&Hh.filter(h=>Math.abs(h.t-ts[1])<.02).length>=3,JSON.stringify(ts))}
 {const r=await page.evaluate(async s=>{const im=await loadImg(s),c=cv(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);x.fillStyle='#fff';
   /* на снимке пропали куски правого края и верхней линии у правого угла */
   x.fillRect(im.width*.88,im.height*.08,im.width*.04,im.height*.17);x.fillRect(im.width*.75,im.height*.085,im.width*.17,im.height*.01);
   const i2=await loadImg(c.toDataURL('image/jpeg',.92)),R=tidyRules(pageRules(i2),i2.width,i2.height),V=R.filter(q=>q.x0===q.x1),H=R.filter(q=>q.y0===q.y1),xs=V.map(v=>v.x0),L=Math.min(...xs),Rx=Math.max(...xs),re=V.find(v=>v.x0===Rx),le=V.find(v=>v.x0===L);
   return{same:Math.abs(re.y0-le.y0)<3&&Math.abs(re.y1-le.y1)<3,top:H.some(h=>Math.abs(h.y0-le.y0)<3&&h.x0<=L+3&&h.x1>=Rx-3)}},'data:image/jpeg;base64,'+fs.readFileSync(L.path.join(__dirname,'real_fold_scan.jpg')).toString('base64'));
  ok('пропали куски края на снимке — рамка таблицы всё равно замкнута',r.same&&r.top,JSON.stringify(r))}
 /* рамка «IMPORTANTE» и таблица на оригинале — отдельные рамки с пустым промежутком: вертикали таблицы их не соединяют */
 const TV=V.filter(v=>v.y1-v.y0>G.H*.3),left=TV.filter(v=>v.x0<G.W*.15),boxV=V.filter(v=>v.y1-v.y0<=G.H*.3);
 ok('рамка над таблицей — отдельная (вертикали не идут через промежуток между рамками)',boxV.length>=1&&boxV.every(b=>TV.every(t=>Math.abs(t.x0-b.x0)>4||b.y1<t.y0-5)),boxV.map(v=>[v.x0,v.y0,v.y1].map(Math.round).join('/')).join(' '));
 ok('кривые левые вертикали у сгиба стали двумя сплошными прямыми',left.length===2&&left.every(v=>v.y1-v.y0>G.H*.45),left.map(v=>[v.x0,v.y0,v.y1].map(Math.round).join('/')).join(' '));
 ok('каждая колонка таблицы — одна сплошная линия (6 вертикалей)',TV.length===6,String(TV.length));
 const tbl=Hh.filter(h=>h.x1-h.x0>G.W*.7);ok('строки таблицы разделены прямыми линиями во всю ширину',tbl.length>=14,String(tbl.length));
 // ровные отступы: строки, начинающиеся в одной колонке, стоят на одном x
 const col=G.lines.filter(l=>l.x>G.W*.12&&l.x<G.W*.2&&l.t.trim().length>3).map(l=>l.x),sp=col.length?Math.max(...col)-Math.min(...col):999;
 ok('текст колонки «Товар» с одинаковым отступом от линии',col.length>=15&&sp<=G.W*.004,col.length+' строк, разброс '+Math.round(sp)+' px');
 const ref=G.lines.filter(l=>/^\d{8}$/.test(l.t.trim()));const bs=ref.map(r=>{const m=G.lines.filter(l=>l!==r&&Math.abs(l.base-r.base)<r.fs*.5&&l.x<r.x);return m.length?Math.min(...m.map(l=>Math.abs(l.base-r.base))):0});
 ok('артикулы стоят на одной линии с названием товара (±15% высоты буквы)',ref.length>=6&&bs.every((d,i)=>d<=ref[i].fs*.15),ref.length+' / '+bs.map(Math.round).join(','));
 const gr=await page.evaluate(()=>ocrGrid(ed.pages[0].ocr).rows.map(r=>r.map(c=>c.t)));const row=gr.find(r=>r.some(c=>/25031223/.test(c)))||[];
 ok('Excel: строка таблицы разложена по ячейкам (товар | Ref. | кол-во | цена)',row.length>=5&&/Placa/.test(row.find(c=>/Placa/.test(c))||'')&&row.some(c=>/^7 placas/.test(c))&&row.some(c=>/151,55/.test(c)),JSON.stringify(row).slice(0,140));
 const chk=async big=>page.evaluate(big=>{let o=ed.pages[0].ocr;if(big){o=JSON.parse(JSON.stringify(o));o.lines.forEach((l,i)=>{l.fs*=1.3;l.sx*=1.15;l.base+=l.fs*.1;if(i%2)l.x-=l.fs*.45;else l.base-=l.fs*.35});o.fit=0;ocrFit(o)}
   const c=document.createElement('canvas').getContext('2d'),B=ocrBox(o),bad=[],cells={};
   for(const l of o.lines){if(!l.t.trim())continue;const C=ocrCell(o,l,B);if(C.t<-1e8||C.u>1e8||!C.ra)continue;c.font=(l.b?'700 ':'')+'100px '+OFNT;const m=c.measureText(l.t),w=(m.actualBoundingBoxRight+m.actualBoundingBoxLeft)/100*l.fs*l.sx;
     const r={t:l.t,x0:l.x,x1:l.x+w,y0:l.base-l.fs*.8,y1:l.base+l.fs*.24};if(r.x0<C.a+1||r.x1>C.b-1||r.y0<C.t+.5||r.y1>C.u-.5)bad.push(l.t.slice(0,25));
     const k=Math.round(C.a)+'|'+Math.round(C.t);(cells[k]=cells[k]||[]).push(r)}
   for(const k in cells){const R=cells[k];for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const p=R[i],q=R[j];if(p.x0<q.x1&&q.x0<p.x1&&p.y0<q.y1&&q.y0<p.y1-.5)bad.push(p.t.slice(0,12)+'×'+q.t.slice(0,12))}}
   return bad},big);
 let bd=await chk(false);ok('каждая надпись целиком в своей ячейке, с зазором от линий, строки не наползают',!bd.length,bd.slice(0,4).join(' | '));
 bd=await chk(true);ok('даже при более широком шрифте телефона текст влезает в ячейки с зазорами',!bd.length,bd.slice(0,4).join(' | '));
 await page.evaluate(()=>{$('oshow').checked=false;$('oshow').onchange()});await page.waitForTimeout(400);
 await page.locator('#olay').screenshot({path:L.path.join(L.DATA,'fold_render.png')});
 ok('вид «ровный лист»: фон с прямыми линиями, текст поверх',await page.evaluate(()=>document.querySelector('#olay .oimg').src===ed.pages[0].ocr.bg));
 // на экране: шрифт телефона шире расчётного (имитация — разрядка букв), всё равно ни одна строка не заходит за линию ячейки
 const scr=async()=>page.evaluate(()=>{const o=ed.pages[0].ocr,lay=$('olay'),lr=lay.getBoundingClientRect(),k=lr.width/o.W,B=ocrBox(o),bad=[];
   lay.querySelectorAll('.ol').forEach(d=>{const l=o.lines[+d.dataset.i];if(!l.t.trim())return;const C=ocrCell(o,l,B);if(!C.ra||C.b>=o.W)return;const r=d.getBoundingClientRect(),x0=(r.left-lr.left)/k,x1=(r.right-lr.left)/k;if(x0<C.a||x1>C.b)bad.push(l.t.slice(0,20))});return bad});
 await page.addStyleTag({content:'#olay .ol{letter-spacing:.09em}'});await page.evaluate(()=>{$('oshow').checked=false;$('oshow').onchange()});await page.waitForTimeout(600);
 bd=await scr();ok('на экране с более широким шрифтом: строки не заходят за линии ячеек',!bd.length,bd.slice(0,4).join(' | '));
 // документ, распознанный старой версией (кривые куски линий, без подгонки) — при открытии пересчитывается
 await page.evaluate(async()=>{const p=ed.pages[0],o=p.ocr;const im=await loadImg(o.ang?rotUrl(await loadImg(p.view),o.ang):p.view);o.rules=pageRules(im);delete o.fit;o.lines.forEach(l=>{l.fs*=1.25;l.base+=l.fs*.15});$('sheet').hidden=true;showOcr(p)});
 await page.waitForFunction(()=>ed.pages[0].ocr.fit===OCRFITV&&ed.pages[0].ocr.rules.every(r=>r.x0===r.x1||r.y0===r.y1),null,{timeout:60000}).catch(()=>{});
 ok('старый документ при открытии: линии таблицы снова прямые, текст подогнан',await page.evaluate(()=>{const o=ed.pages[0].ocr;return o.fit===OCRFITV&&o.rules.every(r=>r.x0===r.x1||r.y0===r.y1)&&o.rules.filter(r=>r.x0===r.x1&&Math.abs(r.y1-r.y0)>o.H*.3).length===6}));
 bd=await chk(false);ok('старый документ: каждая надпись в своей ячейке с зазорами',!bd.length,bd.slice(0,4).join(' | '));
 await page.evaluate(()=>{$('oshow').checked=true;$('oshow').onchange()});
 ok('«как оригинал» показывает сам скан без изменений',await page.evaluate(()=>document.querySelector('#olay .oimg').src===ed.pages[0].view));
 await done()})();
