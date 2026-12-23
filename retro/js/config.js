// Every setting in one place. Each one can also be set in the URL: stream.html?speed=1.5&volume=0
// Which source code is typed is not a setting: you give the folder or link to pc.py.
const defaults = {
  source: 'script',      // who is typing: 'script' (the project given to pc.py plays by itself) or 'keyboard' (you type into this page)
  speed: 1,              // 2 = twice as fast
  typos: 1.2,            // mistakes per 100 letters; each one is noticed and corrected
  volume: 0.35,          // 0 = silent. LIVE Studio also needs "Turn on sound" on the Link source
  glitch: 13,            // seconds between screen glitches, about; the moment and the kind are random. 0 = none
  camera: true,          // the webcam window; 0 = no window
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
