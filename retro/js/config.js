// Every setting in one place. Each one can also be set in the URL: stream.html?speed=1.5&volume=0
// Which source code is typed is not a setting: you give the folder or link to pc.py.
const defaults = {
  source: 'script',      // who is typing: 'script' (the project given to pc.py plays by itself) or 'keyboard' (you type into this page)
  speed: 1,              // 2 = twice as fast
  typos: 1.2,            // mistakes per 100 letters; each one is noticed and corrected
  volume: 0.35,          // 0 = silent. LIVE Studio also needs "Turn on sound" on the Link source
  glitch: 13,            // seconds between screen glitches, about; the moment and the kind are random. 0 = none
  corner: 'both',        // the window in the corner: 'ad' (the advert in ad.js), 'camera' (your webcam), 'both' (the webcam under the advert) or 'none'
  hook: '',              // the line at the top of the picture, with its progress bar. Empty = none. Was: 'نبرمج نظام تشغيل كامل بالعربي'
  fire: 6,               // minutes between the times the PC breaks down and burns, about. 0 = never by itself
  cat: true,             // the cat that lives on the screen (pet.js)
  chat: true,            // viewers may give orders to the cat and the book, and ask for the CV, in the TikTok chat (chat.js)
  book: 'systems',       // the book on the desk: 'systems' (Warford) or 'hacking' (Erickson). live.py can change it too
  film: 'screen',        // what the webcam's window shows: 'screen' (a small picture of this computer's screen) or 'camera' (you)
  lens: '',              // which camera, by a part of its name. Empty = the computer's first one
  programs: 10,          // minutes between small programs that are written and really run. 0 = none
  label: 'محاكاة',        // shown in the status bar, so viewers know the typing is simulated
  start: '',             // begin at this file, e.g. start=compiler/src/lexer.c (for testing)
  fresh: false,          // true = forget where the script stopped and start from the first file
};

export const config = { ...defaults };
for (const [name, value] of new URLSearchParams(location.search)) {
  if (!(name in defaults)) continue;
  if (typeof defaults[name] === 'number') { if (value !== '' && Number.isFinite(+value)) config[name] = Math.max(0, +value); }
  else if (typeof defaults[name] === 'boolean') config[name] = value !== '0' && value !== 'false';
  else config[name] = value;
}
if (!config.speed) config.speed = 1;
