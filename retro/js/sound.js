// Sounds of the room, made from noise: every key has its own click, the computer's fan, the floppy drive.
// No music and no audio files. If the browser does not allow sound, the PC simply stays quiet.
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
    if (event.type === 'key') {
      const key = keyFor(event);
      if (key?.shift) this.key(shiftFor(key.code), t - 0.004, 0.5);
      this.key(key?.code ?? 'KeyJ', t, 1);                 // a character with no key of its own sounds like J
    } else if (event.type === 'save') {
      for (let i = 0; i < 13; i++) this.tick(t + i * 0.09 + Math.random() * 0.02, 0.06, 'bandpass', i % 4 ? 240 : 520, 0.4);
    }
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
