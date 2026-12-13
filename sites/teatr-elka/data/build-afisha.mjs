// Turns data/afisha.json (scraped from театральная-ёлка.рф) into public/teatr-elka/js/afisha-data.js.
// Usage:
//   node sites/teatr-elka/data/build-afisha.mjs            — regenerate the data file, reuse posters already downloaded
//   node sites/teatr-elka/data/build-afisha.mjs --images   — also try to download missing posters (webp, max 600px, via sips)
// A poster that could not be downloaded stays on its tildacdn URL (the page loads it lazily).
// Nothing is invented here: titles, venues, dates and prices come from the JSON, only normalised for display.
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const src = JSON.parse(readFileSync(join(here, 'afisha.json'), 'utf8'));
const imgDir = join(root, 'public', 'teatr-elka', 'img', 'afisha');
const outFile = join(root, 'public', 'teatr-elka', 'js', 'afisha-data.js');
const wantImages = process.argv.includes('--images');

// venue caps → display name; te = index of the building on the 3D street (te:venue)
const VENUES = {
  'ТЮМЕНСКИЙ БОЛЬШОЙ ДРАМАТИЧЕСКИЙ ТЕАТР': { id: 'tbdt', name: 'ТБДТ', te: 0 },
  'АРТ-КАФЕ ТБДТ': { id: 'art', name: 'Арт-кафе ТБДТ', te: 0 },
  'ТЮМЕНСКАЯ ФИЛАРМОНИЯ': { id: 'fil', name: 'Тюменская филармония', te: 1 },
  'ТЮМЕНСКИЙ ТЕАТР КУКОЛ': { id: 'kukly', name: 'Тюменский театр кукол', te: 2 },
  'ДВОРЕЦ КУЛЬТУРЫ «НЕФТЯНИК»': { id: 'neft', name: 'ДК «Нефтяник»', te: 3 },
  'ТОБОЛЬСКИЙ ДРАМАТИЧЕСКИЙ ТЕАТР': { id: 'tob', name: 'Тобольский драматический театр', te: 4 },
};
const FILTER_ORDER = ['kukly', 'tbdt', 'fil', 'art', 'tob', 'neft'];
const GROUP_TITLE = 'АБОНЕМЕНТ «НОВОГОДНИЙ»';
const NOTE = 'При переходе на страницу покупки билета перед оплатой внимательно проверьте дату и время!';
const THIN = ' ', NB = ' ';

function venueOf(raw) {
  const key = raw.trim().toUpperCase();
  if (VENUES[key]) return VENUES[key];
  const name = raw.trim().toLowerCase().replace(/(^|[\s«"(-])(\S)/g, (m, a, b) => a + b.toUpperCase());
  console.warn(`! unknown venue «${raw}» — shown as «${name}»`);
  return { id: name, name, te: 0 };
}
// «от 800 р.» / «900 руб.» / «500 р» → «от 800 ₽»
const price = (p) => (p || '').trim().replace(/\s*(руб\.?|р\.?)$/i, `${NB}₽`).replace(/^от\s+/i, `от${NB}`);
// «12 13 18 ДЕКАБРЯ» → «12, 13, 18 декабря»; «25 ДЕКАБРЯ 13:30» → «25 декабря, 13:30»
function dateText(s) {
  const m = s.trim().match(/^([\d\s]+?)\s+([А-ЯЁа-яё]+)(?:\s+(\d{1,2}:\d{2}))?$/);
  if (!m) return s.trim().toLowerCase();
  const days = m[1].trim().split(/\s+/).join(`,${THIN}`);
  return `${days}${NB}${m[2].toLowerCase()}${m[3] ? `, ${m[3]}` : ''}`;
}
// the scrape picked up the shop buttons and the checkout warning at the end of each description
function cleanText(t) {
  return (t || '')
    .replace(/\s*Купить билет\s+Коллективная заявка[\s\S]*$/, '')
    .replace(/\s*ПРИ ПЕРЕХОДЕ НА СТРАНИЦУ[\s\S]*$/, '')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const monthsOf = (dates) => [...new Set(dates.map((d) => ({ 12: 'dec', 1: 'jan' })[Number(d.split('.')[1])]).filter(Boolean))];
const fileOf = (url) => `${url.split('/').pop().replace(/\.[a-z]+$/i, '')}.jpg`;
// static.tildacdn.com stalls from some networks; the .info mirror serves the same files
const mirrors = (url) => [url.replace('static.tildacdn.com', 'static.tildacdn.info'), url];

async function fetchPoster(url) {
  const name = fileOf(url);
  const dest = join(imgDir, name);
  if (existsSync(dest) && statSync(dest).size > 1000) return `img/afisha/${name}`;
  if (!wantImages) return url;
  const tmp = join(tmpdir(), `te-afisha-${name}.src`);
  for (const u of mirrors(url)) {
    try {
      await run('curl', ['-sSfL', '-m', '40', '-o', tmp, u]);
      await run('sips', ['-Z', '600', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', tmp, '--out', dest]);
      if (existsSync(dest) && statSync(dest).size > 1000) { console.log(`  ✓ ${name}`); return `img/afisha/${name}`; }
    } catch { /* try the next mirror */ }
  }
  console.log(`  · ${name} stays remote`);
  return url;
}

// filter facets. Dates come as "10.12.2026"; age and session times are read only from the catalogue's own fields
// (age / times in afisha.json, from the store characteristics) — never guessed from prose
const daysOf = (dates) => [...new Set((dates || []).map((d) => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d.trim()); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; }).filter(Boolean))].sort();
const AGES = ['0+', '3+', '6+', '12+', '16+', '18+'];
const agesOf = (it) => [...new Set([].concat(it.age || []).map((a) => String(a).replace(/\s/g, '')).filter((a) => AGES.includes(a)))];
const timesOf = (it) => [...new Set((it.times || []).map((t) => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(t).trim()); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; }).filter(Boolean))].sort();

async function main() {
  if (wantImages) mkdirSync(imgDir, { recursive: true });
  const unique = [...new Set(src.items.map((i) => i.img).filter(Boolean))];
  const posters = new Map();
  for (let k = 0; k < unique.length; k += 8) {
    const part = unique.slice(k, k + 8);
    const got = await Promise.all(part.map(fetchPoster));
    part.forEach((u, j) => posters.set(u, got[j]));
  }

  const items = [];
  let group = null;
  for (const it of src.items) {
    const v = venueOf(it.venue[0] || '');
    const base = {
      title: it.title.trim(),
      venue: v.id,
      dates: it.datesText.map(dateText),
      months: monthsOf(it.dates),
      days: daysOf(it.dates),
      ages: agesOf(it),
      times: timesOf(it),
      price: price(it.priceText),
      text: cleanText(it.text),
      img: posters.get(it.img) || it.img || '',
      remote: it.img || '',
      url: it.url,
    };
    if (it.title.trim().toUpperCase() === GROUP_TITLE) {
      if (!group) {
        group = { ...base, dates: [], months: [], days: [], ages: [], times: [], sessions: [], texts: [] };
        items.push(group);
      }
      group.sessions.push({ date: base.dates.join(', '), url: it.url });
      for (const m of base.months) if (!group.months.includes(m)) group.months.push(m);
      for (const k of ['days', 'ages', 'times']) for (const x of base[k]) if (!group[k].includes(x)) group[k].push(x);
      if (base.text && !group.texts.includes(base.text)) group.texts.push(base.text);
      continue;
    }
    items.push(base);
  }
  if (group) {
    group.text = group.texts.join('\n\n');
    delete group.texts;
    const first = group.sessions[0].date, last = group.sessions[group.sessions.length - 1].date;
    group.dates = [`${group.sessions.length} сеансов`];
    group.range = [first, last];
  }

  const venues = FILTER_ORDER.map((id) => Object.values(VENUES).find((v) => v.id === id)).map(({ id, name, te }) => ({ id, name, te }));
  const data = { updated: src.fetched, source: src.source, note: NOTE, venues, items };
  const head = `/* Афиша Театральной Ёлки — generated by sites/teatr-elka/data/build-afisha.mjs from data/afisha.json. Do not edit by hand.
   afishaUpdated: ${src.fetched} — to refresh, re-scrape afisha.json and run: node sites/teatr-elka/data/build-afisha.mjs --images */\n`;
  writeFileSync(outFile, `${head}window.TE_AFISHA = ${JSON.stringify(data)};\n`);
  const local = items.filter((i) => i.img.startsWith('img/')).length;
  console.log(`afisha-data.js: ${items.length} cards (${src.items.length} items, ${group ? group.sessions.length : 0} abonement sessions grouped), ${local} local posters`);
}
main();
