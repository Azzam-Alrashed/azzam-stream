// Source "script": types out the project that pc.py was pointed at, file after file, then starts again.
// It remembers its place, so a page reload carries on in the middle of the same line.
import { key, open, restore, save, shell, print, browse, files, progress } from '../events.js';
import { type } from '../typist.js';
import { prepare } from '../browser.js';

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

export async function* script({ typos, start, fresh, speed, programs: minutes }) {
  const { id, title, prompt, scenes = [], programs, files: list } = await (await load('project')).json();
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
    yield* later(command(`edit ${name}`), 900);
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

  // ---------- The PC starts ----------
  yield step(shell(''), 0);
  yield step(print('Personal Computer BIOS v4.51', '', '640K RAM ............ OK'), 700);
  yield step(print('Floppy disk A: ...... OK', 'Hard disk C: ........ OK', ''), 900);
  yield step(print('Starting MS-DOS...', ''), 1000);
  yield step(shell(prompt), 900);
  yield* command('edit');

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

      let savedAt = 0;
      for (const { event, wait, at } of type(text, { from, typos })) {
        yield step(event, wait);
        if (at === null) continue;                                        // after the yield: the key has really been pressed
        const pause = breaks && Date.now() >= nextBreak && text[at - 1] === '\n' && at < text.length;
        if (!pause && Date.now() - savedAt < 2000) continue;
        savedAt = Date.now();
        remember(file.path, at);
        yield step(progress(before + at, total));
        if (!pause) continue;
        yield step(save(), 700);
        yield* smallProgram();
        yield* later(command('edit'), 7000);                               // time to read the result
        yield step(open(file.path), 250);
        yield step(restore(text.slice(0, at)));                           // back to the same line
      }
      yield step(save(), 900);
      remember(list[(index + 1) % list.length].path, 0);
      yield step(progress(before + file.chars, total), 1500);

      const runs = scenes.filter(scene => scene.after === file.path);
      if (!runs.length) continue;
      yield step(shell(prompt), 400);
      for (const { run, output = [], browse: look } of runs) {
        yield step(shell(prompt), 700);
        yield* command(run);
        for (const line of output) yield step(print(line), 220);
        const visit = look ? await prepare(look) : 0;
        if (!visit) continue;
        yield step(browse(look), 700);
        yield step(shell(prompt), visit * speed);                         // a page is read at the same pace at any speed
      }
      yield step(shell(prompt), 600);
      yield* later(command('edit'), 2600);
    }
    yield step(shell(prompt), 500);
    yield step(print('', `${title}: 100%`, ''), 800);
    yield step(shell(prompt), 15000);                                     // admire the finished work, then begin again
    yield* command('edit');
  }
}
