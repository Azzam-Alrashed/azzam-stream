#!/usr/bin/env python3
"""Code live on the 90s PC: what you send here is typed on its screen, and what you run shows its real output.

    python3 retro/pc.py --live                          the PC waits for you
    python3 retro/live.py new "باك مان" 'C:\\PACMAN>'     start the computer again, with nothing on it
    python3 retro/live.py write game.py < game.py       the whole file as it is now; the PC types what is new and
                                                        deletes what changed, from the first difference to the end
    python3 retro/live.py write game.py notes.txt < game.py      the same, and Notepad explains: one line of notes
                                                        for each line of code that is not empty
    python3 retro/live.py write game.py notes.txt --ready 20 < game.py      the first 20 lines are there already
    python3 retro/live.py scene floppy "..."             something happens on the desk (js/stage.js): floppy, fire, book or cv, and the headline meanwhile
    python3 retro/live.py scene box "..." "name"          a software box with this name opens, and its disk goes into the drive
    python3 retro/live.py scene book "..." hacking       which book: systems (Warford) or hacking (Erickson); it stays on the desk for the chat
    python3 retro/live.py scene parcel "..." hacking     a first reveal: a parcel is cut open and gives out this book, which then opens;
                                                        or another name: the picture retro/assets/parcel/name.png
                                                        (new picture and pc.py --stable: first touch retro/.release)
    python3 retro/live.py cd folder                      only the PC's prompt changes
    python3 retro/live.py type "ls"                     types into the real terminal (terminal.py), and Enter
    python3 retro/live.py voice                          has every note read aloud (voice.py says how to install the voice)
    python3 retro/live.py run --note "..." ...            what Notepad says about the result
    python3 retro/live.py run "python game.py" -- python3 game.py       shown text, then the real command
    python3 retro/live.py run --frame 1 --look match --again yes ...      a football match (js/match.js); --again yes: run it
                                                        again each time the film starts over, so it can be different
    python3 retro/live.py run --frame 1 --look graphics ...    the output is orders to the graphics card (js/graphics.js)
    python3 retro/live.py run --frame 1 --look graphics --pictures 40 ...    only the first 40 pictures; it stops there,
                                                        for a scene that interrupts it
    python3 retro/live.py run --frame 10 ...            the output is a film: every 10 lines are one picture

Only what you send is shown, nothing else on this computer. "run" works in the current folder.
"""
import hashlib, json, os, pathlib, random, socket, subprocess, sys, time

STEPS = pathlib.Path.home() / '.cache/retro-pc/live.json'
VOICES = STEPS.parent / 'voice'                                                      # one sound file for each note, named after its text
READER = pathlib.Path(__file__).with_name('voice.py')
GIFTS = pathlib.Path(__file__).with_name('assets') / 'parcel'                         # pictures of what a parcel may give out
BOOKS = ('systems', 'hacking')                                                       # the same names as in js/stage.js
READER_PYTHON = STEPS.parent / 'tts/venv/bin/python'


def voice_file(text):
    return VOICES / (hashlib.sha256(text.encode()).hexdigest()[:24] + '.m4a')


def speak(text):
    """The sound file that reads a note, as { id, seconds }, or None when it was not made yet ("live.py voice" makes them)."""
    sound = voice_file(text or '')
    if not text or not sound.exists():
        return None
    facts = subprocess.run(['afinfo', sound], capture_output=True, text=True).stdout
    return {'id': sound.stem, 'seconds': float(facts.split('estimated duration:')[1].split()[0])}


def read_aloud(show):
    """Makes the missing sound files for every note of the session, then puts them in."""
    notes = [text for step in show['steps'] for text in [*step.get('notes', []), step.get('note', '')] if text]
    missing = [text for text in dict.fromkeys(notes) if not voice_file(text).exists()]
    if missing:
        VOICES.mkdir(parents=True, exist_ok=True)
        jobs = [{'text': text, 'file': str(voice_file(text).with_suffix('.wav'))} for text in missing]
        subprocess.run([READER_PYTHON, READER], input=json.dumps(jobs).encode(), check=True)
        for text in missing:
            raw = voice_file(text).with_suffix('.wav')
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', raw, voice_file(text)], check=True)
            raw.unlink()
    for step in show['steps']:
        if 'notes' in step:
            step['voices'] = [speak(text) for text in step['notes']]
        if step.get('note'):
            step['voice'] = speak(step['note'])


def play(command, folder, frame=0, look=''):
    """Really runs a command. Returns (exit code, the lines it printed). A match is one long line, cut at each |."""
    job = subprocess.run(command, cwd=folder, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
    text = job.stdout.decode('utf-8', 'replace')
    if look == 'graphics':                                                           # every line is an order to js/graphics.js
        text = text.replace('\n', '؛')
    lines = [line for line in text.replace('|', '\n').splitlines() if line.strip()] if look in ('match', 'doom', 'zombies', 'graphics') else text.splitlines()
    return job.returncode, lines[:5000 if frame else 60]


def save(show):
    STEPS.parent.mkdir(parents=True, exist_ok=True)
    part = STEPS.with_suffix('.part')
    part.write_text(json.dumps(show, ensure_ascii=False), 'utf-8')
    os.replace(part, STEPS)                                                          # never half a file


def main():
    what, *args = sys.argv[1:] or ['help']
    if what == 'new' and len(args) == 2:
        return save({'live': True, 'id': f'live-{time.time():.0f}', 'title': args[0], 'prompt': args[1], 'steps': []})
    show = json.loads(STEPS.read_text('utf-8')) if what in ('write', 'run', 'cd', 'voice', 'scene') else None
    if what == 'write' and (len(args) in (1, 2) or len(args) == 4 and args[2] == '--ready'):
        text = sys.stdin.read().rstrip('\n')
        step = {'file': args[0], 'text': text}
        if len(args) == 4:
            step['ready'] = '\n'.join(text.split('\n')[:int(args[3])]) + '\n'
            args = args[:2]
        if len(args) == 2:
            said = [line for line in pathlib.Path(args[1]).read_text('utf-8').splitlines() if line.strip()]
            code = [line for line in text.split('\n') if line.strip()]
            if len(said) != len(code):
                sys.exit(f'{len(code)} lines of code but {len(said)} notes')
            told = iter(said)
            step['notes'] = [next(told) if line.strip() else '' for line in text.split('\n')]
            step['voices'] = [speak(line) for line in step['notes']]
        show['steps'].append(step)
    elif what == 'run' and '--' in args:
        cut = args.index('--')
        options = dict(zip(args[:cut - 1:2], args[1:cut - 1:2]))
        frame = int(options.get('--frame', 0))
        look = options.get('--look', '')
        code, lines = play(args[cut + 1:], os.getcwd(), frame, look)
        lines = lines[:int(options.get('--pictures', len(lines)))]
        print('\n'.join(lines[:60]), f'\n[exit {code}, {len(lines)} lines]')
        show['steps'].append({'run': args[cut - 1], 'output': lines, 'frame': frame, 'look': look, 'note': options.get('--note', ''), 'voice': speak(options.get('--note')),
                              **({'again': {'command': args[cut + 1:], 'folder': os.getcwd()}} if options.get('--again') == 'yes' else {}), **({'cut': True} if '--pictures' in options else {})})
    elif what == 'scene' and (len(args) == 2 and args[0] in ('floppy', 'fire', 'book', 'cv') or len(args) == 3 and (args[0] == 'box' or args[0] == 'book' and args[2] in BOOKS or args[0] == 'parcel')):
        if args[0] == 'parcel' and args[2] not in BOOKS and args[2] not in [file.stem for file in GIFTS.glob('*.png')]:
            sys.exit(f'a parcel can hold {", ".join(BOOKS)}, or a picture: there is no {GIFTS / args[2]}.png')
        show['steps'].append({'scene': args[0], 'say': args[1], **({'label': args[2]} if args[2:] else {})})
    elif what == 'cd' and len(args) == 1:
        show['steps'].append({'run': f'cd {args[0]}', 'output': [], 'prompt': f'C:\\{args[0]}>' if args[0] != '..' else 'C:\\>'})
    elif what == 'type' and len(args) == 1:
        for letter in args[0] + '\r':
            with socket.socket(socket.AF_UNIX) as door:
                door.connect(str(STEPS.with_name('terminal.sock')))
                door.sendall(letter.encode())
            time.sleep(random.uniform(0.06, 0.2))
        return
    elif what == 'voice':
        read_aloud(show)
    else:
        sys.exit(__doc__)
    save(show)


if __name__ == '__main__':
    main()
