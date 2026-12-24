// Draws a game of مداقش that a program has played. Each line of its output is one move; this only keeps what the lines
// have said so far and shows it as a table. Nothing is decided here.
const FONT = '"Geeza Pro", Menlo, sans-serif';
const SEATS = { سعود: [40, 92], فهد: [306, 92], تركي: [40, 530], ماجد: [592, 530] };
const W = 250, H = 206;
const number = text => Number([...text].map(c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).join(''));
const arabic = n => n.toLocaleString('ar-EG');

let table = null, seen = null;
const seat = points => ({ points, bet: 0, state: '', cards: null, at: 0 });
function hear(line, now) {
  if (line.includes('مداقش') || !table) table = { round: 1, boss: '', pot: 0, winner: '', over: false, seats: Object.fromEntries(Object.keys(SEATS).map(name => [name, seat(5000)])) };
  const words = line.trim().split(' '), last = words.at(-1);
  table.say = line.replace(/[♠♥♦♣*-]\S*/g, '').trim();
  if (line.startsWith('---')) {
    for (const [name, s] of Object.entries(table.seats)) table.seats[name] = seat(s.points);
    Object.assign(table, { round: number(last), boss: '', pot: 0, winner: '', dealt: now });
  } else if (line.includes('انتهت')) {
    table.over = true;
    table.winner = Object.entries(table.seats).sort((a, b) => b[1].points - a[1].points)[0][0];
    table.say = `بطل اللعبة ${table.winner}!`;
  } else if (words[0] === 'الفائز') table.winner = last;
  else if ('♠♥♦♣'.includes(line[0])) Object.assign(table.seats[words[4]], { cards: words.slice(0, 4), state: words.slice(6).join(' '), at: now });
  else if (table.seats[words[0]]) {
    const s = table.seats[words[0]];
    if (line.includes('ينسحب')) s.state = 'انسحب';
    else if (line.includes('الزعيم') && words[1] === 'هو') table.boss = words[0];
    else if (words[1] === 'يبي') s.state = last === 'وافق' ? `صفقة ${words[2]}` : 'مرفوض';
    else if (words.length === 2) { s.points = number(last); table.say = ''; }
    else { s.bet = number(last); table.pot = Math.max(table.pot, s.bet); }
  }
}

// How long a line stays before the next one (ms).
export function paceOf(line = '') {
  if (/انتهت/.test(line)) return 7000;
  if (/الفائز|الزعيم$/.test(line)) return 2200;
  if (/^\S+ [٠-٩]+$/.test(line.trim())) return 120;
  return /[♠♥♦♣]/.test(line) ? 1700 : 1100;
}

function card(ctx, x, y, face, turn) {
  ctx.save(); ctx.translate(x + 26, y); ctx.scale(Math.max(0.05, Math.abs(1 - 2 * turn)), 1);
  const open = face && turn > 0.5;
  ctx.fillStyle = open ? '#fffdf2' : '#b3202c'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-26, 0, 52, 76, 7); ctx.fill(); ctx.stroke();
  if (open) {
    ctx.fillStyle = '♥♦'.includes(face[0]) ? '#d11f2f' : '#111';
    ctx.font = 'bold 30px Menlo, monospace'; ctx.fillText(face[1], 0, 22); ctx.font = '34px Menlo, monospace'; ctx.fillText(face[0], 0, 54);
  } else { ctx.strokeStyle = '#ffb3b3'; ctx.lineWidth = 2; ctx.strokeRect(-18, 9, 36, 58); }
  ctx.restore();
}

export function drawCards(ctx, { lines, since }, now) {
  if (seen !== lines) { seen = lines; hear(lines[0], now); }
  ctx.save();
  ctx.fillStyle = '#0b5a35'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.strokeStyle = '#d9b25a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(26, 80, 830, 664, 40); ctx.stroke();
  ctx.textAlign = 'center'; ctx.direction = 'rtl';
  for (const [name, [x, y]] of Object.entries(SEATS)) {
    const s = table.seats[name], won = table.winner === name, out = s.state === 'انسحب';
    ctx.globalAlpha = out ? 0.45 : 1;
    ctx.fillStyle = won ? '#a35f00' : table.boss === name ? '#6a2d91' : '#073d25';
    ctx.beginPath(); ctx.roundRect(x, y, W, H, 14); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `bold 32px ${FONT}`; ctx.fillText((table.boss === name ? '👑 ' : '') + name, x + W * 0.7, y + 26);
    ctx.fillStyle = '#ffe066'; ctx.font = `bold 28px ${FONT}`; ctx.fillText(arabic(s.points), x + W * 0.24, y + 26);
    const turn = s.cards ? Math.min(1, (now - s.at) / 600) : 0;
    for (let i = 0; i < 4; i++) {
      const come = Math.min(1, Math.max(0, (now - (table.dealt ?? now) - i * 110) / 260));
      card(ctx, x + 12 + i * 58, y + 50 + (1 - come) * 40, s.cards?.[i], turn);
    }
    ctx.fillStyle = '#fff'; ctx.font = `bold 29px ${FONT}`; ctx.fillText(s.state || (s.bet ? `رهان ${arabic(s.bet)}` : ''), x + W / 2, y + 170, W - 16);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#ffe066'; ctx.font = `bold 34px ${FONT}`; ctx.fillText(`الجولة ${arabic(table.round)}`, 298, 342);
  ctx.fillStyle = '#fff'; ctx.font = `bold ${table.over ? 60 : 46}px ${FONT}`; ctx.fillText(table.say, 441, 440, 780);
  if (table.pot) {
    ['#e23b3b', '#2f6bff', '#f0f0f0'].forEach((ink, i) => { ctx.fillStyle = ink; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(441, 640 - i * 13, 44, 17, 0, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#ffe066'; ctx.font = `bold 44px ${FONT}`; ctx.fillText(arabic(table.pot), 441, 698);
    ctx.fillStyle = '#fff'; ctx.font = `bold 28px ${FONT}`; ctx.fillText('أعلى رهان', 441, 570);
  }
  ctx.restore();
}
