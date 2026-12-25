// A software box from the 90s: cardboard with the name of a program on it, that opens and gives out its floppy disk.
// It is a real box in space (width, height, depth), turned and seen from a little above; stage.js lays the pictures on its sides.
const W = 330, H = 400, D = 96, DISK = 236;
const NIGHT = '#0b1430', GOLD = '#d9a441', IVORY = '#f4ead2';
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
export const corners = c => [[0, 0], [c.width, 0], [c.width, c.height], [0, c.height]];

function star(ctx, x, y, r, ink) {                                        // the eight-pointed seal
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ink; ctx.lineWidth = r * 0.07;
  for (const turn of [0, Math.PI / 4]) { ctx.rotate(turn); ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, 7); ctx.stroke(); ctx.restore();
}
function fit(ctx, text, x, y, wide, size, font) {                         // as big as it can be, up to size
  do ctx.font = `bold ${size}px ${font}`; while (ctx.measureText(text).width > wide && (size -= 2) > 10);
  ctx.fillText(text, x, y);
}

export class Box {
  constructor(name) {
    this.name = name;
    const front = this.front = canvas(W * 2, H * 2), ctx = front.getContext('2d'), sky = ctx.createLinearGradient(0, 0, W * 2, H * 2);
    sky.addColorStop(0, '#16244f'); sky.addColorStop(0.55, NIGHT); sky.addColorStop(1, '#060b1c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W * 2, H * 2);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.strokeRect(26, 26, W * 2 - 52, H * 2 - 52); ctx.lineWidth = 2; ctx.strokeRect(38, 38, W * 2 - 76, H * 2 - 76);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    star(ctx, W, 200, 128, GOLD); ctx.fillStyle = GOLD; ctx.direction = 'rtl'; fit(ctx, 'ياسين', W, 196, 124, 62, '"Geeza Pro", sans-serif');
    ctx.fillStyle = IVORY; ctx.fillRect(38, 372, W * 2 - 76, 150); ctx.fillStyle = NIGHT; ctx.direction = 'ltr'; fit(ctx, name, W, 450, W * 2 - 120, 96, 'Menlo, monospace');
    ctx.fillStyle = IVORY; ctx.direction = 'rtl'; fit(ctx, 'ذكاء اصطناعي داخل جهازك', W, 590, W * 2 - 130, 46, '"Geeza Pro", sans-serif');
    ctx.fillStyle = GOLD; fit(ctx, 'تكتب عربي سهل، ويطلع لك كود ياسين', W, 660, W * 2 - 130, 34, '"Geeza Pro", sans-serif');
    ctx.direction = 'ltr'; fit(ctx, '3.5" FLOPPY DISK', W, 728, 300, 26, 'Menlo, monospace');
    const side = this.side = canvas(D * 2, H * 2), s = side.getContext('2d');
    s.fillStyle = '#070d20'; s.fillRect(0, 0, D * 2, H * 2); s.strokeStyle = GOLD; s.lineWidth = 4; s.strokeRect(16, 26, D * 2 - 32, H * 2 - 52);
    s.translate(D, H); s.rotate(-Math.PI / 2); s.fillStyle = IVORY; s.textAlign = 'center'; s.textBaseline = 'middle'; fit(s, name, 0, 0, H * 2 - 140, 70, 'Menlo, monospace');
    const back = this.back = canvas(DISK * 2, DISK * 2), b = back.getContext('2d');                    // the disk from behind
    b.fillStyle = '#141b3d'; b.beginPath(); b.roundRect(0, 0, DISK * 2, DISK * 2, 18); b.fill(); b.fillStyle = '#9aa0b4'; b.beginPath(); b.arc(DISK, DISK * 1.1, 74, 0, 7); b.fill(); b.fillRect(DISK * 0.55, 0, DISK * 0.95, DISK * 0.62);
    b.fillStyle = '#141b3d'; b.fillRect(DISK - 14, DISK * 1.1 - 14, 28, 28); b.fillRect(DISK * 1.1, 16, 60, DISK * 0.48);
    const lid = this.lid = canvas(W * 2, D * 2), l = lid.getContext('2d');
    l.fillStyle = '#1b2b5c'; l.fillRect(0, 0, W * 2, D * 2); l.strokeStyle = GOLD; l.lineWidth = 4; l.strokeRect(20, 16, W * 2 - 40, D * 2 - 32);
    l.fillStyle = GOLD; l.textAlign = 'center'; l.textBaseline = 'middle'; fit(l, name, W, D, W * 2 - 100, 70, 'Menlo, monospace');
  }

  // The disk of the photo made flat, with the name written on its label by hand.
  disk(image, from, sheet) {
    const flat = canvas(DISK * 2, DISK * 2), ctx = flat.getContext('2d'); sheet(image, from, corners(flat), ctx);
    ctx.fillStyle = '#1a2350'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(DISK, DISK * 1.38); ctx.rotate(-0.03);
    fit(ctx, this.name, 0, 0, DISK * 1.4, 62, '"Bradley Hand", "Marker Felt", cursive'); return flat;
  }

  // x, y: where its foot stands on the page. turn: to the side. open: 0 to 1. out: how far the disk is out, 0 to 1. Returns the disk's corners.
  draw(ctx, sheet, { x, y, turn, open, out, gleam = 0, leak = 0, inside }) {
    const pitch = 0.3, at = ([a, b, c]) => {
      const X = a * Math.cos(turn) + c * Math.sin(turn), Z = -a * Math.sin(turn) + c * Math.cos(turn), Y = b * Math.cos(pitch) - Z * Math.sin(pitch), far = b * Math.sin(pitch) + Z * Math.cos(pitch), k = 1500 / (1500 - far);
      return [x + X * k, y - Y * k];
    };
    const w = W / 2, d = D / 2, face = (points, ink) => { ctx.fillStyle = ink; ctx.beginPath(); points.forEach(p => ctx.lineTo(...at(p))); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.filter = 'blur(14px)'; face([[-w - 14, 0, -d], [w + 20, 0, -d], [w + 26, 0, d + 26], [-w - 14, 0, d + 26]], 'rgba(0,0,0,.6)'); ctx.restore();
    const side = turn > 0 ? -w : w, lift = Math.PI * 0.62 * open;
    const lid = [[-w, H + D * Math.sin(lift), -d + D * Math.cos(lift)], [w, H + D * Math.sin(lift), -d + D * Math.cos(lift)]];
    if (open > 0) {
      face([[-w, H, -d], [w, H, -d], [w, H * 0.4, -d], [-w, H * 0.4, -d]], '#6b5236');                   // the bare cardboard inside
      face([[-side, H, -d], [-side, H, d], [-side, H * 0.4, d], [-side, H * 0.4, -d]], '#543f29');
      face([[-w, H, -d], [w, H, -d], lid[1], lid[0]], open > 0.8 ? '#8a6c48' : '#7a5e3e');                // the lid from below
    }
    const low = 90 + (H - 30) * out, half = DISK / 2, spots = [[-half, low + DISK, 0], [half, low + DISK, 0], [half, low, 0], [-half, low, 0]].map(at);
    if (leak > 0 && open > 0) { ctx.globalAlpha = Math.min(1, leak); face([[-w, H, -d], [w, H, -d], [w, H * 0.8, d], [-w, H * 0.8, d]], '#ffe9a8'); ctx.globalAlpha = 1; }
    if (inside && open > 0.3) inside(spots);
    sheet(this.side, corners(this.side), (side > 0 ? [[w, H, d], [w, H, -d], [w, 0, -d], [w, 0, d]] : [[-w, H, -d], [-w, H, d], [-w, 0, d], [-w, 0, -d]]).map(at), ctx);
    sheet(this.front, corners(this.front), [[-w, H, d], [w, H, d], [w, 0, d], [-w, 0, d]].map(at), ctx);
    if (open === 0) sheet(this.lid, corners(this.lid), [[-w, H, -d], [w, H, -d], [w, H, d], [-w, H, d]].map(at), ctx);
    if (gleam > 0 && gleam < 1) {                                          // light runs over the print once
      ctx.save(); ctx.beginPath(); [[-w, H, d], [w, H, d], [w, 0, d], [-w, 0, d]].forEach(p => ctx.lineTo(...at(p))); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      const m = x - 420 + 840 * gleam, light = ctx.createLinearGradient(m - 60, 0, m + 60, 40); light.addColorStop(0, 'rgba(255,240,200,0)'); light.addColorStop(0.5, 'rgba(255,240,200,.5)'); light.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = light; ctx.fillRect(x - 400, y - 520, 800, 620); ctx.restore();
    }
    if (leak > 0 && open === 0) { ctx.save(); ctx.globalAlpha = Math.min(1, leak); ctx.shadowColor = '#ffd36a'; ctx.shadowBlur = 26; ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...at([-w, H, d])); ctx.lineTo(...at([w, H, d])); ctx.stroke(); ctx.restore(); }      // something shines inside
    ctx.strokeStyle = 'rgba(255,226,170,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...at([-w, H, d])); ctx.lineTo(...at([w, H, d])); ctx.stroke();      // light on its edge
    return spots;
  }
}
