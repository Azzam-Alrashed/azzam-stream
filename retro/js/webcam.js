// A webcam window that belongs to the PC's screen. screen.js draws the window and crt.js puts the camera's picture in
// it, so it bends, glows and glitches together with the code around it.
// The page reads the camera itself (class Camera). If it may not, crt.js leaves the middle of the window see-through
// and the camera source behind this page in LIVE Studio shows through instead: steady, but still you.
// Places are on the PC's picture (882 x 756), except CAMERA.
import { config } from './config.js';
import { DOS, SMALL } from './fonts.js';
export const WINDOW = { x: 578, y: 103, w: 260, h: 250 };
export const HOLE = { x: 589, y: 145, w: 238, h: 170 };
// The smaller webcam window under the advert, above the Notepad.
export const UNDER = { x: 578, y: 361, w: 260, h: 186 }, UNDER_HOLE = { x: 584, y: 395, w: 248, h: 146 };
export const CAMERA = { x: 684, y: 316, w: 252, h: 424 };             // on the page: where the camera source lies. Bigger
                                                                      // than the hole, which moves during a glitch
export const UNDER_CAMERA = { x: 678, y: 660, w: 262, h: 215 };
// The photo of the PC lies behind the glass, so it needs an opening too, and so does every layer of light over the picture.
export function openPhoto(layers, { x, y, w, h } = CAMERA) {
  for (const layer of layers) layer.style.clipPath = `path(evenodd, "M0 0H1080V1920H0Z M${x} ${y}h${w}v${h}h${-w}Z")`;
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
  ctx.font = `${SMALL}px ${DOS}`;
  label('WEBCAM', x + (w - ctx.measureText('WEBCAM').width) / 2, y + 21, '#000');
  ctx.font = `${SMALL}px ${DOS}`;
  label(now % 1600 < 900 ? '● LIVE' : '  LIVE', x + 20, y + h - 18, '#a80000');
  ctx.font = `${SMALL}px ${DOS}`; ctx.fillStyle = '#ffd23c';                                           // burnt into the picture by the camera
  ctx.fillText(`${two(d.getDate())}-${two(d.getMonth() + 1)}-95 ${two(d.getHours())}:${two(d.getMinutes())}`, HOLE.x + 12, HOLE.y + HOLE.h - 14);
  ctx.font = font;
}

// The same webcam in a small window like the advert's, for the place under it.
export function drawSmall(ctx, now) {
  const { x, y, w, h } = UNDER, hole = UNDER_HOLE, two = n => String(n).padStart(2, '0'), d = new Date();
  const box = (a, b, c, e, ink) => { ctx.fillStyle = ink; ctx.fillRect(a, b, c, e); };
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
  box(x + 12, y + 12, w, h, 'rgba(0,0,0,.55)');
  box(x, y, w, h, '#fff'); box(x + 3, y + 3, w - 3, h - 3, '#555'); box(x + 3, y + 3, w - 6, h - 6, '#c3c3c3');
  box(x + 6, y + 6, w - 12, 26, '#000082');
  ctx.font = `${SMALL}px ${DOS}`; ctx.fillStyle = '#fff'; ctx.fillText(config.film === 'screen' ? 'MY MAC' : 'WEBCAM', x + 14, y + 20);
  ctx.fillStyle = '#ff5a5a'; ctx.fillText(now % 1600 < 900 ? '● LIVE' : '  LIVE', x + w - 86, y + 20);
  box(hole.x, hole.y, hole.w, hole.h, '#000');
  ctx.font = `${SMALL}px ${DOS}`; ctx.fillStyle = '#ffd23c';
  ctx.fillText(`${two(d.getDate())}-${two(d.getMonth() + 1)}-95 ${two(d.getHours())}:${two(d.getMinutes())}`, hole.x + 10, hole.y + hole.h - 13);
  ctx.restore();
}

// Reads the camera as a cheap one from 1995 would: a tiny picture, few times a second, and now and then it hangs.
export class Camera {
  canvas = Object.assign(document.createElement('canvas'), { width: 160, height: 114 });
  ctx = this.canvas.getContext('2d', { alpha: false });
  next = 0;

  // hole: the picture is as wide and as high as this place
  constructor(hole = HOLE) { this.canvas.height = Math.round(160 * hole.h / hole.w); }

  // name: part of the camera's name, or '' for the first one
  async open(name) {
    try {
      const ask = extra => navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, ...extra } });
      let stream = await ask({});
      const wanted = name && (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'videoinput' && d.label.includes(name));
      if (wanted && !stream.getVideoTracks()[0].label.includes(name)) {
        stream.getTracks().forEach(track => track.stop());
        stream = await ask({ deviceId: { exact: wanted.deviceId } });
      }
      this.track = stream.getVideoTracks()[0];
      this.video = Object.assign(document.createElement('video'), { srcObject: stream, muted: true });
      await this.video.play();
    } catch (error) { this.video = null; console.warn('webcam: using the source behind the page.', error.message); }
  }

  get on() { return !!this.video?.videoWidth && this.track.readyState === 'live'; }

  // Takes the next picture when it is time. Returns true if there is a new one.
  shoot(now) {
    if (!this.on || now < this.next) return false;
    this.next = now + (Math.random() < 0.035 ? 350 + Math.random() * 500 : 95);
    const { video, ctx, canvas: { width: W, height: H } } = this, h = video.videoHeight / 1.3, w = h * W / H;
    ctx.setTransform(-1, 0, 0, 1, W, 0);                               // mirrored, as people know themselves
    ctx.drawImage(video, (video.videoWidth - w) / 2, video.videoHeight - h, w, h, 0, 0, W, H);
    return true;
  }
}
