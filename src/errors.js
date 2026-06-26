/**
 * WokeUpError — thrown whenever the dream collapses (i.e. a parse error).
 *
 * In FRED, a syntax error means Freddy got you and you woke up. It extends the
 * native SyntaxError so it behaves like JSON.parse's errors for any code that
 * does `catch (e) { if (e instanceof SyntaxError) ... }`.
 */
export class WokeUpError extends SyntaxError {
  /**
   * @param {string} message human-readable reason
   * @param {{line?: number, column?: number, index?: number}} [where] position info
   */
  constructor(message, where = {}) {
    const { line, column, index } = where;
    const at = line != null ? ` — you woke up at line ${line}, column ${column}` : '';
    super(`\u{1F4A4} ${message}${at}`);
    this.name = 'WokeUpError';
    /** @type {number|undefined} 1-based line where the dream broke */
    this.line = line;
    /** @type {number|undefined} 1-based column where the dream broke */
    this.column = column;
    /** @type {number|undefined} 0-based character offset */
    this.index = index;
  }
}
