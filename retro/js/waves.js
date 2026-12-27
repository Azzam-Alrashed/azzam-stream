// The stream's white waves on the dark wall. Only the Mac has them; the PC has a real wall, see room.js.
export class Waves {
  constructor(waves, floppy) {
    Object.assign(this, { waves, floppy, ctx: waves.getContext('2d') });
  }

  // busy: the floppy drive is working
  draw(now, busy) {
    const { ctx, waves } = this, t = now / 1000;
    ctx.clearRect(0, 0, waves.width, waves.height);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const y = 26 + i * 25;
      ctx.strokeStyle = `rgba(255,255,255,${(0.14 + 0.16 * Math.sin(i * 1.7 + t * 0.35) ** 2).toFixed(3)})`;
      ctx.beginPath();
      for (let x = -10; x <= waves.width + 10; x += 18)
        ctx.lineTo(x, y + 11 * Math.sin(x * 0.0055 + t * 0.42 + i * 0.55) + 6 * Math.sin(x * 0.012 - t * 0.3 + i * 0.9));
      ctx.stroke();
    }
    this.floppy.style.opacity = busy && Math.sin(now / 38) + Math.sin(now / 61) > -0.5 ? 1 : 0;
  }
}
