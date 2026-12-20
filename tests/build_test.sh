#!/bin/bash
# Проверка сборщика setup.js без интернета: шаг npm заменяется заглушками. Результат: /tmp/hf_build/dist
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; W=/tmp/hf_build
rm -rf $W && mkdir -p $W/dist/lib && cp -r $ROOT/app/icons $W/ && cp $ROOT/app/scanner.html $W/
python3 - "$ROOT" "$W" <<'PY'
import re,sys
root,w=sys.argv[1],sys.argv[2]
s=open(root+'/app/setup.js',encoding='utf8').read()
s=re.sub(r"execSync\('npm i[^\n]*\n","",s,count=1)
s=s.replace("cp=(a,b)=>fs.copyFileSync(nm(a),path.join(L,b));","cp=(a,b)=>{};")
s=re.sub(r"for\(const f of fs\.readdirSync\(nm\('tesseract\.js-core'\)\)\)[^\n]*\n","",s,count=1)
s=re.sub(r"for\(const l of \['rus','eng','spa'\]\)\{[\s\S]*?\.traineddata\.gz'\)\)\}\n","",s,count=1)
open(w+'/setup.js','w',encoding='utf8').write(s)
PY
[ -f /opt/npm-tools/node_modules/pdf-lib/dist/pdf-lib.min.js ] && cp /opt/npm-tools/node_modules/pdf-lib/dist/pdf-lib.min.js $W/dist/lib/
echo "window.jspdf={jsPDF:function(){this.addPage=()=>{};this.addImage=()=>{};this.output=()=>new Blob(['%PDF'],{type:'application/pdf'})}};" > $W/dist/lib/jspdf.umd.min.js
echo "window.pdfjsLib={GlobalWorkerOptions:{}};" > $W/dist/lib/pdf.min.js
for f in pdf.worker.min.js tesseract.min.js mammoth.browser.min.js xlsx.full.min.js jsQR.min.js fontkit.umd.min.js; do echo "/*stub*/" > $W/dist/lib/$f; done
cd $W && node setup.js 2>&1 | grep -v "DejaVu" | tail -1
node --check dist/sw.js && echo "PASS sw.js: синтаксис верный"
node -e "
const fs=require('fs'),h=fs.readFileSync('$W/dist/index.html','utf8'),m=require('$W/dist/manifest.json'),v=require('$W/dist/version.json');
const t=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
t('index.html: OFFLINE=true',/const OFFLINE=true/.test(h));t('index.html: ссылки cdnjs/jsdelivr заменены на lib/',!/cdnjs\.cloudflare|cdn\.jsdelivr/.test(h));
t('index.html: метка сборки подставлена',new RegExp('APP_BUILD=[\"\\']'+v.build+'[\"\\']').test(h));t('manifest: share_target и file_handlers',!!m.share_target&&m.file_handlers.length===1);
t('manifest: иконки 192/512 (обычные и maskable)',m.icons.length===4);t('version.json: список файлов',v.files.length>5);
t('privacy.html создан',fs.existsSync('$W/dist/privacy.html'));"
