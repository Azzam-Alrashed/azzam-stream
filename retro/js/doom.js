// Draws a 3D game that a program has played. Each picture is one line of numbers: place (100000 = one block), angle, health,
// monsters beaten, how far the monster stands (0 = none), its life, what happened, and 64 distances to the walls from left to
// right, one for each degree. The program finds the walls and decides the fights; this only paints them.
export const STEP = 130;                                                // ms for each line
const TOP = 78, FLOOR = 632, WIDTH = 882, EYE = (TOP + FLOOR) / 2, SLICE = 9, FONT = '"Geeza Pro", Menlo, sans-serif';
const arabic = n => n.toLocaleString('ar-EG');
function read(line) {
  const n = line.trim().split(' ').map(word => Number([...word].map(c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).join('')));
  return { x: n[0] / 1e5, y: n[1] / 1e5, angle: n[2], health: n[3], beaten: n[4], monster: n[5], life: n[6], event: n[7], walls: n.slice(8, 72) };
}
export const doomEvent = line => read(line).event;

const INKS = { h: '#e8d8a8', b: '#8a3b1c', d: '#5a2210', e: '#ffe600', r: '#d01818', w: '#fff', g: '#3a3a40', m: '#6c6c76', l: '#a8a8b4', o: '#7a4a22', s: '#d79a6a', S: '#d79a6a', k: '#1c1a18', y: '#ffd400', u: '#3d4a63', n: '#2d3550', v: '#6dff5a', z: '#73935a' };
export const picture = rows => {
  const canvas = document.createElement('canvas'); canvas.width = rows[0].length; canvas.height = rows.length;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (INKS[c]) { ctx.fillStyle = INKS[c]; ctx.fillRect(x, y, 1, 1); } }));
  return canvas;
};
const MONSTER = ['..h..........h..', '..hh........hh..', '...hhbbbbbbhh...', '....bbbbbbbb....', '...bbebbbbebb...', '...bbeebbeebb...', '...bbbbbbbbbb...', '....brwrwrwb....', '....bbrrrrbb....', '..bbbbbbbbbbbb..',
  '.bbdbbbbbbbbdbb.', '.bb.dbbbbbbd.bb.', '.bb..bbbbbb..bb.', '.hh..bbddbb..hh.', '.h...bb..bb...h.', '....bbb..bbb....', '....bb....bb....', '...hhb....bhh...'];
const GUN = ['......mm......', '.....mllm.....', '.....mllm.....', '.....mggm.....', '.....mllm.....', '.....mllm.....', '....ommmmo....', '....ooooooo...', '...sooooooss..', '..ssoooooosss.', '..ssssoossssss', '.sssssoossssss'];
let monster, gun, fallen = null, hurt = -1e9, shot = -1e9, heard = null;

export function walls(ctx, now, last, t, floor = FLOOR, inks = [[120, 130, 140], [168, 62, 40]]) {
  const turn = ((now.angle - last.angle + 540) % 360) - 180, back = turn * (1 - t);              // degrees still to turn
  for (let x = 0; x < WIDTH; x += SLICE) {
    const place = (x + SLICE / 2) / WIDTH * 64 + back, view = place >= 0 && place < 63.5 ? now : last;
    const at = Math.min(63, Math.max(0, view === now ? place : place - turn)), i = Math.floor(at), j = Math.min(63, i + 1);
    const near = w => Math.abs(w[i] - w[j]) < 30 ? w[i] + (w[j] - w[i]) * (at - i) : w[Math.round(at)];
    let far = near(view.walls);
    const ray = (view.angle + 32 - at) * Math.PI / 180, hx = view.x + far / 100 * Math.cos(ray), hy = view.y + far / 100 * Math.sin(ray);
    if (!turn && t < 1) { const old = near(last.walls); if (Math.abs(old - far) < 45) far = old + (far - old) * t; }
    const ex = Math.abs(hx - Math.round(hx)), ey = Math.abs(hy - Math.round(hy)), across = ex < ey, u = across ? hy - Math.floor(hy) : hx - Math.floor(hx);
    const high = Math.min(2400, 52000 / (far * Math.cos((at - 32) * Math.PI / 180))), light = Math.max(0.12, Math.min(1, 210 / (far + 90))) * (across ? 1 : 0.72), top = EYE - high / 2;
    const metal = (Math.round(hx) * 3 + Math.round(hy) * 5) % 7 === 0, [r, g, b] = inks[metal ? 0 : 1];
    const ink = k => `rgb(${r * light * k | 0},${g * light * k | 0},${b * light * k | 0})`;
    for (let row = 0; row < 6; row++) {
      const y = top + row * high / 6, h = high / 6, joint = ((u * 3 + (row % 2) / 2) % 1) < 0.09;
      if (y > floor || y + h < TOP) continue;
      ctx.fillStyle = ink(joint ? 0.45 : 1 - (row * 7 + Math.floor(u * 3 + (row % 2) / 2) * 5) % 4 * 0.06); ctx.fillRect(x, y, SLICE + 1, h + 1);
      ctx.fillStyle = ink(0.45); ctx.fillRect(x, y, SLICE + 1, Math.max(1.5, h * 0.09));
    }
  }
}

// The ceiling and the floor, dark in the distance.
export function sky(ctx, inks, floor = FLOOR) {
  const shade = ctx.createLinearGradient(0, TOP, 0, floor), middle = (EYE - TOP) / (floor - TOP);
  [0, middle, middle, 1].forEach((at, i) => shade.addColorStop(at, inks[i]));
  ctx.fillStyle = shade; ctx.fillRect(0, TOP, WIDTH, floor - TOP);
}

function creature(ctx, far, flat, white) {
  const high = 52000 / far * 0.78, foot = EYE + 26000 / far, wide = high * 0.89, tall = high * (1 - flat * 0.8);
  if (white) ctx.filter = 'brightness(2.2)';
  else ctx.filter = `brightness(${Math.max(0.35, Math.min(1.15, 300 / (far + 90)))})`;
  ctx.drawImage(monster, WIDTH / 2 - wide / 2, foot - tall, wide, tall);
  ctx.filter = 'none';
}

export function drawDoom(ctx, { lines, before, since }, clock) {
  monster ??= picture(MONSTER); gun ??= picture(GUN);
  const now = read(lines[0]), last = before[0] ? read(before[0]) : now, t = Math.min(1, (clock - since) / STEP);
  if (heard !== lines) {
    heard = lines;
    if (!before[0] || (now.health === 100 && now.beaten === 0 && last.beaten)) fallen = null;
    if ([1, 2, 6].includes(now.event)) shot = clock;
    if (now.event === 3) hurt = clock;
    if (now.event === 6) { const a = now.angle * Math.PI / 180; fallen = { x: now.x + last.monster / 100 * Math.cos(a), y: now.y + last.monster / 100 * Math.sin(a), angle: now.angle, at: clock }; }
  }
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, WIDTH, ctx.canvas.height);
  ctx.beginPath(); ctx.rect(0, TOP, WIDTH, FLOOR - TOP); ctx.clip();
  sky(ctx, ['#33303a', '#050507', '#070503', '#57422c']);
  walls(ctx, now, last, t);
  if (fallen && fallen.angle === now.angle) {
    const far = Math.hypot(fallen.x - last.x - (now.x - last.x) * t, fallen.y - last.y - (now.y - last.y) * t) * 100, a = now.angle * Math.PI / 180;
    if (far > 40 && (fallen.x - now.x) * Math.cos(a) + (fallen.y - now.y) * Math.sin(a) > 0) creature(ctx, far, Math.min(1, (clock - fallen.at) / 350), false);
  }
  if (now.monster) {
    const far = last.monster ? last.monster + (now.monster - last.monster) * t : now.monster;
    creature(ctx, far, 0, now.event === 2 && t < 0.8);
    if (clock - hurt < 260) { const k = (clock - hurt) / 260; ctx.fillStyle = '#ff8a00'; ctx.beginPath(); ctx.arc(WIDTH / 2, EYE + k * 60, 14 + k * k * 120, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe97a'; ctx.beginPath(); ctx.arc(WIDTH / 2, EYE + k * 60, 7 + k * k * 60, 0, 7); ctx.fill(); }
  }
  const kick = Math.max(0, 1 - (clock - shot) / 220), walking = now.x !== last.x || now.y !== last.y, sway = walking ? Math.sin(clock / 150) : 0;
  if (kick > 0.45) { ctx.fillStyle = '#fff3a0'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 26 : 66; ctx.lineTo(441 + Math.cos(a) * r, 440 + Math.sin(a) * r); } ctx.fill(); }
  ctx.drawImage(gun, 441 - 112 + sway * 14, FLOOR - 186 + kick * 34 + Math.abs(sway) * 10, 224, 192);
  if (clock - hurt < 420) { ctx.fillStyle = `rgba(220,0,0,${0.45 * (1 - (clock - hurt) / 420)})`; ctx.fillRect(0, TOP, WIDTH, FLOOR); }
  const end = !now.health ? 'مات البطل!' : now.beaten >= 8 ? 'انتصرنا!' : '';
  if (end) { ctx.fillStyle = now.health ? 'rgba(0,40,0,.55)' : 'rgba(120,0,0,.6)'; ctx.fillRect(0, TOP, WIDTH, FLOOR); }
  ctx.restore();

  // The bar: health, the fighter's face, and the monsters beaten.
  ctx.save(); ctx.fillStyle = '#5b5b60'; ctx.fillRect(0, FLOOR, WIDTH, 124); ctx.fillStyle = '#8b8b92'; ctx.fillRect(0, FLOOR, WIDTH, 5);
  ctx.textAlign = 'center'; ctx.direction = 'rtl';
  for (const [x, name, value] of [[690, 'الصحة', `٪${arabic(now.health)}`], [192, 'الوحوش', `${arabic(now.beaten)} من ٨`]]) {
    ctx.fillStyle = '#ddd'; ctx.font = `bold 26px ${FONT}`; ctx.fillText(name, x, FLOOR + 94); ctx.fillStyle = '#e01b1b'; ctx.font = `bold 52px ${FONT}`; ctx.fillText(value, x, FLOOR + 46);
  }
  const ill = now.health < 40, pain = clock - hurt < 420;
  ctx.fillStyle = '#2a2a2e'; ctx.fillRect(391, FLOOR + 8, 100, 104); ctx.fillStyle = ill ? '#c98d6a' : '#e0a878'; ctx.fillRect(407, FLOOR + 22, 68, 84); ctx.fillStyle = '#4a2c14'; ctx.fillRect(403, FLOOR + 14, 76, 18);
  ctx.fillStyle = '#fff'; ctx.fillRect(417, FLOOR + 48, 18, pain ? 5 : 12); ctx.fillRect(447, FLOOR + 48, 18, pain ? 5 : 12);
  const look = Math.sin(clock / 700) * 5; ctx.fillStyle = '#1b3a8a'; ctx.fillRect(423 + look, FLOOR + 48, 7, pain ? 5 : 12); ctx.fillRect(453 + look, FLOOR + 48, 7, pain ? 5 : 12);
  ctx.fillStyle = '#7a1f14'; ctx.fillRect(427, FLOOR + 82, 28, pain ? 16 : 6); if (ill) { ctx.fillStyle = '#b00000'; ctx.fillRect(411, FLOOR + 34, 8, 40); ctx.fillRect(436, FLOOR + 68, 8, 26); }
  if (end) { ctx.font = `bold 104px ${FONT}`; ctx.lineWidth = 14; ctx.strokeStyle = '#000'; ctx.fillStyle = now.health ? '#ffe600' : '#ff2a2a'; ctx.strokeText(end, 441, 450); ctx.fillText(end, 441, 450); }
  ctx.restore();
}
