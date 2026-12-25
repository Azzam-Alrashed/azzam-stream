// What the computer has in memory: which screen is showing and the text on it. Only data, no drawing.
export class PC {
  mode = 'shell';                   // 'shell' (DOS), 'files' (project window), 'editor', 'browser' or 'film'
  path = '';
  lines = [''];                     // the open file; you always write at its end
  shellLines = [];                  // finished lines on the DOS screen
  page = null;                      // web browser: { look, since }
  terminal = null;                  // the real terminal: { rows, above, cursor }
  note = null;                      // Notepad: { text, since }
  film = null;                      // moving pictures: { lines, look, since, before }
  prompt = '';
  input = '';                       // what is typed after the prompt
  list = []; current = 0;           // project window
  done = 0; total = 0;              // progress, in characters
  savedUntil = 0;                   // "Saving" shows until this time

  apply(event) {
    switch (event.type) {
      case 'open': this.mode = 'editor'; this.path = event.path; this.lines = ['']; break;
      case 'restore': this.lines = event.text.replaceAll('\t', '    ').split('\n'); break;
      case 'save': this.savedUntil = performance.now() + 1500; break;
      case 'files': this.mode = 'files'; this.list = event.list; this.current = event.current; break;
      case 'terminal': this.mode = 'terminal'; this.terminal = event.screen; this.note = null; break;
      case 'note': this.note = event.text ? { text: event.text, since: performance.now() } : null; break;
      case 'film': this.film = { lines: event.lines, look: event.look, since: performance.now(), before: this.mode === 'film' ? this.film.lines : [] }; this.mode = 'film'; break;
      case 'restart': this.mode = 'shell'; this.shellLines = event.lines; this.prompt = event.prompt; this.input = ''; this.note = null; break;
      case 'browse': this.mode = 'browser'; this.page = { look: event.look, since: performance.now() }; break;
      case 'progress': this.done = event.done; this.total = event.total; break;
      case 'print': this.shellLines.push(...event.lines); break;
      case 'shell':
        if (this.mode !== 'shell') this.shellLines = [];                  // a fresh DOS screen when coming from the editor
        this.mode = 'shell'; this.prompt = event.prompt; this.input = '';
        break;
      case 'key': this.press(event); break;
    }
    if (this.shellLines.length > 200) this.shellLines.splice(0, 100);
  }

  press({ text, key }) {
    if (this.mode !== 'shell' && this.mode !== 'editor') return;
    const shell = this.mode === 'shell';
    const line = shell ? this.input : this.lines.at(-1);
    const write = value => { if (shell) this.input = value; else this.lines[this.lines.length - 1] = value; };
    if (key === 'Backspace') {
      if (line) write([...line].slice(0, -1).join(''));
      else if (!shell && this.lines.length > 1) this.lines.pop();
    } else if (key === 'Enter') {
      if (!shell) this.lines.push('');
      else { this.shellLines.push(this.prompt + this.input); this.prompt = ''; this.input = ''; }
    } else if (text) write(line + text);
  }
}
