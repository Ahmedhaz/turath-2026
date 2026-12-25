#!/usr/bin/env node
// Adds to the built pages what the generator does not write: the reading memory and share cards
// (assets/reading.css, assets/reading.js), link previews, canonical addresses and sitemap.xml.
// Safe to run again and again: it replaces its own lines and touches nothing else.
//   node tools/enhance.mjs            the site is the folder above tools/
//   node tools/enhance.mjs --check    change nothing, fail if a page is out of date
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const LIVE = 'https://ahmedhaz.github.io/turath-2026/';
const CHECK = process.argv.includes('--check');
const SKIP = new Set(['.git', '.github', 'mobile', 'tools', 'assets', 'downloads', 'node_modules']);
// Recorded episodes about a chapter. They discuss it, they do not read it out, and the page says so.
const EPISODES = {
  'book/ihya/4/index.html': { src: 'assets/audio/ihya-4.m4a', length: '٢٣ دقيقة', size: '١١ ميجا' },
};
let stale = 0;

const at = (rel) => path.join(SITE, rel);
const has = (rel) => fs.existsSync(at(rel));
const version = (rel) => crypto.createHash('sha1').update(fs.readFileSync(at(rel))).digest('hex').slice(0, 8);
const css = `assets/reading.css?v=${version('assets/reading.css')}`;
const js = `assets/reading.js?v=${version('assets/reading.js')}`;

function pages(dir = '') {
  return fs.readdirSync(at(dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.posix.join(dir, e.name);
    if (e.isDirectory()) return !dir && SKIP.has(e.name) ? [] : pages(rel);
    return e.name === 'index.html' ? [rel] : [];
  });
}

function preview(rel) {
  const m = rel.match(/^(en\/)?book\/([a-z]+)\/(?:(\d+|intro)\/)?index\.html$/);
  const lang = rel.startsWith('en/') ? 'en' : 'ar';
  const tries = m ? [m[3] && `${m[2]}-${m[3]}`, `${m[2]}-${lang}`] : [];
  return [...tries.filter(Boolean), `site-${lang}`].map((n) => `assets/og/${n}.jpg`).find(has);
}

function write(rel, text) {
  if (has(rel) && fs.readFileSync(at(rel), 'utf8') === text) return;
  stale++;
  if (!CHECK) fs.writeFileSync(at(rel), text);
}

const episode = (e, root) => `<!-- reading:start -->
<section class="tr-ep" aria-labelledby="tr-ep-h">
<h2 id="tr-ep-h">حلقة عن الباب</h2>
<p>حوار صوتي يناقش أفكار الباب، وليس قراءة لنصه. ${e.length} · ${e.size}</p>
<audio controls preload="none" src="${root}${e.src}" aria-labelledby="tr-ep-h"></audio>
</section>
<!-- reading:end -->
`;

const urls = [];
for (const rel of pages().sort()) {
  let s = fs.readFileSync(at(rel), 'utf8');
  const root = '../'.repeat(rel.split('/').length - 1) || './';
  const url = LIVE + rel.replace(/index\.html$/, '');
  const img = preview(rel);
  if (!img) throw new Error(`${rel}: no preview image, run tools/og.mjs first`);
  s = s.replace(/<!-- reading:start -->[\s\S]*?<!-- reading:end -->\n?/g, '');
  const head = ['<!-- reading:start -->',
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:type" content="${/book\/[a-z]+\/[^/]+\/index/.test(rel) ? 'article' : 'website'}">`,
    `<meta property="og:image" content="${LIVE}${img}">`,
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<link rel="stylesheet" href="${root}${css}">`, '<!-- reading:end -->', ''].join('\n');
  const tail = `<!-- reading:start --><script src="${root}${js}" defer></script><!-- reading:end -->\n`;
  if (!s.includes('</head>') || !s.includes('</body>')) throw new Error(`${rel}: no head or body`);
  s = s.replace('</head>', () => head + '</head>').replace(/<\/body>(?![\s\S]*<\/body>)/, () => tail + '</body>');
  const ep = EPISODES[rel];
  if (ep) {
    if (!has(ep.src)) throw new Error(`${rel}: ${ep.src} is missing`);
    if (!s.includes('<div class="prose">')) throw new Error(`${rel}: no place for the episode`);
    s = s.replace('<div class="prose">', (m) => episode(ep, root) + m);
  }
  write(rel, s);
  urls.push(url);
}
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `<url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
console.log(`${urls.length} pages, ${stale} file(s) ${CHECK ? 'out of date' : 'written'}`);
if (CHECK && stale) process.exit(1);
