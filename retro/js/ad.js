// An advert in a small 90s window, in the place of the webcam. Drawn on the PC's picture, so it bends and glitches with it.
// The offer is written here. The phone number is not: pc.py gives it from phone.txt, which git ignores.
import { WINDOW } from './webcam.js';
const OFFER = { title: 'معسكر البرمجة', off: 50, who: 'للطلاب', price: 5250, months: 12 };
const TURN = 7000;                                                     // ms for each of the two pages
const FONT = '"Geeza Pro", sans-serif', DIGITS = 'Impact, sans-serif';
let phone = '';
export const loadPhone = () =>                                         // says whether there is one
   fetch('phone').then(r => (r.ok ? r.text() : '')).then(text => { phone = text.trim().replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3'); }).catch(() => {}).then(() => phone !== '');

export function drawAd(ctx, now) {
  const { x, y, w, h } = WINDOW, middle = x + w / 2;
  const box = (a, b, c, d, ink) => { ctx.fillStyle = ink; ctx.fillRect(a, b, c, d); };
  const text = (words, tx, ty, font, ink, width) => { ctx.font = font; ctx.fillStyle = ink; ctx.fillText(words, tx, ty, width); };
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
  box(x + 12, y + 12, w, h, 'rgba(0,0,0,.55)');
  box(x, y, w, h, '#fff'); box(x + 3, y + 3, w - 3, h - 3, '#555'); box(x + 3, y + 3, w - 6, h - 6, '#c3c3c3');
  box(x + 6, y + 6, w - 12, 36, '#000082'); text(OFFER.title, middle + 14, y + 24, `bold 25px ${FONT}`, '#fff');
  box(x + 11, y + 11, 26, 26, '#c3c3c3'); text('x', x + 24, y + 22, 'bold 22px Menlo, monospace', '#000');
  box(x + 6, y + 44, w - 12, h - 50, '#fffbe0');
  box(x + 6, y + 44, w - 12, 46, '#c4001d'); text(`خصم ${OFFER.off}% ${OFFER.who}`, middle, y + 67, `bold 29px ${FONT}`, '#fff', w - 24);

  if (now % (2 * TURN) < TURN) {
    const old = String(OFFER.price);
    ctx.direction = 'ltr'; text(String(Math.round(OFFER.price * (1 - OFFER.off / 100))), x + 167, y + 143, `70px ${DIGITS}`, '#c4001d');
    text(old, x + 47, y + 122, `30px ${DIGITS}`, '#666'); const wide = ctx.measureText(old).width;
    box(x + 47 - wide / 2 - 4, y + 120, wide + 8, 4, '#c4001d');
    text('ريال', x + 47, y + 158, `bold 26px ${FONT}`, '#000');
  } else {
    text(`قسّطها على ${OFFER.months} شهر`, middle, y + 116, `bold 26px ${FONT}`, '#000', w - 24);
    box(middle + 6, y + 140, 104, 40, '#c9a5ff'); text('تمارا', middle + 58, y + 160, `bold 26px ${FONT}`, '#000');
    box(middle - 110, y + 140, 104, 40, '#3bffc1'); text('تابي', middle - 58, y + 160, `bold 26px ${FONT}`, '#000');
  }
  box(x + 6, y + 194, w - 12, h - 200, '#000');
  ctx.direction = 'ltr'; text(phone || OFFER.title, middle, y + 219, `bold 34px ${phone ? 'Menlo, monospace' : FONT}`, '#ffe600', w - 24);
  ctx.restore();
}
