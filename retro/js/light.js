// The light of the monitor in the room: what the screen shows shines on its own frame, the case, the keyboard and the
// desk. Strong right beside the glass and on the first rows of keys, then weaker with every step away from it.
// Drawn very small and stretched by the page, so it costs almost nothing.
const SMALL = 8;                                                          // one dot here is 8 on the page
const GLASS = [98, 305, 882, 756];

export class Light {
  constructor(canvas) {
    const { width: w, height: h } = canvas;
    this.ctx = canvas.getContext('2d'); this.last = 0;
    this.tiny = Object.assign(document.createElement('canvas'), { width: 14, height: 12 }); this.eye = this.tiny.getContext('2d');
    this.reach = Object.assign(document.createElement('canvas'), { width: w, height: h });
    this.near = this.reach.getContext('2d', { willReadFrequently: true });
    this.measure(w, h);
  }

  // How much light arrives at each place.
  measure(w, h) {
    const { near } = this, [x, y, wide, high] = GLASS.map(n => n / SMALL);
    for (const [blur, much] of [[2, 0.75], [6, 0.45]]) {                          // the frame: a bright lip, then a soft fall
      near.filter = `blur(${blur}px)`; near.fillStyle = `rgba(0,0,0,${much})`; near.fillRect(x - 1, y - 1, wide + 2, high + 2);
    }
    near.filter = 'none';
    // Below the frame. A surface that looks up (top of the case, keys, desk) catches more than one that looks at us.
    near.clearRect(0, 1136 / SMALL, w, h);
    const down = near.createLinearGradient(0, 1136 / SMALL, 0, h), place = at => (at - 1136) / (1920 - 1136);
    [[1136, 0.1], [1160, 0.5], [1200, 0.42], [1215, 0.2], [1335, 0.14], [1362, 0.52], [1450, 0.32], [1560, 0.15], [1690, 0.06], [1720, 0.12], [1920, 0]]
      .forEach(([at, much]) => down.addColorStop(place(at), `rgba(0,0,0,${much})`));
    near.fillStyle = down; near.fillRect(0, 1136 / SMALL, w, h);
  }

  // screen: the flat picture. power: 1, or less when the monitor is dark
  draw(screen, now, power = 1) {
    if (now - this.last < 90) return;
    this.last = now;
    const { ctx, eye, tiny } = this, { width: w, height: h } = ctx.canvas;
    eye.globalAlpha = 0.4; eye.drawImage(screen, 0, 0, 14, 12);                                 // light changes softly, not in jumps
    ctx.clearRect(0, 0, w, h); ctx.save(); ctx.scale(1 / SMALL, 1 / SMALL); ctx.globalAlpha = 0.72 * power;
    ctx.filter = 'blur(4px) saturate(.95)'; ctx.drawImage(tiny, 20, 235, 1040, 900);              // the frame, all round
    ctx.filter = 'blur(10px) saturate(.95)'; ctx.translate(0, 2272); ctx.scale(1, -1);            // and everything below, like in a dull mirror
    ctx.drawImage(tiny, 0, 5, 14, 7, 0, 330, 1080, 806); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(this.reach, 0, 0); ctx.restore();
  }
}
