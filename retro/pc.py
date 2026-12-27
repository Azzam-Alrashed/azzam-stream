#!/usr/bin/env python3
"""Start the 90s PC and point it at any source code. The PC types all of it out, file by file.

    python3 retro/pc.py ~/code/my-app
    python3 retro/pc.py https://github.com/someone/project
    python3 retro/pc.py ~/code/my-app --settings retro/settings/my-app.json

Then open http://127.0.0.1:8770/stream.html (the link never changes, whatever the project is).

The code is read from its own folder and never copied here. In a git repo only committed files are used. Files that
look like secrets, are not text or are very large are left out, and the list is printed at the start.

Settings are optional: { "title", "prompt", "first": [files or folders to type first],
"scenes": [{ "after": file, "run": command, "output": [lines] }],
"programs": { "folder", "build": [command], "run": [command], "type": text },
"site": { "build": [command], "page": file, "style": file, "url": text } }.

A scene with "after": "start" plays when the PC has started.

"programs" are short programs the PC writes and really runs now and then. "build" runs once in the project's folder at
the start, "run" runs each program ({file} is its name). Only the programs in that folder can be run, never text sent
by a web page.

"site" is for a project that makes a web page. "build" runs once in the project's folder at the start, and a scene with
"browse": "plain" or "styled" then opens the page in the PC's web browser, without or with its style.
"looks" in it are the moments the PC stops in the middle of a file to see how the page is coming along:
{ "file", "line": how the last written line starts, "run": [commands], "show": "top" or "bottom", "right", "wrong" }.
With "right" and "wrong" the PC first writes the wrong text in that line, sees what really happens, and corrects it.
"""
import argparse, fnmatch, json, os, pathlib, re, shutil, signal, subprocess, sys, tempfile, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = pathlib.Path(__file__).resolve().parent
SECRET = ['.env*', '*.pem', '*.key', '*.p12', '*.pfx', 'id_rsa*', 'id_ed25519*', '*secret*', '*credential*', '.npmrc', '.netrc', 'phone.txt']
SKIP = ['*.lock', 'package-lock.json', 'pnpm-lock.yaml', '*.min.js', '*.min.css', '*.map', '*.svg']   # nobody types these
MAX_BYTES = 300_000
RUN_SECONDS, RUN_LINES = 10, 40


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


class Programs:
    """Short programs, kept in one folder, that the PC writes and then runs for real."""
    def __init__(self, folder, settings, beside):
        self.names, self.info = [], None
        if not settings:
            return
        self.home = (beside / settings['folder']).resolve()
        build = subprocess.run(settings['build'], cwd=folder, capture_output=True, text=True) if settings.get('build') else None
        if build and build.returncode:
            print('  the programs are off, the build failed:', *build.stderr.splitlines()[-3:], sep='\n    ')
            return
        tool, *rest = settings['run']
        self.command = [str(folder / tool) if (folder / tool).is_file() else tool, *rest]
        self.names = sorted(p.name for p in self.home.iterdir() if p.is_file() and not p.name.startswith('.'))
        self.info = {'type': settings['type'], 'list': [{'name': n, 'text': (self.home / n).read_text('utf-8')} for n in self.names]}

    busy = threading.Lock()         # one program at a time

    def run(self, number):
        """What the program really prints. It works in a temporary copy, so it cannot change the originals."""
        with self.busy, tempfile.TemporaryDirectory() as room:
            shutil.copytree(self.home, room, dirs_exist_ok=True)
            with tempfile.TemporaryFile() as out:                                    # a file: endless output cannot fill the memory
                command = [part.replace('{file}', self.names[number]) for part in self.command]
                job = subprocess.Popen(command, cwd=room, stdin=subprocess.DEVNULL, stdout=out, stderr=out, start_new_session=True)
                try:
                    code = job.wait(RUN_SECONDS)
                except subprocess.TimeoutExpired:
                    code = None
                finally:
                    try: os.killpg(job.pid, signal.SIGKILL)                          # and anything it started
                    except (ProcessLookupError, PermissionError): pass
                    job.wait()
                out.seek(0)
                lines = out.read(20_000).decode('utf-8', 'replace').splitlines()[:RUN_LINES]
        return {'code': code, 'lines': lines + ([] if code is not None else ['^C'])}


def built_site(folder, site):
    """The pages the project really makes, for the PC's web browser: the finished one, and one for each look at half-written
    code. {"url", "pages": {name: {"html", "css"} or {"error": [lines]}}}, or None when the project cannot be built."""
    if not site:
        return None

    def build(place):
        job = subprocess.run(site['build'], cwd=place, stdin=subprocess.DEVNULL, capture_output=True, text=True)
        if job.returncode:
            return {'error': (job.stdout + job.stderr).splitlines()[:8]}
        return {'html': (place / site['page']).read_text('utf-8'), 'css': (place / site['style']).read_text('utf-8')}

    done = build(folder)
    if 'error' in done:
        print('  the web browser is off, the build failed:', *done['error'], sep='\n    ')
        return None
    pages = {'styled': done, 'plain': {**done, 'css': ''}}
    for number, look in enumerate(site.get('looks', [])):
        lines = (folder / look['file']).read_text('utf-8').split('\n')
        last = next((i for i, line in enumerate(lines) if line.startswith(look['line'])), None)
        if last is None or look.get('right', '') not in lines[last]:
            print(f'  look {number} is off: its line is not in {look["file"]}')
            continue
        for name, right, wrong in [(f'{number}', '', ''), (f'{number}-wrong', look.get('right'), look.get('wrong'))]:
            if right is None:
                continue
            with tempfile.TemporaryDirectory() as room:                              # the real folder stays as it is
                place = pathlib.Path(room) / 'project'
                shutil.copytree(folder, place, symlinks=True, ignore=shutil.ignore_patterns('.git'))
                (place / look['file']).write_text('\n'.join([*lines[:last], lines[last].replace(right, wrong, 1) if right else lines[last]]), 'utf-8')
                pages[name] = build(place)
                if look['file'] != site['style'] and 'css' in pages[name]:
                    pages[name]['css'] = ''                                          # its style is not written yet
    return {'url': site['url'], 'pages': pages}


def load(folder, settings, programs=None, looks=()):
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
    project = {'id': str(folder), 'title': settings.get('title', name), 'scenes': settings.get('scenes', []), 'files': files, 'programs': programs, 'looks': looks,
               'prompt': settings.get('prompt', f'C:\\{name.upper()[:8]}>')}
    return json.dumps(project, ensure_ascii=False).encode(), texts


def plain(word):
    """An Arabic word however it is typed: without vowel signs and stretching, and with one kind of alif, ya and ha."""
    return re.sub('[\u064b-\u0652\u0640]', '', word).translate(str.maketrans('أإآىة', 'ااايه'))


# Only words that are seldom a whole message by themselves: an order needs no "!".
ORDERS = {plain(word): order for order, words in {
    'open': 'open افتح', 'next': 'next التالي بعده', 'back': 'prev back رجوع ارجع السابق', 'close': 'close اقفل اغلق سكر', 'page': 'page صفحة', 'jump': 'jump نط اقفز', 'sit': 'sit اجلس اقعد', 'sleep': 'sleep نام',
    'stretch': 'stretch تمدد', 'run': 'run اركض اجري', 'wash': 'wash اغسل تحمم', 'yawn': 'yawn تثاوب', 'hunt': 'hunt اصطد صيد', 'spin': 'spin دور لف', 'wave': 'wave سلم لوح', 'dance': 'dance ارقص',
    'up': 'up فوق اطلع', 'down': 'down تحت انزل', 'cv': 'cv resume سيرة السيرة'}.items() for word in words.split()}


def chat_orders(file):
    """The orders in the chat (chat/reader.js keeps its last messages): "jump", "page 40" and so on, and nothing else of what people write.
    An order has to be the whole message. A "!" before it is fine too."""
    try:
        messages, orders = json.loads(file.read_text('utf-8')), []
        for message in messages:
            found = re.fullmatch(r'[!！]*\s*([^\W\d]+)\s*(\d{1,3})?', plain(message['text'].strip().lower()))
            order = ORDERS.get(found[1]) if found else None
            if order and (order == 'page') == bool(found[2]):                        # only "page" has a number, and it needs one
                orders.append([int(message['id']), order] + ([int(found[2])] if found[2] else []))
        return {'newest': messages[-1]['id'] if messages else 0, 'orders': orders}
    except (OSError, ValueError, KeyError, TypeError, AttributeError):                # half written, or there is no reader
        return None


class Mirror:
    """A small picture of this computer's screen for the webcam's window: 248 pixels wide, so no text on it can be read. Taken only when asked for, at most every 1.5 seconds."""
    lock, when, picture = threading.Lock(), 0, None

    def now(self):
        if (pathlib.Path.home() / '.cache/retro-pc/screen-off').exists():           # something private is on the screen: the window stays black
            return None
        with self.lock:
            if time.time() - self.when > 1.5:
                self.picture = None
                with tempfile.TemporaryDirectory() as folder:
                    file = f'{folder}/screen.jpg'
                    try:
                        subprocess.run(['/usr/sbin/screencapture', '-x', '-m', '-t', 'jpg', file], check=True, timeout=6, capture_output=True)
                        subprocess.run(['/usr/bin/sips', '--resampleWidth', '248', file], check=True, timeout=6, capture_output=True)
                        self.picture = pathlib.Path(file).read_bytes()
                    except (OSError, subprocess.SubprocessError):                     # not allowed, or the screen is off
                        pass
                self.when = time.time()
            return self.picture


class Released:
    """A copy of the theme as it was at the last "touch retro/.release", so files being edited never reach a live stream."""
    def __init__(self, keep):
        self.keep, self.mark, self.folder, self.lock = keep, None, None, threading.Lock()

    def now(self):
        with self.lock:
            mark = str((HERE / '.release').stat().st_mtime_ns if (HERE / '.release').exists() else 1)
            if mark != self.mark:
                folder = self.keep / f'{mark}-{time.time_ns()}'
                shutil.copytree(HERE, folder, ignore=shutil.ignore_patterns('__pycache__', '.*', '*.py'))
                before, self.mark, self.folder = self.folder, mark, folder
                if before:
                    shutil.rmtree(before, ignore_errors=True)
            return self.folder


class Handler(SimpleHTTPRequestHandler):
    """The theme's own files, plus /project (the list), /project/<number> (one file), /run/<number> (run a program), /site (the page for the web browser) and /version and /release (for auto-reload)."""
    project, texts, programs, site, live, page, running = b'', [], None, None, None, '/stream.html', threading.Lock()
    released = None
    chat = HERE.parent / 'chat.json'
    seen = [0, '']
    mirror = Mirror()

    def __init__(self, *args):
        super().__init__(*args, directory=str(self.released.folder if self.released else HERE))

    def do_GET(self):
        if self.headers.get('Host', '').split(':')[0] not in ('127.0.0.1', 'localhost'):
            return self.send_error(403)                                              # only this computer, by its own name
        path = self.path.split('?')[0]
        if path == '/stream.html':
            self.path = self.path.replace(path, self.page, 1)                        # one link for LIVE Studio, whatever the machine
        if path == '/project' and self.live:
            return self.reply(self.live.read_bytes(), 'application/json')
        if path == '/project':
            return self.reply(self.project, 'application/json')
        if path.startswith('/project/'):
            number = path.removeprefix('/project/')
            if number.isascii() and number.isdigit() and int(number) < len(self.texts):
                return self.reply(self.texts[int(number)], 'text/plain')
            return self.send_error(404)
        if path.startswith('/run/'):
            number = path.removeprefix('/run/')
            if number.isascii() and number.isdigit() and int(number) < len(self.programs.names):
                return self.reply(json.dumps(self.programs.run(int(number)), ensure_ascii=False).encode(), 'application/json')
            return self.send_error(404)
        if path.startswith('/terminal/') and self.live:
            seen, screen, body = path.removeprefix('/terminal/'), self.live.with_name('screen.json'), b'{}'
            for _ in range(300):                                                     # answers as soon as there is something new, or after 6 seconds
                if screen.exists():
                    body = screen.read_bytes()
                    now = json.loads(body)
                    if str(now['n']) != seen or not now['open']:
                        break
                time.sleep(0.02)
            return self.reply(body, 'application/json')
        if path.startswith('/voice/'):
            name = path.removeprefix('/voice/')
            sound = self.live.parent / 'voice' / f'{name}.m4a' if self.live and name.isascii() and name.isalnum() else None
            return self.reply(sound.read_bytes(), 'audio/mp4') if sound and sound.is_file() else self.send_error(404)
        if path == '/phone':                 # for the advert; the file is not in git
            file = HERE.parent / 'phone.txt'
            return self.reply(file.read_bytes() if file.is_file() else b'', 'text/plain')
        if path == '/chat':
            Handler.seen = [time.time(), self.headers.get('User-Agent', '')]
            orders = chat_orders(self.chat)
            return self.reply(json.dumps(orders).encode(), 'application/json') if orders else self.send_error(404)
        if path == '/seen':                  # is a page with the present code open? seconds since it last asked, and which program it is in
            return self.reply(json.dumps([round(time.time() - self.seen[0], 1), self.seen[1], round(time.time() - self.mirror.when, 1)]).encode(), 'application/json')
        if path == '/screen':
            picture = self.mirror.now()
            return self.reply(picture, 'image/jpeg') if picture else self.send_error(503)
        if path == '/site':
            return self.reply(json.dumps(self.site, ensure_ascii=False).encode(), 'application/json') if self.site else self.send_error(404)
        if path == '/version':
            newest = max(p.stat().st_mtime for p in HERE.rglob('*') if p.is_file())
            return self.reply(str(newest).encode(), 'text/plain')
        if path == '/release':
            if self.released:
                self.released.now()
            mark = HERE / '.release'
            return self.reply(str(mark.stat().st_mtime if mark.exists() else 1).encode(), 'text/plain')
        super().do_GET()

    def do_POST(self):
        """/again: runs the last film's own command once more. The command comes from live.py's file, never from the page."""
        if self.headers.get('Host', '').split(':')[0] not in ('127.0.0.1', 'localhost') or self.headers.get('Origin', '').split(':')[1:2] not in ([], ['//127.0.0.1'], ['//localhost']):
            return self.send_error(403)
        last = json.loads(self.live.read_bytes())['steps'][-1:] if self.live and self.path == '/again' else []
        if not last or 'again' not in last[0]:
            return self.send_error(404)
        import live
        try:
            with self.running:
                code, lines = live.play(last[0]['again']['command'], last[0]['again']['folder'], last[0]['frame'], last[0]['look'])
        except (OSError, subprocess.SubprocessError) as error:
            return self.send_error(500, str(type(error).__name__))
        return self.reply(json.dumps({'output': lines if code == 0 else last[0]['output']}, ensure_ascii=False).encode(), 'application/json')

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
    ap.add_argument('source', nargs='?', help='a folder, or an https:// git link')
    ap.add_argument('--live', action='store_true', help='type what live.py sends, instead of a project')
    ap.add_argument('--stable', action='store_true', help='show the theme as it was at the last "touch retro/.release", not the files being edited')
    ap.add_argument('--settings', type=pathlib.Path, help='optional JSON file, see above')
    ap.add_argument('--machine', choices=('pc', 'mac'), default='pc', help='the 90s PC, or a MacBook Pro')
    ap.add_argument('--port', type=int, default=8770)
    ap.add_argument('--chat', type=pathlib.Path, default=Handler.chat, help='the messages kept by chat/reader.js')
    args = ap.parse_args()
    Handler.chat = args.chat
    Handler.page = '/mac.html' if args.machine == 'mac' else '/stream.html'
    if args.stable:
        Handler.released = Released(pathlib.Path(tempfile.mkdtemp(prefix='retro-released-')))
        Handler.released.now()
    if args.live:
        import live
        Handler.live, Handler.programs = live.STEPS, Programs(HERE, None, HERE)
        print(f'live: waiting for live.py. Open http://127.0.0.1:{args.port}/stream.html', flush=True)
        return ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()
    if not args.source:
        ap.error('give a source, or --live')
    settings = json.loads(args.settings.read_text('utf-8')) if args.settings else {}
    folder = fetch(args.source)
    Handler.programs = Programs(folder, settings.get('programs'), args.settings.resolve().parent if args.settings else folder)
    Handler.site = built_site(folder, settings.get('site'))
    Handler.project, Handler.texts = load(folder, settings, Handler.programs.info, settings['site'].get('looks', []) if Handler.site else [])
    print(f'{len(Handler.texts)} files, {sum(map(len, Handler.texts)) // 1000} KB. Open http://127.0.0.1:{args.port}/stream.html', flush=True)
    ThreadingHTTPServer(('127.0.0.1', args.port), Handler).serve_forever()


if __name__ == '__main__':
    main()
