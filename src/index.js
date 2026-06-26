import { parse } from './parser.js';
import { stringify } from './stringify.js';
import { WokeUpError } from './errors.js';

/**
 * FRED — Freddy's Recursive Eldritch Data.
 *
 * The horror-movie counterpart to JSON. JSON is pronounced "Jason" (Voorhees);
 * FRED is his rival, Freddy Krueger. Same data model, nightmare syntax.
 *
 * Drop-in API mirroring the global `JSON` object:
 *   FRED.parse(text, reviver?)        -> JS value
 *   FRED.stringify(value, replacer?, space?) -> FRED text
 *
 * Plus lossless transpilers between FRED and JSON:
 *   FRED.fromJSON(jsonText, space?)   -> FRED text
 *   FRED.toJSON(fredText, space?)     -> JSON text
 */
export const FRED = {
  parse,
  stringify,

  /**
   * Convert JSON text into FRED text.
   * @param {string} jsonText
   * @param {number|string} [space] pretty-print indentation
   * @returns {string}
   */
  fromJSON(jsonText, space) {
    return stringify(JSON.parse(jsonText), null, space);
  },

  /**
   * Convert FRED text into JSON text.
   * @param {string} fredText
   * @param {number|string} [space] pretty-print indentation
   * @returns {string}
   */
  toJSON(fredText, space) {
    return JSON.stringify(parse(fredText), null, space);
  },

  WokeUpError,
};

export { parse, stringify, WokeUpError };
export default FRED;
