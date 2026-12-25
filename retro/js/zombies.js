// Draws a zombie night that a program has played (rounds, points, the mystery box). A line of numbers for each picture: place,
// angle, health, points, round, gun, what happened, five zombies (angle, distance and life in one number), and 64 distances.
import { walls, picture, sky } from './doom.js';
const STEP = 120, TOP = 78, FLOOR = 756, WIDTH = 882, EYE = 355, FONT = '"Geeza Pro", Menlo, sans-serif';
const arabic = n => n.toLocaleString('ar-EG', { useGrouping: false });
const GUNS = ['', 'مسدس', 'رشاش', 'مسدس الليزر'];
const digits = line => line.trim().split(' ').map(word => Number([...word].map(c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).join('')));
function read(line) {
  const n = digits(line);
  return { x: n[0] / 1e5, y: n[1] / 1e5, angle: n[2], health: n[3], points: n[4], round: n[5], gun: n[6], event: n[7], walls: n.slice(13, 77),
    zombies: n.slice(8, 13).map(z => z && { angle: Math.floor(z / 10000), far: Math.floor(z % 10000 / 10), life: z % 10 }) };
}
export const zombieStep = line => { if (!line) return STEP; const e = digits(line)[7]; return e === 6 ? 1500 : e === 7 ? 1900 : STEP; };
export const zombieEvent = line => ({ event: digits(line)[7], gun: digits(line)[6] });

const ZOMBIES = [
  ['....kkkkk.....', '...kzzzzzk....', '...zyzzyzzz...', '...zyzzyzz....', '...zzzzzz.....', '....zrwrz.....', '.....zzz......', '..uuuuuuuuu...', '.zuuuuruuuuz..', '.zzuuuruuuuzz.', '.zz.uuuuuu.zz.', '.zz.uurruu.zz.', '..z.uuuuuu.z..', '..z.ddddd.....', '....dddddd....', '....dd..dd....', '....dd..dd....', '....zd..dd....', '...kkk..kkk...'],
  ['...kkkkkk.....', '..kzzzzzzk....', '..zzyzzyz.....', '..zzyzzyz.....', '...zzzzzz.....', '...zrrrwz.....', '....zzz.......', '.zwwwwwwwwz...', 'zzwwwrwwwwzz..', 'zz.wwrrwww.zz.', 'z..wwwwrww..z.', '...wwwwwww..z.', '...wrwwwww....', '...nnnnnnn....', '...nnn.nnn....', '...nn...nn....', '...nn...zz....', '...nn...zz....', '..kkk...kkk...']];
const HANDS = ['.......mm.......', '......mllm......', '......mllm......', '......mggm......', '.....mmllmm.....', '.....mgllgm.....', '....mmgllgmm....', '...ssmggggmss...', '..sssmooooSsss..', '..ssssooooosss..', '.nnsssooooosssn.', 'nnnnsssooossnnnn'];
const RAY = HANDS.map(row => row.replace(/l/g, 'v').replace(/g/g, 'r'));
let bodies, guns, shot = -1e9, bite = -1e9, gain = null, falls = [], heard = null;

function body(ctx, kind, column, far, flat, white, lean) {
  const high = 52000 / far * 0.82, foot = EYE + 25000 / far, wide = high * 0.74, tall = high * (1 - flat * 0.82);
  ctx.save(); ctx.translate(column, foot); ctx.rotate(lean);
  ctx.filter = white ? 'brightness(2.4)' : `brightness(${Math.max(0.35, Math.min(1.1, 300 / (far + 90)))})`;
  ctx.drawImage(bodies[kind % 2], -wide / 2, -tall, wide, tall); ctx.restore();
}

export function drawZombies(ctx, { lines, before, since }, clock) {
  bodies ??= ZOMBIES.map(picture); guns ??= [null, picture(HANDS), picture(HANDS), picture(RAY)];
  const now = read(lines[0]), last = before[0] ? read(before[0]) : now, t = Math.min(1, (clock - since) / STEP);
  if (heard !== lines) {
    heard = lines;
    if (now.points < 501 && now.round === 1) falls = [];
    if ([1, 2, 4].includes(now.event)) shot = clock;
    if (now.event === 3) bite = clock;
    if (now.points > last.points) gain = { text: '+' + arabic(now.points - last.points), at: clock };
    if (now.event === 4) now.zombies.forEach((z, i) => { if (!z && last.zombies[i]) falls.push({ ...last.zombies[i], kind: i, at: clock, x: now.x, y: now.y }); });
  }
  falls = falls.filter(f => clock - f.at < 1300 && f.x === now.x && f.y === now.y);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, WIDTH, 756);
  ctx.beginPath(); ctx.rect(0, TOP, WIDTH, FLOOR - TOP); ctx.clip();
  sky(ctx, ['#1a2430', '#030506', '#050604', '#39402e'], FLOOR);
  walls(ctx, now, last, t, FLOOR, [[96, 112, 104], [122, 84, 62]]);

  // Zombies and the fallen, the far ones first.
  const turn = ((now.angle - last.angle + 540) % 360) - 180, eye = now.angle - turn * (1 - t);
  const seen = now.zombies.map((z, i) => z && { ...z, kind: i, far: last.zombies[i] ? last.zombies[i].far + (z.far - last.zombies[i].far) * t : z.far, white: now.event === 2 && last.zombies[i] && last.zombies[i].life > z.life, flat: 0 });
  for (const z of [...seen, ...falls.map(f => ({ ...f, flat: Math.min(1, (clock - f.at) / 380) }))].filter(Boolean).sort((a, b) => b.far - a.far)) {
    const off = ((z.angle - eye + 540) % 360) - 180;
    if (Math.abs(off) < 48) body(ctx, z.kind, WIDTH / 2 - off / 64 * WIDTH, z.far, z.flat, z.white, z.flat ? 0 : Math.sin(clock / 170 + z.kind * 2) * 0.07);
  }

  const kick = Math.max(0, 1 - (clock - shot) / 150), walking = now.x !== last.x || now.y !== last.y, sway = walking ? Math.sin(clock / 140) : 0;
  if (kick > 0.3) {
    if (now.gun === 3) { ctx.strokeStyle = '#6dff5a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(441, 560); ctx.lineTo(441, EYE + 20); ctx.stroke(); ctx.strokeStyle = '#e9ffe0'; ctx.lineWidth = 5; ctx.stroke(); }
    else { ctx.fillStyle = '#fff3a0'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 18 : 46; ctx.lineTo(441 + Math.cos(a) * r, 540 + Math.sin(a) * r); } ctx.fill(); }
  }
  const size = now.gun === 1 ? 210 : 270; ctx.drawImage(guns[now.gun], 441 - size / 2 + sway * 16, FLOOR - size * 0.75 + 14 + kick * 26 + Math.abs(sway) * 10, size, size * 0.75);
  const pain = Math.max(0, 1 - (clock - bite) / 500), weak = (100 - now.health) / 100;
  if (pain || weak) { const g = ctx.createRadialGradient(441, 400, 150, 441, 400, 560); g.addColorStop(0, `rgba(160,0,0,${pain * 0.3})`); g.addColorStop(1, `rgba(170,0,0,${Math.min(0.95, weak + pain * 0.4)})`); ctx.fillStyle = g; ctx.fillRect(0, TOP, WIDTH, FLOOR); }
  if (!now.health) { ctx.fillStyle = 'rgba(40,0,0,.7)'; ctx.fillRect(0, TOP, WIDTH, FLOOR); }

  // The round in blood red, points, and the gun.
  const text = (words, x, y, size, ink) => { ctx.font = `bold ${size}px ${FONT}`; ctx.lineWidth = size / 7; ctx.strokeStyle = '#000'; ctx.fillStyle = ink; ctx.strokeText(words, x, y); ctx.fillText(words, x, y); };
  ctx.textAlign = 'center'; ctx.direction = 'rtl';
  text(arabic(now.round), 96, 676, 110, '#b40d0d'); text('الجولة', 96, 598, 30, '#b40d0d');
  text(arabic(now.points), 762, 652, 56, '#ffe066'); text(GUNS[now.gun], 762, 706, 32, '#fff');
  if (gain && clock - gain.at < 700) text(gain.text, 762, 598 - (clock - gain.at) / 20, 36, '#ffd000');
  if (!now.health) { text('أكلوك الزومبي!', 441, 420, 90, '#e01515'); text(`وصلت الجولة ${arabic(now.round)}`, 441, 510, 50, '#fff'); }
  else if (now.event === 6) text(`الجولة ${arabic(now.round)}`, 441, 450, 120, '#c40f0f');
  else if (now.event === 7) { text('الصندوق العشوائي', 441, 390, 74, '#ffe066'); text(`طلع لك ${GUNS[now.gun]}!`, 441, 480, 56, '#fff'); }
  ctx.restore();
}
