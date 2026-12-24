// Draws the Mac's display: a menu bar, one big window (code editor, Terminal, browser or the game) and the camera.
import { highlight, languageOf } from '../js/highlight.js';
import { pageOf } from '../js/browser.js';
import { drawFilm } from '../js/film.js';
import { drawTerminal } from '../js/terminal.js';
import { CAMERA } from '../js/webcam.js';

export const BOOT = 4200;                                              // ms from black to the desktop
export const PLACE = { x: 84, y: 339 };                                // where the display is on the page
const W = 910, H = 557, LINE = 34, LEFT = 34, RIGHT = W - 34, BAR = 26;
const WINDOW = { x: 8, y: BAR + 6, w: W - 16, h: H - BAR - 14 }, TITLE = 36, TOP = WINDOW.y + TITLE + 24, END = WINDOW.y + WINDOW.h - 34;
export const CAM = { x: CAMERA.x - PLACE.x + 6, y: WINDOW.y + 12, w: CAMERA.w - 12, h: 176 };          // must lie inside the camera source behind the page
const CODE = '600 26px "SF Mono", Menlo, "SF Arabic", "Geeza Pro", monospace', UI = '-apple-system, "SF Pro Text", "Geeza Pro", sans-serif';
const COLOURS = { text: '#e6e6ea', keyword: '#ff7ab2', string: '#ff8170', comment: '#8a99a6', number: '#d9c97c', directive: '#ffa14f', name: '#78c2b3' };
const ARABIC = /[\u0591-\u08ff\ufb1d-\ufefc]/, MARKS = /[\u064b-\u0652]/g;
const YASIN = new Set('إن كان كانت وإن وإلا هو هي فهو فهي لكل من إلى اكتب ليكن لتكن فليكن ثم إذا قيل أرجع زد أنقص ما دام'.split(' '));
const isolate = text => (ARABIC.test(text) ? '\u2068' + text + '\u2069' : text);

export class Desktop {
  constructor(canvas, camera, label) {
    Object.assign(this, { canvas, camera, label, ctx: canvas.getContext('2d'), typedAt: 0, started: false, born: performance.now() });
    const wall = this.wall = this.ctx.createLinearGradient(0, 0, W, H);
    for (const [at, colour] of [[0, '#16204a'], [0.45, '#4b3a8c'], [0.75, '#a4508b'], [1, '#e08a5b']]) wall.addColorStop(at, colour);
  }

  draw(mac, now) {
    const { ctx } = this;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    if (!this.started) this.boot(now);
    else {
      this.steady = now % 1060 < 530 || now - this.typedAt < 400;
      this.box(0, 0, W, H, this.wall);
      const app = { shell: 'Terminal', terminal: 'Terminal', film: 'Yasin', browser: 'Safari' }[mac.mode] ?? 'Code';
      this.menu(app);
      if (mac.mode === 'shell') this.shell(mac);
      else if (mac.mode === 'terminal') this.terminal(mac);
      else if (mac.mode === 'film') this.film(mac, now);
      else if (mac.mode === 'browser') this.browser(mac, now);
      else if (mac.mode === 'files') this.files(mac);
      else this.editor(mac, now);
      if (this.camera) this.webcam();
    }
    ctx.fillStyle = '#060608'; ctx.beginPath(); ctx.roundRect(405, -10, 99, 28, 8); ctx.fill();             // the notch
  }

  // ---------- Parts ----------
  box(x, y, w, h, colour, round = 0) { const { ctx } = this; ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x, y, w, h, round); ctx.fill(); }
  text(words, x, y, colour, width) { this.ctx.fillStyle = colour; this.ctx.fillText(words, x, y, width); }
  size(words) { return this.ctx.measureText(words).width; }

  boot(now) {
    const { ctx } = this, t = Math.min(1, (now - this.born) / BOOT);
    this.box(0, 0, W, H, '#000');
    if (t < 0.12) return;
    ctx.textAlign = 'center';
    ctx.font = `600 50px ${UI}`; this.text('MacBook Pro', W / 2, 230, '#f5f5f7');
    ctx.font = `500 30px ${UI}`; this.text('M5', W / 2, 282, '#a1a1a6');
    this.box(W / 2 - 130, 350, 260, 7, '#3a3a3c', 4); this.box(W / 2 - 130, 350, Math.max(7, 260 * Math.min(1, (t - 0.12) / 0.8)), 7, '#f5f5f7', 4);
  }

  menu(app) {
    const { ctx } = this;
    this.box(0, 0, W, BAR, 'rgba(10,10,20,.45)');
    ctx.font = `700 16px ${UI}`; this.text(app, 20, 14, '#fff');
    let x = 36 + this.size(app);
    ctx.font = `500 16px ${UI}`;
    for (const name of ['File', 'Edit', 'View', 'Run']) { this.text(name, x, 14, '#fff'); x += this.size(name) + 18; }
    const clock = new Date().toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    this.text(clock, W - 18 - this.size(clock), 14, '#fff');
  }

  window(title, colour) {
    const { ctx } = this, { x, y, w, h } = WINDOW;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 16; this.box(x, y, w, h, colour, 12); ctx.restore();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((dot, i) => this.box(x + 16 + i * 24, y + 12, 14, 14, dot, 7));
    ctx.font = `600 19px ${UI}`; this.text(isolate(title), x + 100, y + 20, '#b8b8c0', 440);
  }

  status(left, right = '') {
    const { ctx } = this, y = WINDOW.y + WINDOW.h - 16;
    ctx.font = `500 17px ${UI}`;
    this.text(left, LEFT, y, '#9a9aa4'); this.text(right, RIGHT - this.size(right), y, '#9a9aa4');
    this.text(this.label, W / 2 - this.size(this.label) / 2, y, '#ff9f8f');
  }

  webcam() {
    const { ctx, camera } = this, { x, y, w, h } = CAM;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 14; this.box(x - 3, y - 3, w + 6, h + 6, '#55555c', 15); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
    if (camera.on) {
      const { video } = camera, vw = video.videoWidth, vh = video.videoHeight, scale = Math.max(w / vw, h / vh);
      ctx.translate(x + w, y); ctx.scale(-1, 1);                       // mirrored, as people know themselves
      ctx.drawImage(video, (vw - w / scale) / 2, (vh - h / scale) / 2, w / scale, h / scale, 0, 0, w, h);
    } else ctx.clearRect(x, y, w, h);                                  // see-through: the camera source behind the page
    ctx.restore();
  }

  // ---------- Text ----------
  rightAt(y) { return this.camera && y - LINE / 2 < CAM.y + CAM.h + 8 ? CAM.x - 22 : RIGHT; }

  // Breaks coloured parts into rows of { text, kind } words.
  wrap(parts, width) {
    const rows = [[]]; let used = 0;
    for (const { text, kind } of parts)
      for (let word of text.match(/\s+|\S+/g) ?? []) {
        let size = this.size(word);
        if (used + size > width && used > 0 && word.trim()) { rows.push([]); used = 0; }
        while (size > width) {
          const fits = Math.max(1, Math.floor(word.length * width / size) - 1);
          rows.at(-1).push({ text: word.slice(0, fits), kind }); rows.push([]);
          word = word.slice(fits); size = this.size(word);
        }
        rows.at(-1).push({ text: word, kind }); used += size;
      }
    return rows;
  }

  // The last lines that fit, wrapped narrower beside the camera. Returns [{ parts, rtl, y }].
  arrange(lines, top) {
    const space = Math.floor((END - top) / LINE) + 1, shown = [];
    const fill = (line, row) => this.wrap(line.parts, this.rightAt(top + row * LINE) - LEFT - 8);
    let first = lines.length, rows = 0;
    while (first > 0 && rows < space) rows += fill(lines[--first], 0).length;             // worked out at the narrow width: never too many
    for (; first < lines.length; first++) for (const parts of fill(lines[first], shown.length)) shown.push({ parts, rtl: lines[first].rtl });
    return shown.slice(-space).map((row, i) => ({ ...row, y: top + i * LINE }));
  }

  // Draws rows and the cursor after the last one.
  page(lines, top) {
    const { ctx } = this;
    ctx.font = CODE;
    let x = LEFT, y = top, rtl = false;
    for (const row of this.arrange(lines, top)) {
      ({ y, rtl } = row);
      const right = Math.min(this.rightAt(y), RIGHT);
      ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = rtl ? 'right' : 'left';
      x = rtl ? right : LEFT;
      for (const { text, kind } of row.parts) {
        this.text(text, x, y, COLOURS[kind]);
        x += (rtl ? -1 : 1) * this.size(text);
      }
    }
    ctx.direction = 'ltr'; ctx.textAlign = 'left';
    if (this.steady) this.box(rtl ? x - 5 : x + 2, y - 15, 3, 30, '#fff');
  }

  // An Arabic line of code or text: coloured word by word, right to left.
  arabic(line) {
    let quoted = false;
    const parts = (line.match(/\s+|\S+/g) ?? []).map(text => {
      const bare = text.replace(MARKS, '').replace(/[.:،؛]+$/, ''), string = quoted || text.includes('«');
      if (text.includes('«') || text.includes('»')) quoted = text.lastIndexOf('«') > text.lastIndexOf('»');
      return { text, kind: string ? 'string' : YASIN.has(bare) ? 'keyword' : /^و?[٠-٩\d]+$/.test(bare) ? 'number' : 'text' };
    });
    return { parts, rtl: true };
  }

  // ---------- Windows ----------
  editor(mac, now) {
    this.window(mac.path, '#1f1f24');
    const language = languageOf(mac.path), lines = [];
    let open = false;
    for (const line of mac.lines) {
      if (language.prose && ARABIC.test(line)) { lines.push(this.arabic(line)); continue; }
      const { parts, open: next } = highlight(line, language, open);
      open = next; lines.push({ parts, rtl: !line && language.prose && mac.path.endsWith('.يس') });
    }
    this.page(lines, TOP);
    const saved = now < mac.savedUntil ? 'Saved' : `Ln ${mac.lines.length}, Col ${mac.lines.at(-1).length + 1}`;
    this.status(saved, mac.total ? (100 * mac.done / mac.total).toFixed(1) + '%' : '');
  }

  shell(mac) {
    this.window('Terminal', '#17171b');
    const mine = text => text.replace(/^[A-Z]:\\([^>]*)>/, (_, folder) => `${folder.toLowerCase() || '~'} % `);      // the DOS prompt, as a Mac says it
    const lines = [...mac.shellLines.slice(-40), mac.prompt + mac.input].map(line => {
      const text = mine(line), prompt = text !== line ? text.match(/^.*? % /)[0] : '';
      if (!prompt && ARABIC.test(text) && text.search(ARABIC) < (text.search(/[A-Za-z]/) + 1 || Infinity)) return { parts: [{ text, kind: 'text' }], rtl: true };
      return { parts: [{ text: prompt, kind: 'name' }, { text: text.slice(prompt.length), kind: 'text' }] };
    });
    this.page(lines, TOP);
    this.status('zsh');
  }

  // The real terminal, drawn as on the PC (882 wide, its last row at 740) and made to fit this window.
  terminal(mac) {
    const { ctx } = this, small = 0.87, { x, y, w, h } = WINDOW;
    this.window('Terminal', '#050505');
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + TITLE, w, h - TITLE - 12); ctx.clip();
    ctx.translate((W - 882 * small) / 2, y + h - 10 - 744 * small); ctx.scale(small, small);
    drawTerminal(ctx, mac.terminal, this.steady); ctx.restore();
  }

  film(mac, now) {
    this.window('Yasin', '#000010');
    this.ctx.font = CODE;
    drawFilm(this.ctx, mac.film, now, { left: 40, top: WINDOW.y + TITLE + 4, space: 495, gap: 34, letters: 38, wall: false });
  }

  files(mac) {
    this.window('Project', '#1f1f24');
    const { ctx } = this, space = Math.floor((END - TOP) / LINE) + 1, first = Math.max(0, Math.min(mac.current - 4, mac.list.length - space));
    ctx.font = CODE;
    mac.list.slice(first, first + space).forEach(({ path, done }, i) => {
      const y = TOP + i * LINE, here = first + i === mac.current, right = this.rightAt(y);
      if (here) this.box(20, y - LINE / 2, right - 14, LINE, '#0a63d6', 7);
      this.text(done ? '✓' : '·', LEFT, y, here ? '#fff' : '#28c840');
      this.text(isolate(path), LEFT + 34, y, here || !done ? '#fff' : '#9a9aa4', right - LEFT - 40);
    });
    this.status(`${mac.current + 1} of ${mac.list.length}`);
  }

  browser({ page: { look, since } }, now) {
    const page = pageOf(look), passed = now - since, loaded = Math.min(1, passed / page.loading), y = WINDOW.y + TITLE + 4, h = WINDOW.h - TITLE - 4;
    this.window(page.url, '#2a2a30');
    this.box(WINDOW.x, y, 560, h, '#fff');
    const down = Math.min(page.last, Math.max(0, passed - page.loading - page.reading) / 1000 * page.scroll);
    if (loaded > 0.3) this.ctx.drawImage(page.picture, 0, Math.round(down), 520, h, WINDOW.x + 20, y, 520, h);
    if (loaded < 1) this.box(WINDOW.x, y - 3, 560 * loaded, 3, '#0a84ff');
  }
}
