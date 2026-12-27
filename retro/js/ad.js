// An advert in a small 90s window, in the place of the webcam. Drawn on the PC's picture, so it bends and glitches with it.
// Only the 16 colours of DOS are used.
// The offer is written here. The phone number is not: pc.py gives it from phone.txt, which git ignores.
import { WINDOW } from './webcam.js';
import { FINE, DOS, BIG, SMALL, HUGE } from './fonts.js';
const OFFER = { title: 'معسكر البرمجة', off: 50, who: 'للطلاب', price: 5250, months: 12 };
const TURN = 7000;                                                     // ms for each of the two pages
const FONT = '"Geeza Pro", sans-serif';
const BLACK = '#000000', NAVY = '#0000a8', RED = '#a80000', GREY = '#a8a8a8', DARK = '#545454', YELLOW = '#ffff55', WHITE = '#ffffff';
const { w, h } = WINDOW, middle = w / 2;
const canvas = Object.assign(document.createElement('canvas'), { width: w * FINE, height: h * FINE });
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let phone = '', shown = '';
export const loadPhone = () => fetch('phone').then(r => (r.ok ? r.text() : '')).then(text => { phone = text.trim().replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3'); }).catch(() => {});

const box = (x, y, wide, high, ink) => { ctx.fillStyle = ink; ctx.fillRect(x, y, wide, high); };
const text = (words, x, y, font, ink, wide) => { ctx.font = font; ctx.fillStyle = ink; ctx.fillText(words, x, y, wide); };
// The phone number is as big as fits. It is never thickened: a thick 0 looks like an 8. The groups stand close together.
const DIGIT = BIG * 4 / 3, GAP = 9;
function number(y) {
  const groups = phone.split(' '), letter = DIGIT / 2, wide = groups.join('').length * letter + (groups.length - 1) * GAP;
  if (wide > w - 14) return text(phone, middle, y, dos(BIG), YELLOW, w - 24);
  let x = middle - wide / 2;
  for (const group of groups) { const size = group.length * letter; text(group, x + size / 2, y, dos(DIGIT), YELLOW); x += size + GAP; }
}
const arabic = size => `bold ${size}px ${FONT}`, dos = size => `${size}px ${DOS}`;

function paint(first) {
  ctx.setTransform(FINE, 0, 0, FINE, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
  box(0, 0, w, h, WHITE); box(3, 3, w - 3, h - 3, DARK); box(3, 3, w - 6, h - 6, GREY);
  box(6, 6, w - 12, 36, NAVY); text(OFFER.title, middle + 14, 24, arabic(26), WHITE);
  box(11, 11, 26, 26, GREY); text('x', 24, 23, dos(SMALL), BLACK);
  box(6, 44, w - 12, h - 50, WHITE);
  box(6, 44, w - 12, 46, RED); text(`خصم ${OFFER.off}% ${OFFER.who}`, middle, 67, arabic(29), YELLOW, w - 24);
  if (first) {
    const old = String(OFFER.price);
    ctx.direction = 'ltr'; const price = String(Math.round(OFFER.price * (1 - OFFER.off / 100)));
    for (const shift of [-1, 1]) text(price, 170 + shift, 142, dos(HUGE), RED);                      // struck twice, for thicker letters
    text(old, 52, 120, dos(BIG), DARK); box(16, 119, 72, 4, RED);
    text('ريال', 52, 158, arabic(27), BLACK);
  } else {
    text(`قسّطها على ${OFFER.months} شهر`, middle, 116, arabic(27), BLACK, w - 24);
    [['تمارا', middle + 6], ['تابي', middle - 110]].forEach(([name, x]) => {      // two buttons, raised like in Windows 3.1
      box(x, 140, 104, 42, BLACK); box(x + 2, 142, 100, 38, DARK); box(x + 2, 142, 97, 35, WHITE); box(x + 5, 145, 94, 32, GREY);
      text(name, x + 52, 160, arabic(26), BLACK);
    });
  }
  box(6, 194, w - 12, h - 200, BLACK);
  ctx.direction = 'ltr'; if (phone) number(219); else text(OFFER.title, middle, 219, arabic(30), YELLOW, w - 24);
}

export function drawAd(screen, now) {
  const first = now % (2 * TURN) < TURN, page = `${first} ${phone}`;
  if (page !== shown) { paint(first); shown = page; }
  screen.save();
  screen.fillStyle = 'rgba(0,0,0,.55)'; screen.fillRect(WINDOW.x + 12, WINDOW.y + 12, w, h);
  screen.imageSmoothingEnabled = false; screen.drawImage(canvas, WINDOW.x, WINDOW.y, w, h);
  screen.restore();
}
