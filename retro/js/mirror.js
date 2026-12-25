// The computer's own screen in the webcam's window. pc.py takes a small picture of it (/screen), too small to read any
// text in. It stands in for class Camera (webcam.js), so crt.js needs no change. No picture for a while: the window is black.
import { HOLE } from './webcam.js';

export class Mirror {
  canvas = Object.assign(document.createElement('canvas'), { width: 248 });
  ctx = this.canvas.getContext('2d', { alpha: false });
  next = 0; on = true;

  constructor(hole = HOLE) { this.canvas.height = Math.round(248 * hole.h / hole.w); }

  // Asks for a new picture every two seconds. Returns true if one came since the last time.
  shoot(now) {
    if (now >= this.next) { this.next = now + 2000; this.load(); }
    const fresh = this.fresh; this.fresh = false; return fresh;
  }

  async load() {
    const { ctx, canvas: { width: W, height: H } } = this;
    try {
      const answer = await fetch('screen', { cache: 'no-store' }); if (!answer.ok) throw 0;
      const picture = await createImageBitmap(await answer.blob()), scale = Math.max(W / picture.width, H / picture.height), w = picture.width * scale, h = picture.height * scale;
      ctx.drawImage(picture, (W - w) / 2, 0, w, h); picture.close(); this.missed = 0;
    } catch { this.missed = (this.missed ?? 2) + 1; if (this.missed > 2) ctx.fillRect(0, 0, W, H); }
    this.fresh = true;
  }
}
