// The same developer on a MacBook Pro. What is typed comes from ../js (sources, typist, events); this folder only
// decides how a Mac shows it. The 90s PC is stream.html and stays as it was.
import { config } from '../js/config.js';
import { PC } from '../js/pc.js';
import { Room } from '../js/room.js';
import { openPhoto, Camera } from '../js/webcam.js';
import { script } from '../js/sources/script.js';
import { Desktop, BOOT, CAM, PLACE } from './desktop.js';
import { MacKeys } from './keys.js';
import { MacSound } from './sound.js';

const get = id => document.getElementById(id);
const photo = get('mac'), mac = new PC(), camera = ['both', 'camera'].includes(config.corner) ? new Camera() : null;
if (camera) { camera.open(config.lens); openPhoto(photo, { ...CAM, x: CAM.x + PLACE.x, y: CAM.y + PLACE.y }); }
const desktop = new Desktop(get('display'), camera, config.label);
const room = new Room(get('waves'), document.createElement('i'));
await photo.decode();
const boxes = await (await fetch('assets/mac-keys.json')).json();
const keys = new MacKeys(get('keys'), photo, boxes), sound = new MacSound(config.volume, boxes);

async function run() {
  await new Promise(done => setTimeout(done, BOOT / config.speed));
  desktop.started = true;
  let due = performance.now();
  for await (const { event, wait } of script({ ...config, boot: '', editor: 'code' })) {
    due += wait / config.speed;
    const now = performance.now();
    if (now - due > 500) due = now;          // the computer was busy: carry on from here, do not race to catch up
    if (due > now) await new Promise(done => setTimeout(done, due - now));
    mac.apply(event);
    sound.play(event);
    if (event.type !== 'key') continue;
    desktop.typedAt = performance.now();
    keys.press(event, desktop.typedAt);
  }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 32) return;               // 30 times a second
  last = now;
  desktop.draw(mac, now);
  room.draw(now, false);
  keys.draw(now);
}
requestAnimationFrame(frame);
run();
