// Source "script": types out the project that pc.py was pointed at, file after file, then starts again.
// It remembers its place, so a page reload carries on in the middle of the same line.
import { key, open, restore, save, shell, print, files, progress } from '../events.js';
import { type } from '../typist.js';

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

export async function* script({ typos, start, fresh }) {
  const { id, title, prompt, scenes = [], files: list } = await (await load('project')).json();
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
        if (at === null || Date.now() - savedAt < 2000) continue;         // after the yield: the key has really been pressed
        savedAt = Date.now();
        remember(file.path, at);
        yield step(progress(before + at, total));
      }
      yield step(save(), 900);
      remember(list[(index + 1) % list.length].path, 0);
      yield step(progress(before + file.chars, total), 1500);

      const runs = scenes.filter(scene => scene.after === file.path);
      if (!runs.length) continue;
      yield step(shell(prompt), 400);
      for (const { run, output = [] } of runs) {
        yield step(shell(prompt), 700);
        yield* command(run);
        for (const line of output) yield step(print(line), 220);
      }
      yield step(shell(prompt), 600);
      yield* pauseThenEdit(command);
    }
    yield step(shell(prompt), 500);
    yield step(print('', `${title}: 100%`, ''), 800);
    yield step(shell(prompt), 15000);                                     // admire the finished work, then begin again
    yield* command('edit');
  }
}

function* pauseThenEdit(command) {
  let first = true;
  for (const item of command('edit')) { yield first ? { ...item, wait: 2600 } : item; first = false; }
}
