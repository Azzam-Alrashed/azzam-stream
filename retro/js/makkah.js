// A drawn evening view of the Masjid al-Haram for the webcam window, in the place of the camera. It is our own drawing,
// not footage. It has the same methods as Camera in webcam.js, so crt.js can use either.
import { HOLE } from './webcam.js';

// The floor is seen from above and in front: X goes right, Z comes nearer, Y goes up. 0, 0 is the middle of the Kaaba.
const CENTRE = { x: 80, y: 55 };
const place = (X, Z, Y = 0) => {
  const near = 1 / (1 - 0.003 * Z);                                    // nearer things are bigger
  return [CENTRE.x + X * near, CENTRE.y + (Z * 0.42 - Y * 0.9) * near];
};
// The two walls we see: the one with the door, turned a little to the left, and the one with the Hijr on the right.
const TURN = 0.44, DOOR = [-Math.sin(TURN), Math.cos(TURN)], HIJR = [Math.cos(TURN), Math.sin(TURN)];
const DEEP = 14, WIDE = 15, HIGH = 32;                                 // half the depth, half the width, the height
const at = (d, h, Y = 0) => place(DOOR[0] * d + HIJR[0] * h, DOOR[1] * d + HIJR[1] * h, Y);

const PEOPLE = 1100, PACE = 4, EVERY = 125;                            // PACE: floor units a second. EVERY: ms per picture
const CLOTHES = [[250, 248, 240], [250, 248, 240], [226, 222, 212], [38, 36, 44], [62, 58, 68]];

export class Makkah {
  canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 114 });
  ctx = this.canvas.getContext('2d', { alpha: false });
  next = 0;

  // hole: the picture is as wide and as high as this place
  constructor(hole = HOLE) {
    const { canvas, ctx } = this;
    canvas.height = Math.round(160 * hole.h / hole.w);
    this.picture = ctx.createImageData(canvas.width, canvas.height);
    this.back = this.layer(drawMosque);
    this.front = this.layer(drawKaaba);
    this.people = Array.from({ length: PEOPLE }, () => {
      const r = 25 + 45 * Math.random() ** 1.4;                        // more of them close to the Kaaba
      return { r, from: Math.random() * 2 * Math.PI, speed: PACE * (0.8 + Math.random() * 0.4) / r / 1000, ink: CLOTHES[Math.random() * CLOTHES.length | 0] };
    });
  }

  open() {}

  get on() { return true; }

  // What never moves is drawn once, and its pixels are kept.
  layer(draw) {
    const { width, height } = this.canvas, still = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = still.getContext('2d', { willReadFrequently: true });
    draw(ctx, width, height);
    return ctx.getImageData(0, 0, width, height).data;
  }

  // Draws the next picture when it is time. Returns true if there is a new one.
  shoot(now) {
    if (now < this.next) return false;
    this.next = now + EVERY;
    const { back, front, picture } = this, { data, width: W, height: H } = picture, nearer = [];
    const dot = (x, y, ink, much) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return;
      const i = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) data[i + c] += (ink[c] - data[i + c]) * much;
    };
    const stand = ([x, y, ink]) => { dot(x, y, ink, 0.9); dot(x, y - 1, ink, 0.55); };

    data.set(back);
    for (const { r, from, speed, ink } of this.people) {
      const a = from - now * speed;                                    // counter-clockwise from above: rightwards in front
      const beside = Math.max(0, Math.cos(a - TURN)), far = r + beside ** 4 * 12 * (70 - r) / 45;               // around the Hijr
      const X = Math.cos(a) * far, Z = Math.sin(a) * far, [x, y] = place(X, Z), one = [Math.round(x), Math.round(y), ink];
      const inFront = X * DOOR[0] + Z * DOOR[1] > DEEP || X * HIJR[0] + Z * HIJR[1] > WIDE;
      if (inFront) nearer.push(one); else stand(one);
    }
    for (let i = 0; i < data.length; i += 4) {
      const much = front[i + 3] / 255;
      if (much) for (let c = 0; c < 3; c++) data[i + c] += (front[i + c] - data[i + c]) * much;
    }
    nearer.forEach(stand);
    for (let i = 0; i < data.length; i += 4) {                         // the noise of a cheap sensor
      const n = (Math.random() - 0.5) * 16;
      data[i] += n; data[i + 1] += n; data[i + 2] += n;
    }
    this.ctx.putImageData(picture, 0, 0);
    return true;
  }
}

function shape(ctx, points, ink) {
  ctx.fillStyle = ink; ctx.beginPath(); points.forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fill();
}

// Dusk, the minarets, the arches and the marble floor.
function drawMosque(ctx, W, H) {
  const box = (x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(x, y, w, h); };
  const sky = ctx.createLinearGradient(0, 0, 0, 30);
  [[0, '#1b2150'], [0.5, '#54427c'], [0.8, '#b0637a'], [1, '#eb9a68']].forEach(stop => sky.addColorStop(...stop));
  box(0, 0, W, H, sky);

  const minaret = (x, top) => {
    box(x, top + 5, 3, 30, '#e9dcc0'); box(x + 2, top + 5, 1, 30, '#a48f7c');
    box(x + 1, top, 1, 5, '#f0c860');                                  // the point
    for (const y of [top + 6, top + 14]) { box(x - 1, y, 5, 2, '#fff6d8'); box(x - 1, y + 2, 5, 1, '#8a7466'); }                 // the lit balconies
  };
  minaret(17, 3); minaret(29, 6); minaret(128, 6); minaret(140, 3);

  const marble = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 10, CENTRE.x, CENTRE.y, 95);
  marble.addColorStop(0, '#bdb8af'); marble.addColorStop(0.6, '#a29d9d'); marble.addColorStop(1, '#77727f');
  box(0, 34, W, H - 34, marble);
  ctx.strokeStyle = 'rgba(110,104,112,.28)'; ctx.lineWidth = 0.7;      // the rings in the floor
  for (const r of [30, 44, 58, 72]) {
    ctx.beginPath();
    for (let a = 0; a < 6.3; a += 0.1) ctx.lineTo(...place(Math.cos(a) * r, Math.sin(a) * r));
    ctx.stroke();
  }

  for (let x = 0; x < W; x++) {                                        // two floors of arches, which come nearer at the sides
    const y = 22 + Math.round(((x - W / 2) / (W / 2)) ** 2 * 6), step = x % 5, pillar = step === 0, side = step === 1 || step === 4;
    box(x, y, 1, 14, '#d8c8a8'); box(x, y, 1, 1, '#fff2cc'); box(x, y + 7, 1, 1, '#f6e6bc');
    if (!pillar) for (const top of [y + 2, y + 9]) {
      const low = side ? 1 : 0;
      box(x, top + low, 1, 5 - low, '#6b4a3c'); box(x, top + 3, 1, 2, '#e8a850');                              // light inside
    }
    box(x, y + 14, 1, 1, '#77707a');
  }
}

// The Kaaba and the low round wall of the Hijr beside it.
function drawKaaba(ctx) {
  const wall = (face, from, to, low, high, ink) => {                   // a part of a wall: from and to go along it, 0 to 1
    const p = (t, Y) => face === 'door' ? at(DEEP, WIDE * (2 * t - 1), Y) : at(DEEP * (1 - 2 * t), WIDE, Y);
    shape(ctx, [p(from, low), p(to, low), p(to, high), p(from, high)], ink);
  };
  shape(ctx, [at(17, -18), at(17, 18), at(-17, 18), at(-17, -18)], 'rgba(60,54,66,.45)');                       // its shadow
  wall('door', 0, 1, 0, HIGH, '#17151a'); wall('hijr', 0, 1, 0, HIGH, '#0a090c');
  shape(ctx, [at(DEEP, -WIDE, HIGH), at(DEEP, WIDE, HIGH), at(-DEEP, WIDE, HIGH), at(-DEEP, -WIDE, HIGH)], '#8f8a88');           // the roof
  wall('door', 0, 1, 0, 1.6, '#b9b2a6'); wall('hijr', 0, 1, 0, 1.6, '#8c867e');                                 // the marble foot
  wall('door', 0, 1, 20, 23.5, '#d9a93c'); wall('hijr', 0, 1, 20, 23.5, '#a87e2a');                             // the gold band
  wall('door', 0.17, 0.35, 4.5, 15, '#e8bb4c');                        // the door, near the corner of the Black Stone
  ctx.strokeStyle = '#f2eee6'; ctx.lineWidth = 2; ctx.beginPath();
  for (let a = -1.35; a <= 1.36; a += 0.15) ctx.lineTo(...at(Math.sin(a) * 11, WIDE + 2 + Math.cos(a) * 11, 1.5));
  ctx.stroke();
}
