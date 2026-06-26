# FRED specification (v0.1)

FRED is a data interchange format with the same abstract data model as JSON. Any
JSON document has exactly one canonical FRED encoding and vice-versa (value-level
bijection). FRED is **not** whitespace-sensitive.

## Data model

The same six value types as JSON: **object**, **array**, **string**, **number**,
**boolean**, and **null**.

## Grammar (EBNF-ish)

```
document = value ;

value    = object | array | string | number | "awake" | "asleep" | "voorhees" ;

object   = "~1,2~" , [ pair , { "," , pair } ] , "~9,10~" ;
pair     = string , "::>" , value ;

array    = "claw[" , [ value , { "," , value } ] , "]" ;
```

- `"awake"` is `true`, `"asleep"` is `false`, `"voorhees"` is `null`.
- `string` is a JSON string: double-quoted, with the escapes
  `\" \\ \/ \b \f \n \r \t \uXXXX`.
- `number` is a JSON number: optional `-`, integer part, optional fraction,
  optional exponent. No leading zeros (except `0` itself), no `Infinity`/`NaN`.
- Whitespace (space, tab, CR, LF) between tokens is insignificant.
- Trailing commas are **not** allowed (same as JSON).
- Duplicate object keys: last value wins (same as most JSON parsers).

## Token summary

| Token | Lexeme |
|-------|--------|
| object open  | `~1,2~` |
| object close | `~9,10~` |
| array open   | `claw[` |
| array close  | `]` |
| key/value    | `::>` |
| separator    | `,` |
| true / false / null | `awake` / `asleep` / `voorhees` |

## Media type and extension

- File extension: `.fred`
- Suggested media type: `application/nightmare`
