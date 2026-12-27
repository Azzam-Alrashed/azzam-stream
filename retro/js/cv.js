// A CV on two loose sheets of paper, held by a clip. They sail down onto the desk, each is picked up and read from top to bottom, close
// enough for a phone, and the reader marks it with a pen. The last thing written is the verdict. The words are in cv-pages.js.
// Everything follows from t, the ms since the scene began; stage.js calls draw().
import { PEN, REDPEN, HAND } from './book.js';
import { HEAD, PROFILE, SKILLS, PROJECTS, JOBS, SCHOOL, PEOPLE, VERDICT } from './cv-pages.js';
const W = 900, H = 1273, LEFT = 60, RIGHT = W - 60;                        // a sheet of A4, in its own units; its picture is twice as fine
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif', BLUE = '#1f5fe0', INK = '#17171a', GREY = '#5c6270';
const CLOSE = 1.17, EYE = 800;                                            // how large a sheet is while it is read, and the height on the picture that is read
export const LENGTH = 41000;
const LAND = 1100, UP = [2100, 3100], SWAP = [18600, 19900], BACK = [35800, 37000], LEAVE = [39400, 40800];
// Where the sheets lie on the desk: the corners from the top left, clockwise.
const LIES = [[[286, 1574], [722, 1560], [806, 1858], [226, 1876]], [[330, 1556], [768, 1576], [842, 1878], [262, 1862]]];

const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, p) => a + (b - a) * p;
const part = (t, [from, to]) => { const p = clamp((t - from) / (to - from)); return p * p * (3 - 2 * p); };
const blend = (a, b, p) => a.map(([x, y], i) => [mix(x, b[i][0], p), mix(y, b[i][1], p)]);
const CORNERS = [[0, 0], [W * 2, 0], [W * 2, H * 2], [0, H * 2]];

// ---------- The printed sheets ----------
// Each gives back its picture and where things are on it, for the eye and the pen: { x, y, w } with y the middle of the line.
function sheetOf(make) {
  const picture = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 2 }), ctx = picture.getContext('2d'), at = {};
  ctx.scale(2, 2); ctx.textBaseline = 'middle'; ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) { ctx.fillStyle = i % 2 ? 'rgba(90,80,60,.035)' : 'rgba(255,255,255,.5)'; ctx.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1); }
  const text = (words, x, y, size, ink = INK, look = '', wide = RIGHT - x) => { ctx.font = `${look} ${size}px ${SANS}`; ctx.fillStyle = ink; ctx.fillText(words, x, y, wide); return Math.min(wide, ctx.measureText(words).width); };
  const right = (words, y, size) => { ctx.textAlign = 'right'; text(words, RIGHT, y, size, GREY, '', 300); ctx.textAlign = 'left'; };
  const heading = (words, y) => { ctx.letterSpacing = '3px'; const w = text(words, LEFT, y, 21, BLUE, 'bold'); ctx.letterSpacing = '0px'; ctx.fillStyle = '#d5d8df'; ctx.fillRect(LEFT + w + 12, y, RIGHT - LEFT - w - 12, 2); at[words] = { x: LEFT, y, w }; return y + 38; };
  const wrap = (words, x, y, size, step, ink) => {                       // gives back the middle of the last line and how long that line is
    let line = ''; ctx.font = `${size}px ${SANS}`;
    for (const word of words.split(' ')) { if (line && ctx.measureText(`${line} ${word}`).width > RIGHT - x) { text(line, x, y, size, ink); y += step; line = word; } else line = line ? `${line} ${word}` : word; }
    return { x, y, w: text(line, x, y, size, ink) };
  };
  const entry = ([name, what, when, did], y, between) => {
    const w = text(name, LEFT, y, 27, INK, 'bold'), more = what ? text(between + what, LEFT + w, y, 24, GREY) : 0;
    right(when, y, 21); at[name] = { x: LEFT, y, w, end: LEFT + w + more };
    return wrap(did, LEFT, y + 34, 23, 30, '#2b2c31').y;
  };
  make({ ctx, text, right, heading, wrap, entry, at });
  return { picture, at, done: 0 };
}

const first = () => sheetOf(({ ctx, text, heading, wrap, entry, at }) => {
  text(HEAD.name, LEFT, 78, 62, INK, 'bold'); text(HEAD.job, LEFT, 130, 27, BLUE, 'bold'); text(HEAD.place, LEFT, 168, 21, GREY); text(HEAD.links, LEFT, 197, 21, GREY);
  ctx.fillStyle = INK; ctx.fillRect(LEFT, 220, RIGHT - LEFT, 6);
  let { y, w } = wrap(PROFILE, LEFT, heading('PROFILE', 256), 25, 33); at.profile = { x: LEFT, y, w };
  y = heading('TECHNICAL SKILLS', y + 48);
  for (const [name, what] of SKILLS) { text(name, LEFT, y, 24, INK, 'bold'); at[name] = { x: 250, y, w: text(what, 250, y, 24) }; y += 35; }
  y = heading('SELECTED PROJECTS', y + 16);
  for (const project of PROJECTS) y = entry(project, y, ' — ') + 44;
});

const second = () => sheetOf(({ text, heading, entry, at }) => {
  let y = heading('EXPERIENCE', 64);
  for (const job of JOBS) y = entry(job, y, ' · ') + 44;
  for (const [name, list] of [['EDUCATION & CERTIFICATIONS', SCHOOL], ['LEADERSHIP & COMMUNITY', PEOPLE]]) {
    y = heading(name, y + 6);
    for (const line of list) { text('•', LEFT, y, 24, BLUE); at[line] = { x: LEFT + 22, y, w: text(line, LEFT + 22, y, 23) }; y += 34; }
  }
  at.end = { x: LEFT, y, w: 0 };
});

// ---------- The pen ----------
const shaky = much => (Math.random() - 0.5) * much;
// A mark is what the pen does from `from`, for `ms`: strokes (lists of points) or words. All of it is decided at the start, so it never trembles.
const line = (x, y, w) => Array.from({ length: 13 }, (_, i) => [x + w * i / 12, y + 3 * Math.sin(i / 3) + shaky(2)]);
const ring = ({ x, y, w }, tall = 19) => Array.from({ length: 64 }, (_, i) => { const a = -2.4 + i * 0.2, grow = 1 + 0.0012 * i; return [x + w / 2 + (w / 2 + 8) * grow * Math.cos(a), y + tall * grow * Math.sin(a)]; });
const star = (x, y, r) => [0, 2, 4, 1, 3, 0].map(i => [x + r * Math.sin(i * 1.2566), y - r * Math.cos(i * 1.2566)]);
const tick = (x, y) => [[x, y], [x + 9, y + 13], [x + 30, y - 18]];
const strokes = (from, ms, ink, ...lines) => ({ from, ms, ink, lines, wide: 4 });
const words = (from, text, x, y, size, ink, lean = -0.04) => ({ from, ms: 70 * text.length + 200, ink, text, x, y, size, lean });

function marksOnFirst(at) {
  const skill = at['AI & Agents'], yasin = at.Yasin, caocap = at.CAOCAP, card = at.Mudaqish, aqra = at.Aqra;
  return [
    strokes(4600, 700, REDPEN, line(LEFT, 111, 500)),
    words(5600, 'nice to meet you', 618, 90, 29, PEN, -0.06),
    strokes(8300, 400, PEN, tick(208, at.Languages.y)), strokes(8900, 400, PEN, tick(208, skill.y)),
    words(9400, 'agents!', skill.x + skill.w + 18, skill.y, 32, PEN),
    strokes(12000, 400, PEN, tick(caocap.end + 14, caocap.y)),
    strokes(13000, 900, REDPEN, star(30, yasin.y, 20)), strokes(14000, 600, REDPEN, line(LEFT, yasin.y + 17, yasin.w)),
    words(14700, 'wow!', yasin.end + 26, yasin.y, 38, REDPEN, -0.08),
    words(16700, 'it bluffs?!', card.end + 20, card.y, 32, PEN), strokes(17700, 400, PEN, tick(aqra.end + 14, aqra.y)),
  ];
}
function marksOnSecond(at) {
  const cto = at['Chief Technology Officer'], teach = at['Mobile Developer & Instructor'], prize = at[SCHOOL[3]], ted = at[PEOPLE[0]], low = at.end.y + 78;
  return [
    strokes(21400, 1200, REDPEN, ring(cto)), words(22800, 'CTO', cto.end + 28, cto.y - 2, 36, REDPEN, -0.06),
    strokes(26600, 700, PEN, line(LEFT, teach.y + 18, teach.w)),
    strokes(29200, 900, REDPEN, star(30, prize.y, 20)), strokes(30500, 700, PEN, line(ted.x, ted.y + 16, 160)),
    words(31300, 'can talk too', ted.x + ted.w + 14, ted.y, 28, PEN),
    { ...words(33100, VERDICT, 215, low, 124, REDPEN, -0.07), ms: 1500 }, strokes(34700, 800, REDPEN, line(215, low + 58, 500), line(245, low + 74, 440)),
  ];
}

// Draws one mark as far as it is done, 0 to 1. Gives back where the pen is.
function write(ctx, mark, far) {
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = mark.ink;
  let tip;
  if (mark.text) {
    ctx.translate(mark.x, mark.y); ctx.rotate(mark.lean); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `bold ${mark.size}px ${HAND}`;
    const shown = mark.text.slice(0, Math.ceil(mark.text.length * far)), long = ctx.measureText(shown).width;
    ctx.fillText(shown, 0, 0); tip = [mark.x + long * Math.cos(mark.lean), mark.y + long * Math.sin(mark.lean) + mark.size * 0.25 * Math.sin(far * 40)];
  } else {
    const sizes = mark.lines.map(points => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0));
    let left = far * sizes.reduce((a, b) => a + b, 0); ctx.lineWidth = mark.wide;
    for (const points of mark.lines) {
      if (left <= 0) break;
      ctx.beginPath(); ctx.moveTo(...points[0]); tip = points[0];
      for (let i = 1; i < points.length && left > 0; i++) { const [a, b] = points[i - 1], [c, d] = points[i], long = Math.hypot(c - a, d - b), p = Math.min(1, left / long); tip = [mix(a, c, p), mix(b, d, p)]; ctx.lineTo(...tip); left -= long; }
      ctx.stroke();
    }
  }
  ctx.restore(); return tip;
}

function penAt(ctx, x, y, ink) {                                          // the pen itself; x, y: its point
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.75); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#c9ced3'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, 34); ctx.lineTo(-10, 34); ctx.fill();
  const body = ctx.createLinearGradient(-14, 0, 14, 0); body.addColorStop(0, '#15161a'); body.addColorStop(0.35, '#5a5e68'); body.addColorStop(1, '#101114');
  ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-13, 32, 26, 230, 6); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = ink; ctx.fillRect(-13, 232, 26, 20); ctx.fillStyle = '#d7dbe0'; ctx.fillRect(4, 150, 6, 84); ctx.restore();
}

function clip(ctx, x, y, lean) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 4; ctx.strokeStyle = '#c3c9d1'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-9, 18); ctx.lineTo(-9, -20); ctx.arc(0, -20, 9, Math.PI, 0); ctx.lineTo(9, 30); ctx.arc(-3, 30, 12, 0, Math.PI); ctx.lineTo(-15, -26); ctx.stroke(); ctx.restore();
}

// ---------- The scene ----------
export class CV {
  constructor() {
    this.sheets = [first(), second()];
    this.sheets[0].marks = marksOnFirst(this.sheets[0].at); this.sheets[1].marks = marksOnSecond(this.sheets[1].at);
    const [a, b] = this.sheets.map(sheet => sheet.at), middle = (from, to) => (from.y + to.y) / 2;
    CV.pen = this.sheets.flatMap(sheet => sheet.marks.map(({ from, ms }) => [from, ms]));
    // Where the eye is: from this moment on it looks at this height of the sheet.
    this.eye = [
      [[0, 300], [6900, middle(a['TECHNICAL SKILLS'], a.Practices)], [10700, middle(a.CAOCAP, a.Mudaqish)], [15500, middle(a.Mudaqish, a.Aqra)]],
      [[0, 300], [24400, middle(b['Technical Advisor'], b['Mobile Developer & Instructor'])], [28000, middle(b['EDUCATION & CERTIFICATIONS'], b[PEOPLE[2]])], [32000, b.end.y - 40]],
    ];
  }

  // Finished marks go into the sheet's picture, so only the one being written is drawn every time. Gives back that one, or nothing.
  ink(sheet, t) {
    while (sheet.marks[sheet.done] && t >= sheet.marks[sheet.done].from + sheet.marks[sheet.done].ms) write(sheet.picture.getContext('2d'), sheet.marks[sheet.done++], 1);
    const mark = sheet.marks[sheet.done]; return mark && t >= mark.from ? mark : null;
  }

  // The corners of a sheet that is held up: the height y of the sheet is at `eye` on the picture.
  held(y, size, eye, sway) { return [[0, 0], [W, 0], [W, H], [0, H]].map(([a, b]) => [540 + (a - W / 2) * size - (b - y) * sway, eye + (b - y) * size + (a - W / 2) * sway]); }

  // lay: Stage.sheet, which puts a picture on any four corners.
  draw(ctx, t, lay) {
    const away = part(t, LEAVE), swap = part(t, SWAP), back = part(t, BACK);
    const up = [part(t, UP) * (1 - swap), part(t, [SWAP[0] + 500, SWAP[1] + 500])];
    // Which one is in front changes when the first is still held up, clear of the other, so nobody sees it.
    for (const i of t < SWAP[0] ? [1, 0] : [0, 1]) {
      const sheet = this.sheets[i], mark = this.ink(sheet, t), stops = this.eye[i];
      let y = stops[0][1]; for (const [when, next] of stops.slice(1)) y = mix(y, next, part(t, [when, when + 1000]));
      const size = i ? mix(CLOSE, 0.86, back) : CLOSE, near = this.held(i ? mix(y, H / 2, back) : y, size, i ? mix(EYE, 900, back) : EYE, 0.006 * Math.sin(t / 1700));
      // It sails down from side to side, the second sheet just behind the first.
      const fall = clamp(t / LAND), air = 1 - fall, swing = 150 * air * Math.sin(fall * 9 + i * 0.12), rock = 90 * air * Math.cos(fall * 9 + i * 0.12);
      const lies = LIES[i].map(([x, down], n) => [x + swing, down - 1900 * air * (1 + 0.3 * fall) + (n === 0 || n === 3 ? rock : -rock)]);
      const at = blend(lies, near, up[i]).map(([x, down]) => [x, down - 120 * Math.sin(Math.PI * up[i]) + 1700 * away * away]);
      this.shadow(ctx, at, 10 + 26 * up[i]);
      if (up[i] < 1) { lay(sheet.picture, CORNERS, at); if (i === 0 && t < 2100) this.hold(ctx, at, t); continue; }
      ctx.save(); ctx.transform((at[1][0] - at[0][0]) / W, (at[1][1] - at[0][1]) / W, (at[3][0] - at[0][0]) / H, (at[3][1] - at[0][1]) / H, ...at[0]);
      ctx.drawImage(sheet.picture, 0, 0, W, H);
      if (mark) penAt(ctx, ...(write(ctx, mark, clamp((t - mark.from) / mark.ms)) ?? (mark.lines ? mark.lines[0][0] : [mark.x, mark.y])), mark.ink);
      ctx.restore();
    }
  }

  // The clip holds both sheets until they are picked up; then it slides off.
  hold(ctx, at, t) { const off = part(t, [1600, 2100]); ctx.globalAlpha = 1 - off; clip(ctx, mix(at[0][0], at[1][0], 0.14) - 110 * off, at[0][1] + 8 - 30 * off, -0.12 - off); ctx.globalAlpha = 1; }

  shadow(ctx, at, far) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = far * 1.6; ctx.shadowOffsetY = far * 0.6; ctx.fillStyle = '#fbfaf6';
    ctx.beginPath(); at.forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // For the sound: the moments of the scene, in ms. CV.pen is when the pen writes, [from, how long]; the constructor sets it.
  static get times() { return { LAND, UP, SWAP, BACK, LEAVE, looks: [6900, 10700, 15500, 24400, 28000, 32000] }; }
  static pen = [];
}
