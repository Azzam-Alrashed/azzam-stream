// A parcel from the post, for a first reveal: brown cardboard, taped shut, that is cut open and gives out what is in it.
// It knows nothing about its contents: stage.js draws those between the back and the front of the parcel, see UNPACK there.
// It is a real box in space, seen from a little above: x to the right, y up, z towards us; its foot is at 0, 0, 0.
const W = 250, H = 330, D = 150, TAPE = 17, PITCH = 0.42;                  // W and D are half of its width and depth; TAPE is half of the tape
const CARD = '#b98a56', DARK = '#6b4c2b', INK = '#33261a', MONO = 'Menlo, monospace';
const clamp = v => Math.min(1, Math.max(0, v)), luck = n => { const v = Math.sin(n * 78.23 + 4.1) * 43758.55; return v - Math.floor(v); };
export const MOUTH = H * Math.cos(PITCH);                                   // how high its opening is on the picture

function card(width, height, shade, make = () => {}) {                    // a piece of cardboard, twice as fine as it is shown
  const picture = Object.assign(document.createElement('canvas'), { width: width * 2, height: height * 2 }), ctx = picture.getContext('2d');
  ctx.scale(2, 2); ctx.fillStyle = CARD; ctx.fillRect(0, 0, width, height);
  for (let x = 0; x < width; x += 5) { ctx.fillStyle = 'rgba(80,50,20,.07)'; ctx.fillRect(x, 0, 2, height); }                      // the waves inside it show through
  for (let i = 0; i < width * height / 90; i++) { ctx.fillStyle = i % 2 ? 'rgba(70,42,16,.13)' : 'rgba(255,232,190,.13)'; ctx.fillRect(Math.random() * width, Math.random() * height, 2 + Math.random() * 7, 1); }
  make(ctx); ctx.fillStyle = `rgba(40,20,10,${shade})`; ctx.fillRect(0, 0, width, height); return picture;
}
const tape = (ctx, x, y, a, b) => { ctx.fillStyle = 'rgba(240,214,160,.92)'; ctx.fillRect(x, y, a, b); ctx.fillStyle = 'rgba(255,255,245,.55)'; ctx.fillRect(x, y, a, Math.min(4, b)); };

export class Parcel {
  // to, from: what is written on its address label
  constructor({ to = 'AZZAM', from = '???' } = {}) {
    this.front = card(W * 2, H, 0, ctx => {
      ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(38, 118); ctx.rotate(-0.025); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; ctx.fillStyle = '#f3ecdc'; ctx.fillRect(0, 0, 262, 176); ctx.shadowColor = 'transparent';
      ctx.fillStyle = INK; ctx.fillRect(0, 0, 262, 28); ctx.fillStyle = '#f3ecdc'; ctx.font = `bold 15px ${MONO}`; ctx.fillText('SPECIAL DELIVERY', 12, 15);
      ctx.fillStyle = INK; [['TO', to, 54], ['FROM', from, 90]].forEach(([name, who, y]) => { ctx.font = `bold 11px ${MONO}`; ctx.fillText(name, 12, y); ctx.font = '26px "Bradley Hand", "Marker Felt", cursive'; ctx.fillText(who, 56, y - 1, 194); });
      for (let x = 12, i = 0; x < 246; i++) { const wide = 1 + Math.floor(luck(i) * 4); ctx.fillRect(x, 118, wide, 44); x += wide + 1 + Math.floor(luck(i + 99) * 4); }
      ctx.restore(); ctx.save(); ctx.translate(402, 176); ctx.rotate(0.16); ctx.strokeStyle = ctx.fillStyle = 'rgba(176,30,30,.82)'; ctx.lineWidth = 5; ctx.strokeRect(-72, -26, 144, 52); ctx.textAlign = 'center'; ctx.font = 'bold 29px "Trebuchet MS", sans-serif'; ctx.fillText('FRAGILE', 0, 2, 128); ctx.restore();
      ctx.fillStyle = ctx.strokeStyle = 'rgba(51,38,26,.8)'; ctx.lineWidth = 5; for (const x of [376, 424]) { ctx.beginPath(); ctx.moveTo(x - 15, 252); ctx.lineTo(x, 230); ctx.lineTo(x + 15, 252); ctx.fill(); ctx.fillRect(x - 5, 250, 10, 28); } ctx.fillRect(356, 285, 88, 5);      // this side up
    });
    this.side = card(D * 2, H, 0.32, ctx => tape(ctx, D - TAPE, 0, 2 * TAPE, 86));
    this.flap = card(W * 2, D, 0, ctx => tape(ctx, 0, 0, W * 2, TAPE));       // its free edge is at the top of the picture, with half of the tape
  }

  // x, y: where its foot is on the page. turn: to the side. cut: how far the tape is cut, 0 to 1. open: 0 to 1, a little more when it swings.
  // inside: draws the contents, after the back of the parcel and before its front. sheet: Stage.sheet. Gives back where the knife is.
  draw(ctx, sheet, { x, y, turn, cut, open, shine = 0, inside }) {
    const cp = Math.cos(PITCH), sp = Math.sin(PITCH), ct = Math.cos(turn), st = Math.sin(turn);
    const at = ([a, b, c]) => { const X = a * ct + c * st, Z = -a * st + c * ct, k = 1500 / (1500 - b * sp - Z * cp); return [x + X * k, y - (b * cp - Z * sp) * k]; };
    const face = (points, ink) => { ctx.fillStyle = ink; ctx.beginPath(); points.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.fill(); };
    const lay = (picture, points) => sheet(picture, [[0, 0], [picture.width, 0], [picture.width, picture.height], [0, picture.height]], points.map(at), ctx);
    ctx.save(); ctx.filter = 'blur(16px)'; face([[-W - 16, 0, -D], [W + 22, 0, -D], [W + 28, 0, D + 26], [-W - 16, 0, D + 26]], 'rgba(0,0,0,.65)'); ctx.restore();
    // A long flap: the edge it hangs on is at z = side * D, and a is how far it has turned, 0 = shut.
    const long = (side, a) => { const up = H + D * Math.sin(a), z = side * D * (1 - Math.cos(a)); return [[-W, up, z], [W, up, z], [W, H, side * D], [-W, H, side * D]]; };
    const flap = (side, a) => { if (Math.cos(a) > 0 || side > 0 && a > Math.PI) { if (side > 0 && a > Math.PI) face(long(side, a), '#a77a49'); else lay(this.flap, long(side, a)); } else face(long(side, a), '#94693b'); };
    if (open > 0) {
      face([[-W, H, -D], [W, H, -D], [W, 0, -D], [-W, 0, -D]], DARK); face([[-W, H, -D], [-W, H, D], [-W, 0, D], [-W, 0, -D]], '#5a3f23'); face([[W, H, -D], [W, H, D], [W, 0, D], [W, 0, -D]], '#5a3f23');
      if (shine > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, shine); face([[-W, H, -D], [W, H, -D], [W, H * 0.7, D], [-W, H * 0.7, D]], '#ffe2a0'); ctx.restore(); }
      flap(-1, 0.64 * Math.PI * open);
      for (const s of [-1, 1]) { const a = 0.8 * Math.PI * open, tip = s * (W - D * Math.cos(a)), up = H + D * Math.sin(a); face([[s * W, H, -D], [s * W, H, D], [tip, up, D - 8], [tip, up, 8 - D]], s < 0 ? '#a77a49' : '#94693b'); }
      this.paper(ctx, at, -0.5, open); inside?.(); this.paper(ctx, at, 0.6, open);
    }
    if (Math.abs(turn) > 0.02) { const s = turn > 0 ? -W : W, near = s > 0 ? D : -D; lay(this.side, [[s, H, near], [s, H, -near], [s, 0, -near], [s, 0, near]]); }
    lay(this.front, [[-W, H, D], [W, H, D], [W, 0, D], [-W, 0, D]]);
    if (open > 0) flap(1, 1.24 * Math.PI * open);
    else {
      flap(-1, 0); flap(1, 0); const end = -W + 2 * W * cut;
      ctx.strokeStyle = 'rgba(255,240,205,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...at([-W, H, D])); ctx.lineTo(...at([W, H, D])); ctx.stroke();      // light on its edge
      if (cut > 0) { ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...at([-W, H, 0])); ctx.lineTo(...at([end, H, 0])); ctx.stroke(); }
    }
    return at([-W + 2 * W * cut, H, 0]);
  }

  // Cut paper around the contents, at this depth (-1 to 1).
  paper(ctx, at, depth, open) {
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const n = i + depth * 50, a = (luck(n) * 1.9 - 0.95) * W, up = H - 34 + 46 * luck(n + 7) * clamp(open), lean = (luck(n + 3) - 0.5) * 90, p = at([a, H - 90, depth * D]), q = at([a + lean, up + 26, depth * D]), r = at([a + lean * 1.7, up - 12, depth * D]);
      ctx.strokeStyle = ['#efe3c4', '#d9c79c', '#f7eed8', '#c9b27f'][i % 4]; ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo(...q, ...r); ctx.stroke();
    }
  }
}

// The knife that opens it. x, y: its point.
export function knife(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.62); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 12; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#d8dde2'; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(13, -26); ctx.lineTo(13, -66); ctx.lineTo(-11, -66); ctx.lineTo(-11, -22); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#8f979e'; ctx.lineWidth = 1.5; for (const up of [-34, -50]) { ctx.beginPath(); ctx.moveTo(-11, up + 6); ctx.lineTo(13, up); ctx.stroke(); }
  const body = ctx.createLinearGradient(-20, 0, 20, 0); body.addColorStop(0, '#8d1f16'); body.addColorStop(0.35, '#f0563f'); body.addColorStop(1, '#8d1f16');
  ctx.fillStyle = body; ctx.beginPath(); ctx.roundRect(-19, -232, 38, 172, 9); ctx.fill(); ctx.fillStyle = '#23262b'; ctx.beginPath(); ctx.roundRect(-8, -196, 16, 96, 6); ctx.fill(); ctx.fillStyle = '#c9ced3'; ctx.beginPath(); ctx.roundRect(-11, -136, 22, 26, 5); ctx.fill(); ctx.restore();
}
