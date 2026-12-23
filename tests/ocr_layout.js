// Макет распознанного текста: реальный Tesseract (CLI) → ocrLinesFrom/ocrLayout/ocrHtml → сравнение с оригиналом.
const L=require('./lib'),cp=require('child_process');
(async()=>{const{page,ok,done}=await L.open({viewport:{width:1100,height:1600}});
 const img=L.path.join(L.DATA,'page.png'),base=L.path.join(L.DATA,'ocr_page');
 try{cp.execFileSync('tesseract',[img,base,'--psm','3','tsv'],{stdio:'ignore'})}catch(e){console.log('SKIP: tesseract CLI недоступен');await done();return}
 const rows=L.fs.readFileSync(base+'.tsv','utf8').split('\n').slice(1).map(l=>l.split('\t')).filter(r=>r[0]==='5'&&r[11]&&r[11].trim());
 const g={};for(const r of rows){const k=r[2]+'_'+r[3]+'_'+r[4];(g[k]=g[k]||[]).push({text:r[11],confidence:+r[10],bbox:{x0:+r[6],y0:+r[7],x1:+r[6]+ +r[8],y1:+r[7]+ +r[9]}})}
 const lines=Object.values(g).map(W=>({text:W.map(w=>w.text).join(' ')+'\n',confidence:70,bbox:{x0:Math.min(...W.map(w=>w.bbox.x0)),y0:Math.min(...W.map(w=>w.bbox.y0)),x1:Math.max(...W.map(w=>w.bbox.x1)),y1:Math.max(...W.map(w=>w.bbox.y1))},words:W}));
 const lay=await page.evaluate(async lines=>{const o={W:1000,H:1414,lines:ocrLayout(ocrLinesFrom({lines},1)),rules:[]};
  const d=document.createElement('div');d.id='t';d.className='ocr';d.style.cssText='position:fixed;left:0;top:0;width:1000px;aspect-ratio:1000/1414;z-index:99;--k:1';d.innerHTML=ocrHtml(o);document.body.append(d);await document.fonts.ready;return o.lines},lines);
 await page.waitForTimeout(300);await page.locator('#t').screenshot({path:L.path.join(L.DATA,'render.png')});L.fs.writeFileSync(L.path.join(L.DATA,'layout.json'),JSON.stringify(lay));
 const out=cp.execFileSync('python3',[L.path.join(__dirname,'ocr_layout_compare.py')],{env:{...process.env,TEST_DATA:L.DATA}}).toString();console.log(out.trim());
 const m=/mean_font_error=([\d.]+) max_font_error=([\d.]+) worst_offset=(\d+)/.exec(out);
 ok('макет: найдено строк ≥ 8',lay.length>=8,'('+lay.length+')');ok('размер шрифта: средняя ошибка < 6%, максимум < 12%',m&&+m[1]<6&&+m[2]<12,m&&'('+m[1]+'% / '+m[2]+'%)');ok('положение текста: отклонение ≤ 6 px на странице 1000 px',m&&+m[3]<=6,m&&'('+m[3]+' px)');
 await done()})();
