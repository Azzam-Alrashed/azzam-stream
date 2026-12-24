#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["pyte==0.8.2"]
# ///
"""A real terminal on the 90s PC. Everything typed here really runs, and the PC shows it key by key.

    uv run retro/terminal.py [folder]             start it (pc.py --live must be running) and type; "exit" ends it
    python3 retro/live.py type "ls -l"            types a command into it from somewhere else

EVERYONE WATCHING SEES WHAT IT PRINTS. The shell starts without your settings and environment, and the Mac blocks it from
reading the usual places of keys, passwords and .env files (see PRIVATE). That is a list, not a promise: a secret kept
anywhere else is shown if you print it. When a program hides what is typed, the PC's keys stay still too.
"""
import codecs, copy, fcntl, json, os, pathlib, pty, select, signal, socket, struct, sys, termios, time, tty

import pyte

COLUMNS, ROWS = 50, 12                    # as in js/terminal.js
HOME = pathlib.Path.home()
CACHE = HOME / '.cache/retro-pc'
STEPS, SCREEN, DOOR = CACHE / 'live.json', CACHE / 'screen.json', CACHE / 'terminal.sock'
FOLDERS = ['.ssh', '.aws', '.gnupg', '.azure', '.okta', '.kube', '.docker', '.config/gcloud', '.config/gh', '.config/op', '.claude', '.codex',
           'Library/Keychains', 'Library/Cookies', 'Library/Messages', 'Library/Mail', 'Library/Application Support', 'Library/Containers', 'Library/Group Containers']
FILES = ['.netrc', '.npmrc', '.pypirc', '.git-credentials', '.zsh_history', '.bash_history', '.vault-token', '.claude.json']
PRIVATE = '(version 1)(allow default)(deny file-read* file-write* ' + ' '.join(
    [f'(subpath {json.dumps(str(HOME / f))})' for f in FOLDERS] + [f'(literal {json.dumps(str(HOME / f))})' for f in FILES]
    + [r'(regex #"/\.env[^/]*$")', r'(regex #"/\.?credentials(\.[^/]*)?$")', r'(regex #"/phone\.txt$")', r'(regex #"/secrets(/|$)")', r'(regex #"/id_(rsa|ed25519|ecdsa)$")', r'(regex #"\.(pem|key|p12|pfx)$")']) + ')'
PRIVATE += '(allow file-read* (subpath "/private/etc/ssl"))'                   # public certificates, for https
PRIVATE += '(deny process-exec (literal "/usr/bin/security"))(deny mach-lookup (global-name "com.apple.SecurityServer") (global-name "com.apple.securityd.xpc"))'   # the keychain
PRIVATE += '(allow process-exec (with no-sandbox) (literal "/usr/bin/top"))'      # needs the system's rights; shows only names of programs


def write(path, data):
    part = path.with_suffix('.part')
    part.write_text(json.dumps(data, ensure_ascii=False), 'utf-8')
    os.replace(part, path)


def runs(row):
    """One row of the screen as [column, text, colour, background] pieces."""
    pieces = []
    for x in range(COLUMNS):
        c = row[x]
        fg, bg = (c.bg, c.fg) if c.reverse else (c.fg, c.bg)
        if c.reverse:
            fg, bg = ('black' if fg == 'default' else fg), ('white' if bg == 'default' else bg)
        look = ('bright' + fg if c.bold and fg != 'default' and not fg.startswith('bright') and len(fg) != 6 else fg, bg)
        if pieces and tuple(pieces[-1][2:]) == look:
            pieces[-1][1] += c.data
        else:
            pieces.append([x, c.data, *look])
    while pieces and pieces[-1][3] == 'default' and not pieces[-1][1].strip():
        pieces.pop()
    return pieces


class Screen(pyte.HistoryScreen):
    """pyte's screen, and what it lacks: the second screen of full-screen programs (vim, top), and answers to them."""
    answer = staticmethod(lambda data: None)
    first = None                          # the ordinary screen, kept while a full-screen program runs
    SECOND = {47, 1047, 1049}

    def select_graphic_rendition(self, *codes, private=False):
        if not private:                   # with a mark it is about the keyboard, not about colours
            super().select_graphic_rendition(*codes)

    def set_mode(self, *modes, **options):
        super().set_mode(*modes, **options)
        if options.get('private') and self.SECOND & set(modes) and self.first is None:
            self.first = copy.deepcopy(self.buffer), copy.copy(self.cursor)
            super().erase_in_display(2)

    def reset_mode(self, *modes, **options):
        super().reset_mode(*modes, **options)
        if options.get('private') and self.SECOND & set(modes) and self.first is not None:
            (rows, cursor), self.first = self.first, None
            self.buffer.clear(); self.buffer.update(rows); self.cursor = cursor
            self.cursor.hidden = False
            self.dirty.update(range(self.lines))

    def index(self):
        if self.first is None:
            super().index()
        else:
            pyte.Screen.index(self)       # its lines are not part of what was printed before

    def erase_in_display(self, how=0, *args, **options):
        super().erase_in_display(how, *args, **options)
        if how in (2, 3) and self.first is None:
            self.history.top.clear()      # "clear" also clears the lines beside the webcam

    def write_process_input(self, data):
        self.answer(data.encode())


def main():
    folder = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').expanduser().resolve()
    if not folder.is_dir():
        sys.exit(f'no such folder: {folder}')
    show = json.loads(STEPS.read_text('utf-8'))
    name = f'{time.time():.0f}'
    environment = {'HOME': str(HOME), 'USER': os.environ.get('USER', ''), 'TERM': 'xterm-256color', 'LANG': 'en_US.UTF-8', 'PATH': f"{CACHE / 'bin'}:{os.environ['PATH']}",
                   'SHELL': '/bin/zsh', 'PS1': 'C:\\%1~>', 'PROMPT_EOL_MARK': '', 'HISTFILE': '/dev/null', 'CLICOLOR': '1', 'TMPDIR': os.environ.get('TMPDIR', '/tmp')}

    pid, shell = pty.fork()
    if pid == 0:
        os.chdir(folder)
        os.execve('/usr/bin/sandbox-exec', ['sandbox-exec', '-p', PRIVATE, '/bin/zsh', '-f', '-i'], environment)
    fcntl.ioctl(shell, termios.TIOCSWINSZ, struct.pack('HHHH', ROWS, COLUMNS, 0, 0))

    screen = Screen(COLUMNS, ROWS, history=200, ratio=0.5)
    stream, decode = pyte.Stream(screen), codecs.getincrementaldecoder('utf-8')('replace')
    show['steps'].append({'terminal': name})
    state = {'name': name, 'open': True, 'n': 0, 'keys': []}
    pressed = []                          # [number, characters]: the page presses each once

    def publish():
        state['n'] += 1
        above = [''.join(row[x].data for x in range(COLUMNS)).rstrip() for row in list(screen.history.top)[-8:]] if screen.first is None else []
        write(SCREEN, {**state, 'keys': pressed[-40:], 'rows': [runs(screen.buffer[y]) for y in range(ROWS)], 'above': above,
                       'cursor': None if screen.cursor.hidden else [min(screen.cursor.x, COLUMNS - 1), screen.cursor.y]})

    def send(data):
        try:
            waiting = termios.tcgetattr(shell)[3]
            hidden = not waiting & termios.ECHO and waiting & termios.ICANON          # a password: whole lines, not shown
        except termios.error:
            hidden = True
        reply = data[:1] == b'\x1b' and data[1:2] in (b'[', b']', b'P', b'O')               # arrows, and the terminal's own answers
        if not hidden and not reply:
            pressed.append([(pressed[-1][0] if pressed else 0) + 1, data.decode('utf-8', 'ignore')])
        os.write(shell, data)

    DOOR.unlink(missing_ok=True)
    door = socket.socket(socket.AF_UNIX)
    old = os.umask(0o177); door.bind(str(DOOR)); os.umask(old)                        # only this user may type
    door.listen()
    mine = os.isatty(0)
    before = termios.tcgetattr(0) if mine else None
    if not mine:
        screen.answer = lambda data: os.write(shell, data)                             # otherwise the real terminal answers
    publish(); write(STEPS, show)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit())
    signal.signal(signal.SIGHUP, lambda *_: sys.exit())
    try:
        if mine:
            print('Live on the PC. Everyone watching sees what this prints. "exit" ends it.\r\n')
            tty.setraw(0)
        shown = True; last = 0
        while True:
            ready, _, _ = select.select([shell, door] + ([0] if mine else []), [], [], 0.03 if not shown else 1)
            if shell in ready:
                try:
                    data = os.read(shell, 65536)
                except OSError:
                    break                                                            # the shell has ended
                if not data:
                    break
                if mine:
                    os.write(1, data)
                try:
                    stream.feed(decode.decode(data))
                except Exception:                                                    # a code pyte does not know must not end the show
                    stream = pyte.Stream(screen)
                shown = False
            if mine and 0 in ready:
                data = os.read(0, 1024)
                if not data:
                    break
                send(data); shown = False
            if door in ready:
                with door.accept()[0] as guest:
                    guest.settimeout(1)
                    try:
                        data = guest.recv(4096)
                    except OSError:
                        data = b''
                if data:
                    send(data); shown = False
            if not shown and time.time() - last > 0.03:
                publish(); shown = True; last = time.time()
    finally:
        if mine:
            termios.tcsetattr(0, termios.TCSADRAIN, before)
        state['open'] = False
        publish()
        DOOR.unlink(missing_ok=True)
        try:
            os.kill(pid, signal.SIGHUP)
        except ProcessLookupError:
            pass


if __name__ == '__main__':
    main()
