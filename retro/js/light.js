// The light of the monitor in the room: what the screen shows shines, soft and faint, on its own frame, the case, the
// keyboard and the desk. Drawn very small and stretched by the page, so it costs almost nothing.
const SMALL = 8;                                                          // one dot here is 8 on the page

export class Light {
  constructor(canvas) { this.ctx = canvas.getContext('2d'); this.last = 0; this.tiny = Object.assign(document.createElement('canvas'), { width: 14, height: 12 }); this.eye = this.tiny.getContext('2d'); }

  // screen: the flat picture. power: 1, or less when the monitor is dark
  draw(screen, now, power = 1) {
    if (now - this.last < 90) return;
    this.last = now;
    const { ctx, eye, tiny } = this, { width: w, height: h } = ctx.canvas;
    eye.globalAlpha = 0.4; eye.drawImage(screen, 0, 0, 14, 12);                                 // light changes softly, not in jumps
    ctx.clearRect(0, 0, w, h); ctx.save(); ctx.scale(1 / SMALL, 1 / SMALL);
    ctx.filter = 'blur(3px) saturate(1.8)'; ctx.globalAlpha = 0.36 * power; ctx.drawImage(tiny, 78, 285, 922, 796);        // the frame, all round
    ctx.filter = 'blur(9px) saturate(1.8)'; ctx.globalAlpha = 0.27 * power; ctx.translate(0, 2260); ctx.scale(1, -1);   // and everything below, like in a dull mirror
    ctx.drawImage(tiny, 0, 5, 14, 7, 60, 330, 960, 800); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    [[0, 0], [0.12, 0], [0.15, 1], [0.6, 1], [0.7, 0.75], [0.88, 0.3], [1, 0.05]].forEach(([at, much]) => fade.addColorStop(at, `rgba(0,0,0,${much})`));
    ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
}
