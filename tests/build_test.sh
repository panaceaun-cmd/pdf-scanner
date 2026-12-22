#!/bin/bash
# Проверка сборщика setup.js без интернета: всё берётся из копии app/vendor. Результат: /tmp/hf_build/dist
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; W=/tmp/hf_build
rm -rf $W && mkdir -p $W/dist/lib && cp -r $ROOT/app/icons $W/ && cp $ROOT/app/scanner.html $W/
# сборка без интернета: библиотеки и модели берутся из копии app/vendor
cp -r $ROOT/app/vendor $W/ && cp $ROOT/app/setup.js $W/
cd $W && node setup.js 2>&1 | grep -v "DejaVu" | tail -1
node --check dist/sw.js && echo "PASS sw.js: синтаксис верный"
node -e "
const fs=require('fs'),h=fs.readFileSync('$W/dist/index.html','utf8'),m=require('$W/dist/manifest.json'),v=require('$W/dist/version.json');
const t=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)process.exitCode=1};
t('index.html: OFFLINE=true',/const OFFLINE=true/.test(h));t('index.html: ссылки cdnjs/jsdelivr заменены на lib/',!/cdnjs\.cloudflare|cdn\.jsdelivr/.test(h));
t('index.html: метка сборки подставлена',new RegExp('APP_BUILD=[\"\\']'+v.build+'[\"\\']').test(h));t('manifest: share_target и file_handlers',!!m.share_target&&m.file_handlers.length===1);
t('manifest: иконки 192/512 (обычные и maskable)',m.icons.length===4);t('version.json: список файлов',v.files.length>5);
t('privacy.html создан',fs.existsSync('$W/dist/privacy.html'));"
