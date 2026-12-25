// A small 3D cat for the PC's screen, drawn the way games did it in 1995: few triangles, big pixels, wobbly corners,
// dithered shades. She has a skeleton: give draw() a pose and the bones, legs and tail work out the rest.
// Units: she is about 26 high. x is where she faces, y is up, z is towards her right side.
const W = 170, H = 124, FLOOR = 100, SCALE = 1.42;                       // her own little picture, in big pixels
export const PIXEL = 2, FOOT = [W / 2 * PIXEL, FLOOR * PIXEL];           // one big pixel on the screen; where she stands in the picture
const FUR = [226, 128, 46], DARK = [158, 74, 22], CREAM = [246, 226, 196], PINK = [232, 140, 140], EYE = [150, 220, 90], BLACK = [22, 16, 20];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => add(a, b, -1);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);

export const POSES = {
  // h: height of her back. pitch: chest up. head: [forward, up] from the chest. feet: front left, front right, back left, back right, each [x, y].
  // tail: [up at the root, curl, to her side]. curl: her body bends round to the side
  stand: { h: 18.5, pitch: 0, arch: 0, head: [7, 6], feet: [[9, 0], [9, 0], [-11, 0], [-11, 0]], tail: [0.9, 0.12, 0], curl: 0 },
  sit: { h: 12.6, pitch: 0.86, arch: 0, head: [3.5, 7.5], feet: [[9.5, 0], [9.5, 0], [1, 0], [1, 0]], tail: [-0.1, 0.05, 1.3], curl: 0 },
  lie: { h: 6.2, pitch: 0.08, arch: 0.5, head: [7, 5.5], feet: [[21, 0.4], [20, 0.4], [-3, 0.4], [-3, 0.4]], tail: [-0.55, -0.2, 1.5], curl: 0 },
  sleep: { h: 5.8, pitch: -0.02, arch: 0.6, head: [7.5, -1], feet: [[19, 0.4], [18, 0.4], [-3, 0.4], [-3, 0.4]], tail: [-0.6, -0.22, 1.5], curl: 0.35 },
  crouch: { h: 10, pitch: -0.12, arch: 0.8, head: [8, 3], feet: [[11, 0], [11, 0], [-8, 0], [-8, 0]], tail: [0.1, 0.1, 0], curl: 0 },
  leap: { h: 18, pitch: 0.42, arch: -0.5, head: [8, 4], feet: [[20, 14], [21, 12], [-20, 4], [-19, 2]], tail: [0.1, 0.05, 0], curl: 0 },
  fall: { h: 20, pitch: -0.25, arch: 1, head: [7, 7], feet: [[15, 3], [14, 1], [-14, 6], [-13, 4]], tail: [1.4, 0.1, 0], curl: 0 },
  stretch: { h: 13, pitch: -0.5, arch: -1.4, head: [7, 6], feet: [[21, 0], [21, 0], [-10, 0], [-10, 0]], tail: [1.3, 0.2, 0], curl: 0 },
};

export class Body {
  constructor() {
    this.canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    this.ctx = this.canvas.getContext('2d'); this.image = this.ctx.createImageData(W, H); this.depth = new Float32Array(W * H);
  }

  // pose: see POSES, plus yaw (0 = she faces right, going round towards the viewer), look: [turn, up, tilt] of her head,
  // ears: [left, right], lids: 0 open to 1 shut, jaw, sway of the tail, breath
  draw(pose) {
    this.image.data.fill(0); this.depth.fill(-1e9);
    const { h, pitch, arch, head, feet, tail, curl, yaw, look, ears, lids, jaw = 0, sway = 0, breath = 0 } = pose;
    const c = Math.cos(yaw), s = Math.sin(yaw), low = 0.2;                                         // the camera looks down on her a little
    this.view = ([x, y, z]) => { const X = x * c - z * s, Z = x * s + z * c, y2 = y * Math.cos(low) - Z * Math.sin(low), k = 1 + Z / 220; return [W / 2 + X * SCALE * k, FLOOR - y2 * SCALE * k, Z * Math.cos(low) + y * Math.sin(low)]; };
    const cp = Math.cos(pitch), sp = Math.sin(pitch), side = k => curl * 9 * k * k;
    const chest = [11 * cp, h + 11 * sp, side(1)], hips = [-11 * cp, Math.max(5, h - 11 * sp), side(-1)], middle = [0, h + arch * 2.2 + 0.4, -curl * 2];
    // Her back: a curve through hips, middle and chest.
    const back = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return mix(mix(hips, add(middle, minus(middle, mix(hips, chest, 0.5))), t), mix(add(middle, minus(middle, mix(hips, chest, 0.5))), chest, t), t); });
    const fat = [3.6, 5.2, 5.7, 5.6, 5.3, 5.2, 5.3, 5.5, 5.4, 4.9, 3.6].map((r, i) => r + breath * Math.sin(Math.PI * i / 10) * 0.45);
    this.tube(back, fat, 9, (i, up) => (up < -0.55 ? CREAM : i % 2 && up > -0.1 ? DARK : FUR));
    // Legs: the feet are where the pose says, and the knees bend to make them reach.
    const hipOf = [[mix(back[9], back[10], 0.2), 3.1, -1], [mix(back[9], back[10], 0.2), -3.1, -1], [back[1], 3.4, 1], [back[1], -3.4, 1]];
    feet.forEach(([x, y], i) => {
      const [root, z, side_] = hipOf[i], bend = root[1] < 9 && i < 2 ? -side_ : side_, from = add(root, [0, -2.2, z]), foot = [x, y + 1.3, root[2] + z], rear = i > 1;
      const knee = this.knee(from, foot, rear ? 9.5 : 9, bend);
      this.tube([from, mix(from, knee, 0.5), knee], rear ? [4.2, 3.6, 2.1] : [2.9, 2.5, 1.9], 6, ring => (ring === 0 ? FUR : DARK));
      this.tube([knee, mix(knee, foot, 0.6), foot], [2, 1.6, 1.6], 6, ring => (ring === 0 ? FUR : CREAM));
      this.tube([add(foot, [-1.2, -0.1, 0]), add(foot, [1.2, -0.1, 0]), add(foot, [3, -0.4, 0])], [1.5, 1.9, 1.1], 6, () => CREAM);
    });
    // Tail: seven short bones, each turned a little more than the one before it.
    const bones = [add(back[0], [0.8, 1.6, 0])];
    for (let i = 0, up = tail[0], turn = tail[2]; i < 8; i++) {
      up += tail[1] + 0.16 * Math.sin(sway - i * 0.75) * (i / 4); turn += 0.1 * Math.cos(sway * 0.8 - i * 0.6);
      bones.push(add(bones.at(-1), [-Math.cos(up) * Math.cos(turn) * 3.3, Math.sin(up) * 3.3, Math.cos(up) * Math.sin(turn) * 3.3]));
    }
    this.tube(bones, [2, 1.9, 1.8, 1.7, 1.6, 1.6, 1.5, 1.4, 0.8], 6, i => (i > 6 ? CREAM : i % 2 ? DARK : FUR));
    this.head(chest, head, look, ears, lids, jaw);
    this.ctx.putImageData(this.image, 0, 0);
    return this.canvas;
  }

  knee(a, b, bone, bend) {
    const d = minus(b, a), far = Math.min(Math.hypot(...d), bone * 1.98), out = Math.sqrt(Math.max(0, bone * bone - far * far / 4)), [x, y] = unit([d[0], d[1], 0]);
    return add(mix(a, b, 0.5), [-y * out * bend, x * out * bend, 0]);
  }

  head(chest, [forward, up], [turn, nod, tilt], ears, lids, jaw) {
    const at = add(chest, [forward, up, 0]);
    this.tube([add(chest, [-1.5, 0.5, 0]), mix(chest, at, 0.55), at], [4.8, 4.1, 3.9], 8, (i, y) => (y < -0.3 ? CREAM : FUR));
    // turn: to her side; nod: up; tilt: ear to shoulder.
    const f = [Math.cos(nod) * Math.cos(turn), Math.sin(nod), Math.cos(nod) * Math.sin(turn)], r0 = unit(cross(f, [0, 1, 0])), u0 = cross(r0, f);
    const r = add(r0.map(v => v * Math.cos(tilt)), u0, Math.sin(tilt)), u = add(u0.map(v => v * Math.cos(tilt)), r0, -Math.sin(tilt));
    const p = (x, y, z) => add(add(add(at, f, x), u, y), r, z);
    const skull = [[-4.6, 0.6, 2.4, 2.6], [-2.6, 0.7, 4.7, 5.2], [0, 0.6, 5.3, 6.1], [2.4, 0.3, 4.7, 5.6], [4.2, -0.2, 3.4, 4.1], [5, -0.4, 2, 2.6]];
    const ring = ([x, y, tall, wide]) => Array.from({ length: 10 }, (_, i) => { const a = (i + 0.5) / 10 * 2 * Math.PI; return p(x, y + tall * Math.cos(a), wide * Math.sin(a)); });
    this.skin(skull.map(ring), (i, a) => (Math.cos(a) < -0.35 ? CREAM : i === 1 && Math.cos(a) > 0.5 ? DARK : i === 3 && Math.abs(Math.sin(a)) < 0.45 && Math.cos(a) > 0 ? DARK : FUR));
    this.skin([[3.6, -1.7, 1.9, 2.9], [5.6, -1.7, 1.7, 2.4], [6.3, -1.5, 0.9, 1.4]].map(ring), () => CREAM);                 // muzzle
    if (jaw > 0.05) this.skin([[3.4, -3.4 - jaw, 0.9, 1.9], [5.5, -3.6 - 2 * jaw, 0.7, 1.4]].map(ring), () => PINK);
    this.triangle(p(6.5, -0.5, -0.9), p(6.5, -0.5, 0.9), p(6.7, -1.6, 0), PINK, 1);
    for (const k of [-1, 1]) {
      const flick = ears[k < 0 ? 0 : 1], tip = p(-0.6 - 2.4 * flick, 10.2 - 1.5 * Math.abs(flick), k * (4.9 + 1.6 * flick)), [a, b, c, d] = [p(1.2, 4.6, k * 1.5), p(0.8, 3.2, k * 5.6), p(-2.4, 3.4, k * 4.9), p(-2, 5, k * 1.8)];
      this.triangle(a, b, tip, PINK); this.triangle(b, c, tip, FUR); this.triangle(c, d, tip, DARK); this.triangle(d, a, tip, FUR);
      const eye = (x, y, z, w, t, ink) => { const q = [[-w, -t], [w, -t * 0.7], [w, t], [-w, t * 0.8]].map(([m, n]) => p(x - 0.16 * m * 1, y + n, k * (z + m))); this.triangle(q[0], q[1], q[2], ink, 1); this.triangle(q[0], q[2], q[3], ink, 1); };
      const open = 1 - lids;
      if (open < 0.2) eye(4.75, 0.55, 2.5, 1.35, 0.3, BLACK);
      else { eye(4.95, 0.8, 2.55, 1.5, 1.5 * open, EYE); eye(5.2, 0.8, 2.45, 0.6, 1.4 * open, BLACK); }
      for (const [y, far] of [[-1.2, 0.6], [-2, -0.6]]) this.line(p(5.4, y, k * 2), p(4.4, y + far, k * 8.2), CREAM);
    }
  }

  // Skin over a row of bones. ink(ring, up): up is 1 on top of her and -1 underneath.
  tube(points, sizes, sides, ink) {
    this.skin(points.map((point, i) => {
      const along = unit(minus(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])), flat = Math.abs(along[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0];
      const r = unit(cross(along, flat)), u = cross(r, along);
      return Array.from({ length: sides }, (_, n) => { const a = (n + 0.5) / sides * 2 * Math.PI; return add(add(point, u, Math.cos(a) * sizes[i]), r, Math.sin(a) * sizes[i] * 0.94); });
    }), (i, a) => ink(i, Math.cos(a)));
  }

  skin(rings, ink) {
    const n = rings[0].length, angle = k => (k + 1) / n * 2 * Math.PI, centre = ring => ring.reduce((sum, v) => add(sum, v, 1 / n), [0, 0, 0]);
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k]], colour = ink(i, angle(k));
      this.triangle(a, b, c, colour); this.triangle(a, c, d, colour);
    }
    for (const [ring, i] of [[rings[0], 0], [rings.at(-1), rings.length - 2]]) { const mid = centre(ring); for (let k = 0; k < n; k++) this.triangle(ring[k], ring[(k + 1) % n], mid, ink(i, angle(k))); }
  }

  // One flat triangle with a depth test. Corners jump to whole pixels, as they did on the consoles of the time. glow: no shade
  triangle(a, b, c, colour, glow = 0) {
    const [A, B, C] = [a, b, c].map(p => { const [x, y, z] = this.view(p); return [Math.round(x), Math.round(y), z]; });
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (!area) return;
    const n = unit(cross(minus(B, A), minus(C, A))), out = n[2] < 0 ? n.map(v => -v) : n;                       // towards us
    const light = glow ? 1 : 0.52 + 0.42 * Math.max(0, -out[1] * 0.75 + out[0] * 0.25 + out[2] * 0.6), cool = glow ? 0 : Math.max(0, -out[0]) * 26;
    const { data } = this.image, lift = glow ? 0.6 : 0;
    for (let y = Math.max(0, Math.min(A[1], B[1], C[1])); y <= Math.min(H - 1, Math.max(A[1], B[1], C[1])); y++)
      for (let x = Math.max(0, Math.min(A[0], B[0], C[0])); x <= Math.min(W - 1, Math.max(A[0], B[0], C[0])); x++) {
        const u = ((B[0] - x) * (C[1] - y) - (C[0] - x) * (B[1] - y)) / area, v = ((C[0] - x) * (A[1] - y) - (A[0] - x) * (C[1] - y)) / area, w = 1 - u - v;
        if (u < 0 || v < 0 || w < 0) continue;
        const z = u * A[2] + v * B[2] + w * C[2] + lift, at = y * W + x;
        if (z <= this.depth[at]) continue;
        this.depth[at] = z;
        const grain = BAYER[(y & 3) * 4 + (x & 3)] * 16;
        for (let k = 0; k < 3; k++) data[at * 4 + k] = Math.round((colour[k] * light + (k === 2 ? cool : 0) + grain) / 16) * 16;       // few shades
        data[at * 4 + 3] = 255;
      }
  }

  line(a, b, colour) {
    const A = this.view(a), B = this.view(b), n = Math.ceil(Math.max(Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])));
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = mix(A, B, i / (n || 1)), at = Math.round(y) * W + Math.round(x);
      if (x < 0 || x >= W || y < 0 || y >= H || z < this.depth[at]) continue;
      for (let k = 0; k < 3; k++) this.image.data[at * 4 + k] = colour[k]; this.image.data[at * 4 + 3] = 255;
    }
  }
}
