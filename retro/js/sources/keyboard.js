// Source "keyboard": the PC types what you type into this browser page. Open stream.html?source=keyboard, click the
// page and write. It only sees keys pressed inside this page. It is also the smallest example of a live source.
import { key, open, save } from '../events.js';

export async function* keyboard() {
  yield { event: open('untitled.c'), wait: 0 };
  const queue = [];
  let wake = () => {};
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyS') { e.preventDefault(); queue.push(save()); }
    else if (e.metaKey || e.ctrlKey || e.isComposing) return;             // leave browser shortcuts alone
    else if (e.key === 'Tab') { e.preventDefault(); queue.push(key('    ', 'Tab')); }
    else if (e.key.length === 1) { e.preventDefault(); queue.push({ ...key(e.key, e.code), shift: e.shiftKey }); }
    else queue.push(key('', e.code));
    wake();
  });
  for (;;) {
    while (queue.length) yield { event: queue.shift(), wait: 0 };
    await new Promise(done => { wake = done; });
  }
}
