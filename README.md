# FRED 🔪

![CI](https://github.com/leinadsaid/fred-format/actions/workflows/ci.yml/badge.svg)

> **F**reddy's **R**ecursive **E**ldritch **D**ata — the horror-movie counterpart to JSON.

`JSON` is pronounced *"Jason"* — as in Jason Voorhees, the masked killer from *Friday the 13th*.
**FRED** is his rival, **Freddy Krueger**, from *A Nightmare on Elm Street*.
There's even a movie where they fight: *Freddy vs. Jason* (2003). So naturally:

> **FRED vs JSON = Freddy vs Jason.**

FRED is a fully working, **lossless** data format with the **exact same data model as JSON**
(objects, arrays, strings, numbers, booleans, null) — just dressed up as a nightmare.
It ships with a real tokenizer + recursive-descent parser, a `JSON`-compatible API, a
transpiler in both directions, and a CLI.

```fred
~1,2~
  "name"    ::> "Nancy",
  "awake"   ::> asleep,
  "fear"    ::> 9,
  "weapons" ::> claw[ "crucifix", "coffee" ],
  "dream"   ::> voorhees
~9,10~
```

## The mapping

| JSON | FRED | Why |
|------|------|-----|
| `{` … `}` | `~1,2~` … `~9,10~` | The nursery rhyme: *"one, two, Freddy's coming for you … nine, ten, never sleep again."* |
| `[` … `]` | `claw[` … `]` | Freddy's bladed glove holds the items |
| `:` | `::>` | The claw slash |
| `true` | `awake` | You're awake — it's real |
| `false` | `asleep` | You're asleep — it's not |
| `null` | `voorhees` | The rival who never shows up: the absence of a value |
| *(parse error)* | **WokeUpError** | Freddy got you and you woke up |

Strings, numbers, commas and whitespace behave exactly like JSON, which is what keeps the
two formats losslessly convertible.

## Install

```bash
npm install fred-format
```

Zero dependencies. ESM. Node 18+.

## Usage

```js
import { FRED } from 'fred-format';

const text = FRED.stringify({ name: 'Nancy', awake: false, dream: null });
// ~1,2~"name"::>"Nancy","awake"::>asleep,"dream"::>voorhees~9,10~

const value = FRED.parse(text);
// { name: 'Nancy', awake: false, dream: null }

// Pretty-print
FRED.stringify({ a: [1, 2] }, null, 2);

// Transpile losslessly to/from JSON
FRED.fromJSON('{"a":1}');        // -> ~1,2~"a"::>1~9,10~
FRED.toJSON('~1,2~"a"::>1~9,10~'); // -> {"a":1}
```

### Drop-in `JSON` parity

`FRED.parse` and `FRED.stringify` mirror the native `JSON` methods, including:

- `FRED.parse(text, reviver?)`
- `FRED.stringify(value, replacer?, space?)` — `replacer` as a function **or** an
  allow-list array, `space` as a number or string, plus `toJSON()` support
- `undefined` / functions / symbols are omitted (and become `voorhees` inside arrays)
- circular references throw, non-finite numbers become `voorhees`

### Error handling

Parse failures throw a `WokeUpError` (which also `instanceof SyntaxError`) carrying
`.line`, `.column`, and `.index`:

```js
import { FRED, WokeUpError } from 'fred-format';

try {
  FRED.parse('~1,2~ "a" : 1 ~9,10~'); // ":" instead of "::>"
} catch (err) {
  if (err instanceof WokeUpError) {
    console.error(err.message); // 💤 Expected '::>' ... — you woke up at line 1, column 11
  }
}
```

## CLI

```bash
fred encode data.json          # JSON -> FRED (stdout)
fred encode data.json out.fred -p   # pretty-printed to a file
fred decode dream.fred         # FRED -> JSON (stdout)
cat data.json | fred encode -  # read from stdin
```

## Run the tests

```bash
npm test
```

## License

MIT © Leinad IT. See [LICENSE](./LICENSE).

---

*Whatever you do… don't fall asleep.*
