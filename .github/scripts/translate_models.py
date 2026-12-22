# Раскладывает модели перевода Mozilla (firefox-translations-models, MPL-2.0):
#  • ru, es ↔ en — распакованными внутрь приложения (app/vendor/translate), работают без интернета;
#  • остальные языки — сжатыми файлами в Release «translate-models» нашего репозитория (скачиваются по выбору языка).
# Пишет app/vendor/translate/registry.json — список всех моделей с контрольными суммами.
import os, sys, gzip, json, hashlib, shutil
src = os.path.join(sys.argv[1], 'models', 'tiny'); rev = open('/tmp/m.rev').read().strip()
root = os.getcwd(); V = os.path.join(root, 'app', 'vendor', 'translate'); R = '/tmp/rel'
BUNDLE = {'enru', 'ruen', 'enes', 'esen'}
REL = 'https://github.com/panaceaun-cmd/pdf-scanner/releases/download/translate-models/'
shutil.rmtree(V, ignore_errors=True); os.makedirs(V); os.makedirs(R, exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest()
reg = {}
for pair in sorted(os.listdir(src)):
    d = os.path.join(src, pair); ent = {}
    for f in sorted(os.listdir(d)):
        if not f.endswith('.gz'): continue
        part = 'model' if f.startswith('model.') else 'lex' if f.startswith('lex.') else 'vocab' if f.startswith('vocab.') else None
        if not part: continue  # модели оценки качества не нужны
        gz = open(os.path.join(d, f), 'rb').read()
        if gz.startswith(b'version https://git-lfs'): raise SystemExit('LFS-файл не скачан: ' + pair + '/' + f)
        raw = gzip.decompress(gz); name = f[:-3]
        if pair in BUNDLE:
            os.makedirs(os.path.join(V, pair), exist_ok=True); open(os.path.join(V, pair, name), 'wb').write(raw)
            ent[part] = {'name': 'translate/' + pair + '/' + name, 'size': len(raw), 'expectedSha256Hash': sha(raw)}
        else:
            an = pair + '-' + f; open(os.path.join(R, an), 'wb').write(gz)
            ent[part] = {'name': 'tm/' + pair + '/' + name, 'size': len(raw), 'expectedSha256Hash': sha(raw),
                         'url': REL + an, 'gzSha256': sha(gz), 'gzSize': len(gz)}
    if {'model', 'lex', 'vocab'} <= set(ent): reg[pair] = ent
json.dump({'source': 'https://github.com/mozilla/firefox-translations-models (models/tiny) @ ' + rev, 'license': 'MPL-2.0',
           'bundled': sorted(BUNDLE), 'models': reg}, open(os.path.join(V, 'registry.json'), 'w'), indent=1)
shutil.copy(os.path.join(sys.argv[1], 'LICENSE'), os.path.join(V, 'LICENSE-MPL-2.0.txt'))
print('моделей:', len(reg), 'внутри приложения:', len(BUNDLE), 'в Release:', len(os.listdir(R)), 'файлов')
