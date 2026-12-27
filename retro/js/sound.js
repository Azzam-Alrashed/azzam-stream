// Sounds of the room, made from noise: every key has its own click, the computer's fan, the floppy drive.
// No music and no audio files. If the browser does not allow sound, the PC simply stays quiet.
import { pictureSounds, pictureFight } from './graphics.js';
import { zombieEvent } from './zombies.js';
import { doomEvent } from './doom.js';
import { CV } from './cv.js';
import { keyFor, shiftFor } from './layout.js';

export class Sound {
  // boxes: where each key is (assets/keys.json)
  constructor(volume, boxes) {
    Object.assign(this, { boxes, voices: {} });
    this.on = volume > 0;
    if (!this.on) return;
    const ctx = this.ctx = new AudioContext();
    this.out = ctx.createGain(); this.out.gain.value = volume; this.out.connect(ctx.destination);
    // Three seconds of noise, shared by every sound.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.fan();
    setInterval(() => { if (ctx.state !== 'running') ctx.resume(); }, 3000);
  }

  // A burst of filtered noise that dies away at once.
  tick(t, length, type, pitch, loud, side = 0) {
    const { ctx } = this, pan = ctx.createStereoPanner(), source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = this.noise; filter.type = type; filter.frequency.value = pitch;
    gain.gain.setValueAtTime(loud, t); gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    source.connect(filter).connect(gain).connect(pan).connect(this.out); pan.pan.value = side; source.start(t, Math.random() * 2.5, length);
  }

  fan() {
    const { ctx } = this, source = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = this.noise; source.loop = true; low.type = 'lowpass'; low.frequency.value = 300; gain.gain.value = 0.035;
    source.connect(low).connect(gain).connect(this.out); source.start();
  }

  play(event) {
    if (!this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.005;
    if (event.type === 'film' && event.look === 'match') this.stadium(event.lines[0], t);
    else if (event.type === 'film' && event.look === 'graphics') { for (const name of pictureSounds(event.lines[0])) this.computer(name, t); this.fight(pictureFight(event.lines[0]), t); }
    else if (event.type === 'film' && event.look === 'zombies') this.night(zombieEvent(event.lines[0]), t);
    else if (event.type === 'film' && event.look === 'doom') this.fight(doomEvent(event.lines[0]), t);
    else if (event.type === 'film' && event.look === 'cards') this.cards(event.lines[0], t);
    else if (event.type === 'key') {
      const key = keyFor(event);
      if (key?.shift) this.key(shiftFor(key.code), t - 0.004, 0.5);
      this.key(key?.code ?? 'KeyJ', t, 1);                 // a character with no key of its own sounds like J
    } else if (event.type === 'scene' && !event.over) this.scene(event.name, t);
    else if (event.type === 'note') this.read(event.voice);
    else if (event.type === 'save') {
      for (let i = 0; i < 13; i++) this.tick(t + i * 0.09 + Math.random() * 0.02, 0.06, 'bandpass', i % 4 ? 240 : 520, 0.4);
    }
  }

  // The cat on the monitor.
  cat(name) {
    if (!this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.005;
    if (name === 'tap') this.tick(t, 0.05, 'lowpass', 520, 0.9);
    if (name === 'scratch') for (let i = 0; i < 7; i++) this.tick(t + i * 0.08, 0.07, 'bandpass', 2600 - i * 190, 0.5);
    if (name === 'thump') { this.tick(t, 0.22, 'lowpass', 170, 2.6); this.tick(t + 0.16, 0.12, 'lowpass', 240, 1.4); }
  }

  // What the chat does with the book.
  book(name) {
    if (!this.on || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.005;
    if (name === 'cv') this.scene('cv', t);
    if (name === 'reading') this.scene('book', t, false);
    if (name === 'opens') this.opening(t - 3.3);                           // out of the parcel: the rest of the scene 'book'
    if (name === 'page') { this.tick(t + 0.1, 1, 'highpass', 2100, 0.3); this.tick(t + 1.35, 0.06, 'bandpass', 1300, 0.6); }
    if (name === 'close') { this.tick(t + 0.1, 0.9, 'bandpass', 520, 0.35); this.tick(t + 1.1, 0.2, 'lowpass', 160, 2.4); }
  }

  // The desk scenes, each sound at its moment in stage.js.
  scene(name, t, marker = true) {
    if (name === 'floppy') {
      this.tick(t + 0.35, 0.16, 'highpass', 1800, 0.35); this.tick(t + 3.2, 0.5, 'bandpass', 900, 0.4);
      this.tick(t + 4.05, 0.07, 'lowpass', 420, 2.2); this.tick(t + 4.12, 0.03, 'bandpass', 1900, 1);
      for (let i = 0; i < 20; i++) this.tick(t + 4.5 + i * 0.09, 0.06, 'bandpass', i % 4 ? 240 : 520, 0.5);
      return;
    }
    if (name === 'box') {
      this.tick(t + 0.05, 0.55, 'bandpass', 700, 0.3); this.tick(t + 0.62, 0.16, 'lowpass', 220, 3); this.tick(t + 0.64, 0.05, 'bandpass', 1300, 1);      // it falls and lands
      this.tick(t + 1.08, 0.1, 'lowpass', 260, 1.3); this.tick(t + 1.5, 0.07, 'lowpass', 300, 0.6);
      [2.7, 3.25, 3.8].forEach((at, n) => { for (let i = 0; i < 6; i++) this.tick(t + at + i * 0.055, 0.04, 'bandpass', 500 + Math.random() * 900, 0.6 + 0.35 * n); });           // something rattles inside
      this.tick(t + 4.3, 0.09, 'lowpass', 520, 3.2); this.tick(t + 4.3, 0.03, 'highpass', 2500, 1.6); this.tick(t + 4.34, 1.1, 'highpass', 3200, 0.3);                              // pop
      for (let i = 0; i < 40; i++) this.tick(t + 4.5 + Math.random() * 2.4, 0.02, 'highpass', 3500 + Math.random() * 3000, 0.16);                                                 // paper falls
      this.tick(t + 4.6, 0.5, 'bandpass', 900, 0.25); this.tick(t + 5.1, 0.5, 'bandpass', 1200, 0.25); this.tick(t + 7, 1.2, 'bandpass', 800, 0.25);                                 // the disk turns and flies
      this.tick(t + 8.9, 0.6, 'bandpass', 900, 0.4); this.tick(t + 9.65, 0.07, 'lowpass', 420, 2.2); this.tick(t + 9.72, 0.03, 'bandpass', 1900, 1);
      for (let i = 0; i < 28; i++) this.tick(t + 10.1 + i * 0.08, 0.06, 'bandpass', i % 4 ? 240 : 520, 0.5);
      return;
    }
    if (name === 'book') {
      this.tick(t + 0.05, 0.5, 'bandpass', 500, 0.3); this.tick(t + 0.56, 0.34, 'lowpass', 105, 5); this.tick(t + 0.56, 0.12, 'lowpass', 320, 2.4); this.tick(t + 0.58, 0.05, 'bandpass', 1100, 1); this.tick(t + 0.92, 0.12, 'lowpass', 190, 1.1);      // it is heavy
      for (let i = 0; i < 5; i++) this.tick(t + 0.62 + i * 0.05, 0.03, 'bandpass', 2300 + i * 260, 0.35);                                                 // the keys rattle
      this.tick(t + 1.5, 1.1, 'bandpass', 420, 0.18); this.opening(t, marker);
      return;
    }
    if (name === 'parcel') {
      this.tick(t + 0.05, 0.55, 'bandpass', 520, 0.3); this.tick(t + 0.62, 0.3, 'lowpass', 130, 4.4); this.tick(t + 0.63, 0.08, 'bandpass', 700, 1.4); this.tick(t + 1.02, 0.12, 'lowpass', 200, 1.2);      // it falls and lands
      for (let i = 0; i < 4; i++) this.tick(t + 2.2 + i * 0.07, 0.03, 'bandpass', 3000, 0.7);                                                                     // the knife comes out
      for (let i = 0; i < 26; i++) this.tick(t + 2.6 + i * 0.05, 0.07, 'bandpass', 1700 + i * 55 + Math.random() * 300, 0.5);                                      // and goes through the tape
      for (let i = 0; i < 5; i++) this.tick(t + 4.08 + i * 0.08, 0.05, 'bandpass', 500 + Math.random() * 500, 0.4 + i * 0.1);
      this.tick(t + 4.5, 0.14, 'lowpass', 380, 3.4); this.tick(t + 4.5, 0.05, 'highpass', 1800, 1.3); this.tick(t + 4.56, 1.1, 'highpass', 3000, 0.3);              // it springs open
      for (let i = 0; i < 34; i++) this.tick(t + 4.6 + Math.random() * 2.2, 0.03, 'highpass', 2600 + Math.random() * 3000, 0.2);                                  // paper
      this.tick(t + 4.8, 1.4, 'bandpass', 800, 0.25); this.tick(t + 7, 0.9, 'bandpass', 300, 0.35); this.tick(t + 7.9, 0.3, 'bandpass', 600, 0.3);
      this.tick(t + 8.26, 0.34, 'lowpass', 105, 4.6); this.tick(t + 8.27, 0.1, 'lowpass', 320, 2); this.tick(t + 8.28, 0.05, 'bandpass', 1100, 0.9);               // what was in it lands
      return;
    }
    if (name === 'cv') {
      const { LAND, UP, SWAP, BACK, LEAVE, looks } = CV.times, paper = (ms, loud = 0.3) => { this.tick(t + ms / 1000, 0.45, 'highpass', 2200, loud); this.tick(t + ms / 1000 + 0.12, 0.2, 'bandpass', 1400, loud); };
      paper(200, 0.2); this.tick(t + LAND / 1000, 0.09, 'lowpass', 420, 1.2); paper(LAND, 0.35); this.tick(t + 1.6, 0.04, 'bandpass', 3600, 0.6);      // they land; the clip comes off
      for (const ms of [UP[0], SWAP[0], SWAP[0] + 700, BACK[0], LEAVE[0]]) paper(ms); for (const ms of looks) paper(ms, 0.1);
      for (const [from, ms] of CV.pen) for (let i = 0; i < ms; i += 85) this.tick(t + (from + i) / 1000, 0.07, 'bandpass', 2600 + Math.random() * 1200, 0.22);      // the pen
      return;
    }
    const at = (from, to, every, make) => { for (let s = from; s < to; s += every * (0.5 + Math.random())) make(t + s); };
    at(0, 9, 0.5, s => this.tick(s, 0.12, 'highpass', 3000, 0.3));                                     // static
    for (let i = 0; i < 13; i++) this.tick(t + 2.2 + i * 0.48, 0.13, 'bandpass', 420, 1.5);              // one for each error window
    at(6.5, 11, 0.13, s => this.tick(s, 0.05 + Math.random() * 0.08, 'highpass', 1500 + Math.random() * 3000, 0.9));   // electricity
    at(9.3, 17.6, 0.07, s => this.tick(s, 0.03 + Math.random() * 0.05, 'bandpass', 500 + Math.random() * 1600, 0.35));   // the fire crackles
    at(9.8, 17.2, 0.3, s => this.tick(s, 0.45, 'lowpass', 190, 0.5));
    at(15.3, 17.9, 0.05, s => this.tick(s, 0.1, 'bandpass', 700 + Math.random() * 500, 0.3));              // the coffee falls
    at(15.6, 19.5, 0.12, s => this.tick(s, 0.4, 'highpass', 4200, 0.35 * (1 - (s - t - 15.6) / 4.2)));      // and the hot metal hisses
    this.tick(t + 16.6, 0.12, 'lowpass', 300, 2); this.tick(t + 20.3, 0.1, 'lowpass', 420, 1.8);              // the mug lands; the PC switches off and on
    this.tick(t + 20.7, 0.15, 'bandpass', 1000, 1.6);
  }

  // A book that stands on the desk turns and opens, its first pages go over, and the marker works. t: when its scene began.
  opening(t, marker = true) {
    this.tick(t + 3.9, 0.35, 'bandpass', 260, 0.7); this.tick(t + 5.15, 0.14, 'lowpass', 260, 1.8);         // it turns; the cover creaks and lies down
    for (let i = 0; i < 7; i++) { this.tick(t + 5.3 + i * 0.36, 0.3, 'highpass', 2000 + i * 110, 0.3); this.tick(t + 5.6 + i * 0.36, 0.05, 'bandpass', 1300, 0.45); }      // each page sweeps over and lands
    for (let i = 0; i < 4 && marker; i++) this.tick(t + 9.3 + i * 1.15, 0.7, 'bandpass', 3100, 0.22);                                                              // the marker
  }

  // The sounds a Yasin program may order: صوت نقرة and so on.
  computer(name, t) {
    if (name === 'نقرة') this.tick(t, 0.03, 'bandpass', 2600, 0.9);
    if (name === 'صفير') this.tick(t, 0.14, 'bandpass', 1000, 1.4);
    if (name === 'كتابة') for (let i = 0; i < 11; i++) this.tick(t + i * 0.09 + Math.random() * 0.03, 0.03, 'bandpass', 1700 + Math.random() * 900, 0.8);
    if (name === 'خطأ') for (let i = 0; i < 2; i++) this.tick(t + i * 0.16, 0.12, 'bandpass', 300, 1.6);
    if (name === 'قرص') for (let i = 0; i < 7; i++) this.tick(t + i * 0.07, 0.04, 'bandpass', 500 + (i % 3) * 180, 0.8);
    if (name === 'إقلاع') for (let i = 0; i < 4; i++) this.tick(t + i * 0.18, 0.4, 'bandpass', [520, 660, 780, 1040][i], 1.2);
  }

  // Shots, bites, a groan now and then, the bell of a new round, and the box.
  night({ event, gun }, t) {
    if ([1, 2, 4].includes(event)) { this.tick(t, gun === 3 ? 0.2 : 0.16, gun === 3 ? 'bandpass' : 'lowpass', gun === 3 ? 2400 : 1200, 1.2); if (event === 4) this.tick(t + 0.1, 0.4, 'lowpass', 220, 1.2); }
    if (event === 3) this.tick(t, 0.35, 'bandpass', 420, 1.4);
    if (event === 6) for (let i = 0; i < 3; i++) this.tick(t + i * 0.4, 0.8, 'lowpass', 110, 2);
    if (event === 7) for (let i = 0; i < 6; i++) this.tick(t + i * 0.12, 0.1, 'bandpass', 700 + i * 260, 1);
    if (Math.random() < 0.04) this.tick(t, 0.9, 'bandpass', 170 + Math.random() * 90, 1.1);
  }

  // Shots, the monster's fire, and its fall.
  fight(event, t) {
    if ([1, 2, 6].includes(event)) { this.tick(t, 0.28, 'lowpass', 900, 1.6); this.tick(t, 0.06, 'highpass', 1800, 0.9); }
    if (event === 3) this.tick(t, 0.4, 'bandpass', 320, 1.5);
    if (event === 6) this.tick(t + 0.2, 0.9, 'lowpass', 170, 1.8);
  }

  // Cards on the table, chips, and the win.
  cards(line, t) {
    if (/^---|[♠♥♦♣]/.test(line)) for (let i = 0; i < 4; i++) this.tick(t + i * 0.11, 0.05, 'highpass', 2600, 0.5);
    else if (/يراهن|يدخل|وافق/.test(line)) for (let i = 0; i < 3; i++) this.tick(t + i * 0.07, 0.04, 'bandpass', 3400, 0.8);
    else if (/الفائز|انتهت/.test(line)) this.tick(t, 1.4, 'bandpass', 800, 0.8);
  }

  // A kick, and the crowd when there is a goal.
  stadium(line, t) {
    if (/هدف/.test(line)) { this.tick(t + 0.25, 2.6, 'bandpass', 900, 1.1); this.tick(t + 0.25, 2.6, 'bandpass', 420, 1.2); }
    else if (/تمريرة|تصدي|اعتراض/.test(line)) this.tick(t, 0.07, 'lowpass', 260, 1.1);
  }

  // Reads a note aloud. A new note ends the one before it.
  async read(voice) {
    this.reading?.stop(); this.reading = null; this.wanted = voice;
    if (!voice) return;
    try {
      const { ctx } = this, words = await ctx.decodeAudioData(await (await fetch(`voice/${voice}`)).arrayBuffer());
      if (this.wanted !== voice) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = words; gain.gain.value = 2.4;                          // well above the keys
      source.connect(gain).connect(this.out); source.start();
      this.reading = source;
    } catch (error) { console.error('voice', error.message); }
  }

  // One key, down and up. Every key always has the same voice, and no two keys share one.
  key(code, t, loud) {
    const v = this.voice(code), human = 0.94 + Math.random() * 0.12;                      // fingers never hit twice the same
    this.tick(t, 0.012, 'bandpass', v.click, 0.32 * loud * human, v.side);                // the switch clicks
    this.tick(t + 0.004, v.length, 'lowpass', v.body, 0.66 * v.weight * loud * human, v.side);   // the key hits the board
    if (v.rattle) this.tick(t + 0.018, 0.03, 'bandpass', v.rattle, 0.16 * loud, v.side);  // the metal bar under wide keys
    this.tick(t + v.length + 0.045, 0.009, 'bandpass', v.click * 1.25, 0.11 * loud, v.side);     // and comes back up
  }

  // Works out a key's voice from its place on the board: keys near the edge ring higher, wide keys are deeper and
  // longer, and each is heard from its own side.
  voice(code) {
    if (this.voices[code]) return this.voices[code];
    const codes = Object.keys(this.boxes), [x, y, w] = this.boxes[code] ?? this.boxes.KeyJ;
    const own = (codes.indexOf(code) * 0.618) % 1, middle = (x + w / 2) / 1080 * 2 - 1, wide = Math.min(1, Math.max(0, (w - 50) / 150));
    return this.voices[code] = {
      click: (2300 + 1500 * own + 500 * Math.abs(middle)) * (1 - 0.35 * wide),
      body: (330 + 190 * ((own * 7) % 1) + (1690 - y) * 0.2) * (1 - 0.45 * wide),
      length: 0.045 + 0.05 * wide, weight: 1 + 0.35 * wide, rattle: wide > 0.2 ? 1250 + 500 * own : 0, side: middle * 0.45,
    };
  }
}
