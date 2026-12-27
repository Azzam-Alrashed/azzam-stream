// Source "live": types what someone is really writing now. live.py sends the steps, one after another; when there are
// none left the PC waits at its cursor for the next, or plays the last film again. After a page reload the finished steps are put back at once.
import { key, open, restore, save, shell, print, film, note, terminal, scene, restart } from '../events.js';
import { pressesOf } from '../terminal.js';
import { pictureTime } from '../graphics.js';
import { zombieStep } from '../zombies.js';
import { STEP } from '../doom.js';
import { paceOf } from '../cards.js';
import { lengthOf, DARK } from '../stage.js';
import { TICK } from '../match.js';
import { type } from '../typist.js';

const step = (event, wait = 0) => ({ event, wait });
const FRAME = 220;                                                        // ms for each picture of a film

// How far step n is on the way to the next run: letters typed before it, in it, and in all files up to that run.
function goal(steps, n) {
  const own = ({ text = '', ready = '' }) => Math.max(0, text.length - ready.length);
  let from = n, to = n;
  while (from > 0 && !steps[from - 1].run) from--;
  while (to < steps.length && !steps[to].run) to++;
  const sum = part => part.reduce((all, one) => all + own(one), 0);
  return { before: sum(steps.slice(from, n)), text: own(steps[n]), total: sum(steps.slice(from, to)), ready: (steps[n].ready ?? '').length };
}

const PANIC = ['الجهاز بيحترق!', 'لا لا لا لا!', 'أحد يجيب موية!', 'مين قال المبرمجين مرتاحين؟'];

export async function* live({ id, prompt: first }, { typos, fresh, speed, editor, fire }) {
  let burnAt = performance.now() + 10000, burns = 0, aim = null;                    // the PC breaks down by itself now and then; aim: the last goal event
  const memory = `retro-pc:${id}`, files = new Map();                     // name -> its text now
  let prompt = first;                                                     // "cd" changes it
  let done = 0, editing = null, talking = 0;                               // talking: when the voice will be finished
  try { done = fresh ? 0 : Number(localStorage.getItem(memory)) || 0; } catch {}

  function* command(text) { yield* type(text); yield step(key('', 'Enter'), 350); }

  // Shows a note and has it read, after the one before it is finished.
  function* tell(text, voice, ms) {
    const left = Math.max(ms, (talking - performance.now()) * speed);
    yield step(note(text, voice?.id), left);
    talking = performance.now() + (voice ? voice.seconds * 1000 + 500 : 0);
  }

  // If it is time, the PC burns and starts again. True when it did: then what was on the screen has to be put back.
  async function* breakdown() {
    if (!fire || performance.now() < burnAt) return false;
    yield* happen({ scene: 'fire', say: PANIC[burns++ % PANIC.length] });
    burnAt = performance.now() + fire * 60000 * (0.8 + 0.5 * Math.random());
    if (aim) yield step(aim);
    return true;
  }

  async function* write({ file, text, notes = [], voices = [], ready }) {          // ready: the part that is not typed but already there
    const old = ready ?? files.get(file) ?? '';
    if (editing !== file) {
      if (editing) yield step(save(), 700);
      yield step(shell(prompt), 900);
      yield* command(`${editor} ${file}`);
      yield step(open(file), 250);
      if (old) yield step(restore(old), 0);
      editing = file;
    }
    let same = 0;
    while (same < old.length && old[same] === text[same]) same++;
    for (let n = old.length, first = true; n > same; n--, first = false) yield step(key('', 'Backspace'), first ? 1800 : 45);
    // Notepad says what each line does when the line begins.
    let line = text.slice(0, same).split('\n').length - 1;
    if (notes[line]) yield* tell(notes[line], voices[line], 300);
    for (const { event, wait, at } of type(text, { from: same, typos })) {
      yield step(event, wait);
      if (at === null || text[at - 1] !== '\n') continue;
      if (yield* breakdown()) {                                           // he opens the file again: it is as he left it
        yield* command(`${editor} ${file}`);
        yield step(open(file), 250); yield step(restore(text.slice(0, at)), 0);
        editing = file;
      }
      if (notes[++line]) yield* tell(notes[line], voices[line], 900);
    }
    files.set(file, text);
  }

  // Something happens on the desk. After the fire the PC starts again.
  async function* happen({ scene: name, say = '', label = '' }) {
    yield step(scene(name, say, false, label), 600);
    if (name === 'fire') { editing = null; yield step(restart(prompt, 'YASIN BIOS 1.0', 'Memory test ... OK', 'Coffee detected ... OK', ''), DARK * speed); }
    yield step({ type: 'goal', before: 0, text: 0, total: 0, ready: 0 }, (lengthOf(name, label) - (name === 'fire' ? DARK : 0)) * speed);
  }

  // cut: the program is not finished, something is about to happen to it
  async function* run({ run: line, output, frame, look, note: words = '', voice, prompt: next, cut }) {
    if (editing) yield step(save(), 900);
    editing = null;
    yield step(shell(prompt), 1300);
    yield* tell(words, voice, 0);
    yield* command(line);
    if (next) prompt = next;
    if (frame) {
      for (let i = 0; i < output.length; i += frame) {
        const pace = look === 'graphics' ? pictureTime(output[i - 1]) : look === 'zombies' ? zombieStep(output[i - 1]) : look === 'doom' ? STEP : look === 'cards' ? paceOf(output[i - 1]) : look !== 'match' ? FRAME : /هدف/.test(output[i - 1]) ? 2600 : TICK;       // time to enjoy a goal
        yield step(film(output.slice(i, i + frame), look), (i ? pace : 600) * speed);
        if (i + frame < output.length) yield* breakdown();                // afterwards the film goes on from here
      }
      if (cut) yield step({ type: 'wait' }, pictureTime(output.at(-1)) * speed); else yield step(shell(prompt), 5000);
    } else {
      for (const text of output) yield step(print(text), 180);
      yield step(shell(prompt), 500);
      yield step(shell(prompt), Math.min(6000, 1500 + output.length * 350));           // look at the result
    }
  }

  // The real terminal: shows it until it is closed. Keys are pressed as they were typed.
  async function* real({ terminal: name }) {
    let pressed = null, look = performance.now() + 3000;
    for (let n = 0; ;) {
      let now;
      if (performance.now() > look) {                                     // a new session may begin while the terminal is still open
        look = performance.now() + 3000;
        try { if ((await (await fetch('project', { cache: 'no-cache' })).json()).id !== id) return; } catch {}
      }
      try { now = await (await fetch(`terminal/${n}`, { cache: 'no-cache' })).json(); } catch { await new Promise(next => setTimeout(next, 1000)); continue; }
      if (now.name !== name || !now.open) break;
      if (now.n === n) continue;                                          // nothing new for a while
      n = now.n;
      for (const [number, typed] of now.keys) {
        if (pressed !== null && number > pressed) for (const { text, key: code } of pressesOf(typed)) yield step(key(text, code));
      }
      pressed = now.keys.at(-1)?.[0] ?? 0;
      yield step(terminal(now));
    }
    editing = null;
    yield step(shell(prompt), 300);
  }

  for (let number = 0; ;) {
    let steps = [];
    try {
      const show = await (await fetch('project', { cache: 'no-cache' })).json();
      if (show.id !== id) { location.reload(); await new Promise(() => {}); }          // a new session: start the computer again
      steps = show.steps;
    } catch (error) { console.error('live', error.message); }
    if (number >= steps.length && steps.at(-1)?.frame) {                         // nothing new: the last film again, and really run again if it can be
      const last = steps.at(-1);
      let output = last.output;
      try { if (last.again) ({ output } = await (await fetch('again', { method: 'POST' })).json()); } catch (error) { console.error('again', error.message); }
      yield* run({ ...last, output });
      continue;
    }
    if (number >= steps.length) { await new Promise(next => setTimeout(next, 1000)); continue; }
    for (; number < steps.length; number++) {
      const now = steps[number];
      if (number < done) {                                                // finished before the reload
        if (now.scene) yield step(scene(now.scene, '', true, now.label));
        if (now.file) files.set(now.file, now.text);
        if (now.prompt) prompt = now.prompt;
        if (now.file && number === done - 1) { yield step(open(now.file)); yield step(restore(now.text)); editing = now.file; }
        else if (number === done - 1) yield step(shell(prompt));
        continue;
      }
      aim = { type: 'goal', ...goal(steps, number) };
      yield step(aim);
      yield* now.scene ? happen(now) : now.terminal ? real(now) : now.file ? write(now) : run(now);
      try { localStorage.setItem(memory, number + 1); } catch {}
    }
  }
}
