// A Notepad window at the bottom of the PC's screen: it says in everyday words what the line being written does.
import { DOS, SMALL } from './fonts.js';
const X = 24, W = 834, BOTTOM = 700, TITLE = 36, TEXT = 84, PER_LETTER = 32;      // ms for each letter it writes
const FONT = size => `bold ${size}px "Geeza Pro", Menlo, sans-serif`;

function rows(ctx, text) {
  const all = [''];
  for (const word of text.split(' ')) {
    const longer = all.at(-1) ? all.at(-1) + ' ' + word : word;
    if (ctx.measureText(longer).width > W - 48 && all.at(-1)) all.push(word); else all[all.length - 1] = longer;
  }
  return all;
}

// The biggest letters with which the note fits two or three rows into the same height: the window never reaches the webcam.
function fit(ctx, text) {
  for (const size of [31, 25, 20]) {
    ctx.font = FONT(size);
    const all = rows(ctx, text), line = Math.min(42, TEXT / all.length);
    if (line >= size * 1.1 || size === 20) return { all, line };
  }
}

// How high the window is for this note: the editor keeps its code above it.
export function noteHeight(ctx, note) {
  if (!note) return 0;
  return TITLE + 26 + TEXT;
}

export function drawNote(ctx, note, now) {
  const h = noteHeight(ctx, note), y = BOTTOM - h, box = (a, b, c, d, colour) => { ctx.fillStyle = colour; ctx.fillRect(a, b, c, d); };
  const arabic = /[\u0600-\u06ff]/.test(note.text);                       // which way it is written
  ctx.save();
  box(X + 8, y + 8, W, h, 'rgba(0,0,0,.5)');
  box(X, y, W, h, '#fff'); box(X + 2, y + 2, W - 2, h - 2, '#404040'); box(X + 2, y + 2, W - 4, h - 4, '#c0c0c0');
  box(X + 5, y + 5, W - 10, TITLE - 4, '#000080');
  ctx.font = `bold ${SMALL}px ${DOS}`; ctx.fillStyle = '#fff';
  ctx.fillText(arabic ? 'Notepad - \u2068شرح الكود\u2069' : 'Notepad - Notes', X + 16, y + 22);
  box(X + W - 35, y + 9, 24, 24, '#c0c0c0'); ctx.fillStyle = '#000'; ctx.fillText('x', X + W - 30, y + 20);
  box(X + 6, y + TITLE + 3, W - 12, h - TITLE - 9, '#fff');
  const { all, line } = fit(ctx, note.text);
  ctx.direction = arabic ? 'rtl' : 'ltr'; ctx.textAlign = arabic ? 'right' : 'left'; ctx.fillStyle = '#000';
  let left = Math.floor((now - note.since) / PER_LETTER);
  all.forEach((row, i) => {
    if (left < 0) return;
    const part = row.slice(0, left), start = arabic ? X + W - 24 : X + 24, middle = y + TITLE + 14 + (i + 0.5) * line;
    ctx.fillText(part, start, middle);
    if (left < row.length) box(arabic ? start - ctx.measureText(part).width - 5 : start + ctx.measureText(part).width + 3, middle - 16, 3, 32, '#000');
    left -= row.length + 1;
  });
  ctx.restore();
}
