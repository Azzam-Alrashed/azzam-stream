// Draws a football match that a program has played. Every picture is one line of numbers: the places of ten players
// (row and column of the pitch, 511 = row 5, column 11), the ball, who has it, both scores, the minute, and a comment.
// Nothing is decided here: this only lets players and ball glide from one line to the next.
export const TICK = 430;                                                // ms for each line
const PITCH = { x: 44, y: 376, w: 794, h: 356, columns: 19, rows: 9 };
const TEAMS = [{ name: 'الهلال', shirt: '#1f5cff', ink: '#fff' }, { name: 'النصر', shirt: '#ffd91a', ink: '#10206a' }];
const FONT = '"Geeza Pro", Menlo, sans-serif';

const number = text => Number([...text].map(c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).join(''));
function read(line) {
  const words = line.trim().split(' '), n = words.slice(0, 15).map(number);
  return { players: n.slice(0, 10), ball: n[10], holder: n[11], goals: [n[12], n[13]], minute: n[14], comment: words.slice(15).join(' ') };
}
// Column 0 is on the right, where an Arabic line begins.
const spot = place => ({ x: PITCH.x + PITCH.w - (place % 100 + 0.5) * PITCH.w / PITCH.columns, y: PITCH.y + (Math.floor(place / 100) + 0.5) * PITCH.h / PITCH.rows });
const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

function pitch(ctx) {
  const { x, y, w, h } = PITCH;
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? '#1f7a38' : '#238a40'; ctx.fillRect(x + i * w / 10, y, w / 10 + 1, h); }
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 52, 0, 7); ctx.stroke();
  for (const side of [x, x + w - 96]) ctx.strokeRect(side, y + h * 0.2, 96, h * 0.6);
  ctx.fillStyle = '#fff';
  for (const side of [x - 12, x + w]) ctx.fillRect(side, y + h * 0.36, 12, h * 0.28);
}

export function drawMatch(ctx, { lines, before, since }, now) {
  const next = read(lines[0]), last = before[0] ? read(before[0]) : next;
  const t = Math.min(1, (now - since) / TICK), goal = next.comment.includes('هدف');
  ctx.save();
  ctx.fillStyle = '#06101f'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  pitch(ctx);
  ctx.textAlign = 'center';

  // The board, left of the webcam. The first team is on the right, as on its side of the pitch.
  ctx.fillStyle = '#0c1c38'; ctx.fillRect(28, 84, 526, 268);
  TEAMS.forEach(({ name, shirt, ink }, i) => {
    const x = i ? 145 : 437;
    ctx.fillStyle = shirt; ctx.fillRect(x - 105, 100, 210, 62);
    ctx.font = `bold 42px ${FONT}`; ctx.fillStyle = ink; ctx.fillText(name, x, 131);
    ctx.font = `bold 92px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(next.goals[i].toLocaleString('ar-EG'), x, 222);
  });
  ctx.font = `bold 34px ${FONT}`; ctx.fillStyle = '#7dff9a'; ctx.fillText(next.minute.toLocaleString('ar-EG') + '′', 291, 222);
  ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#ffff55'; ctx.direction = 'rtl'; ctx.fillText(next.comment, 291, 316);

  const places = next.players.map((place, i) => {
    const p = between(spot(last.players[i]), spot(place), t);
    return { x: p.x + (i % 3 - 1) * 5, y: p.y + (i % 2 ? 5 : -5) };         // two players on one square stay visible
  });
  places.forEach((p, i) => {
    const team = TEAMS[i < 5 ? 0 : 1];
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 15, 16, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = i % 5 ? team.shirt : '#ff7a3c'; ctx.strokeStyle = i % 5 ? '#fff' : team.shirt; ctx.lineWidth = 3;      // the keeper wears orange
    ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = `bold 21px ${FONT}`; ctx.fillStyle = i % 5 ? team.ink : '#fff'; ctx.fillText((i % 5 + 1).toLocaleString('ar-EG'), p.x, p.y + 1);
  });

  // The ball lies at the feet of the one who has it, and flies when it is passed or shot.
  const feet = (state, list) => { const p = list[state.holder - 1]; return { x: p.x + (state.holder < 6 ? -17 : 17), y: p.y + 13 }; };
  const from = last.comment.includes('هدف') ? spot(last.ball) : feet(last, last.players.map(spot)), to = goal ? spot(next.ball) : feet(next, places);
  const ball = between(from, to, t), far = Math.hypot(to.x - from.x, to.y - from.y);
  ball.y -= Math.sin(Math.PI * t) * Math.min(46, Math.max(0, far - 60) * 0.2);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, 7); ctx.fill(); ctx.stroke();
  if (goal && t > 0.6) {
    ctx.font = `bold ${110 + 8 * Math.sin(now / 90)}px ${FONT}`; ctx.lineWidth = 14; ctx.strokeStyle = '#06101f'; ctx.fillStyle = '#ffff55';
    ctx.strokeText(next.comment, 441, 554); ctx.fillText(next.comment, 441, 554);
  }
  ctx.restore();
}
