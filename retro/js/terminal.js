// Draws the real terminal (terminal.py) on the PC's screen: 50 columns and 12 rows below the webcam. Older lines go up
// into the space beside it.
import { DOS, BIG } from './fonts.js';
const COLUMNS = 50, CELL = BIG / 2, X = (882 - COLUMNS * CELL) / 2, LINE = 31, TOP = 384, BESIDE = 31;      // BESIDE: characters left of the webcam
const FONT = `bold ${BIG}px ${DOS}`;
const COLOURS = { default: '#f0f0f0', black: '#050505', red: '#ff6b6b', green: '#6dff8f', brown: '#ffe066', yellow: '#ffe066', blue: '#7f9bff', magenta: '#ff8ae2', cyan: '#5ff4ff', white: '#dcdcdc',
  brightblack: '#8a8a8a', brightred: '#ff8c8c', brightgreen: '#9dffb3', brightbrown: '#ffff7a', brightyellow: '#ffff7a', brightblue: '#a9bcff', brightmagenta: '#ffb0ee', brightcyan: '#a4faff', brightwhite: '#ffffff' };
const colour = name => COLOURS[name] ?? (/^[0-9a-f]{6}$/i.test(name) ? '#' + name : COLOURS.default);
const ARABIC = /([\u0591-\u08ff\ufb1d-\ufefc](?:[\u0591-\u08ff\ufb1d-\ufefc ]*[\u0591-\u08ff\ufb1d-\ufefc])?)/;

// Arabic words are joined and run right to left inside the cells they take; everything else sits exactly on the grid.
function write(ctx, text, column, y) {
  for (const part of text.split(ARABIC)) {
    if (!part) continue;
    const cells = [...part].filter(c => !/\p{M}/u.test(c)).length, wide = cells * CELL;
    if (ARABIC.test(part)) ctx.fillText('\u2067' + part + '\u2069', X + column * CELL, y, wide);
    else if (part.trim()) ctx.fillText(part, X + column * CELL, y, wide + 1);
    column += cells;
  }
}

export function drawTerminal(ctx, { rows, above, cursor }, blink) {
  ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const font = ctx.font; ctx.font = FONT;
  ctx.fillStyle = COLOURS.default;
  above.forEach((line, i) => write(ctx, [...line].slice(0, BESIDE).join(''), 0, TOP - (above.length - i) * LINE));
  rows.forEach((pieces, r) => {
    const y = TOP + r * LINE;
    for (const [column, text, ink, paper] of pieces) {
      if (paper !== 'default') { ctx.fillStyle = colour(paper); ctx.fillRect(X + column * CELL, y - LINE / 2, [...text].filter(c => !/\p{M}/u.test(c)).length * CELL, LINE); }
      ctx.fillStyle = colour(ink); write(ctx, text, column, y);
    }
  });
  if (cursor && blink) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(X + cursor[0] * CELL, TOP + cursor[1] * LINE - 14, CELL, 28); }
  ctx.font = font;
}

// The keys to press on the picture for what was really typed.
export function pressesOf(typed) {
  const special = { '\r': 'Enter', '\n': 'Enter', '\t': 'Tab', '\x7f': 'Backspace', '\x1b': 'Escape' };
  return typed.startsWith('\x1b[') ? [] : [...typed].slice(0, 20).flatMap(c => (special[c] ? [{ text: '', key: special[c] }] : c < ' ' ? [] : [{ text: c }]));
}
