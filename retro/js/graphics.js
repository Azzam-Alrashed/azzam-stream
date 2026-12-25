// The PC's graphics card: paints what a Yasin program orders. The program decides everything; each order is one line of words.
//   امسح لون · مربع س ص عرض طول لون · دائرة س ص نصف لون · خط س ص س ص سمك لون · شكل لون س ص س ص … (a filled shape with soft corners) · مضلع (the same with sharp corners) · the colour ذهب is polished gold
//   اطبع (like نص, but letter by letter)
//   تلاشي (this picture fades in over the last one) · لمعة (light passes over the bright parts)
//   نص س ص حجم لون كلمات (from the right edge س) · وسط س ص حجم لون كلمات (centred on س) · عنوان (the same in a formal hand) · يسار س ص حجم لون كلمات (from the left edge س)
//   مؤشر س ص (the mouse) · صوت اسم · مهلة ميلي (how long this picture stays) · « | » ends a picture. What was painted stays until painted over.
//   مجسم س ص عرض طول … (a 3D picture in a box: the numbers that js/doom.js reads)
import { drawDoom, doomEvent } from './doom.js';
const WIDTH = 882, HEIGHT = 756, PICTURE = 120, FINE = 1.5, FONT = '"Geeza Pro", Menlo, sans-serif';
const COLOURS = { أسود: '#000', أبيض: '#fff', رمادي: '#c3c3c3', داكن: '#7a7a7a', فحمي: '#2b2b33', أزرق: '#000082', سماوي: '#2f8fd8', فيروزي: '#008080', أخضر: '#0a9a3c', فاتح: '#7dff9a', أصفر: '#ffe600', ذهبي: '#d9a441', برتقالي: '#ff8a1e', أحمر: '#d01c2c', وردي: '#ff8fc0', بنفسجي: '#7a3fc4', بني: '#6b4423', رملي: '#ead9b0', ليلي: '#0c0f1c', عاجي: '#f3ead6', برونزي: '#7d5c26' };
const number = word => { const n = Number([...word].map(c => { const i = '٠١٢٣٤٥٦٧٨٩'.indexOf(c); return i < 0 ? c : i; }).join('')); return Number.isFinite(n) ? n : 0; };
const orders = picture => (picture ?? '').split('؛').map(line => line.trim()).filter(Boolean).map(line => line.split(' '));

export function pictureTime(picture) {
  const wait = orders(picture).findLast(([name]) => name === 'مهلة');
  return wait ? Math.min(20000, Math.max(30, number(wait[1]))) : PICTURE;
}
export const pictureFight = picture => { const order = orders(picture).find(([name]) => name === 'مجسم'); return order ? doomEvent(order.slice(5).join(' ')) : 0; };
export const pictureSounds = picture => orders(picture).filter(([name]) => name === 'صوت').map(([, name]) => name);

const canvas = document.createElement('canvas'); canvas.width = WIDTH * FINE; canvas.height = HEIGHT * FINE;
const card = canvas.getContext('2d', { willReadFrequently: true });       // kept in normal memory: a reset of the graphics chip would wipe the picture
const old = document.createElement('canvas'); old.width = canvas.width; old.height = canvas.height; old.getContext('2d', { willReadFrequently: true });
const gold = card.createLinearGradient(90, 20, 560, 700);
[[0, '#fff0b8'], [0.14, '#d9a441'], [0.3, '#8f6420'], [0.42, '#f3d27e'], [0.55, '#b98530'], [0.7, '#fbe6a6'], [0.85, '#c8953a'], [1, '#8f6420']].forEach(([at, ink]) => gold.addColorStop(at, ink));
let scene = null, sceneBefore = null;                                    // { box, lines }: a 3D picture that moves by itself
const stage = document.createElement('canvas'); stage.width = WIDTH; stage.height = HEIGHT;
let typing = null;                                                       // { place, text }: being typed in this picture
let fading = false, shining = false;
let shown = null, mouse = null, from = null;

// A black box right behind another box of about its size is that box's shadow: it is painted soft.
const boxOf = order => (order?.[0] === 'مربع' ? order.slice(1, 5).map(number) : null);
function isShadow(order, all, i) {
  if (order[0] !== 'مربع' || order[5] !== 'أسود') return false;
  const [x, y, w, h] = boxOf(order);
  return w > 60 && h > 40 && [all[i + 1], all[i + 2]].map(boxOf).some(b => b && x - b[0] > 0 && x - b[0] < 20 && y - b[1] > 0 && y - b[1] < 20 && Math.abs(w - b[2]) < 14 && Math.abs(h - b[3]) < 14);
}
function shadow(order) {
  const [x, y, w, h] = boxOf(order);
  card.save(); card.filter = 'blur(12px)'; card.fillStyle = 'rgba(0,0,0,.6)'; card.fillRect(x - 6, y, w + 4, h + 4); card.restore();
}
// Boxes in gold, ivory and bronze catch some light at the top; golden ones have round corners, like real buttons.
function plate([x, y, w, h], name) {
  const metal = name === 'ذهبي', deep = h >= 26 && h < 500 && w < 700 && (metal || name === 'عاجي' || name === 'برونزي'), round = metal && Math.min(w, h) >= 26 ? 8 : 0;
  card.beginPath(); card.roundRect(x, y, w, h, round); card.fill();
  if (!deep) return;
  const light = card.createLinearGradient(0, y, 0, y + h), much = name === 'عاجي' ? 0.35 : 1;
  light.addColorStop(0, `rgba(255,255,255,${0.3 * much})`); light.addColorStop(0.45, 'rgba(255,255,255,0)'); light.addColorStop(0.55, 'rgba(60,30,0,0)'); light.addColorStop(1, `rgba(60,30,0,${0.28 * much})`);
  card.fillStyle = light; card.fill();
  if (metal && h < 90) { card.fillStyle = 'rgba(255,246,214,.55)'; card.fillRect(x + round, y + 1, w - 2 * round, 1.5); }
}

function paint([name, ...words]) {
  if (name === 'مجسم') { scene = { box: words.slice(0, 4).map(number), lines: [words.slice(4).join(' ')] }; return; }
  if (name === 'اطبع') { typing = { place: words.slice(0, 4), text: words.slice(4).join(' ') }; return; }
  const n = words.map(number), ink = i => { card.fillStyle = card.strokeStyle = words[i] === 'ذهب' ? gold : COLOURS[words[i]] ?? '#f0f'; };
  if (name === 'امسح') { ink(0); card.fillRect(0, 0, WIDTH, HEIGHT); mouse = from = null; }
  else if (name === 'مربع') { ink(4); plate(n, words[4]); }
  else if (name === 'دائرة') { ink(3); card.beginPath(); card.arc(n[0], n[1], n[2], 0, 7); card.fill(); }
  else if (name === 'خط') { ink(5); card.lineWidth = n[4]; card.beginPath(); card.moveTo(n[0], n[1]); card.lineTo(n[2], n[3]); card.stroke(); }
  else if (name === 'شكل') {
    ink(0); const p = []; for (let i = 1; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    card.beginPath(); card.moveTo(...half(p.at(-1), p[0])); p.forEach((at, i) => card.quadraticCurveTo(...at, ...half(at, p[(i + 1) % p.length]))); card.fill();
  }
  else if (name === 'مضلع') { ink(0); card.beginPath(); for (let i = 1; i + 1 < n.length; i += 2) card.lineTo(n[i], n[i + 1]); card.fill(); }
  else if (name === 'تلاشي') fading = true;
  else if (name === 'لمعة') shining = true;
  else if (name === 'مؤشر') { from = mouse; mouse = { x: n[0], y: n[1] }; }
  else if (['نص', 'وسط', 'يسار', 'عنوان'].includes(name)) {
    ink(3); card.font = name === 'عنوان' ? `${n[2]}px "DecoType Naskh", ${FONT}` : `bold ${n[2]}px ${FONT}`; card.textBaseline = 'middle'; card.direction = name === 'يسار' ? 'ltr' : 'rtl';
    card.textAlign = { نص: 'right', وسط: 'center', عنوان: 'center', يسار: 'left' }[name]; card.fillText(words.slice(4).join(' '), n[0], n[1]);
  }
}

export function drawGraphics(ctx, { lines, before, since }, now) {
  if (shown !== lines) {
    card.setTransform(FINE, 0, 0, FINE, 0, 0); card.lineCap = 'round';      // every time: the browser may reset the canvas during a long stream
    if (!before[0]) { card.fillStyle = '#000'; card.fillRect(0, 0, WIDTH, HEIGHT); mouse = null; }
    if (typing) paint(['نص', ...typing.place, ...typing.text.split(' ')]);
    if (scene) { const [x, y, w, h] = scene.box; card.drawImage(stage, 0, 78, WIDTH, HEIGHT - 78, x, y, w, h); }
    sceneBefore = scene; scene = null;
    typing = null; old.getContext('2d').drawImage(canvas, 0, 0); fading = shining = false;
    from = mouse; orders(lines[0]).forEach((order, i, all) => (isShadow(order, all, i) ? shadow(order) : paint(order)));
    shown = lines;
  }
  ctx.drawImage(canvas, 0, 0, WIDTH, HEIGHT);
  if (scene) {
    const [x, y, w, h] = scene.box; drawDoom(stage.getContext('2d'), { lines: scene.lines, before: sceneBefore?.lines ?? [], since }, now);
    ctx.drawImage(stage, 0, 78, WIDTH, HEIGHT - 78, x, y, w, h);
  }
  if (typing) {
    const letters = [...typing.text], n = Math.min(letters.length, Math.ceil((now - since) / 1000 * letters.length)), [x, y, size, ink] = typing.place;
    ctx.save(); ctx.font = `bold ${number(size)}px ${FONT}`; ctx.fillStyle = COLOURS[ink]; ctx.textAlign = 'right'; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
    const words = letters.slice(0, n).join(''); ctx.fillText(words, number(x), number(y)); ctx.fillRect(number(x) - ctx.measureText(words).width - 18, number(y) - number(size) / 2, 12, number(size)); ctx.restore();
  }
  if (fading && now - since < 900) { ctx.save(); ctx.globalAlpha = 1 - (now - since) / 900; ctx.drawImage(old, 0, 0, WIDTH, HEIGHT); ctx.restore(); }
  if (shining && now - since < 1400) {
    const x = -300 + (now - since) / 1400 * 1300, light = ctx.createLinearGradient(x, 0, x + 170, 70);
    light.addColorStop(0, '#000'); light.addColorStop(0.5, '#999'); light.addColorStop(1, '#000');
    ctx.save(); ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = light; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.restore();
  }
  if (!mouse) return;
  const time = Math.max(PICTURE, Math.min(600, pictureTime(lines[0]) * 0.8)), k = Math.min(1, (now - since) / time), t = k * k * (3 - 2 * k), a = from ?? mouse;
  ctx.save(); ctx.translate(a.x + (mouse.x - a.x) * t, a.y + (mouse.y - a.y) * t); ctx.scale(1.5, 1.5);
  ctx.beginPath(); for (const [x, y] of [[0, 0], [0, 22], [5, 17], [9, 26], [13, 24], [9, 16], [16, 16]]) ctx.lineTo(x, y); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
}
