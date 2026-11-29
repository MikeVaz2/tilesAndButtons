// Generates 03-demo.md: the template with ../../space/space.css and space.js inlined.
// Why: tilesDeck copies only the theme assets into a built deck, so the live demo
// carries its own copy of the space module. Remove this once tilesDeck can copy it.
//
//   node inline-space.mjs           write 03-demo.md
//   node inline-space.mjs --check   fail if 03-demo.md is out of date
//
// Build the deck with tilesDeck (https://github.com/tilesbuttons/tilesDeck). From the
// tilesDeck folder, with this repository next to it:
//   node bin/build.js ../tilesAndButtons/decks/space ../tilesAndButtons/decks/space/dist --title "Space model"
import {readFileSync, writeFileSync} from 'node:fs';
import process from 'node:process';

const here = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(here(p), 'utf8').replace(/\r\n/g, '\n').trimEnd();

// markdown-it ends an HTML block at any line containing a closing style tag, so the one
// closing style tag inside space.js (in a template string) is written as <\/style> (same string at run time).
const js = read('../../space/space.js').replaceAll('</style>', '<\\/style>');
const out = read('03-demo.md.tpl')
  .replace('/*SPACE_CSS*/', () => read('../../space/space.css'))
  .replace('/*SPACE_JS*/', () => js) + '\n';

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(here('03-demo.md'), 'utf8').replace(/\r\n/g, '\n');
  } catch { /* missing counts as out of date */ }
  if (current !== out) {
    console.error('03-demo.md is out of date: run node inline-space.mjs');
    process.exit(1);
  }
} else {
  writeFileSync(here('03-demo.md'), out);
}
