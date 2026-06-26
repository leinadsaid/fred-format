#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { FRED } from '../src/index.js';

const HELP = `fred — Freddy's Recursive Eldritch Data

Usage:
  fred encode <file.json> [out.fred]   Convert JSON -> FRED
  fred decode <file.fred> [out.json]   Convert FRED -> JSON
  fred --help                          Show this help

Options:
  -p, --pretty        Pretty-print the output (2-space indent)

If no output file is given, the result is printed to stdout.
Reads from stdin when <file> is "-".

Examples:
  fred encode data.json -p
  cat data.json | fred encode -
  fred decode dream.fred out.json
`;

function readInput(file) {
  if (file === '-') return readFileSync(0, 'utf8'); // stdin
  return readFileSync(file, 'utf8');
}

function main(argv) {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    return 0;
  }

  const pretty = args.includes('-p') || args.includes('--pretty');
  const positional = args.filter((a) => a !== '-p' && a !== '--pretty');
  const [cmd, infile, outfile] = positional;
  const space = pretty ? 2 : undefined;

  if (!cmd || !infile) {
    process.stderr.write('Missing command or input file. Try: fred --help\n');
    return 1;
  }

  let output;
  try {
    const input = readInput(infile);
    if (cmd === 'encode') {
      output = FRED.fromJSON(input, space);
    } else if (cmd === 'decode') {
      output = FRED.toJSON(input, space);
    } else {
      process.stderr.write(`Unknown command "${cmd}". Try: fred --help\n`);
      return 1;
    }
  } catch (err) {
    process.stderr.write(`\u{1F52A} ${err.message}\n`);
    return 1;
  }

  if (outfile) {
    writeFileSync(outfile, output + '\n');
    process.stderr.write(`Wrote ${outfile}\n`);
  } else {
    process.stdout.write(output + '\n');
  }
  return 0;
}

process.exit(main(process.argv));
