// Мелкий шрифт: сноски 11 и 9 px и мелкая таблица распознаются за счёт прохода с увеличением участков.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),os=require('os');
const env={...process.env,TEST_DATA:L.DATA};
try{cp.execFileSync('tesseract',['--version'],{stdio:'ignore'})}catch(e){console.log('SKIP: нет tesseract');process.exit(0)}
for(const w of[1000,1600])cp.execFileSync('python3',[L.path.join(__dirname,'small_doc_make.py')],{env:{...env,SMALL_W:String(w)}});
const truth=JSON.parse(fs.readFileSync(L.path.join(L.DATA,'small_truth.json'),'utf8'));
const words=a=>a.join(' ').toLowerCase().replace(/[.,:;()]/g,' ').split(/\s+/).filter(w=>w.length>=3);
const recall=(ws,T)=>{const t=T.toLowerCase();return ws.filter(w=>t.includes(w)).length/ws.length};
(async()=>{const{page,ok,done}=await L.open({viewport:{width:420,height:860},init:()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8})}});
 let n=0;await page.exposeFunction('cliOcr',async(u,psm)=>{const f=L.path.join(os.tmpdir(),'sm'+(n++)+'.png');fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
   const tsv=cp.execFileSync('tesseract',[f,'stdout','-l','rus+spa+eng','--psm',String(psm||3),'tsv'],{maxBuffer:1e8,stdio:['ignore','pipe','ignore']}).toString().split('\n').slice(1).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]&&r[11].trim());
   const g={};for(const r of tsv){const k=r[2]+'_'+r[3]+'_'+r[4];(g[k]=g[k]||[]).push({text:r[11],confidence:+r[10],bbox:{x0:+r[6],y0:+r[7],x1:+r[6]+ +r[8],y1:+r[7]+ +r[9]}})}
   const lines=Object.values(g).map(W=>({text:W.map(w=>w.text).join(' ')+'\n',confidence:80,bbox:{x0:Math.min(...W.map(w=>w.bbox.x0)),y0:Math.min(...W.map(w=>w.bbox.y0)),x1:Math.max(...W.map(w=>w.bbox.x1)),y1:Math.max(...W.map(w=>w.bbox.y1))},words:W}));
   return{lines,text:lines.map(l=>l.text).join('')}});
 await page.evaluate(()=>{window.Tesseract={createWorker:async()=>{const w={psm:3,setParameters:async p=>{if(p.tessedit_pageseg_mode)w.psm=+p.tessedit_pageseg_mode},terminate(){},recognize:async u=>({data:await cliOcr(u,w.psm)})};return w}}});
 const img=w=>'data:image/png;base64,'+fs.readFileSync(L.path.join(L.DATA,'small_doc_'+w+'.png')).toString('base64');
 const run=async(src,no)=>page.evaluate(async([s,no])=>{window.__noSmall=no;const im=await loadImg(s),c=cv(im.width,im.height);c.getContext('2d').drawImage(im,0,0);const u=c.toDataURL('image/jpeg',.95),p=mkPage(u);p.view=u;p.src=u;const t0=performance.now();await ocrPage(p);return{txt:p.txt,ms:performance.now()-t0,psmReset:(await getWs()).every(w=>w.psm===3)}},[src,no]);
 const ws=words(truth.small),tw=words(truth.table);
 const a=await run(img(1600),true),b=await run(img(1600),false),ra=recall(ws,a.txt),rb=recall(ws,b.txt),ta=recall(tw,a.txt),tb=recall(tw,b.txt);
 console.log('   снимок 1600 px — мелкий текст: без прохода',(ra*100).toFixed(0)+'%','→ с проходом',(rb*100).toFixed(0)+'%','· таблица:',(ta*100).toFixed(0)+'% →',(tb*100).toFixed(0)+'%','· время:',(a.ms/1000).toFixed(1),'→',(b.ms/1000).toFixed(1),'с');
 ok('мелкий шрифт (≈ 5–6 pt): распознано ≥ 92% слов',rb>=.92,(rb*100).toFixed(0)+'%');
 ok('мелкая таблица: ≥ 85% слов и чисел',tb>=.85,(tb*100).toFixed(0)+'%');
 ok('проход для мелкого шрифта не ухудшает результат',rb>=ra-.02&&tb>=ta-.05);
 ok('крупный текст не пострадал',/ДОГОВОР ПОСТАВКИ/.test(b.txt)&&/235,80/.test(b.txt));
 ok('после прохода распознаватели вернулись в обычный режим',b.psmReset);
 const c=await run(img(1000),true),d2=await run(img(1000),false),rc=recall(ws,c.txt),rd=recall(ws,d2.txt);
 console.log('   плохой снимок 1000 px — мелкий текст:',(rc*100).toFixed(0)+'% →',(rd*100).toFixed(0)+'%');
 ok('плохой снимок: проход для мелкого шрифта добавляет ≥ 10 пунктов',rd>=rc+.1,(rc*100).toFixed(0)+'% → '+(rd*100).toFixed(0)+'%');
 await done()})();
