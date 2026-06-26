import { WokeUpError } from './errors.js';

/**
 * The three barewords FRED understands as scalar keywords.
 *   awake    -> true   (you're awake, it's real)
 *   asleep   -> false  (you're asleep, it's not)
 *   voorhees -> null   (the rival who never shows up — the absence of a value)
 */
const KEYWORDS = {
  awake: { type: 'TRUE', value: true },
  asleep: { type: 'FALSE', value: false },
  voorhees: { type: 'NULL', value: null },
};

// A JSON-compatible number, anchored (sticky) to the current scan position.
const NUMBER_RE = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

/**
 * Tokenize FRED source into an array of tokens.
 * Each token: { type, value?, start: { line, column, index } }.
 *
 * @param {string} input raw .fred text
 * @returns {Array<object>} token list (no trailing EOF token; the parser checks length)
 */
export function tokenize(input) {
  const src = String(input);
  const len = src.length;
  const tokens = [];

  let i = 0; // char offset
  let line = 1; // 1-based line
  let col = 1; // 1-based column

  // Move the cursor forward `n` chars, keeping line/column in sync.
  function advance(n = 1) {
    while (n-- > 0) {
      if (src[i] === '\n') {
        line++;
        col = 1;
      } else {
        col++;
      }
      i++;
    }
  }

  function pos() {
    return { line, column: col, index: i };
  }

  function fail(msg) {
    throw new WokeUpError(msg, pos());
  }

  // Read a JSON-style double-quoted string starting at the opening quote.
  function readString(start) {
    advance(); // consume opening "
    let out = '';
    while (i < len) {
      const ch = src[i];
      if (ch === '"') {
        advance(); // closing "
        return { type: 'STRING', value: out, start };
      }
      if (ch === '\\') {
        advance();
        const esc = src[i];
        switch (esc) {
          case '"': out += '"'; advance(); break;
          case '\\': out += '\\'; advance(); break;
          case '/': out += '/'; advance(); break;
          case 'b': out += '\b'; advance(); break;
          case 'f': out += '\f'; advance(); break;
          case 'n': out += '\n'; advance(); break;
          case 'r': out += '\r'; advance(); break;
          case 't': out += '\t'; advance(); break;
          case 'u': {
            const hex = src.slice(i + 1, i + 5);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Bad \\u escape in string');
            out += String.fromCharCode(parseInt(hex, 16));
            advance(5); // u + 4 hex digits
            break;
          }
          default:
            fail(`Bad escape sequence \\${esc ?? ''} in string`);
        }
        continue;
      }
      if (ch === '\n') fail('Unterminated string (raw newline)');
      out += ch;
      advance();
    }
    fail('Unterminated string — the nightmare never closed');
  }

  // Read a JSON-style number starting at the current position.
  function readNumber(start) {
    NUMBER_RE.lastIndex = i;
    const m = NUMBER_RE.exec(src);
    if (!m || m.index !== i) fail('Malformed number');
    advance(m[0].length);
    return { type: 'NUMBER', value: Number(m[0]), start };
  }

  while (i < len) {
    const ch = src[i];

    // Insignificant whitespace, just like JSON.
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      advance();
      continue;
    }

    const start = pos();

    // Object delimiters, drawn from the nursery rhyme:
    //   "one, two, Freddy's coming for you"  -> open
    //   "nine, ten, never sleep again"        -> close
    if (ch === '~') {
      if (src.startsWith('~1,2~', i)) {
        advance(5);
        tokens.push({ type: 'OBJ_OPEN', start });
        continue;
      }
      if (src.startsWith('~9,10~', i)) {
        advance(6);
        tokens.push({ type: 'OBJ_CLOSE', start });
        continue;
      }
      fail("Unknown marker starting with '~' (expected ~1,2~ or ~9,10~)");
    }

    // Array open — Freddy's glove holding the items.
    if (ch === 'c' && src.startsWith('claw[', i)) {
      advance(5);
      tokens.push({ type: 'ARR_OPEN', start });
      continue;
    }

    // Array close.
    if (ch === ']') {
      advance();
      tokens.push({ type: 'ARR_CLOSE', start });
      continue;
    }

    // Key/value separator — the claw slash.
    if (ch === ':') {
      if (src.startsWith('::>', i)) {
        advance(3);
        tokens.push({ type: 'COLON', start });
        continue;
      }
      fail("Expected '::>' (Freddy's claw)");
    }

    // Element separator.
    if (ch === ',') {
      advance();
      tokens.push({ type: 'COMMA', start });
      continue;
    }

    // String.
    if (ch === '"') {
      tokens.push(readString(start));
      continue;
    }

    // Number.
    if (ch === '-' || (ch >= '0' && ch <= '9')) {
      tokens.push(readNumber(start));
      continue;
    }

    // Bareword keyword (awake / asleep / voorhees).
    if (ch >= 'a' && ch <= 'z') {
      let j = i;
      while (j < len && src[j] >= 'a' && src[j] <= 'z') j++;
      const word = src.slice(i, j);
      const kw = KEYWORDS[word];
      if (!kw) fail(`Unknown word "${word}" — only awake, asleep and voorhees live here`);
      advance(word.length);
      tokens.push({ type: kw.type, value: kw.value, start });
      continue;
    }

    fail(`Unexpected character ${JSON.stringify(ch)}`);
  }

  return tokens;
}
