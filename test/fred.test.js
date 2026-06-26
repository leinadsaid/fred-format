import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRED, parse, stringify, WokeUpError } from '../src/index.js';

// A grab-bag value that exercises every type.
const SAMPLE = {
  name: 'Nancy',
  awake: false,
  fear: 9,
  ratio: -3.14,
  big: 1.2e10,
  weapons: ['cruz', 'café', 42, true, null],
  dream: null,
  nested: { elm: { street: [1, 2, 3] }, empty: {}, list: [] },
  unicode: 'a\u00e7\u00e3o "quoted" \\slash\\\n\tnewline',
};

test('round-trips a complex value (FRED -> parse -> deep-equals original)', () => {
  const fred = stringify(SAMPLE);
  const back = parse(fred);
  assert.deepEqual(back, SAMPLE);
});

test('value-level bijection with JSON', () => {
  const viaFred = parse(FRED.fromJSON(JSON.stringify(SAMPLE)));
  assert.deepEqual(viaFred, SAMPLE);
  const viaJson = JSON.parse(FRED.toJSON(stringify(SAMPLE)));
  assert.deepEqual(viaJson, SAMPLE);
});

test('keyword mapping: awake/asleep/voorhees', () => {
  assert.equal(stringify(true), 'awake');
  assert.equal(stringify(false), 'asleep');
  assert.equal(stringify(null), 'voorhees');
  assert.equal(parse('awake'), true);
  assert.equal(parse('asleep'), false);
  assert.equal(parse('voorhees'), null);
});

test('object / array delimiters', () => {
  assert.equal(stringify({ a: 1 }), '~1,2~"a"::>1~9,10~');
  assert.equal(stringify([1, 2]), 'claw[1,2]');
  assert.equal(stringify({}), '~1,2~~9,10~');
  assert.equal(stringify([]), 'claw[]');
  assert.deepEqual(parse('~1,2~"a"::>1~9,10~'), { a: 1 });
  assert.deepEqual(parse('claw[1,2]'), [1, 2]);
});

test('top-level scalars parse (like JSON.parse)', () => {
  assert.equal(parse('5'), 5);
  assert.equal(parse('-2.5e3'), -2500);
  assert.equal(parse('"hi"'), 'hi');
});

test('numbers: negative, fraction, exponent', () => {
  assert.equal(parse('-0'), -0);
  assert.equal(parse('1.5'), 1.5);
  assert.equal(parse('2e3'), 2000);
  assert.equal(parse('-1.25E-2'), -0.0125);
});

test('strings: escapes and unicode', () => {
  assert.equal(parse('"\\u00e9"'), 'é');
  assert.equal(parse('"line\\nbreak"'), 'line\nbreak');
  assert.equal(parse(stringify('tab\there')), 'tab\there');
});

test('whitespace is insignificant', () => {
  const messy = `~1,2~
      "a"   ::>   claw[ 1 ,
        2 , 3 ]
  ~9,10~`;
  assert.deepEqual(parse(messy), { a: [1, 2, 3] });
});

test('pretty printing with space arg', () => {
  const pretty = stringify({ a: 1, b: [2] }, null, 2);
  assert.equal(pretty, '~1,2~\n  "a" ::> 1,\n  "b" ::> claw[\n    2\n  ]\n~9,10~');
  assert.deepEqual(parse(pretty), { a: 1, b: [2] });
});

test('reviver works like JSON.parse', () => {
  const out = parse('~1,2~"n"::>2~9,10~', (k, v) => (typeof v === 'number' ? v * 10 : v));
  assert.deepEqual(out, { n: 20 });
});

test('replacer: function form', () => {
  const out = stringify({ a: 1, b: 2 }, (k, v) => (k === 'b' ? undefined : v));
  assert.equal(out, '~1,2~"a"::>1~9,10~');
});

test('replacer: array allow-list form', () => {
  const out = stringify({ a: 1, b: 2, c: 3 }, ['a', 'c']);
  assert.equal(out, '~1,2~"a"::>1,"c"::>3~9,10~');
});

test('toJSON() method is honored', () => {
  const obj = { when: { toJSON: () => 'dream-time' } };
  assert.equal(stringify(obj), '~1,2~"when"::>"dream-time"~9,10~');
});

test('undefined / function / symbol are omitted; Infinity -> voorhees', () => {
  assert.equal(stringify(undefined), undefined);
  assert.equal(stringify({ a: undefined, b: () => {}, c: 1 }), '~1,2~"c"::>1~9,10~');
  assert.equal(stringify([undefined, () => {}]), 'claw[voorhees,voorhees]');
  assert.equal(stringify(Infinity), 'voorhees');
  assert.equal(stringify(NaN), 'voorhees');
});

test('circular references throw', () => {
  const a = {};
  a.self = a;
  assert.throws(() => stringify(a), TypeError);
});

test('parse errors throw WokeUpError with position', () => {
  assert.throws(() => parse('~1,2~ "a" : 1 ~9,10~'), WokeUpError); // ":" not "::>"
  assert.throws(() => parse('claw[1,2'), WokeUpError); // unterminated
  assert.throws(() => parse('nope'), WokeUpError); // unknown word
  assert.throws(() => parse(''), WokeUpError); // empty
  try {
    parse('~1,2~"a"::>1,~9,10~'); // trailing comma
    assert.fail('should have thrown');
  } catch (e) {
    assert.ok(e instanceof WokeUpError);
    assert.equal(typeof e.line, 'number');
  }
});

test('WokeUpError is also a SyntaxError', () => {
  try {
    parse('@');
  } catch (e) {
    assert.ok(e instanceof SyntaxError);
  }
});

test('duplicate keys: last wins (like JSON)', () => {
  assert.deepEqual(parse('~1,2~"a"::>1,"a"::>2~9,10~'), { a: 2 });
});
