from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import subprocess
import tempfile

root = Path.cwd()
errors = 0
warnings = 0

def check_js(code, label, module=False):
    global errors
    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp) / ('check.mjs' if module else 'check.js')
        p.write_text(code, encoding='utf-8')
        result = subprocess.run(['node', '--check', str(p)], capture_output=True, text=True)
        if result.returncode:
            errors += 1
            print(f'ERROR {label}: {result.stderr}')

class Audit(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.script = None
        self.module = False
        self.line = 0

    def handle_starttag(self, tag, attrs):
        global warnings
        a = dict(attrs)
        if tag == 'script' and not a.get('src') and a.get('type', '').lower() in ('', 'text/javascript', 'application/javascript', 'module'):
            self.script = []
            self.module = a.get('type') == 'module'
            self.line = self.getpos()[0]
        if a.get('aria-disabled') == 'true':
            return
        for key in ('href', 'src'):
            value = a.get(key) or ''
            prefix = 'https://zsfazekas65-stack.github.io/IAP/'
            if value.startswith(prefix):
                value = value[len(prefix):]
                base = root
            else:
                base = self.path.parent
            u = urlsplit(value)
            if u.scheme or u.netloc or not u.path:
                continue
            p = unquote(u.path)
            target = root / p.removeprefix('/IAP/').lstrip('/') if p.startswith('/') else base / p
            if not target.exists():
                warnings += 1
                print(f'WARNING {self.path}:{self.getpos()[0]} missing {value}')

    def handle_data(self, data):
        if self.script is not None:
            self.script.append(data)

    def handle_endtag(self, tag):
        if tag == 'script' and self.script is not None:
            check_js(''.join(self.script), f'{self.path}:{self.line}', self.module)
            self.script = None

for p in sorted(root.glob('*.js')):
    check_js(p.read_text(encoding='utf-8-sig'), p.name)
for p in sorted(root.glob('*.html')):
    Audit(p).feed(p.read_text(encoding='utf-8-sig'))
print(f'Audit: {errors} syntax errors, {warnings} static link warnings')
raise SystemExit(bool(errors))
