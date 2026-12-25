// Things that happen on the desk, in front of the photo. 'floppy': a disk leaves the desk and goes into the drive.
// 'fire': the PC glitches, fills with errors, sparks and burns, and coffee from the mug puts it out.
// The disk, the mug and the desk without them are cut from the photo: assets/disk, desk, mug and desk-mug.png.
import { Flame } from './flame.js';
export const LENGTH = { floppy: 6200, fire: 23000 };                       // ms
export const DARK = 18600;                                                // when the PC restarts, unseen: its screen is off

const HOME = [[129, 1758], [313, 1729], [378, 1837], [178, 1882]];         // the disk's corners on the desk
const SLOT = { x: 712, y: 1262, w: 254 };                                  // the opening of the drive
const VENT = { x: 300, y: 1262, w: 190 };                                  // where it burns
const MUG = { x: 740, y: 1690, w: 250, h: 215 }, POUR = { x: 470, y: 960 };
const ERRORS = ['القطوة أكلت الكيبل', 'فيه ريحة حريق', 'الجهاز يبي إجازة', 'لقينا إندومي بالمروحة', 'خطأ داخل خطأ', 'ما لقينا الخطأ', 'الذاكرة نست', 'اللي برمجه نايم',
  'حرارة المعالج ٩٨', 'القرص زعلان', 'كل شي تمام (كذب)', 'المروحة طارت', 'اضغط أي زر وادعُ'];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (t, from, to) => { const p = clamp((t - from) / (to - from)); return p * p * (3 - 2 * p); };      // 0 to 1, soft at both ends
const mix = (a, b, p) => a + (b - a) * p;
const picture = name => { const image = new Image(); image.src = `assets/${name}.png`; return image; };

// A soft round spot, drawn once and then only copied.
function spot(...stops) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), ctx = canvas.getContext('2d');
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach((colour, i) => light.addColorStop(i / (stops.length - 1), colour));
  ctx.fillStyle = light; ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

export class Stage {
  // front: a canvas over everything. desk: a canvas right on the photo. steam: draws the mug's steam (hidden while the mug is away)
  constructor(front, desk, steam) {
    Object.assign(this, { front: front.getContext('2d'), desk: desk.getContext('2d'), steam, scene: null, bits: [], out: false, burnt: 0 });
    this.images = { disk: picture('disk'), desk: picture('desk'), mug: picture('mug'), bare: picture('desk-mug') };
    this.blaze = new Flame(300, 230);
    this.flame = spot('rgba(255,236,150,.85)', 'rgba(255,140,24,.5)', 'rgba(200,40,0,.18)', 'rgba(120,10,0,0)');
    this.smoke = spot('rgba(70,66,64,.34)', 'rgba(60,58,58,.16)', 'rgba(50,50,50,0)');
    this.vapour = spot('rgba(235,235,240,.32)', 'rgba(220,220,230,.12)', 'rgba(220,220,230,0)');
    this.soot = spot('rgba(12,7,4,.85)', 'rgba(12,7,4,.45)', 'rgba(12,7,4,0)');
  }

  hear(event, now) {
    if (event.type !== 'scene') return;
    if (event.over) { this.out ||= event.name === 'floppy'; this.setDesk(false); return; }      // it was played before a reload
    this.errors = [...ERRORS].sort(() => Math.random() - 0.5); this.scene = event.name; this.since = now; this.last = now; this.bits = [];
  }

  // The desk as it is now: without the disk when it is in the drive, without the mug while it is in the air.
  async setDesk(mugAway) {
    this.steam(!mugAway);
    await Promise.all(Object.values(this.images).map(image => image.decode()));
    this.desk.clearRect(0, 0, 1080, 230);
    if (this.out) this.desk.drawImage(this.images.desk, 100, 0);
    if (mugAway) this.desk.drawImage(this.images.bare, MUG.x, 0);
  }

  // How badly the glass is upset, for crt.js: ripple, tear, slip, where. null = leave it alone.
  trouble(now) {
    if (this.scene !== 'fire') return null;
    const t = now - this.since;
    if (t > DARK) return t < 21600 ? [0.5 * (1 - part(t, 20600, 21600)), 0, 0, 0.5] : null;
    const bad = 0.25 + 0.75 * part(t, 0, 9000), beat = Math.floor(now / 140), luck = n => (Math.sin(beat * 12.9 + n * 78.2) * 43758.5) % 1;
    return [luck(1) > 0.2 ? bad : 0.1, luck(2) > 0 ? bad : 0, luck(3) > 0.72 ? bad * 0.8 : 0, 0.5 + 0.42 * luck(4)];
  }

  // Error windows, drawn on the flat picture so the glass bends them too. They stay clear of the advert and the webcam.
  glass(ctx, now) {
    if (this.scene !== 'fire') return;
    const t = now - this.since;
    if (t > DARK) return;
    const count = clamp(Math.floor((t - 2200) / 480) + 1, 0, 13);
    ctx.save(); ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
    for (let i = 0; i < count; i++) {
      const x = 28 + (i * 97) % 232, y = 46 + (i * 71) % 390;
      ctx.fillStyle = '#000'; ctx.fillRect(x + 7, y + 7, 300, 112);
      ctx.fillStyle = '#c8c4bc'; ctx.fillRect(x, y, 300, 112);
      ctx.fillStyle = '#a01818'; ctx.fillRect(x + 3, y + 3, 294, 30);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 20px "Geeza Pro", sans-serif'; ctx.textAlign = 'right'; ctx.fillText('خطأ', x + 288, y + 18);
      ctx.fillStyle = '#c01818'; ctx.beginPath(); ctx.arc(x + 262, y + 72, 20, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath();
      ctx.moveTo(x + 254, y + 64); ctx.lineTo(x + 270, y + 80); ctx.moveTo(x + 270, y + 64); ctx.lineTo(x + 254, y + 80); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.font = 'bold 24px "Geeza Pro", sans-serif'; ctx.fillText(this.errors[i % this.errors.length], x + 230, y + 72, 216);
    }
    ctx.restore();
  }

  draw(now) {
    if (!this.scene) { if (this.burnt > 0) this.fade(now); return; }
    const t = now - this.since, { front } = this;
    front.clearRect(0, 0, 1080, 1920);
    if (this.scene === 'floppy') this.floppy(t); else this.fire(t, now);
    this.last = now;
    if (t < LENGTH[this.scene]) return;
    this.burnt = this.scene === 'fire' ? now + 90000 : 0;                  // the black mark goes away in the end
    this.scene = null; this.dark = 0; this.bits = []; front.clearRect(0, 0, 1080, 1920);
  }

  // The disk is working in the drive: its light blinks.
  busy(now) { const t = now - this.since; return this.scene === 'floppy' && t > 4100; }

  floppy(t) {
    if (!this.out) { this.out = true; this.setDesk(false); }
    const lift = part(t, 300, 1700), go = part(t, 1300, 3000), push = part(t, 3200, 4100), { front } = this;
    if (t > 4100) return;
    const flat = 78, y = mix(SLOT.y + 34, SLOT.y - flat - 14, push);                    // in front of the drive, lying flat, and then in
    const there = [[SLOT.x + 14, y], [SLOT.x + SLOT.w - 14, y], [SLOT.x + SLOT.w, y + flat], [SLOT.x, y + flat]];
    const at = HOME.map(([x, down], i) => [mix(x, there[i][0], go), mix(down, there[i][1], go) - 150 * lift * (1 - go) - 60 * Math.sin(Math.PI * go)]);
    const shadow = 0.5 * lift * (1 - go);
    if (shadow > 0.02) { front.globalAlpha = shadow; front.drawImage(this.soot, 110, 1770, 290, 120); front.globalAlpha = 1; }
    front.save();
    if (push > 0) { front.beginPath(); front.rect(0, SLOT.y, 1080, 700); front.clip(); }       // what is past the opening is inside
    this.sheet(this.images.disk, HOME.map(([x, down]) => [x - 100, down - 1690]), at);
    front.restore();
  }

  // Lays a picture's four-cornered part on any four corners, in small triangles.
  sheet(image, from, to) {
    const { front } = this, N = 8;
    const at = (c, u, v) => [0, 1].map(k => (1 - v) * ((1 - u) * c[0][k] + u * c[1][k]) + v * ((1 - u) * c[3][k] + u * c[2][k]));
    const piece = (a, b, c) => {
      const [A, B, C] = [a, b, c].map(p => at(from, ...p)), [P, Q, R] = [a, b, c].map(p => at(to, ...p));
      const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      const m = [0, 1].map(k => [((Q[k] - P[k]) * (C[1] - A[1]) - (R[k] - P[k]) * (B[1] - A[1])) / d, ((R[k] - P[k]) * (B[0] - A[0]) - (Q[k] - P[k]) * (C[0] - A[0])) / d]);
      const mid = [0, 1].map(k => (P[k] + Q[k] + R[k]) / 3), out = p => { const l = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1; return p.map((v, k) => v + (v - mid[k]) / l * 0.8); };
      front.save(); front.beginPath(); front.moveTo(...out(P)); front.lineTo(...out(Q)); front.lineTo(...out(R)); front.clip();       // a hair larger, so no gaps show
      front.transform(m[0][0], m[1][0], m[0][1], m[1][1], P[0] - m[0][0] * A[0] - m[0][1] * A[1], P[1] - m[1][0] * A[0] - m[1][1] * A[1]);
      front.drawImage(image, 0, 0); front.restore();
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u = i / N, v = j / N, s = 1 / N;
      piece([u, v], [u + s, v], [u, v + s]); piece([u + s, v + s], [u, v + s], [u + s, v]);
    }
  }

  fire(t, now) {
    const { front } = this, step = Math.min(60, now - this.last) / 1000;
    const pouring = t > 15300 && t < 17900, heat = part(t, 9300, 13000) * (1 - part(t, 15900, 17900));
    // The monitor: its light jumps, then the coffee kills it, then it comes back.
    const dark = t > 16600 && t < 20600 ? 0.97 : t > 6000 && t <= 16600 && Math.random() < 0.12 ? 0.55 : 0.97 * (1 - part(t, 20600, 21100)) * (t >= 20600);
    this.dark = dark;
    if (dark > 0) { front.fillStyle = `rgba(4,5,8,${dark})`; front.beginPath(); front.roundRect(98, 305, 882, 756, 22); front.fill(); }
    if (t > 9300) this.mark(clamp((t - 9300) / 5000));
    if (heat > 0) {                                                       // its light on everything around
      front.globalCompositeOperation = 'lighter'; front.globalAlpha = heat * (0.4 + 0.12 * Math.random());
      front.drawImage(this.flame, VENT.x - 430, VENT.y - 420, 860, 800); front.globalAlpha = 1; front.globalCompositeOperation = 'source-over';
    }
    if (t > 6500 && t < 11000 && Math.random() < 0.3) this.bolt();
    const add = (kind, many, make) => { for (let n = many * step + Math.random(); n >= 1; n--) this.bits.push({ kind, age: 0, ...make() }); };
    const near = wide => VENT.x + (Math.random() + Math.random() - 1) * wide;
    if (t > 6500 && t < 11500) add('spark', 70, () => ({ x: near(VENT.w), y: VENT.y, vx: (Math.random() - 0.5) * 620, vy: -120 - Math.random() * 520, life: 0.4 + Math.random() * 0.6 }));
    if (heat > 0.02 && !this.blaze.gl) add('flame', 90 * heat, () => ({ x: near(VENT.w * (0.35 + 0.65 * heat)), y: VENT.y + 26 - Math.random() * 20, vx: (Math.random() - 0.5) * 30, vy: -110 - 170 * heat * Math.random(), life: 0.5 + Math.random() * 0.55, size: 46 + 64 * heat * Math.random() }));
    if (t > 8000 && t < 16500) add('smoke', 9, () => ({ x: near(VENT.w * 0.6), y: VENT.y - 110 * heat, vx: 14 + Math.random() * 30, vy: -120 - Math.random() * 60, life: 2.4, size: 90 }));
    if (t > 15600 && t < 20500) add('vapour', 26 * (1 - part(t, 17600, 20500)), () => ({ x: near(VENT.w), y: VENT.y - 10, vx: (Math.random() - 0.4) * 70, vy: -130 - Math.random() * 120, life: 1.8, size: 80 }));
    if (pouring) add('drop', 60, () => ({ x: near(90), y: VENT.y - 6, vx: (Math.random() - 0.5) * 260, vy: -60 - Math.random() * 190, life: 0.5 }));
    if (heat > 0.02) {
      add('spark', 9 * heat, () => ({ x: near(VENT.w * 0.7), y: VENT.y - 40, vx: (Math.random() - 0.5) * 70, vy: -300 - Math.random() * 260, life: 0.7 + Math.random() * 0.5 }));      // embers
      const fire = this.blaze.draw(now / 1000, heat);
      if (fire) { front.globalCompositeOperation = 'lighter'; front.globalAlpha = 0.35; front.drawImage(fire, VENT.x - 250, VENT.y - 392, 500, 430); front.globalAlpha = 1; front.globalCompositeOperation = 'source-over'; front.drawImage(fire, VENT.x - 230, VENT.y - 362, 460, 395); }
    }
    this.drips(part(t, 15700, 19500));
    this.move(step);
    if (t > 12800 && t < 20500) this.mug(t, pouring);
    else if (this.away) { this.away = false; this.setDesk(false); }
  }

  move(step) {
    const { front } = this;
    this.bits = this.bits.filter(bit => (bit.age += step) < bit.life);
    for (const layer of ['smoke', 'flame', 'spark', 'drop', 'vapour']) {
      front.globalCompositeOperation = layer === 'flame' || layer === 'spark' ? 'lighter' : 'source-over';
      for (const bit of this.bits) {
        if (bit.kind !== layer) continue;
        const old = bit.age / bit.life, falls = layer === 'spark' || layer === 'drop';
        if (falls) bit.vy += 1100 * step;
        bit.x += bit.vx * step; bit.y += bit.vy * step;
        front.globalAlpha = layer === 'flame' ? Math.sin(Math.PI * Math.sqrt(old)) * 0.9 : 1 - old;
        if (falls) {
          front.strokeStyle = layer === 'spark' ? (old < 0.4 ? '#fff6d0' : '#ffb040') : '#4a2410'; front.lineWidth = layer === 'spark' ? 3 : 5; front.lineCap = 'round';
          front.beginPath(); front.moveTo(bit.x, bit.y); front.lineTo(bit.x - bit.vx * 0.025, bit.y - bit.vy * 0.025); front.stroke();
        } else {
          const size = bit.size * (layer === 'flame' ? 1.1 - 0.75 * old : 0.6 + 1.9 * old), tall = layer === 'flame' ? 1.6 : 1;
          front.drawImage(this[layer], bit.x - size / 2, bit.y - size * tall / 2, size, size * tall);
        }
      }
    }
    front.globalAlpha = 1; front.globalCompositeOperation = 'source-over';
  }

  bolt() {
    const { front } = this, from = VENT.x + (Math.random() - 0.5) * 380, to = from + (Math.random() - 0.5) * 300, top = 1085 + Math.random() * 60;
    front.beginPath(); front.moveTo(from, VENT.y);
    for (let i = 1; i <= 9; i++) front.lineTo(mix(from, to, i / 9) + (Math.random() - 0.5) * 44, mix(VENT.y, top, i / 9) + (Math.random() - 0.5) * 24);
    front.lineJoin = 'round';
    for (const [wide, ink] of [[16, 'rgba(90,150,255,.25)'], [7, 'rgba(150,200,255,.6)'], [2.5, '#fff']]) { front.lineWidth = wide; front.strokeStyle = ink; front.stroke(); }
  }

  mug(t, pouring) {
    const { front } = this, go = part(t, 12900, 14500) * (1 - part(t, 18500, 20300)), tilt = part(t, 14500, 15300) * (1 - part(t, 17800, 18500));
    if (!this.away) { this.away = true; this.setDesk(true); }
    const x = mix(MUG.x, POUR.x, go), y = mix(MUG.y, POUR.y, go) + Math.sin(t / 90) * 3 * go;
    if (pouring) {
      // From the lip of the tilted mug down onto the fire, thinner as it falls.
      const sx = x + 52, sy = y + 172, ex = VENT.x + 14, ey = VENT.y + 6, end = part(t, 15300, 15600), start = part(t, 17600, 17900);
      const on = p => [mix(sx, ex, Math.sqrt(p)), mix(sy, ey, p * p * 0.6 + p * 0.4)];
      // One smooth body of coffee, a little wavy, with light along its back.
      const row = (shift, scale) => { const left = [], right = []; for (let p = start; p <= end + 0.001; p += 0.04) { const [a, c] = on(Math.min(p, end)), [b, d] = on(Math.min(1, p + 0.02)), l = Math.hypot(b - a, d - c) || 1, w = (12 - 7 * p) * scale * (0.88 + 0.16 * Math.sin(p * 17 - t / 38)), nx = -(d - c) / l, ny = (b - a) / l; left.push([a + nx * (w + shift), c + ny * (w + shift)]); right.unshift([a - nx * (w - shift), c - ny * (w - shift)]); } return [...left, ...right]; };
      const flow = front.createLinearGradient(sx, sy, ex, ey); flow.addColorStop(0, '#5b2f13'); flow.addColorStop(0.5, '#3a1b0a'); flow.addColorStop(1, '#6a3a1a');
      for (const [shape, ink] of [[row(0, 1), flow], [row(2.5, 0.42), 'rgba(150,86,42,.75)'], [row(4, 0.13), 'rgba(255,226,186,.75)']]) { if (shape.length < 4) continue; front.fillStyle = ink; front.beginPath(); shape.forEach(at => front.lineTo(...at)); front.fill(); }
    }
    front.save(); front.translate(x + 97, y + 95); front.rotate(-1.75 * tilt); front.drawImage(this.images.mug, -97, -95); front.restore();
  }

  // Coffee running down the front of the case.
  drips(far, alpha = 1) {
    if (far <= 0) return;
    const { front } = this; front.lineCap = 'round';
    for (const [x, long, wide, late] of [[232, 48, 5, 0.15], [262, 66, 7, 0], [287, 40, 5, 0.3], [309, 72, 9, 0.05], [338, 56, 6, 0.2], [371, 62, 6, 0.35], [398, 34, 4, 0.45]]) {
      const run = long * clamp((far - late) / (1 - late)); if (run <= 1) continue;
      const y = VENT.y - 6; front.globalAlpha = 0.62 * alpha; front.strokeStyle = '#3a1c0a'; front.lineWidth = wide; front.beginPath(); front.moveTo(x, y); front.quadraticCurveTo(x + 2, y + run / 2, x + 1, y + run); front.stroke();
      front.globalAlpha = 0.5 * alpha; front.fillStyle = '#2a1206'; front.beginPath(); front.arc(x + 1, y + run, wide * 0.72, 0, 7); front.fill();
      front.strokeStyle = 'rgba(255,214,160,.5)'; front.lineWidth = 1.2; front.beginPath(); front.moveTo(x - wide * 0.2, y + 4); front.lineTo(x - wide * 0.1, y + run - 2); front.stroke();
    }
    front.globalAlpha = 1;
  }

  mark(alpha) {
    this.front.globalAlpha = 0.8 * alpha; this.front.drawImage(this.soot, VENT.x - 190, VENT.y - 62, 380, 120); this.front.globalAlpha = 1;
  }

  fade(now) {
    this.front.clearRect(0, 1190, 1080, 150);
    if (now < this.burnt) { const left = clamp((this.burnt - now) / 60000); this.mark(left); this.drips(1, left); } else this.burnt = 0;
  }
}
