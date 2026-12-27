// The room around the PC: the wall behind it, the floppy light, and the grain of the camera that films it all.
const W = 540, H = 650;                                                   // the wall, at half size: it is far behind and never sharp
const DESK = 1255, DARK = 30;                                             // the wall ends here on the page. DARK: a dot of the photo below this may be wall

// Canvases that are drawn once stay in normal memory: the browser never loses those during a long stream.
function sheet(w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })];
}

// Where the wall is: every dark dot of the photo that can be reached from its top edge without crossing the PC.
function findWall(photo) {
  const [canvas, ctx] = sheet(W, H);
  ctx.drawImage(photo, 0, 0, W * 2, H * 2, 0, 0, W, H);
  const image = ctx.getImageData(0, 0, W, H), dots = image.data, wall = new Uint8Array(W * H), todo = [];
  const visit = (x, y) => {
    const i = y * W + x;
    if (x < 0 || x >= W || y < 0 || y >= DESK / 2 || wall[i] || Math.max(dots[i * 4], dots[i * 4 + 1], dots[i * 4 + 2]) > DARK) return;
    wall[i] = 1; todo.push(x, y);
  };
  for (let x = 0; x < W; x++) visit(x, 0);
  while (todo.length) { const y = todo.pop(), x = todo.pop(); visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1); }
  for (let i = 0; i < wall.length; i++) dots[i * 4 + 3] = wall[i] * 255;
  ctx.putImageData(image, 0, 0);
  const [soft, edge] = sheet(W, H);
  edge.filter = 'blur(1px)'; edge.drawImage(canvas, 0, 0);
  return soft;
}

// Rough plaster: random dots at several sizes on top of each other, from wide stains to fine bumps.
function plaster() {
  const [canvas, ctx] = sheet(W, H);
  ctx.fillStyle = '#a8a8a8'; ctx.fillRect(0, 0, W, H);
  for (const [size, much] of [[90, 0.34], [34, 0.2], [9, 0.13], [3, 0.12], [1, 0.12]]) {
    const w = Math.ceil(W / size) + 1, h = Math.ceil(H / size) + 1, [small, dots] = sheet(w, h), image = dots.createImageData(w, h);
    for (let i = 0; i < image.data.length; i += 4) { image.data.fill(Math.random() * 255, i, i + 3); image.data[i + 3] = 255; }
    dots.putImageData(image, 0, 0);
    ctx.globalAlpha = much; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(small, 0, 0, w * size, h * size);
  }
  return canvas;
}

// The two lamps that already light the photo: a blue one on the left and a warm one on the right.
function lamps() {
  const [canvas, ctx] = sheet(W, H);
  ctx.fillStyle = '#0b0b10'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, size, ink] of [[-20, 300, 420, '70,92,205'], [570, 330, 400, '215,128,58'], [270, 40, 360, '46,46,60']]) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, size);
    [[0, 0.8], [0.3, 0.55], [0.6, 0.24], [1, 0]].forEach(([at, much]) => light.addColorStop(at, `rgba(${ink},${much})`));
    ctx.fillStyle = light; ctx.fillRect(0, 0, W, H);
  }
  return canvas;
}

export class Room {
  // film: the element with the grain, or nothing
  constructor(wall, floppy, photo, film) {
    Object.assign(this, { floppy, film, ctx: wall.getContext('2d'), last: 0, mask: findWall(photo), plaster: plaster(), lamps: lamps() });
    [this.tiny, this.eye] = sheet(16, 16);
    if (film) this.grain();
  }

  grain() {
    const [canvas, ctx] = sheet(256, 256), image = ctx.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) { image.data.fill(128 + (Math.random() + Math.random() - 1) * 120, i, i + 3); image.data[i + 3] = 255; }
    ctx.putImageData(image, 0, 0);
    this.film.style.backgroundImage = `url(${canvas.toDataURL()})`;
  }

  // busy: the floppy drive is working. screen: the flat picture. power: 1, or less when the monitor is dark
  draw(now, busy, screen, power = 1) {
    this.floppy.style.opacity = busy && Math.sin(now / 38) + Math.sin(now / 61) > -0.5 ? 1 : 0;
    if (now - this.last < 90) return;
    this.last = now;
    if (this.film) this.film.style.backgroundPosition = `${Math.random() * 256 | 0}px ${Math.random() * 256 | 0}px`;
    const { ctx, eye, tiny } = this;
    eye.globalAlpha = 0.25; eye.drawImage(screen, 0, 0, 16, 16);                 // the screen's average colour, changing softly
    const dots = eye.getImageData(0, 0, 16, 16).data, all = [0, 0, 0];
    for (let i = 0; i < dots.length; i += 4) for (let c = 0; c < 3; c++) all[c] += dots[i + c] / 256;
    const [r, g, b] = all;
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(this.lamps, 0, 0);
    ctx.globalCompositeOperation = 'lighter';                                    // what the screen throws into the room comes back from the wall
    const glow = ctx.createRadialGradient(270, 330, 180, 270, 330, 520);
    glow.addColorStop(0, `rgba(${r},${g},${b},${0.34 * power})`); glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(this.plaster, 0, 0);
    ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(this.mask, 0, 0);
  }
}
