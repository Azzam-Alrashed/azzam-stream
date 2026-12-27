// The PC's web browser, as in 1995: the page comes in slowly from top to bottom, then someone scrolls through it.
// It shows the page the project really made (see "site" in pc.py). The page becomes a still picture: its scripts never
// run and its links do nothing.
import { DOS, SMALL } from './fonts.js';
const VIEW = { x: 24, y: 172, w: 520, h: 520 };                       // where the page is on the PC's picture (882 x 756)
const WINDOW = { x: 12, y: 14, w: 556, h: 728 };                      // left of the webcam window
const WIDE = 400;                                                     // the page is laid out this wide, then enlarged for phones
const LOADING = 7000, READING = 3000, SCROLL = 75;                    // ms, ms, pixels per second: a whole visit
const QUICK = { loading: 1800, reading: 4500, scroll: 900 };          // a developer's look at one change

const pages = new Map();                                              // name -> { url, picture, height, time, loading, reading, scroll, last }
export const pageOf = look => pages.get(look);

// What building the half-written project really said: a list of lines when it failed, null when it worked.
export async function problem(look) {
  try { return (await (await fetch('site', { cache: 'no-cache' })).json()).pages[look]?.error ?? null; } catch { return null; }
}

// Draws the page once. show: 'top' or 'bottom' for a quick look at that part, nothing for a whole visit.
// Returns how long the visit takes in milliseconds, or 0 if there is no page.
export async function prepare(look, show) {
  try {
    const reply = await fetch('site', { cache: 'no-cache' });
    if (!reply.ok) return 0;
    const { url, pages: all } = await reply.json();
    const { html, css } = all[look] ?? {};
    if (html === undefined) return 0;
    const page = new DOMParser().parseFromString(html, 'text/html');
    page.querySelectorAll('script, link, style, title, meta').forEach(e => e.remove());
    const style = css.replace(/@import[^;]+;(?=\s)/g, '').replaceAll('(prefers-color-scheme: dark)', 'not all');
    const root = document.createElement('div');
    root.dir = page.documentElement.dir; root.lang = page.documentElement.lang;
    root.innerHTML = `<style>a{color:#0000ee;text-decoration:underline}pre{white-space:pre-wrap;font-weight:bold}${style.replace(/(^|[\s,}])(body|:root)(?=\s*\{)/g, '$1.page')}</style><div class="page">${page.body.innerHTML}</div>`;
    const base = `width:${WIDE}px;background:#fff;color:#000;font:19px/1.5 "Times New Roman","Geeza Pro",serif;overflow-wrap:anywhere`;
    root.style.cssText = base;

    // How tall is it? Lay it out for a moment, out of sight and apart from this page's own style.
    const frame = Object.assign(document.createElement('iframe'), { width: WIDE, height: 600 });
    frame.style.cssText = 'position:absolute;left:-9999px;border:0;visibility:hidden';
    document.body.append(frame);
    frame.contentDocument.body.style.margin = 0;
    frame.contentDocument.body.append(frame.contentDocument.importNode(root, true));
    const height = Math.min(6000, Math.max(VIEW.h, Math.ceil(frame.contentDocument.body.scrollHeight * VIEW.w / WIDE)));
    frame.remove();

    const picture = new Image();
    const inside = new XMLSerializer().serializeToString(root);
    picture.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW.w}" height="${height}" viewBox="0 0 ${WIDE} ${height * WIDE / VIEW.w}"><foreignObject width="100%" height="100%">${inside}</foreignObject></svg>`);
    await picture.decode();
    const still = Object.assign(document.createElement('canvas'), { width: VIEW.w, height });
    still.getContext('2d').drawImage(picture, 0, 0);
    const { loading, reading, scroll } = show ? QUICK : { loading: LOADING, reading: READING, scroll: SCROLL };
    const last = show === 'top' ? 0 : height - VIEW.h;                  // how far down the visit goes
    const time = loading + reading + last / scroll * 1000 + (last ? reading : 0);
    pages.set(look, { url, picture: still, height, time, loading, reading, scroll, last });
    return time;
  } catch (error) { console.error('web browser', error.message); return 0; }
}

export function drawBrowser(ctx, { look, since }, now, label) {
  const page = pageOf(look), passed = now - since, loaded = Math.min(1, passed / page.loading);
  const box = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
  const text = (words, x, y, colour, width) => { ctx.fillStyle = colour; ctx.fillText(words, x, y, width); };
  const raised = (x, y, w, h, down) => {                               // the grey buttons of the time
    box(x, y, w, h, down ? '#707070' : '#fff'); box(x + 2, y + 2, w - 2, h - 2, down ? '#fff' : '#505050'); box(x + 2, y + 2, w - 4, h - 4, down ? '#fff' : '#c0c0c0');
  };
  box(0, 0, ctx.canvas.width, ctx.canvas.height, '#008080');
  raised(WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h);
  box(WINDOW.x + 6, WINDOW.y + 6, WINDOW.w - 12, 36, '#000080');
  const font = ctx.font;
  ctx.font = `bold ${SMALL}px ${DOS}`;
  text('Web Browser', 28, 39, '#fff');
  raised(530, 25, 26, 26); text('x', 536, 37, '#000');
  ['Back', 'Home', 'Reload', 'Stop'].forEach((name, i) => {
    const x = 24 + i * 108;
    raised(x, 62, 102, 42); text(name, x + 51 - ctx.measureText(name).width / 2, 84, name === 'Stop' && loaded < 1 ? '#a80000' : '#000');
  });
  // The globe turns while the page is loading.
  const turn = loaded < 1 ? now / 500 : 0;
  ctx.fillStyle = '#0000a8'; ctx.beginPath(); ctx.arc(514, 83, 20, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2;
  for (const shift of [0, 1, 2]) { ctx.beginPath(); ctx.ellipse(514, 83, Math.abs(20 * Math.cos(turn + shift * Math.PI / 3)), 20, 0, 0, 7); ctx.stroke(); }
  raised(24, 114, 520, 44, true);
  text('http://' + page.url, 34, 137, '#000', 500);

  box(VIEW.x, VIEW.y, VIEW.w, VIEW.h, '#fff');
  const down = Math.min(page.last, Math.max(0, passed - page.loading - page.reading) / 1000 * page.scroll);
  const shown = Math.ceil(VIEW.h * loaded / 26) * 26;                  // a strip at a time
  const tall = Math.min(VIEW.h, shown);
  if (passed > page.loading / 12) ctx.drawImage(page.picture, 0, Math.round(down), VIEW.w, tall, VIEW.x, VIEW.y, VIEW.w, tall);

  raised(546, VIEW.y, 18, VIEW.h, true);
  const knob = Math.max(40, VIEW.h * VIEW.h / page.height);
  raised(546, VIEW.y + (VIEW.h - knob) * (page.height > VIEW.h ? down / (page.height - VIEW.h) : 0), 18, knob);
  text(loaded < 1 ? `Loading ${Math.floor(loaded * 100)}%` : 'Document: Done', 28, 716, '#000');
  text(label, 552 - ctx.measureText(label).width, 716, '#a80000');
  ctx.font = font;
}
