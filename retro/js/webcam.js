// A webcam window that belongs to the PC's screen. screen.js draws the window, and crt.js leaves its middle
// see-through, so the camera source behind this page in LIVE Studio shows through the glass. Because the hole is made
// inside the glass, it bends, glows and glitches together with the code around it.
// Places are on the PC's picture (882 x 756), except CAMERA.
export const WINDOW = { x: 578, y: 103, w: 260, h: 250 };
export const HOLE = { x: 589, y: 145, w: 238, h: 170 };
export const CAMERA = { x: 684, y: 316, w: 252, h: 424 };             // on the page: where the camera source lies. Bigger
                                                                      // than the hole, which moves during a glitch
// The photo of the PC lies behind the glass, so it needs an opening too.
export function openPhoto(photo) {
  const { x, y, w, h } = CAMERA;
  photo.style.clipPath = `path(evenodd, "M0 0H1080V1920H0Z M${x} ${y}h${w}v${h}h${-w}Z")`;
}

export function drawWindow(ctx, now) {
  const { x, y, w, h } = WINDOW, line = (a, b, c, d) => ctx.strokeRect(a, b, c, d);
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x + 14, y + 14, w, h);
  ctx.fillStyle = '#b8b8b8'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; line(x + 5, y + 20, w - 10, h - 38);
  ctx.fillStyle = '#000'; ctx.fillRect(HOLE.x, HOLE.y, HOLE.w, HOLE.h);
  const font = ctx.font, two = n => String(n).padStart(2, '0'), d = new Date();
  const label = (text, tx, ty, colour) => {
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = '#b8b8b8'; ctx.fillRect(tx - 6, ty - 12, tw + 12, 24);
    ctx.fillStyle = colour; ctx.fillText(text, tx, ty);
  };
  ctx.font = 'bold 24px Menlo, monospace';
  label('WEBCAM', x + (w - ctx.measureText('WEBCAM').width) / 2, y + 21, '#000');
  ctx.font = 'bold 20px Menlo, monospace';
  label(now % 1600 < 900 ? '● LIVE' : '  LIVE', x + 20, y + h - 18, '#a80000');
  ctx.fillStyle = '#ffd23c';                                           // burnt into the picture by the camera
  ctx.fillText(`${two(d.getDate())}-${two(d.getMonth() + 1)}-95 ${two(d.getHours())}:${two(d.getMinutes())}`, HOLE.x + 10, HOLE.y + HOLE.h - 16);
  ctx.font = font;
}
