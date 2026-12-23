// Presses the keys in the picture. Each key is cut out of the photo (assets/keys.json says where) and drawn again
// a little lower, squashed and darker, so it looks pushed in. No hands.
import { keyFor, shiftFor } from './layout.js';

const DOWN = 45, HOLD = 70, UP = 90;                        // milliseconds: going down, staying down, coming back
const TRAVEL = 7;                                          // pixels a key sinks

export class Keys {
  constructor(canvas, photo, boxes) {
    Object.assign(this, { canvas, photo, boxes, ctx: canvas.getContext('2d'), top: canvas.offsetTop, pressed: new Map() });
  }

  press(event, now) {
    const key = keyFor(event);
    if (!key || !this.boxes[key.code]) return;
    this.pressed.set(key.code, now);
    if (key.shift) this.pressed.set(shiftFor(key.code), now);
  }

  draw(now) {
    if (!this.pressed.size) return;
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const [code, since] of this.pressed) {
      const t = now - since;
      if (t > DOWN + HOLD + UP) { this.pressed.delete(code); continue; }
      const depth = t < DOWN ? Math.max(0.35, t / DOWN) : t < DOWN + HOLD ? 1 : 1 - (t - DOWN - HOLD) / UP;
      const [x, y, w, h] = this.boxes[code], sink = TRAVEL * depth, top = y - this.top;
      ctx.fillStyle = '#0d0a09';                            // the dark hole behind the key
      ctx.beginPath(); ctx.roundRect(x - 1, top - 1, w + 2, h + 1, 5); ctx.fill();
      ctx.filter = `brightness(${1 - 0.28 * depth})`;
      ctx.drawImage(this.photo, x, y, w, h, x + depth, top + sink, w - 2 * depth, h - sink);
      ctx.filter = 'none';
    }
  }
}
