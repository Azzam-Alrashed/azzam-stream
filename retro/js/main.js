// Puts the parts together: one source types, everything else reacts to its events.
import { config, asked } from './config.js';
import { PC } from './pc.js';
import { Screen } from './screen.js';
import { Keys } from './keys.js';
import { CRT } from './crt.js';
import { Room } from './room.js';
import { Sound } from './sound.js';
import { openPhoto, Camera, WINDOW, HOLE, CAMERA, UNDER, UNDER_HOLE, UNDER_CAMERA } from './webcam.js';
import { Light } from './light.js';
import { Stage } from './stage.js';
import { Pet } from './pet.js';
import { Hook } from './hook.js';
import { loadPhone } from './ad.js';
import { script } from './sources/script.js';
import { keyboard } from './sources/keyboard.js';

const SOURCES = { script, keyboard };        // to add a source, write a file in sources/ and name it here

// The advert and the headline belong to one streamer: they show when there is a phone.txt, or when the link asks for them.
const owner = await loadPhone();
if (!owner && !asked('corner')) config.corner = 'camera';
if (!owner && !asked('hook')) config.hook = '';

const pc = new PC(), screen = new Screen();
const glass = document.getElementById('glass');
const both = config.corner === 'both', hole = both ? UNDER_HOLE : HOLE, lowest = both ? UNDER : WINDOW;
const camera = both || config.corner === 'camera' ? new Camera(hole) : null;
if (camera) {
  camera.open(config.lens);
  openPhoto(document.getElementById('pc'), both ? UNDER_CAMERA : CAMERA);
}
screen.ad = both || config.corner === 'ad'; screen.small = both;
if (config.corner !== 'none') screen.keepClear(WINDOW.x, lowest.y + lowest.h);
screen.label = config.source === 'script' ? config.label : '';
const crt = new CRT(glass, screen.canvas, config.glitch, camera ? hole : null, camera);
const room = new Room(document.getElementById('waves'), document.getElementById('floppy'));

const lamp = document.getElementById('light'), light = lamp && new Light(lamp);
const front = document.getElementById('stage');            // only the PC's page has a desk where things happen
const stage = front && new Stage(front, document.getElementById('desk'), on => document.querySelectorAll('.steam').forEach(puff => { puff.hidden = !on; }));

const hook = config.hook && config.source === 'script' ? new Hook(document.getElementById('hook'), config.hook) : null;

const photo = document.getElementById('pc');
await photo.decode();
const boxes = await (await fetch('assets/keys.json')).json();
const keys = new Keys(document.getElementById('keys'), photo, boxes);
const sound = new Sound(config.volume, boxes);
const pet = stage && config.cat && config.corner !== 'none' ? new Pet(name => sound.cat(name)) : null;

// ---------- Events in ----------
async function run() {
  let due = performance.now();
  for await (const { event, wait } of (SOURCES[config.source] ?? script)(config)) {
    due += wait / config.speed;
    const now = performance.now();
    if (now - due > 500) due = now;          // the computer was busy: carry on from here, do not race to catch up
    if (due > now) await new Promise(done => setTimeout(done, due - now));
    hook?.hear(event);
    stage?.hear(event, performance.now());
    pc.apply(event);
    sound.play(event);
    pet?.hears(event);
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
  pet?.draw(screen.canvas.getContext('2d'), pc, now, screen.at, stage.scene === 'fire');
  stage?.glass(screen.canvas.getContext('2d'), now);
  crt.draw(now, stage?.trouble(now));
  light?.draw(screen.canvas, now, stage?.dark ? 1 - stage.dark : 1);
  room.draw(now, now < pc.savedUntil || stage?.busy(now));
  keys.draw(now);
  hook?.draw(pc);
  stage?.draw(now);
}
requestAnimationFrame(frame);
run();
