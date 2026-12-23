// Splits a line of code into coloured pieces. To teach it a language, add a line to LANGUAGES.
const C = 'auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL size_t int64_t int32_t uint64_t uint32_t uint16_t uint8_t uintptr_t FILE';
const JS = 'async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield interface type enum implements';
const PY = 'and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield';
const SH = 'if then else elif fi for in do done while case esac function return local export set exit echo cd';
const SWIFT = 'actor any as async await break case catch class continue default defer do else enum extension false fileprivate final for func guard if import in init inout internal is let nil open override private protocol public return self Self some static struct super switch throw throws true try var weak where while';
const block = ['/*', '*/'];
const LANGUAGES = [
  { files: /\.(c|h|cc|cpp|hpp|m|java|cs|glsl)$/, words: C, line: '//', block, hash: true },
  { files: /\.(js|mjs|jsx|ts|tsx)$/, words: JS, line: '//', block },
  { files: /\.swift$/, words: SWIFT, line: '//', block },
  { files: /\.(css|go|rs|kt|php)$/, words: JS, line: '//', block },
  { files: /\.py$/, words: PY, line: '#' },
  { files: /(\.(sh|bash|zsh|ya?ml|toml|ini)|Makefile|Dockerfile|\.gitignore)$/, words: SH, line: '#' },
  { files: /\.json$/, words: 'true false null' },
  { files: /\.html?$/, words: '', block: ['<!--', '-->'] },
];
const PLAIN = { words: '', prose: true };                                 // Markdown, text, Yasin programs
for (const language of [...LANGUAGES, PLAIN]) language.set = new Set(language.words.split(' '));

export const languageOf = path => LANGUAGES.find(l => l.files.test(path)) ?? PLAIN;

// Returns { parts: [{ text, kind }], open }: open is true when a block comment continues on the next line.
export function highlight(line, language, open) {
  if (language.prose) return { parts: line ? [{ text: line, kind: /^#+ /.test(line) ? 'keyword' : 'text' }] : [], open: false };
  const parts = [];
  const add = (text, kind) => {
    const last = parts.at(-1);
    if (last?.kind === kind && kind === 'text') last.text += text; else if (text) parts.push({ text, kind });
  };
  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    if (open || (language.block && rest.startsWith(language.block[0]))) {
      const end = rest.indexOf(language.block[1], open ? 0 : language.block[0].length);
      const text = end < 0 ? rest : rest.slice(0, end + language.block[1].length);
      add(text, 'comment'); i += text.length; open = end < 0;
      continue;
    }
    if (language.line && rest.startsWith(language.line)) { add(rest, 'comment'); break; }
    const piece = rest.match(/^(?:"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)/)?.[0];
    if (piece) { add(piece, 'string'); i += piece.length; continue; }
    if (language.hash && !line.slice(0, i).trim() && rest[0] === '#') { const w = rest.match(/^#\s*\w*/)[0]; add(w, 'directive'); i += w.length; continue; }
    const word = rest.match(/^[A-Za-z_]\w*/)?.[0];
    if (word) { add(word, language.set.has(word) ? 'keyword' : 'text'); i += word.length; continue; }
    const number = rest.match(/^\d[\w.]*/)?.[0];
    if (number) { add(number, 'number'); i += number.length; continue; }
    const other = rest.match(/^[^\w"'#/<-]+/)?.[0] ?? rest[0];
    add(other, 'text'); i += other.length;
  }
  return { parts, open };
}
