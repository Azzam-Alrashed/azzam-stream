// Two paper notes stuck on the glass, under the DOS prompt: what the chat can order (chat.js), and a password nobody
// should show on a live. The first is in English and Arabic by turns; main.js draws them again every 20 seconds and hides them while there is something else to read on the screen.
const HAND = '"Bradley Hand", "Noteworthy", "Marker Felt", "Farah", "Geeza Pro", cursive';
const RED = '#a51c26', BLUE = '#1d3596', BLACK = '#26221f';
const CHAT = [['CHAT, TRY THESE!', RED, 31], ['open · next · prev · close', BLUE, 30], ['page 40 · cv', BLUE, 30], ['jump · run · spin · dance', BLACK, 30], ['sit · sleep · yawn · wash', BLACK, 30], ['wave · hunt · stretch · up · down', BLACK, 30]];
const ARABIC = [['جرّبوا في الشات!', RED, 34], ['افتح · التالي · رجوع · اقفل', BLUE, 31], ['صفحة ٤٠ · سيرة', BLUE, 31], ['نط · اركض · دور · ارقص', BLACK, 31], ['اجلس · نام · تثاوب · اغسل', BLACK, 31], ['سلم · اصطد · تمدد · فوق · تحت', BLACK, 31]];
const SECRET = [['password:', BLACK, 28], ['meow1234', RED, 37], ["(don't show", BLACK, 25], ['on live!!)', BLACK, 25]];

// The same "random" numbers every time, so a note looks the same after a reload.
function dice(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

// Written by hand: every letter sits a little differently and the pen presses unevenly.
function write(ctx, text, size, ink, middle, y, room, roll) {
  ctx.font = `bold ${size}px ${HAND}`; ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const wide = ctx.measureText(text).width, tight = Math.min(1, room / wide), slope = (roll() - 0.5) * 0.02;
  ctx.save(); ctx.translate(middle, y); ctx.rotate(slope); ctx.scale(tight, 1);
  if (/[\u0600-\u06ff]/.test(text)) { ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.globalAlpha = 0.9; ctx.fillText(text, 0, 0); ctx.restore(); return; }      // its letters hold on to each other
  let x = -wide / 2;
  for (const letter of text) {
    ctx.save(); ctx.translate(x, (roll() - 0.5) * 2.6); ctx.rotate((roll() - 0.5) * 0.09); ctx.globalAlpha = 0.8 + 0.2 * roll();
    ctx.fillText(letter, 0, 0); ctx.restore();
    x += ctx.measureText(letter).width;
  }
  ctx.restore();
}

// curl: how far the lower right corner has come off the glass
function sticky(ctx, x, y, wide, tall, lean, curl, lines, seed) {
  const roll = dice(seed);
  ctx.save(); ctx.translate(x + wide / 2, y); ctx.rotate(lean); ctx.translate(-wide / 2, 0);
  const paper = () => {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wide, 0.8);
    ctx.quadraticCurveTo(wide + 1.5, tall * 0.55, wide - 3, tall - curl); ctx.quadraticCurveTo(wide - curl * 0.35, tall - curl * 0.25, wide - curl * 1.3, tall - 2);
    ctx.quadraticCurveTo(wide * 0.45, tall + 3, 2, tall - 4); ctx.quadraticCurveTo(-1.5, tall * 0.5, 0, 0); ctx.closePath();
  };
  // Shadows: thin where the glue holds it, wide and soft below, where the paper stands off the glass.
  ctx.save(); ctx.filter = 'blur(3px)'; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.translate(2, 3); paper(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.filter = 'blur(11px)'; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath();
  ctx.moveTo(14, tall * 0.4); ctx.lineTo(wide - 4, tall * 0.4); ctx.lineTo(wide + 12, tall + 6); ctx.quadraticCurveTo(wide * 0.5, tall + 6, 6, tall + 10); ctx.closePath(); ctx.fill(); ctx.restore();

  ctx.save(); paper(); ctx.clip();
  const shade = (gradient, ...stops) => { stops.forEach(([at, ink]) => gradient.addColorStop(at, ink)); ctx.fillStyle = gradient; ctx.fillRect(-4, -4, wide + 8, tall + 12); };
  shade(ctx.createLinearGradient(0, 0, 0, tall), [0, '#dcc257'], [0.15, '#e2ca60'], [0.2, '#efd975'], [0.45, '#ecd56d'], [0.82, '#e3c95d'], [0.94, '#eed878'], [1, '#c9ad45']);   // glue strip, bend, belly, rising edge
  shade(ctx.createLinearGradient(0, 0, wide, tall * 0.5), [0, 'rgba(255,250,215,.22)'], [0.5, 'rgba(255,250,215,0)'], [1, 'rgba(95,65,10,.2)']);     // the room's light comes from the left
  // Soft waves in the paper, then its fibres and grain.
  for (let i = 0; i < 7; i++) {
    const a = roll() * wide, b = tall * (0.25 + 0.7 * roll()), r = 40 + 70 * roll(), spot = ctx.createRadialGradient(a, b, 0, a, b, r), ink = i % 2 ? '255,248,205' : '125,90,15';
    spot.addColorStop(0, `rgba(${ink},.11)`); spot.addColorStop(1, `rgba(${ink},0)`); ctx.fillStyle = spot; ctx.fillRect(a - r, b - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < wide * tall / 9; i++) { ctx.fillStyle = roll() < 0.5 ? 'rgba(90,62,8,.10)' : 'rgba(255,252,225,.13)'; ctx.fillRect(roll() * wide, roll() * tall, 1 + roll(), 1 + roll()); }
  ctx.lineWidth = 0.7;
  for (let i = 0; i < wide * tall / 900; i++) {
    const a = roll() * wide, b = roll() * tall, turn = roll() * 6.3, long = 4 + 7 * roll();
    ctx.strokeStyle = roll() < 0.6 ? 'rgba(105,75,15,.15)' : 'rgba(255,252,225,.24)'; ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + long * Math.cos(turn), b + long * Math.sin(turn), a + long * Math.cos(turn + 0.7), b + long * Math.sin(turn + 0.7)); ctx.stroke();
  }
  // The ink soaks in: the paper stays visible through it.
  ctx.globalCompositeOperation = 'multiply'; const step = (tall - 36) / lines.length;
  lines.forEach(([text, ink, size], i) => write(ctx, text, size, ink, wide / 2 + (roll() - 0.5) * 8, 20 + step * (i + 0.5), wide - 58, roll));
  ctx.globalCompositeOperation = 'source-over';
  // The loose corner bends towards us: a dark fold, then light on the raised part.
  const fold = ctx.createLinearGradient(wide - curl * 1.9, tall - curl * 1.9, wide, tall);
  shade(fold, [0, 'rgba(90,60,5,0)'], [0.42, 'rgba(90,60,5,.24)'], [0.56, 'rgba(255,248,205,.5)'], [0.78, 'rgba(255,244,190,.12)'], [1, 'rgba(90,60,5,.25)']);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,250,215,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(1, 0.8); ctx.lineTo(wide - 1, 1.4); ctx.stroke();     // the cut edge catches light
  ctx.restore();
}

let turn = 0;                                                            // each time it is drawn, the other language
export function drawNotes(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
  sticky(ctx, 146, 16, 432, 262, -0.022, 34, turn++ % 2 ? ARABIC : CHAT, 4711); sticky(ctx, 668, 200, 206, 170, 0.045, 26, SECRET, 1995);
}
