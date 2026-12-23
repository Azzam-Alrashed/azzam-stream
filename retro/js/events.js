// The one language the whole theme speaks. A source (js/sources/) produces these events, and the screen, the
// keyboard and the sound each react to them. None of them knows or cares who is typing, so a new source needs
// no change anywhere else. Events are plain JSON on purpose: they can also arrive over a network later.
//
//   key(text)            a character is typed; text may be several characters for Tab (the indent)
//   key('', 'Enter')     a key without text: Enter, Backspace, or any name from assets/keys.json
//   open(path)           an empty file opens in the editor
//   restore(text)        put text in the open file at once, without typing (used after a page reload)
//   save()               the file is saved: the floppy drive works for a moment
//   shell(prompt)        the DOS screen appears with this prompt; keys now go to its command line
//   print(lines)         a program writes lines on the DOS screen
//   browse(look)         the web browser opens the project's page, 'plain' or 'styled' (see browser.js)
//   files(list, current) the project window: list = [{ path, done }], current = index of the next file
//   progress(done, total) how much of the project is written, in characters
export const key = (text, name = '') => ({ type: 'key', text, key: name });
export const open = path => ({ type: 'open', path });
export const restore = text => ({ type: 'restore', text });
export const save = () => ({ type: 'save' });
export const shell = prompt => ({ type: 'shell', prompt });
export const print = (...lines) => ({ type: 'print', lines });
export const browse = look => ({ type: 'browse', look });
export const files = (list, current) => ({ type: 'files', list, current });
export const progress = (done, total) => ({ type: 'progress', done, total });
