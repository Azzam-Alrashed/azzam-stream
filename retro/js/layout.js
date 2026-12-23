// Which physical key makes which character, on a US and an Arabic PC keyboard. Names are the browser's
// KeyboardEvent.code values, the same ones used in assets/keys.json.
const US = {
  '`~': 'Backquote', '1!': 'Digit1', '2@': 'Digit2', '3#': 'Digit3', '4$': 'Digit4', '5%': 'Digit5', '6^': 'Digit6',
  '7&': 'Digit7', '8*': 'Digit8', '9(': 'Digit9', '0)': 'Digit0', '-_': 'Minus', '=+': 'Equal', '[{': 'BracketLeft',
  ']}': 'BracketRight', '\\|': 'Backslash', ';:': 'Semicolon', '\'"': 'Quote', ',<': 'Comma', '.>': 'Period', '/?': 'Slash',
};
const ARABIC = {
  ضَ: 'KeyQ', صً: 'KeyW', ثُ: 'KeyE', قٌ: 'KeyR', فﻹ: 'KeyT', غإ: 'KeyY', 'ع‘': 'KeyU', 'ه÷': 'KeyI', 'خ×': 'KeyO', 'ح؛': 'KeyP',
  'ج<': 'BracketLeft', 'د>': 'BracketRight', شِ: 'KeyA', سٍ: 'KeyS', 'ي]': 'KeyD', 'ب[': 'KeyF', لﻷ: 'KeyG', اأ: 'KeyH',
  تـ: 'KeyJ', 'ن،': 'KeyK', 'م/': 'KeyL', 'ك:': 'Semicolon', 'ط"': 'Quote', 'ئ~': 'KeyZ', ءْ: 'KeyX', 'ؤ}': 'KeyC',
  'ر{': 'KeyV', لآ: 'KeyB', ىآ: 'KeyN', 'ة’': 'KeyM', 'و,': 'Comma', 'ز.': 'Period', 'ظ؟': 'Slash', ذّ: 'Backquote',
};

const map = new Map([[' ', { code: 'Space', shift: false }], ['«', { code: 'KeyG', shift: true }], ['»', { code: 'KeyH', shift: true }]]);
for (const table of [ARABIC, US])                                  // US last: it wins for shared signs like / and :
  for (const [chars, code] of Object.entries(table)) {
    const [plain, shifted] = [...chars];
    map.set(plain, { code, shift: false });
    if (shifted) map.set(shifted, { code, shift: true });
  }
for (const c of 'abcdefghijklmnopqrstuvwxyz') {
  map.set(c, { code: 'Key' + c.toUpperCase(), shift: false });
  map.set(c.toUpperCase(), { code: 'Key' + c.toUpperCase(), shift: true });
}
for (let i = 0; i < 10; i++) map.set('٠١٢٣٤٥٦٧٨٩'[i], { code: 'Digit' + i, shift: false });

// The key to show for an event, or null when a character has no key of its own (é, →, emoji).
export function keyFor(event) {
  if (event.key) return { code: event.key, shift: !!event.shift };
  return map.get(event.text[0]) ?? null;
}

// Shift is pressed with the other hand, as typists do.
export const shiftFor = code => (/^(Key[QWERTASDFGZXCVB]|Digit[1-5]|Backquote)$/.test(code) ? 'ShiftRight' : 'ShiftLeft');

// Letters beside each other, for believable typing mistakes.
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
export function neighbour(letter) {
  const row = ROWS.find(r => r.includes(letter));
  if (!row) return null;
  const i = row.indexOf(letter), near = [row[i - 1], row[i + 1]].filter(Boolean);
  return near[Math.floor(Math.random() * near.length)];
}
