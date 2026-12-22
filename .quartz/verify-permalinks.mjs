import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { publicPath } from './permalinks.mjs';
const out = resolve(process.argv[2]);
const { routes, navigation } = JSON.parse(await readFile(resolve(out, 'permalinks.json'), 'utf8'));
const base = new URL(`https://${process.env.QUARTZ_BASE_URL ?? 'uni.bl.je'}/`);
const covers = JSON.parse(await readFile(resolve(out, 'social-covers.json'), 'utf8'));
const decode = s => s.replace(/&amp;/g, '&');
assert.equal(routes.README, 'index');
assert.equal(navigation.notes, 'index');
const home = await readFile(resolve(out, 'index.html'), 'utf8');
assert(home.includes('These are my notes for'));
assert(home.includes('View on GitHub') && home.includes('/blob/master/README.md'));
assert(home.includes('href="./y1"'));
for (const source of ['notes', 'README']) {
  const legacy = await readFile(resolve(out, source + '.html'), 'utf8');
  assert(legacy.includes('content="0;url=./"'), `${source} must redirect directly to /`);
}
assert.equal(routes['Year-1/Year-1'], 'y1');
assert.equal(routes['Foundation-Year/Foundation-Year'], 'fy');
for (const year of ['fy', 'y1']) {
  assert.equal(navigation[`${year}/index`], year);
  const html = await readFile(resolve(out, year, 'index.html'), 'utf8');
  const refresh = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
  assert.equal(new URL(refresh, new URL(`${year}/`, base)).href, new URL(year, base).href);
}
const manifest = JSON.parse(await readFile(resolve(out, '../source-manifest.json'), 'utf8'));
assert.equal(Object.keys(routes).length, manifest.filter((path) => path.endsWith('.md')).length,
  'Every tracked published note needs a unique canonical permalink');
assert.equal(navigation['Year-1/ELEC1310-Mathematics/Maths-Formula-Book'],
  'y1/revision/elec1310/formula-book');
assert.equal(routes['Year-1/Daily-Brief/2026-11-26'], 'y1/daily-brief/2026-11-26');
const expectedPractice = {'elec1310': [null, 69], 'elec1311': ['C', 28],
  'elec1312': ['P', 24], 'elec1313': ['D', 29]};
const revision = await readFile(resolve(out, 'y1/revision.html'), 'utf8');
const resourcePath = 'y1/revision/resources';
assert.equal(routes['Year-1/Revision/Resources'], resourcePath);
assert(revision.includes('href="./revision/resources"'), 'Missing link from Revision overview to Resources');
const resources = await readFile(resolve(out, resourcePath + '.html'), 'utf8');
assert(resources.includes('<h2 id="formula-sheets"') && resources.includes('<h2 id="anki-decks"'),
  'Resources must distinguish formula sheets and Anki decks');
const expectedDownloads = [
  ...['Maths-Formula-Book-A4', 'Circuits-Formula-Book-A4', 'Programming-Revision-A4', 'Digital-Systems-Revision-A4']
    .map(stem => stem + '.pdf'),
  'Revision-Sheet-LaTeX.zip',
  'past-papers.zip',
  ...['Maths-Core', 'Circuits-Core', 'Maths-Formula-Sheet', 'Circuits-Formula-Sheet'].map(stem => stem + '.apkg'),
].sort();
const downloads = [...resources.matchAll(/href="([^"]*\/Attachments\/Revision-Resources\/([^"]+))"/g)];
assert.deepEqual(downloads.map(link => link[2]).sort(), expectedDownloads,
  'Resources should offer four PDFs, two ZIPs, and four Anki packages');
for (const [, href, filename] of downloads) {
  const asset = new URL(href, new URL(resourcePath, base));
  assert.equal(asset.pathname, '/Attachments/Revision-Resources/' + filename, 'Incorrect resource link: ' + filename);
  const bytes = await readFile(resolve(out, asset.pathname.slice(1)));
  if (filename.endsWith('.pdf')) assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  if (filename.endsWith('.apkg') || filename.endsWith('.zip')) assert.equal(bytes.subarray(0, 4).toString('hex'), '504b0304');
}
console.log('Verified all ten revision downloads and their canonical resource links');

for (const [code, [prefix, count]] of Object.entries(expectedPractice)) {
  const target = `y1/revision/${code}/practice-questions`;
  assert(revision.includes(`href="./revision/${code}/practice-questions"`), `Missing revision link: ${code}`);
  const practice = await readFile(resolve(out, target + '.html'), 'utf8');
  let questions;
  if (code === 'elec1310') {
    const a = practice.indexOf('<h2 id="section-a"');
    const b = practice.indexOf('<h2 id="section-b"');
    assert(a >= 0 && b > a, 'Maths practice must have Section A then Section B');
    const short = practice.slice(a, b);
    const topics = [...short.matchAll(/<h4 id="([^"]+)"[^>]*>/g)];
    const rounds = [...short.matchAll(/<h3 id="(round-\d+-20)"[^>]*>/g)];
    assert.deepEqual(rounds.map(match => match[1]),
      [1, 2, 3, 4, 5].map(n => 'round-' + n + '-20'));
    for (const [i, round] of rounds.entries()) {
      const chunk = short.slice(round.index, rounds[i + 1]?.index ?? short.length);
      assert.equal((chunk.match(/<h4 id="/g) ?? []).length, 5, 'Expected five topics per round');
    }
    for (let i = 0; i < topics.length; i++) {
      const group = short.slice(topics[i].index, topics[i + 1]?.index ?? short.length);
      const prompt = group.split('class="callout answer is-collapsible is-collapsed"')[0];
      assert.deepEqual([...prompt.matchAll(/<p>\(([a-d])\)/g)].map(match => match[1]), ['a', 'b', 'c', 'd']);
      assert.equal((prompt.match(/<strong>\[1\]<\/strong>/g) ?? []).length, 4);
    }
    const longer = [...practice.matchAll(/<h3 id="([^"]+)"[^>]*>/g)].filter(match => match.index > b);
    assert.equal(longer.length, 44, 'The existing Section B bank must be preserved');
    assert(longer.every(match => !/^m\d{2}-/.test(match[1])), 'Maths titles must not keep M-numbers');
    questions = [
      ...[...practice.matchAll(/<h4 id="([^"]+)"[^>]*>/g)].filter(match => match.index > a && match.index < b),
      ...longer,
    ];
  } else {
    questions = [...practice.matchAll(new RegExp('<h2 id="(' + prefix.toLowerCase() + '[0-9]+)(?:-|")', 'g'))];
  }
  assert.equal(questions.length, count, 'Incorrect question count: ' + code);
  assert.equal(new Set(questions.map(match => match[1])).size, count, 'Duplicate IDs: ' + code);
  const schematicAssets = new Set();
  for (let i = 0; i < questions.length; i++) {
    const section = practice.slice(questions[i].index, questions[i + 1]?.index ?? practice.length);
    assert.equal((section.match(/class="callout answer is-collapsible is-collapsed"/g) ?? []).length,
      1, `Expected one collapsed answer for ${questions[i][1]}`);
    assert(/class="callout-content">[\s\S]*?<\/(?:p|pre|table|div)>/.test(section),
      `Missing answer content: ${questions[i][1]}`);
    if (code === 'elec1311') {
      const id = questions[i][1].slice(1).padStart(2, '0');
      const prompt = section.split('class="callout answer is-collapsible is-collapsed"')[0];
      const assets = [...prompt.matchAll(/<img\b[^>]*\bsrc="[^"]*\/Circuits-Practice\/(C\d{2}[a-z]?\.svg)"/g)];
      assert(assets.length >= 1, 'Missing schematic for ' + questions[i][1]);
      for (const asset of assets) {
        assert(asset[1].startsWith('C' + id), 'Schematic assigned to wrong question: ' + asset[1]);
        assert(!schematicAssets.has(asset[1]), 'Duplicate schematic: ' + asset[1]);
        schematicAssets.add(asset[1]);
        await access(resolve(out, 'Attachments/Circuits-Practice', asset[1]));
      }
      assert(!/<(?:iframe|canvas)\b|\bdata-notes-embed=/.test(section),
        'Circuits practice figures must be static');
    }
  }
  if (code === 'elec1311') assert.equal(schematicAssets.size, 42, 'Incomplete Circuits schematic bank');
  assert(!practice.includes('class="katex-error"'), `Unrendered equation: ${code}`);
  if (code === 'elec1310' || code === 'elec1311') {
    assert(revision.includes(`href="./revision/${code}/formula-book"`), `Missing formula book: ${code}`);
    const book = await readFile(resolve(out, `y1/revision/${code}/formula-book.html`), 'utf8');
    assert(book.includes('class="katex"') && !book.includes('class="katex-error"'), `Formula rendering: ${code}`);
  }
}
console.log('Verified 150 question groups and their collapsed worked answers, module links, and formula books');

for (const [source, target] of Object.entries(routes)) {
  const page = await readFile(resolve(out, target + '.html'), 'utf8');
  assert(page.includes(`data-slug="${source}"`), `Missing content identity ${target}`);
  assert(!page.includes('http-equiv="refresh"'), `Permalink still redirects: ${target}`);
  assert(page.includes(`rel="canonical" href="${new URL(publicPath(target), base)}"`));
  assert(page.includes(`property="og:url" content="${new URL(publicPath(target), base)}"`));
  assert(page.includes(covers.find(c => c.page === source + '.html').image), `Cover changed: ${target}`);
  assert(page.includes('Ben Lewis</p>'));
  const fetch = page.match(/const fetchData = fetch\("([^"]+)"\)/)?.[1];
  assert.equal(new URL(fetch, new URL(publicPath(target), base)).href, new URL('static/contentIndex.json', base).href);
  for (const match of page.matchAll(/\b(href|src)="([^"]+)"/g)) {
    const url = new URL(decode(match[2]), new URL(publicPath(target), base));
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) continue;
    const local = decodeURIComponent(url.pathname.slice(base.pathname.length));
    const key = local.replace(/\.html$/, '').replace(/\/$/, '/index');
    assert(!navigation[key], `Legacy navigation on ${target}: ${local}`);
    if (match[1] === 'src' || /\.(css|js|png|svg|json)$/.test(local)) await access(resolve(out, local));
  }
}
for (const [source, target] of Object.entries(navigation)) {
  const page = await readFile(resolve(out, source + '.html'), 'utf8');
  assert(page.includes(`rel="canonical" href="${new URL(publicPath(target), base)}"`));
  assert(page.includes('location.search + location.hash'));
}
for (const file of await readdir(out, {recursive:true})) {
  if (!file.endsWith('.html')) continue;
  const page = await readFile(resolve(out, file), 'utf8');
  if (!page.includes('data-slug=')) continue;
  for (const match of page.matchAll(/href="([^"]+)"/g)) {
    const url = new URL(decode(match[1]), new URL(file, base));
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) continue;
    const key = decodeURIComponent(url.pathname.slice(base.pathname.length)).replace(/\.html$/, '').replace(/\/$/, '/index');
    assert(!navigation[key], `Old path linked from ${file}: ${key}`);
  }
}
console.log(`Verified ${Object.keys(routes).length} canonical content pages, assets, covers, metadata and ${Object.keys(navigation).length} legacy redirects; all static navigation uses permalinks`);
