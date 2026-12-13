// Assemble public/teatr-elka/index.html from shell.html + parts/*.html.
// Usage: node sites/teatr-elka/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../public/teatr-elka');
const ORDER = ['header', 'hero', 'afisha', 'pushka', 'team', 'partner', 'footer'];
// superseded engines stay on disk but are never loaded (the journey world replaces them)
const SKIP = new Set(['hero.module.js', 'world.module.js']);

let html = readFileSync(join(here, 'shell.html'), 'utf8');
const present = [];
for (const name of ORDER) {
  const file = join(here, 'parts', `${name}.html`);
  const has = existsSync(file);
  if (has) present.push(name);
  html = html.replace(`<!-- @part ${name} -->`, has ? readFileSync(file, 'utf8').trim() : '');
}
const v = Date.now().toString(36);
const css = present.filter((n) => existsSync(join(out, 'css', `${n}.css`))).map((n) => `<link rel="stylesheet" href="css/${n}.css?v=${v}">`).join('\n');
const js = present.flatMap((n) => {
  const tags = [];
  if (existsSync(join(out, 'js', `${n}.js`))) tags.push(`<script src="js/${n}.js?v=${v}"></script>`);
  if (!SKIP.has(`${n}.module.js`) && existsSync(join(out, 'js', `${n}.module.js`))) tags.push(`<script type="module" src="js/${n}.module.js?v=${v}"></script>`);
  return tags;
}).join('\n');
html = html.replace('<!-- @css -->', css).replace('<!-- @js -->', js)
  .replace('css/base.css', `css/base.css?v=${v}`).replace('js/core.js', `js/core.js?v=${v}`)
  .replace('js/journey.module.js', `js/journey.module.js?v=${v}`);
writeFileSync(join(out, 'index.html'), html);
console.log(`built index.html with parts: ${present.join(', ') || '(none)'}`);
