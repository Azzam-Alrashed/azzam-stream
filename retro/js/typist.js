// Turns text into key presses the way a person codes: short bursts, a pace that changes from word to word, a stop
// before a sign or a hard word, a look at the line just written, a long think before a new block, and now and then
// a mistake that is noticed and fixed.
import { key } from './events.js';
import { neighbour } from './layout.js';

const between = (low, high) => low + Math.random() * (high - low);

const chance = percent => Math.random() * 100 < percent;

// Remembers the mood of the moment: some words come out quickly, others letter by letter.
class Rhythm {
  pace = 1;

  // How long the hand waits before this character, in milliseconds. previous: the two characters before it.
  wait(char, previous, lineStart) {
    if (char === '\n') return between(250, 800);                                          // is the line right?
    if (lineStart) {
      this.pace = between(0.8, 1.5);
      if (!previous) return between(300, 700);
      if (previous === '\n\n') return between(2500, 7000);                                // a new block: think it through
      return chance(12) ? between(2500, 6000) : between(500, 1800);                       // the next line, sometimes a harder one
    }
    if (/\s/.test(previous.at(-1)) || /[^\w\s\u0621-\u0652]/.test(previous.at(-1))) {     // a new word: new pace, maybe a stop to find it
      this.pace = between(0.75, 1.7);
      if (chance(14)) return between(700, 2200);
      if (chance(25)) return between(280, 600);
    }
    if (char === previous.at(-1)) return between(90, 140);                                // same key twice
    if (/[a-z\u0621-\u0652]/.test(char)) return between(85, 210) * this.pace;
    if (char === ' ') return between(110, 240) * this.pace;
    return between(190, 460);                                                             // digits, signs, capitals: the hand has to reach
  }
}

// Yields { event, wait, at }: wait this long, then the event happens. "at" is how many characters of the text are
// correctly written once it has happened, or null while a mistake is on screen.
export function* type(text, { from = 0, typos = 0 } = {}) {
  const rhythm = new Rhythm();
  let i = from;
  while (i < text.length) {
    const lineStart = i === 0 || text[i - 1] === '\n';
    const previous = text.slice(Math.max(0, i - 2), i);

    // Indentation: one Tab per four spaces, fast, as an editor would do it.
    const indent = lineStart || /^[ \t]*$/.test(text.slice(text.lastIndexOf('\n', i - 1) + 1, i)) ? text.slice(i).match(/^(?: {1,4}|\t)/)?.[0] : null;
    if (indent) {
      i += indent.length;
      yield { event: key(indent.replace('\t', '    '), 'Tab'), wait: lineStart ? rhythm.wait('a', previous, true) : between(120, 220), at: i };
      continue;
    }

    const char = String.fromCodePoint(text.codePointAt(i));
    if (char === '\n') {
      i++;
      yield { event: key('', 'Enter'), wait: rhythm.wait(char, previous, false), at: i };
      continue;
    }

    // A slip: a neighbouring key, maybe one or two more letters before the eye catches it, then Backspace.
    const wrong = Math.random() * 100 < typos ? neighbour(char) : null;
    if (wrong) {
      const more = text.slice(i + 1).match(/^[a-z]{0,2}/)[0].slice(0, Math.floor(between(0, 3)));
      for (const c of wrong + more) yield { event: key(c), wait: between(100, 220), at: null };
      for (let n = 0; n <= more.length; n++) yield { event: key('', 'Backspace'), wait: n ? between(120, 190) : between(450, 1100), at: null };
    }

    i += char.length;
    yield { event: key(char), wait: rhythm.wait(char, previous, lineStart), at: i };
  }
}
