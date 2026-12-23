#!/usr/bin/env python3
"""Start the 90s PC and point it at any source code. The PC types all of it out, file by file.

    python3 retro/pc.py ~/code/my-app
    python3 retro/pc.py https://github.com/someone/project
    python3 retro/pc.py ~/code/my-app --settings retro/settings/my-app.json

Then open http://127.0.0.1:8770/stream.html (the link never changes, whatever the project is).

The code is read from its own folder and never copied here. In a git repo only committed files are used. Files that
look like secrets, are not text or are very large are left out, and the list is printed at the start.

Settings are optional: { "title", "prompt", "first": [files or folders to type first],
"scenes": [{ "after": file, "run": command, "output": [lines] }] }.
"""
import argparse, fnmatch, json, pathlib, subprocess, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = pathlib.Path(__file__).resolve().parent
SECRET = ['.env*', '*.pem', '*.key', '*.p12', '*.pfx', 'id_rsa*', 'id_ed25519*', '*secret*', '*credential*', '.npmrc', '.netrc', 'phone.txt']
SKIP = ['*.lock', 'package-lock.json', 'pnpm-lock.yaml', '*.min.js', '*.min.css', '*.map', '*.svg']   # nobody types these
MAX_BYTES = 300_000


def fetch(source):
    """The folder to read. A GitHub link is downloaded once to ~/.cache/retro-pc and refreshed after that."""
    if not source.startswith('https://'):
        folder = pathlib.Path(source).expanduser().resolve()
        return folder if folder.is_dir() else sys.exit(f'{folder} is not a folder')
    folder = pathlib.Path.home() / '.cache/retro-pc' / source.removeprefix('https://').removesuffix('.git').strip('/').replace('/', '_')
    if folder.exists():
        subprocess.run(['git', '-C', str(folder), 'pull', '-q', '--ff-only'])        # offline? then use what we have
    elif subprocess.run(['git', 'clone', '-q', '--depth', '1', '--', source, str(folder)]).returncode:
        sys.exit(f'could not download {source}')
    return folder


def names(folder):
    git = subprocess.run(['git', '-C', str(folder), 'ls-files', '-z'], capture_output=True)
    if git.returncode == 0 and git.stdout:
        return [p for p in git.stdout.decode().split('\0') if p]
    return [str(p.relative_to(folder)) for p in folder.rglob('*')
            if p.is_file() and not any(part.startswith('.') or part == 'node_modules' for part in p.relative_to(folder).parts)]


def read(folder, name):
    """(text, None), or (None, why it is left out)."""
    path, parts = folder / name, pathlib.PurePath(name).parts
    if any(fnmatch.fnmatch(part.lower(), rule) for part in parts for rule in SECRET):
        return None, 'looks like a secret'
    if any(fnmatch.fnmatch(parts[-1], rule) for rule in SKIP):
        return None, 'generated'
    if path.is_symlink() or not path.is_file():
        return None, 'not a regular file'
    if path.stat().st_size > MAX_BYTES:
        return None, 'too large'
    try:
        text = path.read_bytes().decode('utf-8')
    except UnicodeDecodeError:
        return None, 'not text'
    if '\0' in text:
        return None, 'not text'
    if not text.strip():
        return None, 'empty'
    return text.replace('\r\n', '\n').rstrip('\n') + '\n', None


def typing_order(first):
    """Files named in "first" lead. The rest follow the way people build: setup, code, tests, then documents."""
    def order(name):
        for i, f in enumerate(first):
            if name == f or name.startswith(f.rstrip('/') + '/'):
                return (0, i, name)
        parts = pathlib.PurePath(name).parts
        if any('test' in part.lower() or 'spec' in part.lower() for part in parts): group = 3
        elif parts[-1].lower().endswith(('.md', '.txt', '.rst')) or parts[-1] == 'LICENSE': group = 4
        elif len(parts) == 1 or parts[-1].endswith('.h'): group = 1
        else: group = 2
        return (group, 0, name)
    return order


def load(folder, settings):
    files, texts = [], []
    for name in sorted(set(names(folder)), key=typing_order(settings.get('first', []))):
        text, problem = read(folder, name)
        if problem:
            print(f'  left out: {name} ({problem})')
            continue
        files.append({'path': name, 'text': f'project/{len(texts)}', 'chars': len(text.encode('utf-16-le')) // 2})   # counted as JavaScript does
        texts.append(text.encode())
    if not files:
        sys.exit('there is nothing to type in that folder')
    name = folder.name.split('_')[-1]
    project = {'id': str(folder), 'title': settings.get('title', name), 'scenes': settings.get('scenes', []), 'files': files,
               'prompt': settings.get('prompt', f'C:\\{name.upper()[:8]}>')}
    return json.dumps(project, ensure_ascii=False).encode(), texts


class Handler(SimpleHTTPRequestHandler):
    """The theme's own files, plus /project (the list), /project/<number> (one file) and /version and /release (for auto-reload)."""
    project, texts = b'', []

    def __init__(self, *args):
        super().__init__(*args, directory=str(HERE))

    def do_GET(self):
        if self.headers.get('Host', '').split(':')[0] not in ('127.0.0.1', 'localhost'):
            return self.send_error(403)                                              # only this computer, by its own name
        path = self.path.split('?')[0]
        if path == '/project':
            return self.reply(self.project, 'application/json')
        if path.startswith('/project/'):
            number = path.removeprefix('/project/')
            if number.isascii() and number.isdigit() and int(number) < len(self.texts):
                return self.reply(self.texts[int(number)], 'text/plain')
            return self.send_error(404)
        if path == '/version':
            newest = max(p.stat().st_mtime for p in HERE.rglob('*') if p.is_file())
            return self.reply(str(newest).encode(), 'text/plain')
        if path == '/release':
            mark = HERE / '.release'
            return self.reply(str(mark.stat().st_mtime if mark.exists() else 1).encode(), 'text/plain')
        super().do_GET()

    def reply(self, body, kind):
        self.send_response(200)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args): pass


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('source', help='a folder, or an https:// git link')
    ap.add_argument('--settings', type=pathlib.Path, help='optional JSON file, see above')
    ap.add_argument('--port', type=int, default=8770)
    args = ap.parse_args()
    settings = json.loads(args.settings.read_text('utf-8')) if args.settings else {}
    Handler.project, Handler.texts = load(fetch(args.source), settings)
    print(f'{len(Handler.texts)} files, {sum(map(len, Handler.texts)) // 1000} KB. Open http://127.0.0.1:{args.port}/stream.html', flush=True)
    ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()


if __name__ == '__main__':
    main()
