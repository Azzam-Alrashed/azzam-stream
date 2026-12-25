// Draws what the PC shows (pc.js) onto a flat canvas in the style of a DOS code editor.
import { highlight, languageOf } from './highlight.js';
import { drawWindow, drawSmall } from './webcam.js';
import { drawAd } from './ad.js';
import { drawBrowser } from './browser.js';
import { drawFilm } from './film.js';
import { drawGraphics } from './graphics.js';
import { drawZombies } from './zombies.js';
import { drawDoom } from './doom.js';
import { drawCards } from './cards.js';
import { drawMatch } from './match.js';
import { drawTerminal } from './terminal.js';
import { drawNote, noteHeight } from './notepad.js';

export const WIDTH = 882, HEIGHT = 756, FINE = 1.5;                       // FINE: drawn this much finer, so letters stay sharp on the bent glass
const FONT = 'bold 29px Menlo, "Geeza Pro", monospace', LINE = 35, LEFT = 52, RIGHT = WIDTH - 52;
const BLUE = '#0000a8', GREY = '#b8b8b8', WHITE = '#ffffff', YELLOW = '#ffff55', CYAN = '#55ffff';
const COLOURS = { text: '#f0f0f0', keyword: YELLOW, string: '#7dff9a', comment: '#8fb4e8', number: CYAN, directive: '#ff9ad5' };
const ARABIC = /[\u0591-\u08ff\ufb1d-\ufefc]/, LATIN = /[A-Za-z]/;
const isolate = text => (ARABIC.test(text) ? '\u2068' + text + '\u2069' : text);     // Arabic keeps its own order inside a line of code

export class Screen {
  constructor() {
    this.canvas = Object.assign(document.createElement('canvas'), { width: WIDTH * FINE, height: HEIGHT * FINE });
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.layouts = [];              // finished lines of the open file, already coloured and wrapped
    this.clear = null;              // the corner covered by the webcam or the advert, see keepClear
    this.typedAt = 0;               // time of the last key, set by main.js
  }

  draw(pc, now) {
    const { ctx } = this;
    ctx.setTransform(FINE, 0, 0, FINE, 0, 0);                            // every time: the browser may reset the canvas during a long stream
    ctx.font = FONT; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    this.cursor = now % 1060 < 530 || now - this.typedAt < 400;          // steady while typing, blinking at rest
    if (pc.mode === 'shell') this.drawShell(pc); else if (pc.mode === 'files') this.drawFiles(pc, now);
    else if (pc.mode === 'browser') drawBrowser(ctx, pc.page, now, isolate(this.label ?? ''));
    else if (pc.mode === 'film') ({ match: drawMatch, cards: drawCards, doom: drawDoom, zombies: drawZombies, graphics: drawGraphics }[pc.film.look] ?? drawFilm)(ctx, pc.film, now);
    else if (pc.mode === 'terminal') drawTerminal(ctx, pc.terminal, this.cursor);
    else this.drawEditor(pc, now);
    if (this.clear) (this.ad ? drawAd : drawWindow)(ctx, now);
    if (this.small) drawSmall(ctx, now);
    if (pc.note && (pc.mode === 'editor' || pc.mode === 'shell')) drawNote(ctx, pc.note, now);
  }

  // Something covers the top right corner, from x to the right edge and down to y: text stays out of it.
  keepClear(x, y) { this.clear = { right: x - 20, bottom: y + 14 }; }

  // How far right a row at this height may go.
  rightAt(y) { return this.clear && y - LINE / 2 < this.clear.bottom ? this.clear.right : RIGHT; }

  // Chooses the rows to show, the last line always included. Lines beside the covered corner are wrapped narrower.
  // rowsOf(i, width) gives the rows of line i. Returns [{ parts, y }].
  arrange(count, rowsOf, top, space) {
    const width = row => this.rightAt(top + row * LINE) - LEFT - 6, all = [];
    for (let i = 0; i < count && all.length <= space; i++) all.push(...rowsOf(i, width(all.length)));
    if (all.length <= space) return all.map((parts, row) => ({ parts, y: top + row * LINE }));
    // Too much for the screen: fill it from the bottom up.
    const shown = [];
    for (let i = count - 1, free = space; i >= 0 && free > 0; i--) {
      let rows = rowsOf(i, RIGHT - LEFT - 6);
      const first = Math.max(0, free - rows.length);
      if (width(first) < RIGHT - LEFT - 6) rows = rowsOf(i, width(first));
      for (const parts of rows.toReversed()) if (free > 0) shown.unshift({ parts, y: top + --free * LINE });
    }
    return shown;
  }

  box(x, y, w, h, colour) { this.ctx.fillStyle = colour; this.ctx.fillRect(x, y, w, h); }
  text(text, x, y, colour, width) { this.ctx.fillStyle = colour; this.ctx.fillText(text, x, y, width); }

  // ---------- Text rows ----------
  // Breaks coloured parts into rows that fit. A row is [{ text, kind }].
  wrap(parts, width) {
    const rows = [[]]; let used = 0;
    for (const { text, kind } of parts)
      for (let word of text.match(/\s+|\S+/g) ?? []) {
        let size = this.ctx.measureText(word).width;
        if (used + size > width && used > 0 && word.trim()) { rows.push([]); used = 0; }
        while (size > width) {                                           // one endless word: cut it
          const fits = Math.max(1, Math.floor(word.length * width / size) - 1);
          rows.at(-1).push({ text: word.slice(0, fits), kind }); rows.push([]);
          word = word.slice(fits); size = this.ctx.measureText(word).width;
        }
        const last = rows.at(-1).at(-1);
        if (last?.kind === kind) last.text += word; else rows.at(-1).push({ text: word, kind });
        used += size;
      }
    return rows;
  }

  // Draws one row and returns where the cursor belongs after its last character.
  row(parts, y, prose) {
    const { ctx } = this, whole = parts.map(p => p.text).join('');
    if (prose && ARABIC.test(whole) && whole.search(ARABIC) < (whole.search(LATIN) + 1 || Infinity)) {     // an Arabic line starts at the right
      ctx.direction = 'rtl'; ctx.textAlign = 'right';
      this.text(whole, this.rightAt(y), y, COLOURS[parts[0].kind]);
      ctx.direction = 'ltr'; ctx.textAlign = 'left';
      return this.rightAt(y) - ctx.measureText(whole).width - 20;
    }
    let x = LEFT;
    for (const { text, kind } of parts) {
      // Keep the signs around Arabic (quotes, comment marks) in place and isolate only the words.
      const [, before, words, after] = text.match(/^((?:\/\*|\/\/|#|\*|["'\s])*)([^]*?)((?:\*\/|\\n|["'\s])*)$/);
      for (const piece of [before, isolate(words), after]) {
        if (!piece) continue;
        this.text(piece, x, y, COLOURS[kind]);
        const w = ctx.measureText(piece).width;
        if (piece === isolate(words) && ARABIC.test(piece) && !after && parts.at(-1).text === text) return x - 2 < LEFT ? LEFT - 18 : x - 18;
        x += w;
      }
    }
    return x + 1;
  }

  cursorAt(x, y) { this.at = [Math.min(x, RIGHT + 2), y]; if (this.cursor) this.box(Math.min(x, RIGHT + 2), y - 15, 17, 30, WHITE); }

  // ---------- The three screens ----------
  drawEditor(pc, now) {
    const { ctx } = this, language = languageOf(pc.path);
    this.frame(pc.path);
    if (this.path !== pc.path || this.layouts.length > pc.lines.length) { this.layouts = []; this.path = pc.path; }
    // Finished lines never change, so only new ones are worked out. The line being typed is done fresh each time.
    const build = i => {
      const { parts, open } = highlight(pc.lines[i], language, this.layouts[i - 1]?.open ?? false);
      return { parts, open, text: pc.lines[i], rows: {} };              // rows: one set for each width it was needed at
    };
    const last = pc.lines.length - 1;
    while (this.layouts.length && this.layouts.at(-1).text !== pc.lines[this.layouts.length - 1]) this.layouts.pop();
    this.layouts.length = Math.min(this.layouts.length, last);
    while (this.layouts.length < last) this.layouts.push(build(this.layouts.length));

    const space = Math.floor((HEIGHT - 190 - noteHeight(ctx, pc.note)) / LINE);
    const typing = build(last);
    const rowsOf = (i, width) => { const line = i === last ? typing : this.layouts[i]; return line.rows[width] ??= this.wrap(line.parts, width); };
    let x = LEFT, end = 122;
    for (const { parts, y } of this.arrange(pc.lines.length, rowsOf, 122, space)) { x = parts.length ? this.row(parts, y, language.prose) : LEFT; end = y; }
    this.cursorAt(x, end);

    const percent = pc.total ? (100 * pc.done / pc.total).toFixed(1) + '%' : '';
    this.status(now < pc.savedUntil ? 'Saving...' : `Ln ${pc.lines.length}  Col ${pc.lines[last].length + 1}`, percent);
  }

  frame(title) {
    const { ctx } = this;
    this.box(0, 0, WIDTH, HEIGHT, BLUE);
    this.box(0, 0, WIDTH, 54, GREY);
    ['File', 'Edit', 'Search', 'Run', 'Compile', 'Debug'].forEach((name, i) => {
      const x = 44 + [0, 106, 212, 354, 442, 602][i];
      this.text(name, x, 32, '#000'); this.text(name[0], x, 32, '#a80000');
    });
    ctx.strokeStyle = GREY; ctx.lineWidth = 3;
    ctx.strokeRect(26, 78, WIDTH - 52, HEIGHT - 146); ctx.strokeRect(33, 85, WIDTH - 66, HEIGHT - 160);
    const w = Math.min(ctx.measureText(title).width, WIDTH - 200);
    this.box((WIDTH - w) / 2 - 16, 68, w + 32, 28, BLUE);
    this.text(isolate(title), (WIDTH - w) / 2, 80, WHITE, w);
  }

  status(left, right) {
    this.box(0, HEIGHT - 50, WIDTH, 50, GREY);
    this.text(left, 44, HEIGHT - 28, '#000');
    const label = isolate(this.label ?? '');
    this.text(label, WIDTH / 2 + 30, HEIGHT - 28, '#a80000');
    this.text(right, WIDTH - 44 - this.ctx.measureText(right).width, HEIGHT - 28, '#000');
  }

  drawFiles(pc, now) {
    this.frame('Project');
    const space = Math.floor((HEIGHT - 190) / LINE), first = Math.max(0, Math.min(pc.current - 5, pc.list.length - space));
    pc.list.slice(first, first + space).forEach(({ path, done }, i) => {
      const y = 122 + i * LINE, here = first + i === pc.current, right = this.rightAt(y);
      if (here) this.box(40, y - LINE / 2, right + 12 - 40, LINE, '#00a8a8');
      this.text(done ? '√' : here ? '►' : '·', LEFT, y, here ? '#000' : done ? '#7dff9a' : GREY);
      this.text(isolate(path), LEFT + 40, y, here ? '#000' : done ? '#9db8ff' : WHITE, right - LEFT - 40);
    });
    this.status(`File ${pc.current + 1} of ${pc.list.length}`, pc.total ? (100 * pc.done / pc.total).toFixed(1) + '%' : '');
  }

  drawShell(pc) {
    this.box(0, 0, WIDTH, HEIGHT, '#050505');
    const space = Math.floor((HEIGHT - 90 - noteHeight(this.ctx, pc.note)) / LINE), lines = [...pc.shellLines.slice(-space), pc.prompt + pc.input];
    const rowsOf = (i, width) => this.wrap(lines[i] ? [{ text: lines[i], kind: 'text' }] : [], width);
    let x = LEFT, end = 62;
    for (const { parts, y } of this.arrange(lines.length, rowsOf, 62, space)) { x = parts.length ? this.row(parts, y, false) : LEFT; end = y; }
    this.cursorAt(x, end);
  }
}
