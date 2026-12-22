# Забирает себе открытые модели перевода Mozilla Firefox Translations (MPL-2.0) из их хранилища:
#  • ru, es ↔ en — распакованными внутрь приложения (app/vendor/translate), работают без интернета;
#  • остальные языки — сжатыми файлами в Release «translate-models» нашего репозитория (скачиваются по выбору языка).
# Пишет app/vendor/translate/registry.json — список всех моделей с контрольными суммами.
import os, gzip, json, hashlib, shutil, urllib.request, time
BASE = 'https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/'
root = os.getcwd(); V = os.path.join(root, 'app', 'vendor', 'translate'); R = '/tmp/rel'
BUNDLE = {'enru', 'ruen', 'enes', 'esen'}
REL = 'https://github.com/panaceaun-cmd/pdf-scanner/releases/download/translate-models/'
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(u, timeout=120).read()
        except Exception as e: err = e; time.sleep(3)
    raise err
db = json.loads(get(BASE + 'db/models.json'))
items = db['models'] if isinstance(db, dict) and 'models' in db else db
if isinstance(items, dict): items = [m for v in items.values() for m in (v if isinstance(v, list) else [v])]
# какую модель брать: та, что Mozilla выпустила для Android (base-memory), иначе для компьютера, иначе tiny
def rank(m):
    rs = (m.get('releaseStatus') or '').lower(); a = m.get('architecture')
    return (0 if 'android' in rs else 1 if 'release' in rs else 2, {'base-memory': 0, 'tiny': 1, 'base': 2}.get(a, 3))
best = {}
for m in items:
    s, t = m.get('sourceLanguage', ''), m.get('targetLanguage', '')
    if len(s) != 2 or len(t) != 2 or not m.get('files'): continue
    k = s + t
    if k not in best or rank(m) < rank(best[k]): best[k] = m
shutil.rmtree(V, ignore_errors=True); os.makedirs(V); os.makedirs(R, exist_ok=True)
sha = lambda b: hashlib.sha256(b).hexdigest(); reg = {}
for pair, m in sorted(best.items()):
    ent = {}
    for part, key in (('model', 'model'), ('lex', 'lexicalShortlist'), ('vocab', 'vocab')):
        p = (m['files'].get(key) or {}).get('path')
        if not p: break
        gz = get(BASE + p); raw = gzip.decompress(gz) if p.endswith('.gz') else gz
        name = os.path.basename(p)[:-3] if p.endswith('.gz') else os.path.basename(p)
        if pair in BUNDLE:
            os.makedirs(os.path.join(V, pair), exist_ok=True); open(os.path.join(V, pair, name), 'wb').write(raw)
            ent[part] = {'name': 'translate/' + pair + '/' + name, 'size': len(raw), 'expectedSha256Hash': sha(raw)}
        else:
            an = pair + '-' + name + '.gz'; open(os.path.join(R, an), 'wb').write(gz if p.endswith('.gz') else gzip.compress(raw))
            ent[part] = {'name': 'tm/' + pair + '/' + name, 'size': len(raw), 'expectedSha256Hash': sha(raw),
                         'url': REL + an, 'gzSha256': sha(open(os.path.join(R, an), 'rb').read()), 'gzSize': os.path.getsize(os.path.join(R, an))}
    if len(ent) == 3:
        ent['arch'] = m.get('architecture'); reg[pair] = ent; print(pair, m.get('architecture'), m.get('releaseStatus'))
json.dump({'source': BASE + 'db/models.json (Mozilla Firefox Translations)', 'license': 'MPL-2.0',
           'bundled': sorted(BUNDLE & set(reg)), 'models': reg}, open(os.path.join(V, 'registry.json'), 'w'), indent=1)
open(os.path.join(V, 'LICENSE-MPL-2.0.txt'), 'wb').write(get('https://www.mozilla.org/media/MPL/2.0/index.txt'))
print('моделей:', len(reg), 'внутри приложения:', len(BUNDLE & set(reg)), 'файлов в Release:', len(os.listdir(R)))
