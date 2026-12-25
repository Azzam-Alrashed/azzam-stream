// The Mac's flat keys: they sink very little, and the light under them comes through at the edges.
import { Keys } from '../js/keys.js';

const DOWN = 35, HOLD = 60, UP = 110, TRAVEL = 3;

export class MacKeys extends Keys {
  draw(now) {
    if (!this.pressed.size) return;
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const [code, since] of this.pressed) {
      const t = now - since;
      if (t > DOWN + HOLD + UP) { this.pressed.delete(code); continue; }
      const depth = t < DOWN ? Math.max(0.4, t / DOWN) : t < DOWN + HOLD ? 1 : 1 - (t - DOWN - HOLD) / UP;
      const [x, y, w, h] = this.boxes[code], top = y - this.top;
      ctx.save();
      ctx.shadowColor = `rgba(190,215,255,${0.9 * depth})`; ctx.shadowBlur = 11;
      ctx.fillStyle = '#050506'; ctx.beginPath(); ctx.roundRect(x, top, w, h, 6); ctx.fill();
      ctx.shadowBlur = 0; ctx.clip();
      ctx.filter = `brightness(${1 + 0.45 * depth})`;
      ctx.drawImage(this.photo, x, y, w, h, x + depth, top + TRAVEL * depth, w - 2 * depth, h - TRAVEL * depth);
      ctx.restore();
    }
  }
}
