"""Create one self-contained file, including the catalog and all portraits."""
import base64
import json
from pathlib import Path

root = Path(__file__).parent


def read(name):
    return (root / 'src' / name).read_text(encoding='utf-8')


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def safe(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


catalog = json.loads(read('catalog.json'))
images = {p.stem: encode(p) for p in sorted((root / 'assets/portraits').glob('*.webp'))}
css = read('style.css')
for lang in ['latin', 'cyrillic']:
    css = css.replace('@' + lang, encode(root / 'assets' / f'{lang}.woff2'))

html = read('index.tpl')
parts = {
    'RANGES': safe(json.loads(read('ranges.json'))),
    'STYLE': css,
    'ENGINE': read('engine.js'),
    'UI': '\n'.join(read(path) for path in ('glossary.js', 'planner.js', 'ui.js')),
    'DATA': safe(catalog),
    'ART': safe(images),
}
for key, value in parts.items():
    html = html.replace('/*' + key + '*/', value)

(root / 'docs').mkdir(exist_ok=True)
for path in (root / 'index.html', root / 'docs' / 'index.html'):
    path.write_text(html, encoding='utf-8')
print(len(catalog), 'costumes,', len(images), 'portraits,', len(html), 'characters')
