// A Mac is quiet: soft, short, low key taps. No fan and no floppy drive.
import { Sound } from '../js/sound.js';

export class MacSound extends Sound {
  fan() {}
  play(event) { if (event.type === 'key') super.play(event); }
  voice(code) {
    if (this.voices[code]) return this.voices[code];
    const v = super.voice(code);
    return this.voices[code] = { ...v, click: v.click * 0.62, body: v.body * 0.8, length: v.length * 0.6, weight: v.weight * 0.8, rattle: 0 };
  }
}
