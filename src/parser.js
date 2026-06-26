import { tokenize } from './tokenizer.js';
import { WokeUpError } from './errors.js';

/**
 * Parse FRED text into a JavaScript value. Mirrors the signature and semantics
 * of JSON.parse, including the optional `reviver`.
 *
 * @param {string} text FRED source
 * @param {(this: any, key: string, value: any) => any} [reviver]
 * @returns {any}
 */
export function parse(text, reviver) {
  const tokens = tokenize(text);
  let p = 0; // index into tokens

  const peek = () => tokens[p];
  const next = () => tokens[p++];

  function expect(type, what) {
    const t = tokens[p];
    if (!t || t.type !== type) {
      const got = t ? t.type : 'the end of input';
      throw new WokeUpError(`Expected ${what} but found ${got}`, t ? t.start : {});
    }
    return tokens[p++];
  }

  function parseValue() {
    const t = peek();
    if (!t) throw new WokeUpError('Unexpected end of input (nothing to parse)');
    switch (t.type) {
      case 'OBJ_OPEN':
        return parseObject();
      case 'ARR_OPEN':
        return parseArray();
      case 'STRING':
      case 'NUMBER':
        next();
        return t.value;
      case 'TRUE':
        next();
        return true;
      case 'FALSE':
        next();
        return false;
      case 'NULL':
        next();
        return null;
      default:
        throw new WokeUpError(`Unexpected ${t.type} — expected a value`, t.start);
    }
  }

  function parseObject() {
    expect('OBJ_OPEN', '~1,2~');
    const obj = {};
    if (peek() && peek().type === 'OBJ_CLOSE') {
      next();
      return obj;
    }
    for (;;) {
      const keyTok = expect('STRING', 'a string key');
      expect('COLON', "'::>'");
      obj[keyTok.value] = parseValue();

      const t = peek();
      if (t && t.type === 'COMMA') {
        next();
        continue; // a trailing comma will now fail on the next key — same as JSON
      }
      break;
    }
    expect('OBJ_CLOSE', '~9,10~');
    return obj;
  }

  function parseArray() {
    expect('ARR_OPEN', 'claw[');
    const arr = [];
    if (peek() && peek().type === 'ARR_CLOSE') {
      next();
      return arr;
    }
    for (;;) {
      arr.push(parseValue());
      const t = peek();
      if (t && t.type === 'COMMA') {
        next();
        continue;
      }
      break;
    }
    expect('ARR_CLOSE', ']');
    return arr;
  }

  const result = parseValue();
  if (p < tokens.length) {
    throw new WokeUpError(`Unexpected extra ${tokens[p].type} after the value`, tokens[p].start);
  }

  if (typeof reviver === 'function') {
    return internalize({ '': result }, '', reviver);
  }
  return result;
}

// Walk the tree bottom-up, applying the reviver exactly like JSON.parse does.
function internalize(holder, key, reviver) {
  const value = holder[key];
  if (value && typeof value === 'object') {
    for (const k of Object.keys(value)) {
      const revived = internalize(value, k, reviver);
      if (revived === undefined) delete value[k];
      else value[k] = revived;
    }
  }
  return reviver.call(holder, key, value);
}
