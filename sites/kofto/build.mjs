// Assemble public/kofto/index.html from shell.html + parts/*.html (see BRIEF.md).
// Also writes css/fonts.css with the Onest font inlined, so the page renders the same from file:// and from the server.
// Usage: node sites/kofto/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../public/kofto');
const ORDER = ['loader', 'header', 'hero', 'manifest', 'poster', 'program', 'schedule', 'speakers', 'venues', 'finale', 'contacts', 'footer'];

// fonts.css: Onest variable, cyrillic + latin subsets, as data URIs
const fontsCss = join(out, 'css/fonts.css');
if (!existsSync(fontsCss)) {
  const face = (file, range) => `@font-face{font-family:"Onest";font-style:normal;font-weight:100 900;font-display:swap;` +
    `src:url(data:font/woff2;base64,${readFileSync(join(out, 'fonts', file)).toString('base64')}) format("woff2");unicode-range:${range}}`;
  writeFileSync(fontsCss, [
    face('onest-cyrillic.woff2', 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
    face('onest-latin.woff2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'),
  ].join('\n') + '\n');
}

let html = readFileSync(join(here, 'shell.html'), 'utf8');
const present = [];
for (const name of ORDER) {
  const file = join(here, 'parts', `${name}.html`);
  const has = existsSync(file);
  if (has) present.push(name);
  html = html.replace(`<!-- @part ${name} -->`, has ? readFileSync(file, 'utf8').trim() : '');
}
// <!-- @inline img/x.svg --> pastes that file in place (the venues map works from file:// too)
html = html.replace(/<!-- @inline ([\w./-]+) -->/g, (_, f) => readFileSync(join(out, f), 'utf8').trim());
const v = Date.now().toString(36);
const css = present.filter((n) => existsSync(join(out, 'css', `${n}.css`))).map((n) => `<link rel="stylesheet" href="css/${n}.css?v=${v}">`).join('\n');
const js = present.filter((n) => existsSync(join(out, 'js', `${n}.js`))).map((n) => `<script src="js/${n}.js?v=${v}" defer></script>`).join('\n');
html = html.replace('<!-- @css -->', css).replace('<!-- @js -->', js).replaceAll('?v=@', `?v=${v}`);
writeFileSync(join(out, 'index.html'), html);
console.log(`built index.html with parts: ${present.join(', ') || '(none)'}`);
