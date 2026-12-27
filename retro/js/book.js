// A book that falls on the desk and opens: Warford's thick hardcover. The cover is drawn here after the real one, and the open
// pages hold our own summary, not the book's text. Its back edge is at x = 0, the pages go to x = W, and it is D thick.
// Another book extends this one with its own shape() and make(), see hacking.js.
// Everything is laid in narrow upright strips, so a page can curve out of the fold and bend while it turns.
import { PAGES } from './pages.js';
export const W = 410, H = 545;
const LEAVES = 7;
const NAVY = '#201f55';
export const INK = '#2a2622', PAPER = '#f6eedb', RED = '#a3242b', LATIN = 'Georgia, serif';
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
const clamp = v => Math.min(1, Math.max(0, v)), soft = v => { const p = clamp(v); return p * p * (3 - 2 * p); }, mix = (a, b, p) => a + (b - a) * p;

export function paint(width, height, make) {
  const picture = canvas(width * 2, height * 2), ctx = picture.getContext('2d');
  ctx.scale(2, 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; make(ctx, width, height); return picture;
}
export function write(ctx, text, x, y, size, ink, font = LATIN, wide = W - 50, look = 'bold') {
  ctx.fillStyle = ink; ctx.font = `${look} ${size}px ${font}`; ctx.fillText(text, x, y, wide);
}
// Paper with a little grain, darker towards the fold.
export function page(number, make) {
  return paint(W, H, (ctx, w, h) => {
    const left = number % 2 === 0, dark = ctx.createLinearGradient(left ? w : 0, 0, left ? 0 : w, 0);
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { ctx.fillStyle = i % 2 ? 'rgba(120,90,50,.06)' : 'rgba(255,255,255,.2)'; ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1); }
    make(ctx, w, h);
    ctx.textAlign = 'center'; if (number > 1) write(ctx, String(number), left ? 34 : w - 34, h - 26, 19, INK, LATIN, 60, '');
    [[0, 0.5], [0.05, 0.27], [0.16, 0.08], [0.32, 0]].forEach(([at, much]) => dark.addColorStop(at, `rgba(70,44,20,${much})`)); ctx.fillStyle = dark; ctx.fillRect(0, 0, w, h);
  });
}
// Lines too small to read, for pages that only pass by.
function lines(ctx, x, y, wide, many, step = 13) {
  ctx.fillStyle = 'rgba(42,38,34,.42)';
  for (let i = 0; i < many; i++) for (let at = 0, end = i === many - 1 ? wide * 0.6 : wide; at < end - 8;) { const word = Math.min(end - at, 10 + Math.random() * 34); ctx.fillRect(x + at, y + i * step, word, 3.6); at += word + 6; }
}

// The dev's own hand: ballpoint and pencil, never quite straight.
export const PEN = 'rgba(28,58,178,.9)', PENCIL = 'rgba(70,66,64,.8)', REDPEN = 'rgba(200,30,36,.88)', HAND = '"Bradley Hand", "Noteworthy", "Marker Felt", cursive';
const shaky = much => (Math.random() - 0.5) * much;
export function note(ctx, text, x, y, size = 22, ink = PEN, lean = -0.04) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.font = `bold ${size}px ${HAND}`;
  let at = 0; for (const c of text) { ctx.fillText(c, at, shaky(1.6)); at += ctx.measureText(c).width; } ctx.restore();
}
export function pen(ctx, points, ink = PEN, wide = 2.4) {                        // one stroke through these places
  ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = wide; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) { const [a, b] = points[i - 1], [c, d] = points[i], bow = Math.hypot(c - a, d - b) * 0.06; ctx.quadraticCurveTo((a + c) / 2 + shaky(bow), (b + d) / 2 + shaky(bow) - bow * 0.4, c, d); }
  ctx.stroke(); ctx.restore();
}
export function arrow(ctx, x, y, a, b, ink = PEN) {
  const way = Math.atan2(b - y, a - x), side = t => [a - 12 * Math.cos(way + t), b - 12 * Math.sin(way + t)];
  pen(ctx, [[x, y], [(x + a) / 2 + (b - y) * 0.12, (y + b) / 2 - (a - x) * 0.12], [a, b]], ink); pen(ctx, [side(0.5), [a, b], side(-0.5)], ink);
}
export function ring(ctx, x, y, a, b, ink = REDPEN) {                            // round something twice, in a hurry
  const points = []; for (let t = -0.4; t < 11.6; t += 0.4) { const grow = 1 + 0.012 * t; points.push([x + a * grow * Math.cos(t) + shaky(2), y + b * grow * Math.sin(t) + shaky(2)]); } pen(ctx, points, ink, 2.2);
}
export const under = (ctx, x, y, wide, ink = REDPEN) => { for (const k of [0, 5]) pen(ctx, [[x + k, y + k], [x + wide * 0.5, y - 2 + k + shaky(3)], [x + wide - k * 2, y + 1 + k]], ink, 2.4); };
export const star = (ctx, x, y, r, ink = REDPEN) => pen(ctx, [0, 2, 4, 1, 3, 0].map(i => [x + r * Math.sin(i * 1.2566), y - r * Math.cos(i * 1.2566)]), ink, 2.4);
const scrawl = (ctx, x, y, wide) => pen(ctx, Array.from({ length: 11 }, (_, i) => [x + wide * i / 10, y + (i % 2 ? 8 : -8)]), PEN, 2.6);      // a word he did not want after all
export function mugRing(ctx, x, y, r) {
  ctx.save(); for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(122,74,30,${0.1 + 0.05 * Math.random()})`; ctx.lineWidth = 2 + 6 * Math.random(); ctx.beginPath(); ctx.arc(x + shaky(3), y + shaky(3), r + shaky(5), Math.random() * 6, 4.2 + Math.random() * 6); ctx.stroke(); } ctx.restore();
}

// One page of the study notes (pages.js): what it is about, drawn or in few words, and what the dev scribbled on it.
const BLUE = '#2f5d8c', X = 48, WIDE = W - 2 * X, TOP = 128, TALL = 268, MONO = 'Menlo, monospace';
function fitted(ctx, text, x, y, wide, size, ink = INK, font = LATIN, look = 'bold') {
  do ctx.font = `${look} ${size}px ${font}`; while (ctx.measureText(text).width > wide && --size > 11);
  ctx.fillStyle = ink; ctx.fillText(text, x, y); return size;
}
const box = (ctx, x, y, a, b, much = 0.12, ink = BLUE) => { ctx.fillStyle = `rgba(47,93,140,${much})`; ctx.fillRect(x, y, a, b); ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.strokeRect(x, y, a, b); };
const KINDS = {
  list(ctx, on) { const step = Math.min(62, TALL / on.length); on.forEach((text, i) => { const y = TOP + step * (i + 0.5); ctx.textAlign = 'center'; fitted(ctx, String(i + 1), X + 8, y, 30, 30, RED, LATIN, ''); ctx.textAlign = 'left'; fitted(ctx, text, X + 32, y, WIDE - 32, 26); }); return TOP + step * on.length; },
  stack(ctx, on) { const h = Math.min(54, TALL / on.length); on.forEach((text, i) => { box(ctx, X, TOP + i * h, WIDE, h, 0.06 + 0.4 * i / on.length); fitted(ctx, text, W / 2, TOP + (i + 0.5) * h + 1, WIDE - 20, 26); }); return TOP + h * on.length; },
  flow(ctx, on) {
    const gap = 24, h = Math.min(58, (TALL - gap * (on.length - 1)) / on.length);
    on.forEach((text, i) => { const y = TOP + i * (h + gap); box(ctx, X, y, WIDE, h, 0.1 + 0.06 * i); fitted(ctx, text, W / 2, y + h / 2 + 1, WIDE - 20, 26); if (i < on.length - 1) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(W / 2 - 9, y + h + 5); ctx.lineTo(W / 2 + 9, y + h + 5); ctx.lineTo(W / 2, y + h + gap - 4); ctx.fill(); } });
    return TOP + on.length * (h + gap) - gap;
  },
  code(ctx, on) {
    const step = Math.min(38, (TALL - 24) / on.length), h = step * on.length + 24; ctx.fillStyle = 'rgba(42,38,34,.09)'; ctx.beginPath(); ctx.roundRect(X - 12, TOP, WIDE + 24, h, 8); ctx.fill(); ctx.fillStyle = RED; ctx.fillRect(X - 12, TOP, 4, h);
    let size = 24; ctx.textAlign = 'left'; do ctx.font = `bold ${size}px ${MONO}`; while (Math.max(...on.map(line => ctx.measureText(line).width)) > WIDE && --size > 11);
    ctx.fillStyle = INK; on.forEach((line, i) => ctx.fillText(line, X, TOP + 12 + step * (i + 0.5))); return TOP + h;
  },
  table(ctx, on) {
    const rows = on.map(row => row.split(',').map(cell => cell.trim())), many = Math.max(...rows.map(row => row.length)), h = Math.min(54, TALL / rows.length);
    ctx.font = `bold 25px ${LATIN}`; const need = Array.from({ length: many }, (_, c) => Math.max(34, ...rows.map(row => ctx.measureText(row[c] ?? '').width + 20))), all = need.reduce((a, b) => a + b); let x = X;
    need.forEach((part, c) => { const wide = part / all * WIDE; rows.forEach((row, r) => { box(ctx, x, TOP + r * h, wide, h, c ? 0.05 : 0.24); if (row[c] && row[c] !== '.') fitted(ctx, row[c], x + wide / 2, TOP + (r + 0.5) * h + 1, wide - 12, 25, c ? INK : BLUE); }); x += wide; });
    return TOP + h * rows.length;
  },
  bits(ctx, on) { const wide = WIDE / on.length; on.forEach((text, i) => { box(ctx, X + i * wide, TOP + 60, wide, 84, i % 2 ? 0.08 : 0.24); fitted(ctx, text, X + (i + 0.5) * wide, TOP + 103, wide - 8, 38); }); return TOP + 160; },
  tree(ctx, [root, leaves, words]) {
    const under = leaves.split(',').map(leaf => leaf.trim()), wide = WIDE / under.length;
    under.forEach((leaf, i) => { const x = X + (i + 0.5) * wide; ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(W / 2, TOP + 58); ctx.lineTo(x, TOP + 130); ctx.stroke(); box(ctx, x - wide / 2 + 4, TOP + 130, wide - 8, 52, 0.08); fitted(ctx, leaf, x, TOP + 157, wide - 18, 23); });
    box(ctx, W / 2 - 85, TOP + 6, 170, 52, 0.3); fitted(ctx, root, W / 2, TOP + 33, 156, 27); fitted(ctx, words, W / 2, TOP + 222, WIDE, 22, '#5d5348', LATIN, 'italic'); return TOP + 240;
  },
  gate(ctx, [name, ...rows]) {
    const x = X + 26, y = TOP + 70, down = y + 90; ctx.strokeStyle = BLUE; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(47,93,140,.16)'; ctx.beginPath();
    if (/AND/.test(name)) { ctx.moveTo(x, y); ctx.lineTo(x + 38, y); ctx.arc(x + 38, y + 45, 45, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x, down); ctx.closePath(); }
    else { ctx.moveTo(x - 6, y); ctx.quadraticCurveTo(x + 52, y, x + 84, y + 45); ctx.quadraticCurveTo(x + 52, down, x - 6, down); ctx.quadraticCurveTo(x + 18, y + 45, x - 6, y); ctx.closePath(); }
    ctx.fill(); ctx.stroke(); ctx.beginPath(); if (name === 'XOR') { ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x + 6, y + 45, x - 18, down); }
    for (const at of [y + 24, y + 66]) { ctx.moveTo(X - 14, at); ctx.lineTo(x + (/AND/.test(name) ? 0 : 3), at); } const out = x + 84 + (name === 'NAND' ? 14 : 0); ctx.moveTo(out, y + 45); ctx.lineTo(out + 22, y + 45); ctx.stroke();
    if (name === 'NAND') { ctx.beginPath(); ctx.arc(x + 91, y + 45, 7, 0, 7); ctx.stroke(); } fitted(ctx, name, x + 36, down + 32, 120, 28, BLUE);
    ['a b out', ...rows].forEach((row, r) => row.split(' ').forEach((cell, c) => { box(ctx, 216 + c * 49, TOP + r * 50, 49, 50, r ? 0.04 : 0.26); fitted(ctx, cell, 240 + c * 49, TOP + 26 + r * 50, 42, 25, c === 2 && r ? RED : INK); }));
    return TOP + 250;
  },
};
export function study(number, { chapter, title, kind, on, blue, red }) {
  return page(number, (ctx, w) => {
    write(ctx, chapter, w / 2, 34, 13, RED); const size = fitted(ctx, title, w / 2, 84, w - 72, 44); const long = ctx.measureText(title).width;
    const low = KINDS[kind](ctx, on), style = number % 5, hand = (text, x, y, big, ink, lean) => { ctx.font = `bold ${big}px ${HAND}`; note(ctx, text, x, y, Math.floor(Math.min(big, big * (w - x - 30) / ctx.measureText(text).width)), ink, lean); };
    if (style === 0) mugRing(ctx, 96 + number % 3 * 90, 330, 54); if (style === 1) star(ctx, 28, 60, 13); if (style < 3) under(ctx, w / 2 - long / 2 + 6, 84 + size * 0.55, long - 14); if (style === 3) ring(ctx, w / 2, 84, long / 2 + 10, size * 0.62);
    const y = Math.min(low + 34, 432), x = 74 + number * 17 % 34; hand(blue, x, y, 25, PEN, -0.03); arrow(ctx, x - 8, y + 2, x - 24, low + 7);
    hand(red, 58 + number * 23 % 46, y + 44, 26, REDPEN, 0.02 - number % 3 * 0.02); if (number % 4 === 0) under(ctx, 70, y + 62, 150);
  });
}

const MARKED = [[78, 214, 272], [78, 286, 294], [78, 358, 302], [78, 430, 246]];           // what the marker goes over on page 4: x, y, how far

export class Book {
  constructor() {
    Object.assign(this, this.shape());
    const cut = across => paint(across, H, (ctx, w, h) => {               // hundreds of pages, seen from the side
      ctx.fillStyle = '#e9dfc6'; ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 1.1) { ctx.fillStyle = `rgba(92,72,42,${0.08 + 0.34 * Math.random() ** 2})`; ctx.fillRect(x, 0, 0.6, h); }
      for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(70,50,25,.3)'; ctx.fillRect(Math.random() * w, 0, 1, h); }      // where the pages part a little
    });
    this.edge = cut(this.deep);
    this.front = page(3, (ctx, w) => { ctx.fillStyle = 'rgba(42,38,34,.7)'; ctx.fillRect(48, 58, 190, 13); lines(ctx, 48, 96, w - 96, 12); lines(ctx, 48, 270, w - 96, 15); });
    this.back = page(2, (ctx, w) => { lines(ctx, 48, 60, w - 96, 9); ctx.strokeStyle = 'rgba(42,38,34,.45)'; ctx.lineWidth = 2; ctx.strokeRect(96, 200, w - 192, 110); lines(ctx, 48, 342, w - 96, 10); });
    this.first3 = this.make(); this.left = this.first3[0][0]; this.drawn = new Map(); this.count = 3 + this.notes.length / 2;
    this.work = canvas(W * 2, H * 2);
  }

  // What is different from book to book. deep: how thick it is. over: how far the cover stands out past the pages. board: how thick
  // the cover is. cloth, rim: the colours of its inside and its edge. marked: what the marker goes over on page 4. notes: from page 10 on
  shape() { return { deep: 128, over: 9, board: 6, cloth: NAVY, rim: '#0f0e2c', marked: MARKED, notes: PAGES }; }

  // Draws the cover, spine, inside and first, and gives back pages 4 to 9, two by two.
  make() {
    const { deep: D, over: OVER } = this;
    this.cover = paint(W + OVER, H + 2 * OVER, (ctx, w, h) => {
      const fill = (ink, x, y, a, b) => { ctx.fillStyle = ink; ctx.fillRect(x, y, a, b); };
      const down = (from, to, ...inks) => { const g = ctx.createLinearGradient(0, from, 0, to); inks.forEach((ink, i) => g.addColorStop(i / (inks.length - 1), ink)); return g; };
      fill(down(0, 330, '#1d1a4d', '#47286f', '#8a5384', '#d9c9a4'), 0, 0, w, 330);                                    // the evening sky
      ctx.strokeStyle = 'rgba(20,12,40,.4)'; ctx.lineWidth = 1.5;                                                      // a circuit, faint in the sky
      for (const [x, y, a, b] of [[70, 128, 62, 14], [66, 152, 62, 14], [150, 168, 54, 14], [250, 190, 60, 14]]) { ctx.strokeRect(x, y, a, b); ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x - 26, y + 7); ctx.lineTo(x - 26, y + 80); ctx.moveTo(x + a, y + 7); ctx.lineTo(x + a + 20, y + 7); ctx.lineTo(x + a + 20, y + 60); ctx.stroke(); }
      ctx.fillStyle = '#5c4a35'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(w / 2, 272, w, 296); ctx.lineTo(w, 390); ctx.lineTo(0, 390); ctx.fill();      // hills
      // The bridge: three rows of arches, smaller and smaller into the distance. The openings are cut out of its own picture.
      const bridge = canvas(w * 2, h * 2), c = bridge.getContext('2d'); c.scale(2, 2);
      const slope = (x, left, right) => left + (right - left) * x / w;
      const stone = c.createLinearGradient(0, 200, 0, 385); stone.addColorStop(0, '#8d4a32'); stone.addColorStop(0.45, '#c9803f'); stone.addColorStop(1, '#f0b040');
      c.fillStyle = stone; c.beginPath(); c.moveTo(0, 196); c.lineTo(w, 268); c.lineTo(w, 352); c.lineTo(0, 384); c.fill();
      c.globalCompositeOperation = 'destination-out';
      const row = (many, top, bottom, thick) => { for (let i = 0, x = -14; i < many && x < w; i++) { const wide = slope(x, 1.25, 0.55) * w / many * 1.12, gap = wide * thick, r = (wide - gap) / 2, t = slope(x, ...top), b = slope(x, ...bottom); c.beginPath(); c.moveTo(x, b); c.lineTo(x, t + r); c.arc(x + r, t + r, r, Math.PI, 0); c.lineTo(x + 2 * r, b); c.fill(); x += wide; } };
      row(15, [205, 272], [222, 279], 0.35); row(6, [232, 283], [292, 309], 0.22); row(5, [306, 317], [384, 352], 0.24);
      c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 3 ? '70,30,20' : '255,220,140'},${0.05 + 0.13 * Math.random()})`; c.fillRect(Math.random() * w, 190 + Math.random() * 200, 3 + Math.random() * 9, 1.5); }      // old stones
      c.strokeStyle = 'rgba(80,36,20,.6)'; c.lineWidth = 3; for (const [l, r] of [[225, 281], [298, 312]]) { c.beginPath(); c.moveTo(0, l); c.lineTo(w, r); c.stroke(); }
      ctx.drawImage(bridge, 0, 0, w, h);
      ctx.fillStyle = down(350, h, '#d9a03c', '#b8742e', '#7a3328', '#4a2030'); ctx.beginPath(); ctx.moveTo(0, 378); ctx.lineTo(w, 346); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();      // dry ground
      for (let i = 0; i < 900; i++) { const y = 372 + Math.random() * (h - 372); ctx.fillStyle = ['rgba(255,205,110,.2)', 'rgba(60,24,20,.26)', 'rgba(190,70,40,.22)'][i % 3]; ctx.fillRect(Math.random() * w, y, (y - 340) / 9 * (0.5 + Math.random()), 1 + (y - 350) / 80); }
      ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowOffsetX = ctx.shadowOffsetY = 5; ctx.shadowBlur = 6;
      write(ctx, 'J. Stanley Warford', w - 150, 40, 26, '#fff', LATIN); ctx.textAlign = 'right';
      write(ctx, 'Computer', w - 24, 88, 66, '#f3cf3a', LATIN); write(ctx, 'Systems', w - 24, 146, 66, '#f3cf3a', LATIN); write(ctx, 'F I F T H   E D I T I O N', w - 26, 189, 17, '#fff', LATIN);
      ctx.shadowColor = 'transparent'; fill('rgba(0,0,0,.28)', 20, 0, 5, h);                                             // the fold
    });
    this.spine = paint(D, H + 2 * OVER, (ctx, w, h) => {
      const round = ctx.createLinearGradient(0, 0, w, 0); round.addColorStop(0, '#0d0c26'); round.addColorStop(0.45, '#34327a'); round.addColorStop(1, '#141336');
      ctx.fillStyle = round; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#f3cf3a'; for (const y of [34, 42, h - 45, h - 37]) ctx.fillRect(0, y, w, 3);
      ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI / 2); write(ctx, 'Computer Systems', 0, -16, 44, '#f3cf3a', LATIN, h - 130); write(ctx, 'W A R F O R D', 0, 30, 21, '#fff');
    });
    this.inside = paint(W + OVER, H + 2 * OVER, (ctx, w, h) => {          // the cover from inside: its cloth, and paper on it
      ctx.fillStyle = NAVY; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#e8dfca'; ctx.fillRect(11, 11, w - 11, h - 22);
      const dark = ctx.createLinearGradient(w, 0, w - 90, 0); dark.addColorStop(0, 'rgba(50,30,20,.5)'); dark.addColorStop(1, 'rgba(50,30,20,0)'); ctx.fillStyle = dark; ctx.fillRect(0, 0, w, h);
    });
    this.first = page(1, (ctx, w) => { write(ctx, 'Computer Systems', w / 2, 180, 40, INK); write(ctx, 'FIFTH EDITION', w / 2, 220, 15, RED); write(ctx, 'J. Stanley Warford', w / 2, 330, 22, INK, LATIN, w, 'italic'); });
    const left = page(4, (ctx, w) => {
      write(ctx, 'CHAPTER 1   COMPUTER SYSTEMS', w / 2, 34, 13, RED); write(ctx, 'Abstraction', w / 2, 92, 58, INK);
      write(ctx, 'show what matters, hide the rest', w / 2, 142, 21, '#5d5348', LATIN, w - 60, 'italic');
      ctx.fillStyle = RED; ctx.fillRect(w / 2 - 26, 168, 52, 2.5);
      ['Hide the details', 'Give it an outline', 'Pass orders down', 'Split it smaller'].forEach((text, i) => {
        const y = MARKED[i][1]; write(ctx, String(i + 1), 50, y, 42, RED, LATIN, 60, ''); ctx.textAlign = 'left'; write(ctx, text, 82, y, 32, INK, LATIN, w - 112); ctx.textAlign = 'center';
      });
      note(ctx, 'like a metro map!', 128, 246, 21); note(ctx, '= table of contents', 116, 318, 21); note(ctx, 'boss > team > me :(', 118, 390, 21); note(ctx, 'divide & conquer', 124, 463, 21);
      arrow(ctx, 122, 247, 98, 236); star(ctx, 30, 48, 15); under(ctx, 62, 122, 290);
      write(ctx, 'our summary, in our own words', w / 2 + 14, 504, 15, '#8a7d68', LATIN, w, 'italic');
    });
    const right = page(5, (ctx, w) => {
      write(ctx, 'THREE WAYS TO DRAW IT', w / 2, 34, 13, RED);
      const blue = '#2f5d8c', box = (x, y, a, b, much) => { ctx.fillStyle = `rgba(47,93,140,${much})`; ctx.fillRect(x, y, a, b); ctx.strokeStyle = blue; ctx.lineWidth = 2.5; ctx.strokeRect(x, y, a, b); };
      const name = (text, more, y) => { ctx.textAlign = 'left'; write(ctx, text, 226, y - 12, 32, INK, LATIN, 150); write(ctx, more, 226, y + 20, 17, '#5d5348', LATIN, 160, 'italic'); ctx.textAlign = 'center'; };
      [0.42, 0.26, 0.1].forEach((much, i) => box(52, 72 + i * 40, 146, 40, much)); name('Levels', 'one on another', 132);
      box(52, 226, 146, 122, 0.08); box(66, 240, 118, 34, 0.24); box(66, 286, 118, 48, 0.2); box(82, 297, 86, 25, 0.42); name('Nesting', 'one in another', 287);
      ctx.strokeStyle = blue; ctx.lineWidth = 2.5; ctx.beginPath(); for (const x of [70, 125, 180]) { ctx.moveTo(125, 394); ctx.lineTo(x, 466); } ctx.stroke();
      for (const [x, y, much] of [[125, 394, '#6f93b5'], [70, 466, '#dfe3df'], [125, 466, '#dfe3df'], [180, 466, '#dfe3df']]) { ctx.fillStyle = much; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill(); ctx.stroke(); }
      name('Tree', 'one above many', 432); mugRing(ctx, 318, 224, 62);
      note(ctx, 'like a cake', 232, 184, 22); note(ctx, 'russian dolls!', 226, 340, 22); ring(ctx, 125, 394, 25, 23); note(ctx, 'root is on TOP?!', 186, 380, 21, REDPEN); arrow(ctx, 184, 382, 157, 391, REDPEN);
      note(ctx, 'leaves', 210, 494, 21, PENCIL); arrow(ctx, 206, 496, 186, 485, PENCIL);
    });
    const word = (ctx, text, x, y, size = 24, ink = INK, look = 'bold') => write(ctx, text, x, y, size, ink, LATIN, 330, look);
    const art = page(6, (ctx, w) => {
      word(ctx, 'ABSTRACTION IN ART', w / 2, 34, 13, RED); word(ctx, 'Keep the essence', w / 2, 90, 42);
      [[130, 215], [282, 215], [130, 372], [282, 372]].forEach(([x, y], i) => {                    // the same cat, simpler each time
        ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = '#2f5d8c'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-36, 30); ctx.lineTo(-36, -40); ctx.lineTo(-14, -20); ctx.lineTo(14, -20); ctx.lineTo(36, -40); ctx.lineTo(36, 30);
        if (i < 3) ctx.quadraticCurveTo(0, 52, -36, 30); else ctx.closePath(); ctx.stroke();
        if (i < 3) for (const e of [-15, 15]) { ctx.beginPath(); ctx.arc(e, 2, 5, 0, 7); ctx.fill(); }
        if (i < 2) { ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(6, 16); ctx.lineTo(0, 23); ctx.fill(); for (const e of [-1, 1]) for (const f of [-5, 3]) { ctx.beginPath(); ctx.moveTo(e * 14, 20); ctx.lineTo(e * 50, 20 + f * 2); ctx.stroke(); } }
        if (i < 1) { ctx.lineWidth = 1.5; for (let k = 0; k < 26; k++) { const a = -30 + (k * 23) % 60, c = -12 + (k * 17) % 46; ctx.beginPath(); ctx.moveTo(a, c); ctx.lineTo(a + 3, c + 7); ctx.stroke(); } }
        ctx.restore(); word(ctx, String(i + 1), x, y + 66, 18, RED);
      });
      ring(ctx, 282, 372, 58, 56); note(ctx, 'still a cat!!', 296, 306, 22, REDPEN); note(ctx, 'too much work', 60, 142, 20); arrow(ctx, 96, 150, 112, 168);
      note(ctx, 'ME', 184, 306, 24); arrow(ctx, 182, 314, 168, 338); under(ctx, 74, 116, 262);
      word(ctx, 'fewer lines, still a cat', w / 2 + 10, 480, 20, '#5d5348', 'italic');
    });
    const outline = page(7, (ctx, w) => {
      word(ctx, 'ABSTRACTION IN WRITING', w / 2, 34, 13, RED); word(ctx, 'Headings first', w / 2, 90, 42); ctx.textAlign = 'left';
      [['Book', 60, 32], ['Chapter', 98, 28], ['Section', 136, 25], ['Paragraph', 174, 22], ['Word', 212, 20]].forEach(([text, x, size], i) => {
        const y = 170 + i * 62; if (i) { ctx.strokeStyle = '#2f5d8c'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 26, y - 44); ctx.lineTo(x - 26, y); ctx.lineTo(x - 6, y); ctx.stroke(); } word(ctx, text, x, y, size);
      }); ctx.textAlign = 'center';
      note(ctx, 'read only these', 226, 152, 23, REDPEN); note(ctx, 'before exams ;)', 234, 178, 21, REDPEN); arrow(ctx, 222, 160, 156, 170, REDPEN); pen(ctx, [[330, 200], [344, 208], [342, 236], [354, 244], [342, 252], [344, 282], [330, 290]], REDPEN);
      note(ctx, 'details...', 290, 388, 22); arrow(ctx, 296, 398, 278, 412, PEN); scrawl(ctx, 60, 438, 62); note(ctx, 'zzz', 104, 408, 24, PENCIL, -0.3);
      word(ctx, 'each level hides the next', w / 2 - 10, 480, 20, '#5d5348', 'italic');
    });
    const levels = page(8, (ctx, w) => {
      word(ctx, 'ABSTRACTION IN A COMPUTER', w / 2, 34, 13, RED); word(ctx, 'Seven levels', w / 2, 84, 42);
      ['Application', 'High-level language', 'Assembly', 'Operating system', 'Machine code', 'Microcode', 'Logic gates'].forEach((text, i) => { const y = 122 + i * 48; ctx.fillStyle = `rgba(47,93,140,${0.08 + i * 0.075})`; ctx.fillRect(52, y, w - 104, 48); ctx.strokeStyle = '#2f5d8c'; ctx.lineWidth = 2; ctx.strokeRect(52, y, w - 104, 48); word(ctx, text, w / 2, y + 25, 22); });
      under(ctx, 78, 108, 250); star(ctx, 36, 82, 18); note(ctx, 'EXAM!', 338, 58, 21, REDPEN, 0.12);
      pen(ctx, [[364, 126], [373, 136], [372, 200], [382, 214], [372, 228], [373, 304], [364, 312]]); note(ctx, 'software', 393, 252, 22, PEN, -Math.PI / 2);
      pen(ctx, [[364, 318], [373, 328], [372, 376], [382, 388], [372, 400], [373, 450], [364, 458]], REDPEN); note(ctx, 'machine', 393, 428, 22, REDPEN, -Math.PI / 2);
      note(ctx, 'users :)', 278, 146, 20); note(ctx, 'Yasin', 5, 166, 18, REDPEN, -0.1); arrow(ctx, 24, 178, 80, 194, REDPEN); note(ctx, 'ouch', 270, 243, 22); note(ctx, 'magic?', 280, 387, 20); note(ctx, '0 1 1 0', 66, 436, 22, PENCIL);
      word(ctx, 'from people down to wires', w / 2 + 10, 492, 20, '#5d5348', 'italic');
    });
    const ours = page(9, (ctx, w) => {
      word(ctx, 'OUR OWN EXAMPLE', w / 2, 34, 13, RED); word(ctx, 'Yasin', w / 2, 92, 54);
      [['An Arabic sentence', '#a3242b'], ['C code', '#2f5d8c'], ['Machine code', '#2a2622']].forEach(([text, ink], i) => { const y = 160 + i * 106; ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.strokeRect(66, y, w - 132, 60); word(ctx, text, w / 2, y + 31, 27, ink); if (i < 2) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(w / 2 - 12, y + 72); ctx.lineTo(w / 2 + 12, y + 72); ctx.lineTo(w / 2, y + 94); ctx.fill(); } });
      ring(ctx, w / 2, 190, 158, 44); note(ctx, 'we made this!', 226, 250, 23, REDPEN); arrow(ctx, 268, 238, 254, 228, REDPEN); pen(ctx, [[388, 288], [374, 272], [380, 262], [388, 270], [396, 262], [402, 272], [388, 288]], REDPEN);
      note(ctx, 'fast', 82, 298, 23); note(ctx, 'fast', 284, 294, 23); note(ctx, '01011001 11000110', 92, 456, 20, PENCIL, -0.02); mugRing(ctx, 78, 356, 54);
      word(ctx, 'you only see the top', w / 2 - 10, 490, 20, '#5d5348', 'italic');
    });
    return [[left, right], [art, outline], [levels, ours]];
  }

  // The two pages of a spread. The study notes are drawn when they are wanted, and only the last few are kept.
  spread(i) {
    if (i < 3) return this.first3[i];
    const have = this.drawn.get(i) ?? [0, 1].map(k => study(4 + 2 * i + k, this.notes[(i - 3) * 2 + k]));
    this.drawn.delete(i); this.drawn.set(i, have); if (this.drawn.size > 6) this.drawn.delete(this.drawn.keys().next().value);
    return have;
  }
  // The spread that has this page number.
  static at(number) { return Math.floor((number - 4) / 2); }

  // How a page lies: points from the fold outwards. p: 0 on the right, 1 on the left, between them it is in the air.
  curve(p, flat, lift = 0) {
    const N = 28, points = [[0, lift, 0]], air = Math.sin(Math.PI * p);
    for (let i = 1; i <= N; i++) {
      const u = (i - 0.5) / N, rest = flat * (0.95 * Math.exp(-u * 7) - 0.17 * u), way = mix(rest, Math.PI - rest, p) - air * (0.95 * (u - 0.25) - 0.35 * u * u), [x, z] = points.at(-1);
      points.push([x + W / N * Math.cos(way), z + W / N * Math.sin(way), way]);
    }
    return points;
  }

  // x, y: where it stands on the page. turn: to the side. open: the cover, 0 to 1. flip: the first pages going over, 0 to 1.
  // size: 1 = as it is. gleam: light running over the cover, 0 to 1. marked: how much the marker has done, 0 to 4.
  // shadow: false while it is in the air. spread: which two pages are open: [from, to, how far it is on the way, 0 to 1]
  draw(ctx, { x, y, turn, open, flip, size, gleam = 0, marked = 0, spread: [was, will, way] = [0, 0, 1], shadow = true }) {
    const { deep: D, over: OVER, board, cloth, rim: dye, marked: MARKED } = this;
    const from = Math.min(was, will), next_ = Math.max(was, will), over_ = was <= will ? way : 1 - way, many = Math.min(5, next_ - from);      // over_: how much lies on the left; a long way takes more pages
    const turning = Array.from({ length: many }, (_, i) => soft(over_ * (1 + 0.16 * (many - 1)) - 0.16 * i)), A = this.spread(over_ >= 1 ? next_ : from), B = this.spread(over_ > 0 ? next_ : from);
    const pitch = 0.3, middle = W / 2 * (1 - soft(open)), cp = Math.cos(pitch), sp = Math.sin(pitch), ct = Math.cos(turn), st = Math.sin(turn);
    const at = (a, b, c) => {
      const p = a - middle, q = c + D / 2, X = p * ct + q * st, Z = -p * st + q * ct, Y = b * cp - Z * sp, k = size * 1700 / (1700 - b * sp - Z * cp);
      return [x + X * k, y - Y * k];
    };
    const face = (points, ink) => { ctx.fillStyle = ink; ctx.beginPath(); points.forEach(p => ctx.lineTo(...at(...p))); ctx.closePath(); ctx.fill(); };
    // One upright strip of a picture, from u0 to u1 of its width, between two places; dark: 0 to 1, below 0 it is lighter.
    const strip = (picture, u0, u1, [a0, c0], [a1, c1], top, low, dark) => {
      const P = at(a0, top, c0), Q = at(a1, top, c1), R = at(a0, low, c0), S = at(a1, low, c1), wide = (u1 - u0) * picture.width, h = picture.height;
      if (wide < 0.5) return;
      const more = [(Q[0] - P[0]) * 0.05, (Q[1] - P[1]) * 0.05], l = Math.hypot(...more) || 1, reach = [more[0] + more[0] / l * 0.7, more[1] + more[1] / l * 0.7];      // a hair over the next strip, so no gaps show
      ctx.save(); ctx.beginPath(); ctx.moveTo(...P); ctx.lineTo(Q[0] + reach[0], Q[1] + reach[1]); ctx.lineTo(S[0] + reach[0], S[1] + reach[1]); ctx.lineTo(...R); ctx.closePath(); ctx.clip();
      const slope = ((Q[1] - P[1]) + (S[1] - R[1])) / 2, tall = Math.max(R[1] - P[1], S[1] - Q[1]) + 1.5;
      ctx.transform((Q[0] - P[0]) / wide, slope / wide, (R[0] - P[0]) / h, tall / h, P[0], P[1] - 0.6 - Math.max(0, slope - (Q[1] - P[1])));
      ctx.drawImage(picture, u0 * picture.width, 0, wide * 1.08 + 3, h, 0, 0, wide * 1.08 + 3, h);
      if (Math.abs(dark) > 0.01) { ctx.fillStyle = dark > 0 ? `rgba(38,22,30,${Math.min(0.85, dark)})` : `rgba(255,240,205,${-dark})`; ctx.fillRect(-2, -4, wide * 1.2 + 8, h + 8); }
      ctx.restore();
    };
    const lay = (picture, from, to, top, low, dark = 0, N = 10) => { for (let i = 0; i < N; i++) { const on = u => [mix(from[0], to[0], u), mix(from[1], to[1], u)]; strip(picture, i / N, (i + 1) / N, on(i / N), on((i + 1) / N), top, low, dark); } };
    const leaf = (points, right, left, shadow = 0) => {
      for (let i = 1; i < points.length; i++) {
        const N = points.length - 1, a = points[i - 1], b = points[i], over = Math.cos(b[2]) < 0;
        const light = Math.abs(-Math.sin(b[2]) * -0.42 + Math.cos(b[2]) * 0.91), dark = (0.97 - light) * 0.85 + shadow * (1 - 0.55 * i / N);
        if (over) strip(left, 1 - i / N, 1 - (i - 1) / N, b, a, H, 0, dark); else strip(right, (i - 1) / N, i / N, a, b, H, 0, dark);
      }
    };
    const top = H + OVER, low = -OVER, far = W + OVER, angle = Math.PI * soft(open), flat = soft(open * 1.6 - 0.6), fan = D * 58 / 128 * soft(open), reach = open > 0.5 ? far * soft(open * 2 - 1) : 0;
    if (shadow) { ctx.save(); ctx.filter = 'blur(20px)'; face([[-reach - 22, low, -D - 10], [far + fan + 30, low, -D - 10], [far + 40, low - 4, 70], [-reach - 30, low - 4, 70]], 'rgba(0,0,0,.75)'); ctx.restore(); }
    face([[0, top, 1 - D - board], [far + fan, top, 1 - D - board], [far + fan, low, 1 - D - board], [0, low, 1 - D - board]], dye);                      // the back cover, and how thick its board is
    face([[0, top, -D], [far + fan - 3, top, -D], [far + fan - 3, low, -D], [0, low, -D]], cloth);
    const rest = this.curve(0, flat), outer = rest.at(-1), rim = [outer[0], outer[1]], ps = Array.from({ length: LEAVES }, (_, i) => soft(flip * (LEAVES * 0.5 + 1.1) / 1.25 - i * 0.5 / 1.25));
    face([[0, H, -D], [W + fan, H, -D], ...rest.slice().reverse().map(([a, c]) => [a, H, c])], '#cfc19d');                             // the pages from above
    ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(80,60,34,.4)';
    for (let i = 1; i < 16; i++) { const s = i / 16; ctx.beginPath(); rest.forEach(([a, c], n) => ctx.lineTo(...at(mix(a + fan * n / 28, a, s), H, mix(-D, c, s)))); ctx.stroke(); }
    if (turn > 0.02) lay(this.spine, [0, -D], [0, 2], top, low, 0.1);
    if (turn < 0 || fan > 0) lay(this.edge, rim, [W + fan, -D], H, 0, 0.12);
    const busiest = Math.max(0, ...ps.map(p => Math.sin(Math.PI * p)));
    if (open > 0) leaf(rest, ps.at(-1) > 0 ? B[1] : ps[0] > 0 ? this.front : this.first, this.back, Math.max(busiest, Math.max(0, ...turning.map(p => Math.sin(Math.PI * p)))) * 0.2 + 0.5 * (1 - soft(open * 1.4)));
    // The cover turns on the back edge: first its outside is seen, then its inside.
    const end = [far * Math.cos(angle), far * Math.sin(angle) * 0.96 + 3];
    if (angle < Math.PI / 2) {
      face([[end[0], top, end[1]], [end[0] + board * Math.sin(angle), top, end[1] - board], [end[0] + board * Math.sin(angle), low, end[1] - board], [end[0], low, end[1]]], dye);
      lay(this.cover, [0, 3], end, top, low, 0.65 * Math.sin(angle), 16);
      if (gleam > 0 && gleam < 1) {
        ctx.save(); ctx.beginPath(); [[0, top, 3], [far, top, 3], [far, low, 3], [0, low, 3]].forEach(p => ctx.lineTo(...at(...p))); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
        const m = x - 420 + 840 * gleam, light = ctx.createLinearGradient(m - 90, 0, m + 90, 60); light.addColorStop(0, 'rgba(255,240,210,0)'); light.addColorStop(0.5, 'rgba(255,240,210,.34)'); light.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = light; ctx.fillRect(x - 460, y - 700, 920, 760); ctx.restore();
      }
    } else {
      lay(this.inside, end, [0, 3], top, low, 0.5 * Math.sin(angle), 16);
      face([[end[0], top, end[1]], [end[0] - 4, top, end[1] - board], [end[0] - 4, low, end[1] - board], [end[0], low, end[1]]], dye);
    }
    if (open < 1) return;
    // The first pages go over one after another; the back of the last one is page 4.
    let left = A[0];
    if (marked > 0) {
      const c = this.work.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(this.left, 0, 0); c.scale(2, 2); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,224,60,.8)';
      MARKED.forEach(([a, b, long], i) => { const done = long * soft(marked - i); if (done > 1) { c.beginPath(); c.roundRect(a, b - 17, done, 33 + 2 * Math.sin(i * 5), 5); c.fill(); } });
      left = this.work;
    }
    const over = ps.filter(p => p >= 1).length, sheets = ps.map((p, i) => [p, i]), draw = ([p, i]) => leaf(this.curve(p, flat, 2 + 1.5 * mix(LEAVES - i, i, p)), i ? this.front : this.first, i === LEAVES - 1 ? left : this.back, p >= 1 && i === over - 1 && over < LEAVES ? busiest * 0.2 : 0);
    sheets.filter(([p]) => p > 0.5).forEach(draw); sheets.filter(([p]) => p > 0 && p <= 0.5).reverse().forEach(draw);
    if (over_ > 0 && over_ < 1) {
      const go = i => leaf(this.curve(turning[i], flat, 9 + 1.5 * mix(many - i, i, turning[i])), i ? this.front : A[1], i === many - 1 ? B[0] : this.back);
      turning.forEach((p, i) => { if (p > 0.5) go(i); }); for (let i = many - 1; i >= 0; i--) if (turning[i] <= 0.5) go(i);
    }
    // A ribbon in the fold, and the marker where it writes.
    if (flip >= 1) { const [a, b] = at(4, 0, 4); ctx.strokeStyle = '#b3202a'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(a, b - 5); ctx.bezierCurveTo(a + 3, b + 18, a + 22, b + 22, a + 16, b + 50); ctx.stroke(); }
    if (marked <= 0 || marked >= 4) return;
    const n = Math.floor(marked), part = marked - n, next = MARKED[Math.min(3, n + 1)], hop = soft((part - 0.8) / 0.2), [a, b, long] = MARKED[n], px = mix(a + long * soft(part), next[0], n < 3 ? hop : 0), py = mix(b, next[1], n < 3 ? hop : 0);
    this.marker(ctx, at(px - W, H - py, 24), hop);
  }

  marker(ctx, [x, y], up) {
    ctx.save(); ctx.translate(x, y - 26 * Math.sin(Math.PI * up)); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 18; ctx.rotate(0.72);
    ctx.fillStyle = '#e8c21c'; ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(8, -4); ctx.lineTo(11, -26); ctx.lineTo(-11, -26); ctx.fill();
    const body = ctx.createLinearGradient(-22, 0, 22, 0); body.addColorStop(0, '#b98f06'); body.addColorStop(0.3, '#ffe766'); body.addColorStop(0.55, '#f7d51e'); body.addColorStop(1, '#a67d00');
    ctx.fillStyle = '#26262c'; ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(12, -24); ctx.lineTo(21, -56); ctx.lineTo(-21, -56); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-22, -236, 44, 182, 7); ctx.fill(); ctx.fillStyle = '#26262c'; ctx.beginPath(); ctx.roundRect(-20, -250, 40, 20, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-13, -226, 5, 160); ctx.restore();
  }
}
