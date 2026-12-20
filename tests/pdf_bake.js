// Правки в PDF (выделение, закраска, рисунок, подпись) вшиваются в нужные места, в том числе на повёрнутой странице.
const L=require('./lib'),cp=require('child_process');
const env={...process.env,TEST_DATA:L.DATA};
try{cp.execFileSync('python3',[L.path.join(__dirname,'pdf_make.py')],{env,stdio:'pipe'})}catch(e){console.log('SKIP: нет reportlab/pypdf');process.exit(0)}
globalThis.PDFLib=require('/opt/npm-tools/node_modules/pdf-lib');
const src=L.fs.readFileSync(L.path.join(L.ROOT,'app','scanner.html'),'utf8'),fn=src.slice(src.indexOf('async function bakePdf(){'),src.indexOf('async function pdfOp('));
eval(fn+';globalThis.bakePdf=bakePdf');
globalThis.pdfBytes=L.fs.readFileSync(L.path.join(L.DATA,'t.pdf'));
const u='data:image/png;base64,'+L.fs.readFileSync(L.path.join(L.DATA,'sig.png')).toString('base64');
const mk=rot=>{const dw=rot?842:595,dh=rot?595:842,iw=.3,ih=iw*dw*(160/400)/dh;return[{k:'hl',x:.1,y:.1,w:.5,h:.05},{k:'wo',x:.1,y:.3,w:.3,h:.04},{k:'ink',c:'#d00000',t:2.5,p:[[.2,.6],[.5,.65],[.8,.7]]},{k:'img',u,x:.55,y:.8,w:iw,h:ih}]};
globalThis.ann=[mk(0),mk(1)];
bakePdf().then(b=>{L.fs.writeFileSync(L.path.join(L.DATA,'out.pdf'),b);
 const out=cp.execFileSync('python3',[L.path.join(__dirname,'pdf_check.py')],{env}).toString().trim();console.log(out);
 const m=/overlap=([\d.]+),([\d.]+)/.exec(out),a=+m[1],c=+m[2];
 console.log((a>=.95?'PASS ':'FAIL ')+'обычная страница: правки на своих местах ('+a+')');console.log((c>=.95?'PASS ':'FAIL ')+'повёрнутая на 90° страница: правки на своих местах ('+c+')');if(a<.95||c<.95)process.exitCode=1});
