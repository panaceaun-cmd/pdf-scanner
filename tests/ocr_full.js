// Распознавание целиком: полосы в несколько потоков, жирный и цвет, фон без текста (рисунки и таблицы остаются),
// правка, TXT с табуляцией, файлы PDF как оригинал, Word, JPEG, «Поделиться». Распознавание — системный Tesseract (rus+spa+eng).
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),os=require('os');
const env={...process.env,TEST_DATA:L.DATA};
try{cp.execFileSync('tesseract',['--version'],{stdio:'ignore'})}catch(e){console.log('SKIP: нет tesseract');process.exit(0)}
cp.execFileSync('python3',[L.path.join(__dirname,'ocr_doc_make.py')],{env});
const fkCands=['/home/claude/tools/node_modules/@pdf-lib/fontkit/dist/fontkit.umd.min.js',L.path.join(L.ROOT,'node_modules/@pdf-lib/fontkit/dist/fontkit.umd.min.js')],fk=fkCands.find(f=>fs.existsSync(f));
const FD='/usr/share/fonts/truetype/dejavu/';
(async()=>{const{page,ok,done}=await L.open({viewport:{width:420,height:860},init:()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})}});
 let n=0;await page.exposeFunction('cliOcr',async u=>{const f=L.path.join(os.tmpdir(),'band'+(n++)+'.png');fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
   const tsv=cp.execFileSync('tesseract',[f,'stdout','-l','rus+spa+eng','--psm','3','tsv'],{maxBuffer:1e8}).toString().split('\n').slice(1).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]&&r[11].trim());
   const g={};for(const r of tsv){const k=r[2]+'_'+r[3]+'_'+r[4];(g[k]=g[k]||[]).push({text:r[11],confidence:+r[10],bbox:{x0:+r[6],y0:+r[7],x1:+r[6]+ +r[8],y1:+r[7]+ +r[9]}})}
   const lines=Object.values(g).map(W=>({text:W.map(w=>w.text).join(' ')+'\n',confidence:80,bbox:{x0:Math.min(...W.map(w=>w.bbox.x0)),y0:Math.min(...W.map(w=>w.bbox.y0)),x1:Math.max(...W.map(w=>w.bbox.x1)),y1:Math.max(...W.map(w=>w.bbox.y1))},words:W}));
   return{lines,text:lines.map(l=>l.text).join('')}});
 await page.evaluate(()=>{window.__a=0;window.__peak=0;window.__calls=0;window.Tesseract={createWorker:async()=>({setParameters:async()=>{},terminate(){},recognize:async u=>{__a++;__calls++;__peak=Math.max(__peak,__a);try{return{data:await cliOcr(u)}}finally{__a--}}})}});
 const src='data:image/png;base64,'+fs.readFileSync(L.path.join(L.DATA,'ocr_doc.png')).toString('base64');
 await page.evaluate(async s=>{const im=await loadImg(s),c=cv(im.width,im.height);c.getContext('2d').drawImage(im,0,0);const u=c.toDataURL('image/jpeg',.95),d=newDoc([u]);d.pages[0].view=u;d.pages[0].src=u;docs.unshift(d);persist();openEd(d)},src);
 await page.waitForTimeout(800);const t0=Date.now();await page.evaluate(()=>ocr(true));const sec=(Date.now()-t0)/1000;
 const R=await page.evaluate(()=>{const p=ed.pages[0],o=p.ocr;return{n:o?o.lines.length:0,txt:p.txt,lines:o?o.lines.map(l=>({t:l.t,b:!!l.b,col:l.col})):[],bg:!!(o&&o.bg),calls:__calls,peak:__peak}});
 console.log('   строк:',R.n,'· полос:',R.calls,'· одновременно:',R.peak,'· время:',sec.toFixed(1)+' с');
 ok('страница распознана полосами в несколько потоков (одновременно ≥ 2)',R.calls>=2&&R.peak>=2);
 const T=R.txt;ok('распознан весь текст: русский, испанский, цифры, знаки',['Гипсокартон','Каменная','Almacén','manipulación','350,17','25.12.2026','№'].every(w=>T.includes(w)),T.slice(0,0));
 const find=s=>R.lines.find(l=>l.t.includes(s))||{};
 ok('жирный заголовок определён как жирный, обычный текст — нет',find('2026-118').b===true&&find('Burriana').b===false,JSON.stringify([find('2026-118'),find('Burriana')]));
 const rc=find('ВНИМАНИЕ').col||'',rr=parseInt(rc.slice(1,3),16),rg=parseInt(rc.slice(3,5),16);ok('красный текст остался красным',rr>150&&rg<100,rc);
 ok('строка таблицы в .txt через табуляцию: «Гипсокартон 15 мм ⇥ 7 ⇥ 151,55»',/Гипсокартон 15 мм\t7\t151,55/.test(T));
 ok('все строки таблицы целиком, одиночные цифры в ячейках не теряются',/Каменная вата\t3\t95,85/.test(T)&&/Профиль 70 мм\t12\t29,40/.test(T)&&/Товар\tКол-во\tЦена/.test(T));
 ok('мусор с логотипа не попал в текст',!/\(9/.test(T));
 const px=await page.evaluate(async()=>{const o=ed.pages[0].ocr,im=await loadImg(o.bg),c=cv(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);const g=(X,Y)=>[...x.getImageData(X,Y,1,1).data].slice(0,3);
   const l=o.lines.find(l=>l.t.includes('Burriana'));let mn=255;for(let X=l.x|0;X<l.x+l.w;X+=2)for(let Y=l.y|0;Y<l.y+l.h;Y+=2){const v=g(X,Y);mn=Math.min(mn,Math.min(...v))}
   return{textMin:mn,logo:g(1000,130),rule:g(640,435),rule2:g(400,400)}});
 ok('фон: распознанный текст стёрт (под строкой чистая бумага)',px.textMin>200,JSON.stringify(px));
 ok('фон: логотип-рисунок остался',px.logo[2]>150&&px.logo[0]<120);
 ok('фон: линии таблицы остались',Math.max(...px.rule)<110&&Math.max(...px.rule2)<110);
 ok('по умолчанию — галочка «Выравнивание» стоит, показан ровный лист',await page.evaluate(()=>$('oalign').checked&&$('oalt').textContent==='Выравнивание'&&document.querySelector('#olay .oimg').src===ed.pages[0].ocr.bg));
 await page.locator('#oalign').uncheck();
 ok('галочка снята — подпись «Оригинал», виден сам снимок',await page.evaluate(()=>$('oalt').textContent==='Оригинал'));
 ok('«Оригинал»: виден сам снимок, распознанный текст под ним невидимый, но выделяется',await page.evaluate(()=>{const im=document.querySelector('#olay .oimg'),d=document.querySelector('#olay .ol');return $('oshow').checked&&im.src===ed.pages[0].view&&getComputedStyle(d).color==='rgba(0, 0, 0, 0)'&&d.isContentEditable}));
 await page.locator('#oalign').check();
 ok('макет показывает фон без текста и редактируемые строки',await page.evaluate(()=>{const im=document.querySelector('#olay .oimg');return im&&im.src===ed.pages[0].ocr.bg&&document.querySelectorAll('#olay .ol[contenteditable=true]').length>=10}));
 await page.evaluate(()=>{const d=[...document.querySelectorAll('#olay .ol')].find(d=>d.textContent.includes('Каменная'));d.textContent='Каменная вата ROCKWOOL';d.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#ts').click();
 ok('правка текста сохраняется',await page.evaluate(()=>ed.pages[0].ocr.lines.some(l=>l.t==='Каменная вата ROCKWOOL')&&/ROCKWOOL/.test(ed.pages[0].txt)));
 await page.locator('#oalign').uncheck();
 ok('«как оригинал»: исправленная строка видна шрифтом на заплатке цвета бумаги, остальное — снимок',await page.evaluate(()=>{const d=[...document.querySelectorAll('#olay .ol')].find(d=>d.textContent.includes('ROCKWOOL'));const pt=document.querySelector('#olay .opatch[data-p="'+d.dataset.i+'"]');return d.classList.contains('oled')&&getComputedStyle(d).color!=='rgba(0, 0, 0, 0)'&&pt&&getComputedStyle(pt).display==='block'&&document.querySelectorAll('#olay .opatch.on').length===1}));
 ok('«оригинал» показывает скан, текст под ним невидимый',await page.evaluate(()=>document.querySelector('#olay .oimg').src===ed.pages[0].view&&document.getElementById('olay').classList.contains('origv')));
 // файлы
 const out={};
 if(fk){await page.addScriptTag({path:fk});const f1=fs.readFileSync(FD+'DejaVuSans.ttf').toString('base64'),f2=fs.readFileSync(FD+'DejaVuSans-Bold.ttf').toString('base64');
   await page.evaluate(([a,b])=>{const u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));ocrFontLoader=async doc=>{doc.registerFontkit(window.fontkit);return doc.embedFont(u(a),{subset:true})};ocrBoldLoader=async doc=>doc.embedFont(u(b),{subset:true})},[f1,f2]);
   const b64=await page.evaluate(async()=>{const by=await ocrPdfDoc(ed.pages,'edit');let s='';for(let i=0;i<by.length;i+=8192)s+=String.fromCharCode(...by.subarray(i,i+8192));return btoa(s)});
   fs.writeFileSync(L.path.join(L.DATA,'ocr_edit.pdf'),Buffer.from(b64,'base64'));
   const t=cp.execFileSync('python3',['-c','import pypdf,sys;print(pypdf.PdfReader(sys.argv[1]).pages[0].extract_text())',L.path.join(L.DATA,'ocr_edit.pdf')]).toString();
   ok('PDF как оригинал: текст настоящий (выделяется, копируется), с правкой',/ROCKWOOL/.test(t)&&/Almac/.test(t)&&/Гипсокартон/.test(t))}else console.log('   (PDF: нет fontkit — пропуск)');
 const dx=await page.evaluate(async()=>{const b=await ocrDocx(ed.pages),a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)});
 const dp=L.path.join(L.DATA,'ocr.docx');fs.writeFileSync(dp,Buffer.from(dx,'base64'));
 const dt=cp.execFileSync('python3',['-c','import docx,sys;d=docx.Document(sys.argv[1]);print("\\n".join(p.text for p in d.paragraphs));print("IMG",len(d.inline_shapes),len([r for r in d.part.rels.values() if "image" in r.reltype]))',dp]).toString();
 ok('Word (.docx) открывается, текст редактируемый, с правкой',/ROCKWOOL/.test(dt)&&/Гипсокартон/.test(dt)&&/manipulación/.test(dt));
 ok('Word: фон страницы (рисунки и таблицы) вложен картинкой',/IMG \d+ 1/.test(dt));
 const jp=await page.evaluate(async()=>{const b=await ocrJpeg(ed.pages[0]);return b.size});ok('JPEG страницы с исправленным текстом создаётся',jp>40000,String(jp));
 await page.evaluate(()=>{window.shareFiles=async f=>{window.__sh=f.map(x=>[x.name,x.size,x.type])};return 1});
 await page.locator('#tx2').click();await page.locator('#xfmt [data-f=docx]').click();await page.locator('#sc [data-a=share]').click();await page.waitForTimeout(2500);
 const sh=await page.evaluate(()=>window.__sh);ok('«Сохранить / Поделиться» → Word отправляется в меню «Поделиться»',sh&&sh[0][0].endsWith('.docx')&&sh[0][1]>1000,JSON.stringify(sh));
 await page.locator('#tx2').click().catch(()=>{});await page.evaluate(()=>{if(document.getElementById('sheet').hidden)ocrExport()});await page.locator('#xfmt [data-f=txt]').click();await page.locator('#sc [data-a=share]').click();await page.waitForTimeout(800);
 ok('TXT (блокнот) тоже отправляется',await page.evaluate(()=>window.__sh&&window.__sh[0][0].endsWith('.txt')));
 const bg=await page.evaluate(async()=>{const p0=ed.pages[0],p={orig:p0.orig,view:p0.view,src:p0.src,q:p0.q,f:p0.f,txt:''};ed.pages.push(p);bgOcr(ed);const busy=!!p.ocrP;await bgQ;return{busy,n:p.ocr?p.ocr.lines.length:0}});
 ok('после съёмки текст распознаётся сам в фоне',bg.busy&&bg.n>=10,'('+bg.n+' строк)');
 await done()})();
