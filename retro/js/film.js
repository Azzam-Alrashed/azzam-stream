// Shows a program's output as moving pictures. The program prints every picture as rows of characters; some characters get
// a drawn shape here, the way DOS games replaced the letters of the font. Nothing is decided here: no rules, no movement.
const PLACE = { top: 118, left: 40, space: 528, gap: 66, letters: 54, wall: true };      // on the PC's picture. wall: paint the background too
const BLUE = '#3b4bff', YELLOW = '#ffe14d';

const ghost = colour => (ctx, x, y, s) => {
  const r = s * 0.38;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y - r * 0.1, r, Math.PI, 0);
  ctx.lineTo(x + r, y + r);
  for (let i = 1; i <= 6; i++) ctx.lineTo(x + r - i * r / 3, y + (i % 2 ? r * 0.65 : r));
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + side * r * 0.4, y - r * 0.15, r * 0.28, 0, 7); ctx.fill();
    ctx.fillStyle = '#0000a8'; ctx.beginPath(); ctx.arc(x + side * r * 0.4, y - r * 0.1, r * 0.13, 0, 7); ctx.fill();
  }
};
const SHAPES = {
  '█': (ctx, x, y, s) => { ctx.fillStyle = '#10186e'; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.strokeRect(x - s / 2 + 4, y - s / 2 + 4, s - 8, s - 8); },
  '·': (ctx, x, y, s) => { ctx.fillStyle = '#ffd9b0'; ctx.beginPath(); ctx.arc(x, y, s * 0.09, 0, 7); ctx.fill(); },
  '☻': (ctx, x, y, s, { angle, now }) => {
    const mouth = 0.08 + 0.6 * Math.abs(Math.sin(now / 75));
    ctx.fillStyle = YELLOW; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, s * 0.4, angle + mouth, angle - mouth + 2 * Math.PI); ctx.fill();
  },
  '♠': ghost('#ff5a5a'), '♣': ghost('#ff9ad5'),
};

const place = (rows, sign) => { const y = rows.findIndex(row => row.includes(sign)); return y < 0 ? null : { x: [...rows[y]].indexOf(sign), y }; };

export function drawFilm(ctx, { lines, before }, now, { top, left, space, gap, letters, wall } = PLACE) {
  const width = ctx.canvas.width / ctx.getTransform().a, rows = lines.slice(0, -1), caption = lines.at(-1) ?? '';
  const size = Math.floor(space / Math.max(1, ...rows.map(row => [...row].length)));
  if (wall) { ctx.fillStyle = '#000010'; ctx.fillRect(0, 0, width, ctx.canvas.height); }
  const at = place(rows, '☻'), was = place(before, '☻');
  // An Arabic row starts at the right, so a step forward in the text is a step to the left on the screen.
  const angle = at && was && (at.x !== was.x || at.y !== was.y) ? Math.atan2(at.y - was.y, was.x - at.x) : Math.PI;
  ctx.save();
  ctx.textAlign = 'center';
  rows.forEach((row, r) => [...row].forEach((sign, c) => {
    const x = left + space - (c + 0.5) * size, y = top + (r + 0.5) * size;
    if (SHAPES[sign]) SHAPES[sign](ctx, x, y, size, { angle, now });
    else if (sign.trim()) { ctx.fillStyle = '#fff'; ctx.fillText(sign, x, y); }
  }));
  ctx.font = `bold ${letters}px "Geeza Pro", Menlo, monospace`; ctx.direction = 'rtl'; ctx.fillStyle = YELLOW;
  ctx.fillText(caption, left + space / 2, top + rows.length * size + gap);
  ctx.restore();
}
