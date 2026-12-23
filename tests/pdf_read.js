// PDF «Открыть с помощью» → «Читать, распознать и править текст»: текст берётся из самого PDF (точно, на своих местах),
// окно распознанного текста открывается сразу. Настоящая сборка (pdf.js) по http.
const L=require('./lib'),cp=require('child_process'),fs=require('fs'),http=require('http'),path=require('path');
const D=path.join(L.ROOT,'app','dist');cp.execFileSync('node',['setup.js'],{cwd:path.join(L.ROOT,'app'),stdio:'ignore'});
const T={html:'text/html',js:'text/javascript',wasm:'application/wasm',json:'application/json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]).replace(/^\/pdf-scanner-app/,'');const f=path.join(D,u==='/'?'index.html':u);
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':T[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0,'127.0.0.1');
(async()=>{const PL=require('/opt/npm-tools/node_modules/pdf-lib');let fk=null;try{fk=require('/home/claude/tools/node_modules/@pdf-lib/fontkit')}catch(e){}
 const doc=await PL.PDFDocument.create();let font;if(fk){doc.registerFontkit(fk);font=await doc.embedFont(fs.readFileSync('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))}else font=await doc.embedFont(PL.StandardFonts.Helvetica);
 const pg=doc.addPage([595,842]);const rows=fk?['Lista de compra / Список покупок','Placa de yeso laminado 7 placas 151,55','Каменная вата, плита 60 мм 95,85','TOTAL / ИТОГО 350,17']:['Lista de compra','Placa de yeso laminado 7 placas 151,55','Panel de lana de roca 95,85','TOTAL 350,17'];
 rows.forEach((t,i)=>pg.drawText(t,{x:60,y:760-i*40,size:i?14:20,font}));const bytes=Buffer.from(await doc.save());
 if(!srv.listening)await new Promise(r=>srv.once('listening',r));const url='http://127.0.0.1:'+srv.address().port+'/pdf-scanner-app/index.html';
 const{page,ok,done}=await L.open({url,wait:1500,init:"localStorage.setItem('pdfs.ui','ru')"});
 await page.evaluate(b64=>{const u=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));openIncoming([new File([u],'Список.pdf',{type:'application/pdf'})])},bytes.toString('base64'));
 await page.waitForTimeout(300);
 const opts=await page.evaluate(()=>[...document.querySelectorAll('#sc [data-o]')].map(b=>b.dataset.o));
 ok('для PDF первым предлагается «Читать, распознать и править текст»',opts[0]==='read'&&opts.includes('open'),opts.join(','));
 await page.locator('#sc [data-o=read]').click();
 await page.waitForFunction(()=>document.getElementById('olay')&&document.querySelectorAll('#olay .ol').length>0,null,{timeout:60000}).catch(()=>{});
 const r=await page.evaluate(()=>({src:ed.pages[0].ocr&&ed.pages[0].ocr.src,lines:ed.pages[0].ocr?ed.pages[0].ocr.lines.map(l=>l.t):[],ol:document.querySelectorAll('#olay .ol').length,stat:($('ostat')||{}).textContent||''}));
 console.log('   ',r.lines.join(' | '));
 ok('текст взят из самого PDF, строки целиком',r.src==='pdf'&&r.lines.length===rows.length&&rows.every(t=>r.lines.includes(t)));
 ok('окно распознанного текста открыто сразу, строки можно править',r.ol===rows.length&&/Текст распознан/.test(r.stat));
 srv.close();await done()})();
