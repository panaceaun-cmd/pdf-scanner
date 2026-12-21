// Общие функции тестов: запуск браузера с заглушками внешних библиотек.
const path=require('path'),fs=require('fs');
function req(){for(const p of ['/opt/npm-tools/node_modules/playwright','playwright']){try{return require(p)}catch(e){}}throw new Error('playwright not found')}
const ROOT=path.resolve(__dirname,'..');
const APP_URL=process.env.APP_URL||'file://'+path.join(ROOT,'app','scanner.html');
const DATA=process.env.TEST_DATA||'/tmp/hf_test';
async function open(o={}){
  const {chromium}=req();
  const br=await chromium.launch({args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  const ctx=await br.newContext({permissions:['camera'],viewport:o.viewport||{width:390,height:800},acceptDownloads:true});
  const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
  let pdflib='';try{pdflib=fs.readFileSync('/opt/npm-tools/node_modules/pdf-lib/dist/pdf-lib.min.js','utf8')}catch(e){}
  await page.route(/^https:\/\/cdn(js\.cloudflare\.com|\.jsdelivr\.net)\//,r=>{const u=r.request().url();let b='/*stub*/';
    if(/pdf-lib\.min/.test(u))b=pdflib;
    else if(/jspdf/.test(u))b="window.jspdf={jsPDF:function(){this.addPage=()=>{};this.addImage=()=>{};this.output=()=>new Blob(['%PDF-1.4 stub'],{type:'application/pdf'})}};";
    else if(/pdf\.min/.test(u))b="window.pdfjsLib={GlobalWorkerOptions:{}};";
    r.fulfill({status:200,contentType:'application/javascript',body:b})});
  if(o.init)await page.addInitScript(o.init);
  await page.goto(o.url||APP_URL);await page.waitForTimeout(o.wait||400);
  const ok=(n,c,extra)=>{console.log((c?'PASS ':'FAIL ')+n+(extra?'  '+extra:''));if(!c)process.exitCode=1};
  const done=async()=>{console.log(errs.length?'PAGE ERRORS: '+errs.join(' | '):'page errors: none');if(errs.length)process.exitCode=1;await br.close()};
  return{br,ctx,page,errs,ok,done}}
const dataUrl=f=>'data:image/'+(/png$/.test(f)?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(DATA,f)).toString('base64');
module.exports={open,APP_URL,DATA,ROOT,fs,path,dataUrl,req};
