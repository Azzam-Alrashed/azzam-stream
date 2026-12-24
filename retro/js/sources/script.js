// Source "script": types out the project that pc.py was pointed at, file after file, then starts again.
// It remembers its place, so a page reload carries on in the middle of the same line.
import { key, open, restore, save, shell, print, browse, files, progress } from '../events.js';
import { type } from '../typist.js';
import { live } from './live.js';
import { prepare, problem } from '../browser.js';

const step = (event, wait = 0) => ({ event, wait });

async function load(url) {
  for (;;) {
    try {
      const reply = await fetch(url, { cache: 'no-cache' });
      if (reply.ok) return reply;
      console.error(`${url}: ${reply.status}`);
    } catch (error) { console.error(url, error.message); }
    await new Promise(done => setTimeout(done, 3000));                    // the server may just be restarting
  }
}

export async function* script({ typos, start, fresh, speed, programs: minutes, fire = 0, boot = 'dos', editor = 'edit' }) {
  const project = await (await load('project')).json();
  const { id, title, prompt, scenes = [], programs, looks = [], files: list = [] } = project;
  const total = list.reduce((sum, file) => sum + file.chars, 0);
  const read = async file => (await load(file.text)).text();

  // ---------- Where did we stop? ----------
  const memory = `retro-pc:${id}`;
  const remember = (path, at) => { try { localStorage.setItem(memory, JSON.stringify({ path, at })); } catch {} };
  let index = 0, from = 0;
  try {
    const saved = fresh ? null : JSON.parse(localStorage.getItem(memory));
    const found = list.findIndex(file => file.path === saved?.path);
    if (found >= 0) { index = found; from = saved.at || 0; }
  } catch {}
  if (start) { index = Math.max(0, list.findIndex(file => file.path === start)); from = 0; }

  // Typing a command at the DOS prompt.
  function* command(text) {
    yield* type(text);
    yield step(key('', 'Enter'), 350);
  }

  // ---------- A break from the big project: write a small program and really run it ----------
  const turn = `retro-pc-program:${id}`;
  const breaks = minutes > 0 && programs?.list.length > 0;
  let nextBreak = Date.now() + Math.min(minutes, 1) * 60000;               // the first one comes soon

  function* later(items, ms) {                                             // the same steps, the first one later
    let first = true;
    for (const item of items) { yield first ? { ...item, wait: ms } : item; first = false; }
  }

  async function* smallProgram() {
    let number = 0;
    try { number = (Number(localStorage.getItem(turn)) || 0) % programs.list.length; } catch {}
    const { name, text } = programs.list[number];
    yield step(shell(prompt), 900);
    yield* later(command(`${editor} ${name}`), 900);
    yield step(open(name), 250);
    for (const { event, wait: ms } of type(text.trimEnd(), { typos })) yield step(event, ms);
    yield step(save(), 900);
    yield step(shell(prompt), 1500);
    yield* later(command(programs.type.replace('{file}', name)), 700);
    let lines = ['Bad command or file name'];
    try {
      const reply = await fetch(`run/${number}`, { cache: 'no-cache' });
      if (reply.ok) ({ lines } = await reply.json());
    } catch (error) { console.error('run', error.message); }
    for (const line of lines) yield step(print(line), 220);
    yield step(shell(prompt), 500);
    try { localStorage.setItem(turn, number + 1); } catch {}
    nextBreak = Date.now() + minutes * 60000;
  }

  // Scenes: a command, what it prints, and maybe a visit to the web browser.
  async function* play(runs) {
    for (const { run, output = [], browse: look } of runs) {
      yield step(shell(prompt), 700);
      yield* command(run);
      for (const line of output) yield step(print(line), 220);
      const visit = look ? await prepare(look) : 0;
      if (!visit) continue;
      yield step(browse(look), 700);
      yield step(shell(prompt), visit * speed);                         // a page is read at the same pace at any speed
    }
  }

  // ---------- Work on one file ----------
  // Cuts a file at the places where the developer wants to see the result. "wrong" is the piece with its mistake.
  function pieces(path, text) {
    const cuts = looks.flatMap((look, name) => {
      const start = look.file === path ? ('\n' + text).indexOf('\n' + look.line) : -1;
      if (start < 0 || (look.right && !text.slice(start).split('\n')[0].includes(look.right))) return [];
      const end = (text + '\n').indexOf('\n', start), line = text.slice(start, end);
      return [{ end, piece: text.slice(0, end), wrong: look.right ? text.slice(0, start) + line.replace(look.right, () => look.wrong) : null, name, look }];
    });
    return [...cuts.sort((a, b) => a.end - b.end), { end: text.length, piece: text }];
  }

  // Types text from a place on. limit: a reload never continues after it, because what follows is still wrong.
  async function* write(file, text, from, before, limit) {
    let savedAt = 0;
    for (const { event, wait, at } of type(text, { from, typos })) {
      yield step(event, wait);
      if (at === null) continue;                                          // after the yield: the key has really been pressed
      const pause = breaks && Date.now() >= nextBreak && text[at - 1] === '\n' && at < text.length;
      if (!pause && Date.now() - savedAt < 2000) continue;
      savedAt = Date.now();
      remember(file.path, Math.min(at, limit));
      yield step(progress(before + at, total));
      if (!pause) continue;
      yield step(save(), 700);
      yield* smallProgram();
      yield* back(file, text.slice(0, at), 7000);                         // time to read the result
    }
  }

  // Back to the editor, at the same spot.
  function* back(file, text, ms) {
    yield* later(command(editor), ms);
    yield step(open(file.path), 250);
    yield step(restore(text));
  }

  // Save, build and look at the page. When the build fails, its real message is on the screen instead.
  async function* check({ run = [], show }, name) {
    yield step(save(), 1100);
    yield step(shell(prompt), 1300);
    const error = await problem(name);
    for (const line of run) yield* later(command(line), 500);
    if (error) {
      for (const line of error) yield step(print(line), 120);
      return yield step(shell(prompt), 4500);                             // read the message
    }
    const visit = await prepare(name, show);
    if (run.length) yield step(shell(prompt), 900);
    if (!visit) return;
    yield* later(command('web'), 400);
    yield step(browse(name), 400);
    yield step(shell(prompt), visit * speed);
  }

  // ---------- The PC starts ----------
  yield step(shell(''), 0);
  if (boot === 'dos') {
    yield step(print('Personal Computer BIOS v4.51', '', '640K RAM ............ OK'), 700);
    yield step(print('Floppy disk A: ...... OK', 'Hard disk C: ........ OK', ''), 900);
    yield step(print('Starting MS-DOS...', ''), 1000);
  }
  yield step(shell(prompt), 900);
  if (project.live) return yield* live(project, { typos, fresh, speed, editor, fire });
  yield* play(scenes.filter(scene => scene.after === 'start'));
  yield* command(editor);

  for (;; index = 0, from = 0) {
    for (; index < list.length; index++, from = 0) {
      const file = list[index];
      const before = list.slice(0, index).reduce((sum, f) => sum + f.chars, 0);
      const text = await read(file);
      if (from > text.length) from = 0;                                   // the file changed since last time

      yield step(progress(before + from, total));
      yield step(files(list.map((f, i) => ({ path: f.path, done: i < index })), index), 500);
      yield step(key('', 'Enter'), 2600);
      yield step(open(file.path), 250);
      if (from) yield step(restore(text.slice(0, from)));

      // Written in pieces: after each piece the developer looks at the result, then comes back to the same spot.
      for (const { end, piece, wrong, name, look } of pieces(file.path, text)) {
        if (from > end) continue;
        const same = wrong ? piece.split('').findIndex((c, i) => c !== wrong[i]) : -1;    // where the mistake begins
        yield* write(file, wrong ?? piece, from, before, wrong ? same : Infinity);
        from = end;
        if (!look) break;
        if (wrong) {
          yield* check(look, `${name}-wrong`);
          yield* back(file, wrong, 1200);
          yield step(key('', 'Backspace'), 2600);                         // found it
          for (let n = wrong.length - 1; n > same; n--) yield step(key('', 'Backspace'), 60 + Math.random() * 60);
          yield* write(file, piece, same, before, Infinity);
        }
        yield* check(look, name);
        yield* back(file, piece, 700);
      }
      yield step(save(), 900);
      remember(list[(index + 1) % list.length].path, 0);
      yield step(progress(before + file.chars, total), 1500);

      const runs = scenes.filter(scene => scene.after === file.path);
      if (!runs.length) continue;
      yield step(shell(prompt), 400);
      yield* play(runs);
      yield step(shell(prompt), 600);
      yield* later(command(editor), 2600);
    }
    yield step(shell(prompt), 500);
    yield step(print('', `${title}: 100%`, ''), 800);
    yield step(shell(prompt), 15000);                                     // admire the finished work, then begin again
    yield* command(editor);
  }
}
