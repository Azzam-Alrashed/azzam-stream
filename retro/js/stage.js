// Things that happen on the desk, in front of the photo. 'floppy': a disk leaves the desk and goes into the drive.
// 'box': a software box with a name on it opens, and its disk goes into the drive.
// 'book': a book falls on the desk and opens at page 4. BOOKS has the ones there are.
// 'parcel': a parcel is cut open and gives out a book, which then opens as in 'book', or any picture in assets/parcel.
// 'cv': a CV on two sheets of paper lands on the desk, is read and marked with a pen, and gets its verdict (cv.js).
// 'fire': the PC glitches, fills with errors, sparks and burns, and coffee from the mug puts it out.
// The disk, the mug and the desk without them are cut from the photo: assets/disk, desk, mug and desk-mug.png.
import { Flame } from './flame.js';
import { Box, corners } from './box.js';
import { Book } from './book.js';
import { Hacking } from './hacking.js';
import { Parcel, MOUTH, knife } from './parcel.js';
import { CV, LENGTH as CV_LENGTH } from './cv.js';
const BOOKS = { systems: Book, hacking: Hacking };
const LENGTH = { floppy: 6200, box: 12800, book: 22400, fire: 23000, parcel: 12600, cv: CV_LENGTH };             // ms
// The moments of the parcel, ms: it is on the desk, the knife goes in and out, it springs open, the contents are up, it goes away, the contents drop
// and land, and a book begins to open. OPENING is that moment in the scene 'book'.
const UNPACK = { land: 620, cut: 2600, cutEnd: 3900, pop: 4500, up: 6400, leave: 6900, drop: 7900, down: 8260, open: 8900 }, OPENING = 3300;
export const lengthOf = (name, label) => name === 'parcel' && Object.hasOwn(BOOKS, label) ? UNPACK.open + LENGTH.book - OPENING : LENGTH[name];
export const DARK = 18600;                                                // when the PC restarts, unseen: its screen is off

const CV_REST = 120000;                                                  // after the CV the chat waits this long before it can ask again, ms
const TURN = 1500;                                                        // a page goes over, ms
const POP = 4300, IN = 9700;                                              // the box pops open; its disk is in the drive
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
    Object.assign(this, { front: front.getContext('2d'), desk: desk.getContext('2d'), steam, title: 'systems', scene: null, bits: [], out: false, burnt: 0 });
    this.images = { disk: picture('disk'), desk: picture('desk'), mug: picture('mug'), bare: picture('desk-mug') };
    this.blaze = new Flame(300, 230);
    this.flame = spot('rgba(255,236,150,.85)', 'rgba(255,140,24,.5)', 'rgba(200,40,0,.18)', 'rgba(120,10,0,0)');
    this.smoke = spot('rgba(70,66,64,.34)', 'rgba(60,58,58,.16)', 'rgba(50,50,50,0)');
    this.vapour = spot('rgba(235,235,240,.32)', 'rgba(220,220,230,.12)', 'rgba(220,220,230,0)');
    this.soot = spot('rgba(12,7,4,.85)', 'rgba(12,7,4,.45)', 'rgba(12,7,4,0)');
  }

  // Which book is on the desk from now on. A name that is not known changes nothing.
  choose(name) { if (Object.hasOwn(BOOKS, name) && name !== this.title) { this.title = name; this.novel = null; } }

  hear(event, now) {
    if (event.type !== 'scene') return;
    if (event.name === 'book' || event.name === 'parcel') this.choose(event.label);
    if (event.over) { this.out ||= event.name === 'floppy'; this.setDesk(false); return; }      // it was played before a reload
    if (event.name === 'box') { this.box = new Box(event.label || 'AI'); this.fresh = this.held = this.from = null; }
    if (event.name === 'parcel') { this.parcel = new Parcel(); this.gift = this.contents(event.label); this.still = null; }
    if (event.name === 'cv') this.cv = new CV();                           // clean sheets every time
    if (event.name === 'book') { this.novel ??= new BOOKS[this.title](); this.still = null; }
    this.errors = [...ERRORS].sort(() => Math.random() - 0.5); this.scene = event.name; this.since = now; this.last = now; this.bits = [];
  }

  // The desk as it is now: without the disk when it is in the drive, without the mug while it is in the air.
  async setDesk(mugAway) {
    this.desk.textBaseline = 'middle';                                    // a mark: gone if the browser resets the canvas, see draw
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
    if (this.desk.textBaseline !== 'middle') this.setDesk(!!this.away);
    if (!this.scene) { if (this.burnt > 0) this.fade(now); return; }
    const { front } = this;
    let t = now - this.since;
    front.clearRect(0, 0, 1080, 1920);
    if (this.scene === 'floppy') this.floppy(t); else if (this.scene === 'box') this.unbox(t); else if (this.scene === 'book') this.read(t); else if (this.scene === 'reading') this.hold(t, now); else if (this.scene === 'parcel') this.unpack(t, now); else if (this.scene === 'cv') this.cv.draw(front, t, (...all) => this.sheet(...all)); else this.fire(t, now);
    this.last = now; t = now - this.since;                                  // a parcel may have become a book
    if (!this.scene || this.scene === 'reading' || t < LENGTH[this.scene]) return;
    this.burnt = this.scene === 'fire' ? now + 90000 : 0;                  // the black mark goes away in the end
    this.scene = null; this.cv = null; this.dark = 0; this.bits = []; front.clearRect(0, 0, 1080, 1920);
  }

  // What the cat should come and look at: null, or where it is on the glass and whether it just popped.
  wonder(now) { const t = now - this.since; if ((this.scene === 'book' || this.scene === 'reading') && t > 300 && t < 8000) return { x: 235, y: 1000, pop: t > 560 && t < 860 }; if (this.scene === 'parcel') return t > 300 && t < UNPACK.open ? { x: 235, y: 1000, pop: t > UNPACK.pop && t < UNPACK.pop + 300 } : null; return this.scene === 'box' && t > 500 && t < IN ? { x: 235, y: t < 7000 ? 1000 : 860, pop: t > POP && t < POP + 300 } : null; }

  // The disk is working in the drive: its light blinks.
  busy(now) { const t = now - this.since; return (this.scene === 'floppy' && t > 4100) || (this.scene === 'box' && t > IN); }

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

  // The box drops on the desk, shows its name, rattles as if something wants out, and pops open.
  unbox(t) {
    if (t > IN) { this.glitter(t - IN, 30, SLOT.x + SLOT.w / 2, SLOT.y, 0.5); return; }
    const { front } = this, sheet = (...all) => this.sheet(...all), foot = 1800;
    this.fresh ??= this.images.disk.complete ? this.box.disk(this.images.disk, HOME.map(([x, down]) => [x - 100, down - 1690]), sheet) : null;
    const fall = clamp(t / 620), leave = part(t, 7300, 8300), out = part(t, POP + 250, 5900), go = part(t, 7000, 8500), push = part(t, 8900, IN);
    const hop = t < 620 ? 0 : 90 * Math.abs(Math.sin((t - 620) / 150)) * Math.exp(-(t - 620) / 190);                       // it bounces
    const rattle = [2700, 3250, 3800].reduce((sum, at, i) => sum + (t > at && t < at + 330 ? (i + 1) / 3 * Math.sin(Math.PI * (t - at) / 330) : 0), 0);
    const kick = t > POP ? Math.exp(-(t - POP) / 160) : 0, wide = clamp((t - POP) / 170), open = t > POP ? wide * (1 + 0.16 * Math.sin((t - POP) / 55) * Math.exp(-(t - POP) / 220)) : 0;
    const x = 540 + 9 * rattle * Math.sin(t / 17), y = foot - (1 - fall * fall) * 2300 - hop - 34 * rattle * Math.abs(Math.sin(t / 55)) + 18 * kick + 740 * leave * leave;
    const turn = mix(mix(-0.9, 0.62, clamp(t / 900)), 0.3, part(t, 1000, 2000)), tilt = 0.075 * rattle * Math.sin(t / 27) + 0.05 * Math.sin((t - 620) / 90) * (t > 620) * Math.exp(-(t - 620) / 260);
    for (let i = 0; i < 12 && t > 620 && t < 1500; i++) {                                                                  // dust where it lands
      const old = (t - 620) / 880, side = i % 2 ? 1 : -1, size = 60 + 90 * old; front.globalAlpha = 0.55 * (1 - old);
      front.drawImage(this.vapour, 540 + side * (130 + (40 + i * 17) * Math.sqrt(old)) - size / 2, foot - 10 - (i * 37 % 40) * old - size / 2, size, size);
    }
    front.globalAlpha = 1;
    const mouth = foot - 400, shine = t > POP ? Math.min(1, (t - POP) / 120) * (1 - part(t, 6300, 7300)) : 0;
    if (shine > 0) this.rays(540, mouth, t, shine);
    front.save(); front.translate(x, y); front.rotate(tilt); front.translate(-x, -y);
    const held = t > POP && this.fresh && go === 0;
    const spots = this.box.draw(front, sheet, { x, y, turn, open, out: Math.min(out, 0.02), disk: null, gleam: clamp((t - 1500) / 900), leak: rattle + shine, inside: held && out < 0.62 ? spots => this.spin(spots, out, t) : null });
    front.restore();
    if (held && out >= 0.62) this.held = this.spin(spots, out, t); else if (go === 0) this.held = null;
    if (t > POP) this.glitter(t - POP, 110, 540, mouth, 1);
    if (kick > 0.03) { front.globalAlpha = 0.75 * kick; front.globalCompositeOperation = 'lighter'; front.drawImage(this.flame, 540 - 520, mouth - 460, 1040, 920); front.globalCompositeOperation = 'source-over'; front.globalAlpha = 1; }
    if (go === 0 || !this.fresh) return;
    this.held ??= this.spin(spots, 1, t); this.from ??= this.held;
    const down = mix(SLOT.y + 34, SLOT.y - 92, push), there = [[SLOT.x + 14, down], [SLOT.x + SLOT.w - 14, down], [SLOT.x + SLOT.w, down + 78], [SLOT.x, down + 78]];
    const at = this.from.map(([a, b], i) => [mix(a, there[i][0], go), mix(b, there[i][1], go) - 110 * Math.sin(Math.PI * go)]);
    front.save();
    if (push > 0) { front.beginPath(); front.rect(0, SLOT.y, 1080, 700); front.clip(); }
    this.sheet(this.fresh, corners(this.fresh), at); front.restore();
  }

  // What comes out of a parcel: something that can draw itself standing at x, y. A book, or a picture made for it.
  contents(name) {
    if (Object.hasOwn(BOOKS, name)) { const book = this.novel ??= new BOOKS[name](); return { opens: true, draw: (ctx, how) => book.draw(ctx, { open: 0, flip: 0, ...how }) }; }
    const image = new Image(); image.src = `assets/parcel/${encodeURIComponent(name)}.png`;
    return { draw: (ctx, { x, y, turn, size, shadow }) => {
      if (!image.naturalWidth) return;                                     // not loaded, or there is no such picture
      const fit = Math.min(520 / image.naturalWidth, 560 / image.naturalHeight) * size, wide = image.naturalWidth * fit * Math.cos(turn), tall = image.naturalHeight * fit;
      if (shadow) ctx.drawImage(this.soot, x - wide * 0.62, y - 46, wide * 1.24, 84);
      ctx.drawImage(image, x - wide / 2, y - tall, wide, tall);
    } };
  }

  // The parcel lands, a knife cuts its tape, it springs open, and what was in it rises, shows itself and drops on the desk.
  unpack(t, now) {
    const { front, gift } = this, T = UNPACK, foot = 1790, sheet = (...all) => this.sheet(...all), leave = part(t, T.leave, T.drop);
    if (gift.opens && t >= T.open) { this.scene = 'book'; this.since = now - OPENING; this.heard?.('opens'); this.read(OPENING); return; }      // from here it is the scene 'book'
    const fall = clamp(t / T.land), after = t - T.land, hop = after < 0 ? 0 : 46 * Math.abs(Math.sin(after / 130)) * Math.exp(-after / 170), kick = t > T.pop ? Math.exp(-(t - T.pop) / 160) : 0;
    const swing = t - T.pop, open = swing > 0 ? clamp(swing / 260) * (1 + 0.12 * Math.sin(swing / 60) * Math.exp(-swing / 260)) : 0, cut = clamp((t - T.cut) / (T.cutEnd - T.cut));
    const strain = t > T.cutEnd + 150 && t < T.pop ? (t - T.cutEnd - 150) / (T.pop - T.cutEnd - 150) : 0;                // it wants to open
    const x = 540 + 6 * strain * Math.sin(t / 15), y = foot - (1 - fall * fall) * 2300 - hop + 14 * kick + 900 * leave * leave, turn = mix(mix(-0.8, 0.5, fall), 0.2, part(t, 900, 2200));
    this.thud(t < T.down ? after : t - T.down); this.dust(after, foot); this.dust(t - T.down, 1800);
    const mouth = foot - MOUTH, shine = t > T.pop ? Math.min(1, swing / 120) * (1 - part(t, T.drop - 500, T.drop)) : 0;
    if (shine > 0) this.rays(540, mouth, t, shine);
    // The contents: small and deep in the parcel, then large above it, then as they are on the desk.
    const up = part(t, T.pop + 250, T.up), drop = clamp((t - T.drop) / (T.down - T.drop)), high = mix(foot - 20, mouth - 70 + 8 * Math.sin(t / 300) * up, up), landed = drop === 1;
    const away = gift.opens ? 0 : part(t, 11400, 12500), hop2 = landed ? 24 * Math.abs(Math.sin((t - T.down) / 105)) * Math.exp(-(t - T.down) / 110) : 0;
    const show = () => gift.draw(front, { x: 540, y: mix(high, 1800, drop * drop) - hop2 + 900 * away * away, turn: mix(0.7 * Math.sin((t - T.pop) / 520) * (1 - part(t, T.drop - 300, T.down)), gift.opens ? -0.66 : 0, part(t, T.drop - 300, T.down)), size: mix(mix(0.52, 1.1, up), 1, drop), gleam: clamp((t - T.up + 200) / 1100), shadow: landed });
    const outside = high < mouth - 45;                                    // it is clear of the parcel's front
    if (leave < 1) {
      const at = this.parcel.draw(front, sheet, { x, y, turn, cut, open, shine, inside: outside ? null : show });
      const come = part(t, T.cut - 500, T.cut), go = part(t, T.cutEnd, T.cutEnd + 400);
      if (come > 0 && go < 1) knife(front, at[0] - 500 * (1 - come) + 700 * go, at[1] - 260 * (1 - come) - 300 * go + (cut > 0 && cut < 1 ? 3 * Math.sin(t / 23) : 0));
    }
    if (outside) show();
    if (t > T.pop) this.glitter(swing, 110, 540, mouth, 1);
    if (kick > 0.03) { front.globalAlpha = 0.75 * kick; front.globalCompositeOperation = 'lighter'; front.drawImage(this.flame, 540 - 520, mouth - 460, 1040, 920); front.globalCompositeOperation = 'source-over'; front.globalAlpha = 1; }
  }

  // Something heavy landed, since ms ago: the whole picture shakes.
  thud(since) {
    const room = this.front.canvas.parentElement, hit = since > 0 && since < 700 ? Math.exp(-since / 120) : 0;
    if (room) room.style.transform = hit > 0.01 ? `translate(${(7 * hit * Math.sin(since / 13)).toFixed(1)}px, ${(15 * hit * Math.cos(since / 19)).toFixed(1)}px)` : '';
  }

  dust(since, foot) {
    if (since <= 0 || since >= 1000) return;
    const { front } = this, old = since / 1000;
    for (let i = 0; i < 20; i++) { const side = i % 2 ? 1 : -1, size = 60 + (100 + i * 6) * old; front.globalAlpha = 0.55 * (1 - old) ** 1.5; front.drawImage(this.vapour, 540 + side * (190 + (50 + i * 15) * Math.sqrt(old)) - size / 2, foot - 4 - (i * 37 % 70) * old - size / 2, size, size * 0.8); }
    front.globalAlpha = 1;
  }

  // The book slams down and the whole desk feels it; it shows how thick it is, opens, and its first pages go over to page 4.
  // Then a marker goes over what matters.
  // held: the chat holds the book: { spread, leave, idle: the number of the open pages when nothing moves, or false }
  read(t, held = null) {
    const { front } = this, foot = 1800, since = t - 560, leave = held ? held.leave : part(t, 21000, 22300), quiet = held ? held.idle !== false : t > 14200 && t < 21000;
    this.thud(since);
    const near = 1 + 0.025 * part(t, 8000, 21000);                         // the eye comes slowly closer
    front.save(); front.translate(540, 1500); front.scale(near, near); front.translate(-540, -1500);
    if (held && this.stillOf !== held.idle) { this.still = null; this.stillOf = held.idle; }
    if (quiet && this.still) front.drawImage(this.still, 0, 0);            // nothing else moves while people read
    else {
      const fall = clamp(t / 560), hop = since < 0 ? 0 : 30 * Math.abs(Math.sin(since / 115)) * Math.exp(-since / 120);
      for (let i = 0; i < 26 && since > 0 && since < 1500; i++) {          // dust: it is heavy
        const old = since / 1500, side = i % 2 ? 1 : -1, size = 50 + (120 + i * 7) * old; front.globalAlpha = 0.6 * (1 - old) ** 1.5;
        front.drawImage(this.vapour, 540 + side * (150 + (50 + i * 15) * Math.sqrt(old)) - size / 2, foot - 4 - (i * 37 % 90) * old - size / 2, size, size * 0.8);
      }
      front.globalAlpha = 1;
      const turn = mix(mix(1.1, 0.62, fall), mix(-0.66, 0, part(t, 3300, 4500)), part(t, 1400, 2700));      // first its back, then its pages, then its face
      const shape = { x: 540, y: foot - (1 - fall * fall) * 2300 - hop + 900 * leave * leave, turn, open: clamp((t - 3800) / 1500), flip: clamp((t - 5200) / 3300), size: mix(1, 1.08, part(t, 4000, 5600)), gleam: clamp((t - 1700) / 1700), marked: held ? 0 : clamp((t - 9200) / 4600) * 4, spread: held?.spread };
      const target = quiet ? (this.still = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 })).getContext('2d') : front;
      this.novel.draw(target, shape);
      if (quiet) front.drawImage(this.still, 0, 0);
    }
    front.restore();
  }

  // An order from the chat for the CV. It covers the screen, so only when nothing else happens on the desk, and not again for a while.
  showCV(now) {
    if (this.scene || now < (this.cvAgain ?? 0)) return;
    this.cvAgain = now + CV_LENGTH + CV_REST;
    this.hear({ type: 'scene', name: 'cv' }, now); this.heard?.('cv');
  }

  // An order from the chat for the book: open, next, back, close, or page with its number. What comes while a page is
  // turning waits its turn.
  order(what, now, number = 0) {
    const t = now - this.since, start = since => { this.novel ??= new BOOKS[this.title](); Object.assign(this, { scene: 'reading', since, last: now, still: null, stillOf: null, chat: { from: 0, to: 0, when: -9999, touched: now, closing: 0, waiting: [] } }); };
    if (!this.scene && (what === 'open' || what === 'page')) { start(now); this.heard?.('reading'); if (what === 'open') return; }
    if (this.scene === 'book' && t > 8800 && t < 20500) start(now - 8800);                          // the show's own book: now it is theirs
    const { chat } = this;
    if (this.scene !== 'reading' || chat.closing) return;
    chat.touched = now;
    if (now - this.since < 8600 || now - chat.when < TURN) { if (chat.waiting.length < 5) chat.waiting.push([what, number]); return; }
    if (what === 'close') { chat.closing = now; this.heard?.('close'); return; }
    const to = clamp(what === 'next' ? chat.to + 1 : what === 'back' ? chat.to - 1 : what === 'page' ? Book.at(number) : chat.to, 0, this.novel.count - 1);
    if (to !== chat.to) { Object.assign(chat, { from: chat.to, to, when: now }); this.heard?.('page'); }
  }

  // The book while the chat holds it. After a while without orders it goes away, so the desk is free again.
  hold(t, now) {
    const { chat, front } = this;
    if (chat.waiting.length && t > 8600 && now - chat.when > TURN && !chat.closing) this.order(...(([what, number]) => [what, now, number])(chat.waiting.shift()));
    if (!chat.closing && now - chat.touched > 90000) chat.closing = now;
    if (chat.closing && now - chat.closing > 1300) { this.scene = null; front.clearRect(0, 0, 1080, 1920); return; }
    const far = clamp((now - chat.when) / TURN), idle = t > 8600 && far === 1 && !chat.closing;
    if (idle && this.stillOf === chat.to && now - chat.when > TURN + 200) this.novel.spread(Math.min(chat.to + 1, this.novel.count - 1));      // the next one is ready before it is wanted
    this.read(Math.min(t, 8700), { spread: [chat.from, chat.to, far], leave: part(now - chat.closing, 0, 1300) * !!chat.closing, idle: idle && chat.to });
  }

  // The disk on its way up, turning twice around itself. Gives back its corners. out: 0 in the box, 1 above it
  spin(spots, out, t) {
    const up = 470 * out + 12 * Math.sin(t / 260) * part(out, 0.9, 1), angle = 4 * Math.PI * part(out, 0.15, 1), k = Math.cos(angle), mid = (spots[0][0] + spots[1][0] + spots[2][0] + spots[3][0]) / 4;
    const thin = Math.abs(k) < 0.05 ? 0.05 : Math.abs(k), at = spots.map(([a, b]) => [mid + (a - mid) * thin, b - up]);
    this.sheet(k >= 0 ? this.fresh : this.box.back, corners(this.fresh), at); return at;
  }

  // Light out of the open box.
  rays(x, y, t, much) {
    const { front } = this; front.save(); front.globalCompositeOperation = 'lighter'; front.translate(x, y);
    for (let i = 0; i < 9; i++) {
      const lean = (i - 4) * 0.23 + 0.05 * Math.sin(t / 420 + i * 1.7), long = 760 + 120 * Math.sin(t / 300 + i * 2.3), wide = 0.05 + 0.02 * Math.sin(t / 250 + i), at = a => [Math.sin(a) * long, -Math.cos(a) * long];
      const light = front.createLinearGradient(0, 0, ...at(lean)); light.addColorStop(0, `rgba(255,214,120,${0.36 * much})`); light.addColorStop(1, 'rgba(255,190,80,0)');
      front.fillStyle = light; front.beginPath(); front.moveTo(-60 + i * 15, 0); front.lineTo(...at(lean - wide)); front.lineTo(...at(lean + wide)); front.lineTo(-45 + i * 15, 0); front.fill();
    }
    front.restore();
  }

  // Bits of gold and coloured paper thrown up from a place, t ms ago.
  glitter(t, many, x, y, power) {
    const { front } = this, s = t / 1000;
    for (let i = 0; i < many; i++) {
      const luck = n => { const v = Math.sin(i * 12.99 + n * 78.23) * 43758.55; return v - Math.floor(v); }, life = (1.8 + 1.8 * luck(1)) * (0.5 + power / 2);
      if (s > life) continue;
      const slow = (1 - Math.exp(-1.6 * s)) / 1.6, px = x + (luck(2) - 0.5) * 1500 * power * slow + 22 * Math.sin(s * 5 + i), py = y - (700 + 1300 * luck(3)) * power * slow + 230 * s * s * power;
      front.save(); front.globalAlpha = Math.min(1, (life - s) * 2.5); front.translate(px, py); front.rotate(luck(4) * 6 + s * (luck(5) - 0.5) * 12); front.scale(1, Math.cos(s * (6 + 8 * luck(6)) + i));
      front.fillStyle = ['#d9a441', '#fbe6a6', '#f4ead2', '#2f8fd8', '#e0453a', '#55d6c2'][i % 6]; const size = (9 + 11 * luck(7)) * (0.6 + 0.4 * power); front.fillRect(-size / 2, -size / 3, size, size * 0.66); front.restore();
    }
  }

  // Lays a picture's four-cornered part on any four corners, in small triangles.
  sheet(image, from, to, front = this.front) {
    const N = 8;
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
