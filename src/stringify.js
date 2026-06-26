/**
 * Serialize a JavaScript value to FRED text. Mirrors JSON.stringify:
 *   stringify(value, replacer?, space?)
 *
 * Supported, just like JSON.stringify:
 *   - `replacer` as a function (key, value) => value
 *   - `replacer` as an array allow-list of keys
 *   - `space` as a number (spaces) or string (indent unit) for pretty output
 *   - `toJSON()` methods on values
 *   - undefined / functions / symbols are omitted (or become voorhees in arrays)
 *   - circular references throw a TypeError
 *
 * @param {any} value
 * @param {Function|Array<string|number>|null} [replacer]
 * @param {number|string} [space]
 * @returns {string|undefined}
 */
export function stringify(value, replacer, space) {
  let indent = '';
  if (typeof space === 'number') indent = ' '.repeat(Math.max(0, Math.min(10, space)));
  else if (typeof space === 'string') indent = space.slice(0, 10);

  let replacerFn = null;
  let allowList = null;
  if (typeof replacer === 'function') replacerFn = replacer;
  else if (Array.isArray(replacer)) {
    allowList = [];
    const seenKeys = new Set();
    for (const item of replacer) {
      let key;
      if (typeof item === 'string') key = item;
      else if (typeof item === 'number') key = String(item);
      else continue;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        allowList.push(key);
      }
    }
  }

  const ancestors = new Set(); // for circular-reference detection

  // Reuse JSON's battle-tested string escaping for perfect fidelity.
  const quote = (s) => JSON.stringify(s);

  function serialize(key, holder, gap) {
    let value = holder[key];

    if (value != null && typeof value.toJSON === 'function') {
      value = value.toJSON(key);
    }
    if (replacerFn) {
      value = replacerFn.call(holder, key, value);
    }

    switch (typeof value) {
      case 'string':
        return quote(value);
      case 'number':
        return Number.isFinite(value) ? String(value) : 'voorhees';
      case 'bigint':
        throw new TypeError('Do not know how to serialize a BigInt');
      case 'boolean':
        return value ? 'awake' : 'asleep';
      case 'object': {
        if (value === null) return 'voorhees';
        if (ancestors.has(value)) {
          throw new TypeError('Converting circular structure to FRED');
        }
        ancestors.add(value);
        const inner = gap + indent;
        let result;
        if (Array.isArray(value)) {
          const parts = value.map(
            (_, idx) => serialize(String(idx), value, inner) ?? 'voorhees',
          );
          result = wrapArray(parts, gap, inner, indent);
        } else {
          const keys = allowList ?? Object.keys(value);
          const parts = [];
          for (const k of keys) {
            if (!Object.prototype.hasOwnProperty.call(value, k)) continue;
            const v = serialize(k, value, inner);
            if (v === undefined) continue; // omitted, like JSON
            const sep = indent ? ' ::> ' : '::>';
            parts.push(quote(k) + sep + v);
          }
          result = wrapObject(parts, gap, inner, indent);
        }
        ancestors.delete(value);
        return result;
      }
      default:
        // undefined, function, symbol -> omitted
        return undefined;
    }
  }

  return serialize('', { '': value }, '');
}

function wrapObject(parts, gap, inner, indent) {
  if (parts.length === 0) return '~1,2~~9,10~';
  if (!indent) return '~1,2~' + parts.join(',') + '~9,10~';
  return '~1,2~\n' + inner + parts.join(',\n' + inner) + '\n' + gap + '~9,10~';
}

function wrapArray(parts, gap, inner, indent) {
  if (parts.length === 0) return 'claw[]';
  if (!indent) return 'claw[' + parts.join(',') + ']';
  return 'claw[\n' + inner + parts.join(',\n' + inner) + '\n' + gap + ']';
}
