// The other book on the desk: "Hacking: The Art of Exploitation" by Jon Erickson, 2nd edition. A paperback, so it is thinner than
// Warford's and its cover is soft and ends where the pages end. The cover is drawn after the real one, but what stands in its
// terminal is ours and does no harm. How a book falls, opens and turns its pages is in book.js.
import { W, H, INK, PEN, REDPEN, PENCIL, LATIN, RED, Book, paint, page, write, note, pen, arrow, ring, under, star, mugRing, study } from './book.js';
import { PAGES } from './hacking-pages.js';
const BLACK = '#0b0908', RUST = '#b4552a', BLUE = '#2f5d8c', SANS = '"Gill Sans", "Trebuchet MS", sans-serif', MONO = 'Menlo, monospace';
const MARKED = [[78, 214, 284], [78, 286, 248], [78, 358, 268], [78, 430, 186]];           // on page 4: x, y, how far

// What the terminal on the cover says: a program gets too much text and stops. 41 is the letter A.
const same = (many, make) => Array.from({ length: many }, (_, i) => make(i));
const SCREEN = ['$ ./hello Azzam', 'Hello, Azzam!', '$ ./hello AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', ...same(5, () => 'A'.repeat(58)), 'Segmentation fault', '', '$ gdb -q ./hello', '(gdb) run AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  'Program received signal SIGSEGV', '0x41414141 in ?? ()', '(gdb) x/40x $esp', ...same(10, i => `0xbffff${(0x6c0 + i * 16).toString(16)}:  ` + same(4, () => '0x41414141').join('  ')),
  '(gdb) quit', '$ nano hello.c', '  - strcpy(name, input);', '  + snprintf(name, sizeof name, "%s", input);', '$ make', 'cc -Wall -o hello hello.c', '$ ./hello AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'Hello, AAAAAAAAAAAAAAA!',
  '$ git commit -m "check the size first"', '1 file changed, 1 insertion(+), 1 deletion(-)', '$ whoami', 'azzam'];

export class Hacking extends Book {
  shape() { return { deep: 76, over: 2, board: 2, cloth: '#d8d2c6', rim: '#1a1512', marked: MARKED, notes: PAGES }; }

  make() {
    const { deep, over } = this, tall = H + 2 * over;
    this.cover = paint(W + over, tall, (ctx, w, h) => {
      ctx.fillStyle = BLACK; ctx.fillRect(0, 0, w, h);
      ctx.textAlign = 'left'; ctx.font = `bold 11px ${MONO}`; ctx.fillStyle = RUST; ctx.shadowColor = 'rgba(214,96,40,.55)'; ctx.shadowBlur = 5;
      SCREEN.forEach((line, i) => ctx.fillText(line, 8, 14 + i * (h - 24) / (SCREEN.length - 1), w - 14));
      ctx.shadowColor = 'rgba(0,0,0,.95)'; ctx.shadowBlur = 16; ctx.textAlign = 'right';
      for (let i = 0; i < 3; i++) {                                        // three times, so the shadow keeps the words clear
        write(ctx, 'HACKING', w - 26, 236, 92, '#fff', SANS, w - 44); write(ctx, 'THE ART OF EXPLOITATION', w - 26, 298, 25, '#fff', SANS, w - 90); write(ctx, 'JON ERICKSON', w - 26, 396, 22, '#fff', SANS);
      }
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#fff'; ctx.fillRect(w - 172, 118, 146, 25); write(ctx, '2ND EDITION', w - 34, 131, 19, BLACK, SANS, 130, 'italic bold');
      ctx.fillStyle = RUST; ctx.beginPath(); ctx.roundRect(w - 116, 48, 90, 26, 4); ctx.fill(); write(ctx, 'CD INSIDE', w - 56, 62, 10, BLACK, SANS);
      for (const [r, ink] of [[15, BLACK], [13, '#d98a5c'], [5, BLACK], [2, '#d98a5c']]) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(w - 40, 61, r, 0, 7); ctx.fill(); }
      const worn = ctx.createLinearGradient(0, 0, 26, 0); worn.addColorStop(0, 'rgba(255,255,255,.16)'); worn.addColorStop(0.5, 'rgba(255,255,255,0)'); worn.addColorStop(0.8, 'rgba(255,255,255,.09)'); worn.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = worn; ctx.fillRect(0, 0, 26, h);                     // where a soft cover bends
    });
    this.spine = paint(deep, tall, (ctx, w, h) => {
      const round = ctx.createLinearGradient(0, 0, w, 0); round.addColorStop(0, '#050404'); round.addColorStop(0.45, '#2a211c'); round.addColorStop(1, '#0b0908');
      ctx.fillStyle = round; ctx.fillRect(0, 0, w, h); ctx.fillStyle = RUST; for (const y of [26, h - 30]) ctx.fillRect(0, y, w, 4);
      ctx.translate(w / 2, h / 2); ctx.rotate(Math.PI / 2); write(ctx, 'HACKING', -96, 2, 46, '#fff', SANS, 220); write(ctx, 'ERICKSON', 142, 2, 23, RUST, SANS);
    });
    this.inside = paint(W + over, tall, (ctx, w, h) => {
      ctx.fillStyle = this.cloth; ctx.fillRect(0, 0, w, h);
      const dark = ctx.createLinearGradient(w, 0, w - 90, 0); dark.addColorStop(0, 'rgba(50,30,20,.5)'); dark.addColorStop(1, 'rgba(50,30,20,0)'); ctx.fillStyle = dark; ctx.fillRect(0, 0, w, h);
    });
    this.first = page(1, (ctx, w) => { write(ctx, 'HACKING', w / 2, 176, 58, INK, SANS); write(ctx, 'THE ART OF EXPLOITATION', w / 2, 222, 17, RED, SANS); write(ctx, '2nd edition', w / 2, 256, 17, INK, LATIN, w, 'italic'); write(ctx, 'Jon Erickson', w / 2, 340, 24, INK, LATIN, w, 'italic'); });
    return [[this.rules(), this.hats()], [this.house(), this.map()], [this.hole(), this.ours()]];
  }

  rules() {
    return page(4, (ctx, w) => {
      write(ctx, 'CHAPTER 1   INTRODUCTION', w / 2, 34, 13, RED); write(ctx, 'Hacking', w / 2, 92, 58, INK);
      write(ctx, 'know it so well that you can bend it', w / 2, 142, 20, '#5d5348', LATIN, w - 60, 'italic'); ctx.fillStyle = RED; ctx.fillRect(w / 2 - 26, 168, 52, 2.5);
      ['See how it works', 'Find the hole', 'Ask permission', 'Then fix it'].forEach((text, i) => {
        const y = MARKED[i][1]; write(ctx, String(i + 1), 50, y, 42, RED, LATIN, 60, ''); ctx.textAlign = 'left'; write(ctx, text, 82, y, 32, INK, LATIN, w - 112); ctx.textAlign = 'center';
      });
      note(ctx, 'take it apart!', 128, 246, 21); note(ctx, 'there is always one', 116, 318, 21); note(ctx, 'ALWAYS. in writing.', 118, 390, 21, REDPEN); note(ctx, 'the best part', 124, 463, 21);
      arrow(ctx, 122, 247, 98, 236); star(ctx, 30, 48, 15); under(ctx, 92, 122, 228);
      write(ctx, 'our summary, in our own words', w / 2 + 14, 504, 15, '#8a7d68', LATIN, w, 'italic');
    });
  }

  hats() {
    return page(5, (ctx, w) => {
      write(ctx, 'THREE KINDS OF HATS', w / 2, 34, 13, RED);
      [['White', 'asks, then helps', '#fffaf0'], ['Grey', 'does not ask', '#9d968c'], ['Black', 'steals and breaks', '#26221f']].forEach(([name, more, ink], i) => {
        const y = 140 + i * 142; ctx.save(); ctx.translate(122, y); ctx.fillStyle = ink; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-40, 14); ctx.lineTo(-34, -38); ctx.quadraticCurveTo(0, -24, 34, -38); ctx.lineTo(40, 14); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 17, 76, 15, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = RED; ctx.fillRect(-39, -5, 78, 11); ctx.restore();
        ctx.textAlign = 'left'; write(ctx, name, 220, y - 12, 34, INK, LATIN, 150); write(ctx, more, 220, y + 20, 18, '#5d5348', LATIN, 165, 'italic'); ctx.textAlign = 'center';
      });
      ring(ctx, 122, 136, 88, 56); note(ctx, 'be this one', 226, 200, 23, REDPEN); arrow(ctx, 222, 200, 196, 178, REDPEN); note(ctx, 'still illegal!', 226, 338, 22); note(ctx, 'jail', 262, 480, 25, REDPEN); mugRing(ctx, 330, 300, 52);
    });
  }

  house() {
    return page(6, (ctx, w) => {
      write(ctx, 'HOW AN ATTACKER LOOKS', w / 2, 34, 13, RED); write(ctx, 'Try every door', w / 2, 90, 42, INK, LATIN);
      ctx.strokeStyle = BLUE; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.fillStyle = 'rgba(47,93,140,.1)';
      ctx.beginPath(); ctx.moveTo(72, 250); ctx.lineTo(w / 2, 156); ctx.lineTo(w - 72, 250); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(92, 250, w - 184, 170); ctx.strokeRect(92, 250, w - 184, 170);
      ctx.fillStyle = 'rgba(47,93,140,.4)'; ctx.fillRect(176, 316, 58, 104); ctx.strokeRect(176, 316, 58, 104); ctx.strokeRect(112, 280, 44, 44); ctx.fillStyle = INK; ctx.fillRect(258, 280, 44, 44); ctx.strokeRect(258, 280, 44, 44);
      ctx.beginPath(); ctx.moveTo(302, 280); ctx.lineTo(328, 270); ctx.lineTo(328, 334); ctx.lineTo(302, 324); ctx.stroke();      // one window is open
      ctx.fillStyle = '#d9a441'; ctx.fillRect(194, 366, 22, 18); ctx.strokeStyle = '#8a6420'; ctx.beginPath(); ctx.arc(205, 366, 8, Math.PI, 0); ctx.stroke();
      ring(ctx, 292, 302, 52, 46); note(ctx, 'open!!', 300, 232, 26, REDPEN); note(ctx, '3 locks here', 74, 452, 22); arrow(ctx, 160, 440, 192, 398); note(ctx, 'nobody checked this one', 176, 142, 18, PENCIL);
      write(ctx, 'defend all, attack only one', w / 2 + 10, 492, 20, '#5d5348', LATIN, 330, 'italic');
    });
  }

  map() {
    return page(7, (ctx, w) => {
      write(ctx, 'WHERE WE ARE GOING', w / 2, 34, 13, RED); write(ctx, 'Seven big chapters', w / 2, 84, 42, INK);
      ['Introduction', 'Programming', 'Exploitation', 'Networking', 'Shellcode', 'Countermeasures', 'Cryptology'].forEach((text, i) => {
        const y = 146 + i * 48; write(ctx, `0x${i + 1}00`, 78, y, 19, BLUE, MONO); ctx.textAlign = 'left'; write(ctx, text, 122, y, 22, INK, LATIN, 230); ctx.textAlign = 'center';
      });
      under(ctx, 88, 108, 236); note(ctx, 'like Warford', 292, 194, 18, PEN); note(ctx, 'the fun one', 284, 242, 19, REDPEN); star(ctx, 30, 242, 13); ring(ctx, 218, 386, 106, 21); note(ctx, 'the important one', 264, 436, 16, REDPEN);
      note(ctx, 'hex, of course', 34, 490, 20, PENCIL); arrow(ctx, 52, 474, 60, 454, PENCIL);
    });
  }

  hole() { return study(8, { chapter: 'THE WHOLE STORY', title: 'From mistake to hole', kind: 'flow', on: ['A small mistake', 'Somebody finds it', 'It becomes a way in', 'It gets fixed'], blue: 'who finds it first?', red: 'the race is on' }); }

  // True: js/chat.js and chat_orders() in pc.py do this.
  ours() { return study(9, { chapter: 'OUR OWN EXAMPLE', title: 'This stream', kind: 'flow', on: ['You write in the chat', 'Is it an order I know?', 'Only then: the PC does it'], blue: 'try: next or back', red: 'never trust the chat ;)' }); }
}
