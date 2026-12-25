// The line at the top of the picture that tells someone scrolling past what is going on, with a bar that fills up
// while the next program is typed. The bar is real: letters typed out of all letters before the next run.
const W = 1080, H = 92, LEFT = 150, RIGHT = 930, FONT = '"Geeza Pro", sans-serif';

export class Hook {
  constructor(canvas, words) { Object.assign(this, { words, ctx: canvas.getContext('2d'), goal: null, shown: '' }); }

  // goal: { before, total, ready }: letters typed in earlier files, letters in all of them, letters this file began with
  hear(event) { if (event.type === 'goal') { this.goal = event; this.news = ''; } else if (event.type === 'scene' && !event.over) this.news = event.say; }

  percent(pc) {
    if (!this.goal || pc.mode === 'film') return 100;
    const { before, total, ready, text } = this.goal;
    const here = pc.mode === 'editor' ? pc.lines.reduce((sum, line) => sum + line.length + 1, -1) - ready : 0;
    return Math.min(99, Math.floor(100 * (before + Math.max(0, Math.min(here, text))) / Math.max(1, total)));
  }

  draw(pc) {
    const { ctx } = this, percent = this.percent(pc), running = percent === 100 && !this.news;
    const say = this.news ? this.news : running ? 'يشتغل الحين' : `باقي ${100 - percent}% ونشغّله`;
    if (say === this.shown && ctx.textBaseline === 'middle') return;            // not 'middle': the browser reset the canvas, so draw it again
    this.shown = say;
    ctx.clearRect(0, 0, W, H); ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
    ctx.textAlign = 'center'; ctx.font = `bold 52px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(this.words, W / 2, 28, RIGHT - LEFT);
    ctx.textAlign = 'right'; ctx.font = `bold 28px ${FONT}`; ctx.fillStyle = running ? '#6dff8f' : '#ffd23c'; ctx.fillText(say, RIGHT, 74);
    ctx.shadowBlur = 0;
    const end = Math.min(RIGHT - 250, RIGHT - ctx.measureText(say).width - 28), wide = end - LEFT, bar = (w, ink) => { ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(end - w, 67, w, 14, 7); ctx.fill(); };
    bar(wide, 'rgba(255,255,255,.22)'); if (percent > 1) bar(wide * percent / 100, running ? '#6dff8f' : '#ffd23c');       // it fills from the right, as we read
  }
}
