// The cat that lives on the PC's screen, like the desktop pets of the 90s. She naps on the advert, comes down to walk
// along Notepad, bats at the cursor, washes, stretches and stares at the viewers. Nobody scripts the order: mind()
// below decides as it goes. When the PC burns she runs away and comes back when it is over.
import { Body, POSES, PIXEL, FOOT } from './body.js';

const AD = { y: 103, from: 625, to: 790 };                               // the top edge of the advert
const RIGHT = 0.4, LEFT = Math.PI - 0.4, YOU = 1.25;                     // which way she faces
const R = (from, to) => from + Math.random() * (to - from), near = (a, b, p) => a + (b - a) * p, bound = (v, a, b) => Math.min(b, Math.max(a, v));
const blend = (a, b, p) => (Array.isArray(a) ? a.map((v, i) => blend(v, b[i], p)) : near(a, b, p));

export class Pet {
  constructor(hear = () => {}) {
    Object.assign(this, { body: new Body(), hear, x: 700, y: AD.y, high: true, yaw: YOU, drawn: 0, last: 0, now: 0, pose: structuredClone(POSES.lie), want: 'lie', target: null,
      ears: [0, 0], flick: [0, 0], lids: 0, blinkAt: 0, flickAt: 0, look: [0, 0, 0], tilt: 0, sway: 0, jaw: 0, paw: null, pace: 0, phase: 0, away: false, asked: [] });
    this.life = this.mind();
  }

  // Where she can stand now: Notepad's title bar, the bottom of the editor, or the taskbar of the system.
  ground(pc) { return pc.note && (pc.mode === 'editor' || pc.mode === 'shell') ? 554 : pc.mode === 'editor' ? 712 : pc.mode === 'shell' ? 750 : 686; }
  // During a film she stays on the advert, out of the picture.
  get calm() { return this.pc.mode === 'editor' || this.pc.mode === 'shell'; }

  // The code has come down to where she stands: she must not cover what is being typed.
  get crowded() { return this.pc.mode === 'editor' && this.cursor[1] > this.ground(this.pc) - 165; }

  // ---------- What she does. Each yield is one moment ----------
  *stay(ms, each) { for (const until = this.now + ms; this.now < until && !this.scared && !(ms > 700 && !this.high && this.crowded);) { each?.(); yield; } }
  *turn(yaw) { this.face = yaw; yield* this.stay(260); }

  *go(x, speed = 95) {
    if (Math.abs(x - this.x) < 8) return;
    this.face = x > this.x ? RIGHT : LEFT; this.want = 'stand';
    yield* this.stay(220);
    this.pace = speed; this.target = null;
    while (Math.abs(x - this.x) > 5 && (!this.scared || speed > 300)) { this.x += Math.sign(x - this.x) * Math.min(speed * this.step, Math.abs(x - this.x)); yield; }
    this.pace = 0;
  }

  *leap(x, y, high) {
    this.face = x > this.x ? RIGHT : LEFT; this.want = 'crouch'; this.target = [x, y];
    yield* this.stay(650, () => { this.wiggle = 1; }); this.wiggle = 0;
    const from = [this.x, this.y], ms = 560 + Math.abs(y - from[1]) * 0.35, start = this.now, top = Math.min(from[1], y) - 46;
    this.flying = true; this.want = 'leap';
    for (let p = 0; p < 1;) {
      p = Math.min(1, (this.now - start) / ms); const land = high ? y : this.ground(this.pc);
      this.x = near(from[0], x, p); this.y = (1 - p) * (1 - p) * from[1] + 2 * p * (1 - p) * (2 * top - (from[1] + land) / 2 + 20) + p * p * land;
      if (p > 0.6) this.want = 'fall';
      yield;
    }
    this.flying = false; this.high = high; this.y = high ? y : this.ground(this.pc); this.hear('thump'); this.want = 'crouch'; this.target = null;
    yield* this.stay(260); this.want = 'stand';
  }

  *nap() {
    yield* this.turn(Math.random() < 0.5 ? 0.75 : Math.PI - 0.75); this.want = 'lie';
    yield* this.stay(R(1500, 3500)); this.shut = true; this.want = 'sleep'; this.target = null;
    yield* this.stay(R(9000, 24000)); this.shut = false; this.want = 'lie';
    yield* this.stay(R(900, 2000)); this.jaw = 0; yield* this.stay(900, () => { this.jaw = 1.1; this.shut = true; }); this.jaw = 0; this.shut = false;      // a yawn
  }
  *watch() {                                                             // the viewers, the cursor, or something only she can see
    yield* this.turn(Math.random() < 0.6 ? YOU : R(0.6, 2.4)); this.want = this.high ? 'lie' : 'sit';
    for (let i = 0; i < 3 && !this.scared; i++) {
      this.target = Math.random() < 0.5 ? null : Math.random() < 0.6 ? this.cursor : [R(0, 860), R(0, 500)];
      this.tilt = Math.random() < 0.35 ? R(-0.45, 0.45) : 0; yield* this.stay(R(1200, 3200));
    }
    this.tilt = 0; this.target = null;
  }
  *wash() {
    yield* this.turn(YOU - 0.35); this.want = 'sit'; yield* this.stay(500);
    for (let i = 0; i < 9 && !this.scared; i++) yield* this.stay(300, () => { const lick = Math.sin(this.now / 48); this.paw = [11 + lick, 17 + 3 * lick]; this.nod = -0.5 + 0.25 * lick; this.shut = true; });
    this.paw = null; this.nod = 0; this.shut = false; yield* this.stay(400);
  }
  *hunt() {                                                              // the cursor
    this.target = this.cursor; const side = this.cursor[0] > 300 ? -1 : 1, spot = bound(this.cursor[0] + side * 62, 70, 520);
    yield* this.go(spot, 210); yield* this.turn(side < 0 ? RIGHT : LEFT); this.want = 'crouch'; this.target = this.cursor;
    yield* this.stay(R(900, 1700), () => { this.wiggle = 1; this.target = this.cursor; }); this.wiggle = 0; this.want = 'sit';
    for (let i = 0; i < 6 && !this.scared; i++) { this.hear('tap'); yield* this.stay(210, () => { this.paw = [15 + 5 * Math.sin(this.now / 33), 24 + 5 * Math.cos(this.now / 33)]; this.target = this.cursor; }); this.paw = null; yield* this.stay(i === 2 ? 700 : 90); }
    this.target = null; yield* this.stay(900);
  }
  *flee() {
    this.shut = false; this.paw = null; this.jaw = 0; this.tilt = 0; this.wiggle = 0; this.nod = 0; this.target = null; this.want = 'fall';
    const until = this.now + 420; while (this.now < until) { this.hop = 26 * Math.sin(Math.PI * Math.min(1, 1 - (until - this.now) / 420)); yield; } this.hop = 0;
    if (this.high) yield* this.leap(500, 0, false);
    yield* this.go(-130, 420); this.away = true;
    while (this.scared) yield;
    const back = this.now + R(2500, 5000); while (this.now < back) yield;
    this.away = false; this.y = this.ground(this.pc); yield* this.go(R(90, 200), 45); yield* this.watch();              // carefully
  }

  // Something new on the desk: she comes to the edge of the glass, looks at it and jumps when it pops.
  *marvel() {
    this.shut = false; this.jaw = 0; this.paw = null; this.nod = 0;
    if (this.high) yield* this.leap(480, 0, false);
    yield* this.go(bound(this.curious?.x ?? 440, 90, 520), 260); this.want = 'sit'; this.face = YOU;
    while (this.curious && !this.scared && !this.asked.length) {
      this.target = [this.curious.x, this.curious.y]; this.tilt = 0.3 * Math.sin(this.now / 900);
      if (this.curious.pop) { const from = this.now; this.want = 'fall'; while (this.now < from + 420) { this.hop = 60 * Math.sin(Math.PI * (this.now - from) / 420); yield; } this.hop = 0; this.want = 'sit'; }
      yield;
    }
    this.tilt = 0; this.target = null;
  }

  // The chat asks for something: see obey(). She does it at once, and up to three wait their turn.
  order(what) {
    if (this.away || this.scared || this.asked.length >= 3) return;
    this.asked.push(what);
    if (!this.flying && !this.busy) { this.life = this.mind(); this.hop = 0; }
  }
  *obey(what) {
    this.busy = true; Object.assign(this, { shut: false, jaw: 0, paw: null, nod: 0, wiggle: 0, pace: 0, tilt: 0, target: null });
    if (what === 'jump') for (let i = 0; i < 2 && !this.scared; i++) {
      this.want = 'crouch'; yield* this.stay(330); this.want = 'fall';
      for (const from = this.now; this.now < from + 520;) { this.hop = (this.high ? 62 : 110) * Math.sin(Math.PI * bound((this.now - from) / 520, 0, 1)); yield; }
      this.hop = 0; this.hear('thump'); this.want = 'stand'; yield* this.stay(180);
    }
    if (what === 'sit') { yield* this.turn(YOU); this.want = 'sit'; yield* this.stay(5000); }
    if (what === 'stretch') { yield* this.turn(RIGHT); this.want = 'stretch'; this.shut = true; yield* this.stay(2600); }
    if (what === 'run') { const [a, b] = this.high ? [AD.from, AD.to] : [70, 520]; for (let i = 0; i < 4 && !this.scared; i++) yield* this.go(i % 2 ? a : b, this.high ? 260 : 340); }
    if (what === 'wash') yield* this.wash();
    if (what === 'yawn') { yield* this.turn(YOU); this.want = 'sit'; yield* this.stay(400); this.shut = true; yield* this.stay(1500, () => { this.jaw = near(this.jaw, 1.2, 0.15); }); this.jaw = 0; }
    if (what === 'hunt') { if (this.high) yield* this.leap(430, 0, false); yield* this.hunt(); }
    if (what === 'spin') { this.want = 'stand'; for (const from = this.now; this.now < from + 1500 && !this.scared;) { this.yaw += 11 * this.step; this.face = this.yaw; yield; } this.yaw = this.yaw % (2 * Math.PI); this.face = YOU; }
    if (what === 'wave') { yield* this.turn(YOU); this.want = 'sit'; yield* this.stay(350); yield* this.stay(2600, () => { this.paw = [15 + 4 * Math.sin(this.now / 95), 27 + 2 * Math.cos(this.now / 95)]; }); this.paw = null; }
    if (what === 'dance') { this.want = 'stand'; for (const from = this.now; this.now < from + 4200 && !this.scared;) { const beat = (this.now - from) / 210; this.hop = 16 * Math.abs(Math.sin(beat * Math.PI / 2)); this.tilt = 0.4 * Math.sin(beat * Math.PI / 2); this.face = YOU + 0.75 * Math.sign(Math.sin(beat * Math.PI / 4)); this.paw = Math.sin(beat * Math.PI / 4) > 0 ? [13, 18] : null; yield; } this.hop = 0; this.tilt = 0; this.paw = null; this.face = YOU; }
    if (what === 'up' && !this.high) yield* this.leap(700, AD.y, true);
    if (what === 'down' && this.high) yield* this.leap(430, 0, false);
    if (what === 'sleep') { yield* this.turn(0.75); this.shut = true; this.want = 'sleep'; yield* this.stay(8000); }
    this.shut = false; this.want = 'stand'; yield* this.stay(250); this.busy = false;
  }

  *mind() {
    yield;
    for (;;) {
      if (this.scared) { this.busy = false; this.asked = []; yield* this.flee(); continue; }
      if (this.asked.length) { yield* this.obey(this.asked.shift()); continue; }
      if (this.curious) { yield* this.marvel(); continue; }
      const wish = Math.random();
      if (this.high) {
        if (this.calm && !this.crowded && wish < 0.4) { this.want = 'stand'; yield* this.go(AD.from, 60); yield* this.leap(R(380, 500), 0, false); }
        else if (wish < 0.68) yield* this.nap(); else if (wish < 0.86) yield* this.watch(); else yield* this.go(R(AD.from, AD.to), 60);
      } else if (!this.calm || this.crowded || wish < 0.13) { yield* this.go(R(440, 510)); yield* this.leap(R(660, 740), AD.y, true); }
      else if (wish < 0.36) yield* this.hunt(); else if (wish < 0.52) yield* this.wash(); else if (wish < 0.72) yield* this.watch();
      else if (wish < 0.8) { this.want = 'stretch'; yield* this.stay(1700, () => { this.shut = true; }); this.shut = false; this.want = 'stand'; yield* this.stay(300); }
      else yield* this.go(R(70, 520), Math.random() < 0.25 ? 230 : 95);
    }
  }

  // Something happened on the PC: she hears it before she cares.
  hears(event) { if (event.type === 'save' || event.key === 'Enter') this.flick = [this.now + 90, this.now + 90]; }

  // ---------- Her body follows what she wants ----------
  draw(ctx, pc, now, cursor, scared, curious = null) {
    Object.assign(this, { pc, now, cursor: cursor ?? [300, 300], step: Math.min(60, now - (this.last || now)) / 1000, last: now });
    if (!!curious !== !!this.curious && curious && !this.away && !this.flying && !this.busy && !scared) { this.life = this.mind(); this.pace = 0; this.wiggle = 0; }
    this.curious = curious;
    if (scared && !this.scared) this.life = this.mind();                  // she drops whatever she was doing
    if (scared && this.flying) { this.flying = false; }
    this.scared = scared; this.life.next();
    if (this.away) return;
    if (!this.flying && !this.high) { const floor = this.ground(pc); this.y = this.y < floor - 1 ? Math.min(floor, this.y + (260 + (this.fell = (this.fell ?? 0) + 1500 * this.step)) * this.step) : near(this.y, floor, 0.5); if (this.y >= floor - 1) this.fell = 0; }
    this.move(now);
    if (now - this.drawn > 60) { this.drawn = now; this.picture = this.body.draw(this.shape(now)); }      // 16 pictures a second, like the games of that time
    const wide = this.picture.width * PIXEL, tall = this.picture.height * PIXEL, x = Math.round(this.x), y = Math.round(this.y - (this.hop ?? 0));
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (!this.flying) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x - 40, this.y - 3, 80, 5); }
    ctx.drawImage(this.picture, x - FOOT[0], y - FOOT[1], wide, tall);
    if (this.want === 'sleep') for (let i = 0; i < 3; i++) {
      const p = (now / 2600 + i / 3) % 1; ctx.globalAlpha = Math.sin(Math.PI * p); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.direction = 'ltr';
      ctx.font = `bold ${Math.round(13 + 10 * p)}px Menlo, monospace`; ctx.fillText('z', x + (Math.cos(this.yaw) > 0 ? 1 : -1) * (48 + 16 * p), y - 40 - 44 * p);
    }
    ctx.restore();
  }

  move(now) {
    const p = 1 - Math.exp(-this.step * (this.flying ? 16 : 9)), goal = POSES[this.want];
    for (const key in goal) this.pose[key] = blend(this.pose[key], goal[key], p);
    this.yaw = near(this.yaw, this.face ?? YOU, p);
    // Her head goes to what interests her, but only as far as a neck can turn.
    let turn = Math.PI / 2 - this.yaw, nod = 0.05;
    if (this.target) { const dx = this.target[0] - this.x, dy = this.y - 70 - this.target[1]; turn = (dx > 0 ? 0.55 : Math.PI - 0.55) - this.yaw; nod = bound(Math.atan2(dy, Math.abs(dx) + 60), -0.6, 0.7); }
    if (this.pace) { turn = 0.25 * Math.sin(now / 900); nod = 0; }
    if (this.want === 'sleep') { turn = 0.5; nod = -0.25; }
    this.look = blend(this.look, [bound(turn, -1.25, 1.25), nod + (this.nod ?? 0), this.tilt], 1 - Math.exp(-this.step * 7));
    if (now > this.blinkAt + 120) this.blinkAt = now + (Math.random() < 0.2 ? 200 : R(1500, 4500));
    this.lids = near(this.lids, this.shut || now > this.blinkAt ? 1 : 0, 0.6);
    if (now > this.flickAt) { this.flick[Math.random() < 0.5 ? 0 : 1] = now; this.flickAt = now + R(700, 3500); }
    this.ears = this.ears.map((ear, i) => near(ear, this.scared ? 0.9 : now >= this.flick[i] && now < this.flick[i] + 110 ? 0.7 : this.want === 'crouch' ? 0.35 : 0, 0.5));
    this.sway += this.step * (this.want === 'sleep' ? 0.8 : this.want === 'crouch' ? 7 : 2.2); this.phase += this.step * this.pace / 9;
  }

  // The pose of this moment: what she wants, plus walking, breathing, a paw in the air.
  shape(now) {
    const { pose, phase, pace } = this, far = pace > 180 ? 9.5 : 6, all = { ...pose, yaw: this.yaw + (this.wiggle ? 0.07 * Math.sin(now / 45) : 0), look: this.look, ears: this.ears, lids: this.lids, jaw: this.jaw, sway: this.sway, breath: Math.sin(now / (this.want === 'sleep' ? 900 : 480)) };
    if (pace) {
      const run = pace > 180;
      all.feet = pose.feet.map(([x, y], i) => { const a = phase * (run ? 0.62 : 1) * 0.5 + (run ? [0, 0.5, 3, 3.5] : [0, 3.14, 4.71, 1.57])[i]; return [x + far * Math.cos(a), y + Math.max(0, -Math.sin(a)) * (run ? 6 : 3.4)]; });
      all.h = pose.h + (run ? 1.6 : 0.5) * Math.sin(phase * (run ? 0.31 : 1)); all.pitch = run ? 0.12 * Math.sin(phase * 0.31 + 1) : 0; all.arch = run ? 1.4 * Math.sin(phase * 0.31) : 0.2;
    }
    if (this.paw) all.feet = [this.paw, ...pose.feet.slice(1)];
    return all;
  }
}
