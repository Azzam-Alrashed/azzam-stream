// Puts the parts together: one source types, everything else reacts to its events.
import { config } from './config.js';
import { PC } from './pc.js';
import { Screen } from './screen.js';
import { Keys } from './keys.js';
import { CRT } from './crt.js';
import { Room } from './room.js';
import { Sound } from './sound.js';
import { openPhoto, Camera, WINDOW, HOLE } from './webcam.js';
import { script } from './sources/script.js';
import { keyboard } from './sources/keyboard.js';

const SOURCES = { script, keyboard };        // to add a source, write a file in sources/ and name it here

const pc = new PC(), screen = new Screen();
const glass = document.getElementById('glass');
const camera = config.camera ? new Camera() : null;
if (camera) {
  camera.open(config.lens);
  openPhoto(document.getElementById('pc'));
  screen.keepClear(WINDOW.x, WINDOW.y + WINDOW.h);
}
screen.label = config.source === 'script' ? config.label : '';
const crt = new CRT(glass, screen.canvas, config.glitch, config.camera ? HOLE : null, camera);
const room = new Room(document.getElementById('waves'), document.getElementById('floppy'));

const photo = document.getElementById('pc');
await photo.decode();
const boxes = await (await fetch('assets/keys.json')).json();
const keys = new Keys(document.getElementById('keys'), photo, boxes);
const sound = new Sound(config.volume, boxes);

// ---------- Events in ----------
async function run() {
  let due = performance.now();
  for await (const { event, wait } of (SOURCES[config.source] ?? script)(config)) {
    due += wait / config.speed;
    const now = performance.now();
    if (now - due > 500) due = now;          // the computer was busy: carry on from here, do not race to catch up
    if (due > now) await new Promise(done => setTimeout(done, due - now));
    pc.apply(event);
    sound.play(event);
    if (event.type !== 'key') continue;
    screen.typedAt = performance.now();
    keys.press(event, screen.typedAt);
  }
}

// ---------- Picture out, 30 times a second ----------
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 32) return;
  last = now;
  screen.draw(pc, now);
  crt.draw(now);
  room.draw(now, now < pc.savedUntil);
  keys.draw(now);
}
requestAnimationFrame(frame);
run();
