#!/usr/bin/env node
// Draws the 1200×630 pictures that WhatsApp and others show when a link is shared: one per book and
// language, one per aphorism with its own words, and one for the rest of the site. Output: assets/og/.
// Needs Playwright with Chromium, and the site's fonts from mobile/node_modules (cd mobile && npm install)
// or from the folder in FONTS.
//   node tools/og.mjs [name ...]      no names: all of them
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const SITE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FONTS = process.env.FONTS || path.join(SITE, 'mobile/node_modules');
const OUT = path.join(SITE, 'assets/og');
const only = process.argv.slice(2);
const read = (rel) => fs.readFileSync(path.join(SITE, rel), 'utf8');
const pick = (s, re) => (s.match(re) || [])[1]?.trim() || '';

const face = (family, pkg, weight) => ['arabic', 'latin', 'latin-ext'].map((sub) => {
  const f = path.join(FONTS, '@fontsource', pkg, 'files', `${pkg}-${sub}-${weight}-normal.woff2`);
  if (!fs.existsSync(f)) return '';
  const range = sub === 'arabic' ? 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC' : sub === 'latin' ? 'U+0000-00FF,U+2000-206F' : 'U+0100-02BA,U+1E00-1E9F';
  return `@font-face{font-family:"${family}";font-weight:${weight};unicode-range:${range};src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')})}`;
}).join('');
const fonts = face('Amiri', 'amiri', 400) + face('Amiri', 'amiri', 700) + face('Plex', 'ibm-plex-sans-arabic', 500) + face('News', 'newsreader', 600);

const jobs = [];
const SITE_NAME = { ar: 'مدونة استئناف التراث', en: 'The 2026 Heritage Canon' };
for (const lang of ['ar', 'en']) {
  const pre = lang === 'en' ? 'en/' : '';
  jobs.push({ name: `site-${lang}`, lang, hue: 178, art: `<img src="data:image/svg+xml;base64,${Buffer.from(read('assets/mark.svg')).toString('base64')}" class="mark">`,
    big: pick(read(`${pre}index.html`), /<h1>([\s\S]*?)<\/h1>/), small: '' });
  for (const id of fs.readdirSync(path.join(SITE, 'book'))) {
    const s = read(`${pre}book/${id}/index.html`);
    jobs.push({ name: `${id}-${lang}`, lang, hue: +pick(s, /--bh:(\d+)/), art: pick(s, /class="bh-cover[^"]*">(<svg[\s\S]*?<\/svg>)/),
      big: pick(s, /<h1[^>]*>([\s\S]*?)<\/h1>/), small: pick(s, /<p class="orig"[^>]*>([\s\S]*?)<\/p>/) });
  }
}
for (const n of fs.readdirSync(path.join(SITE, 'book/hikam')).filter((x) => /^\d+$/.test(x))) {
  const s = read(`book/hikam/${n}/index.html`), matn = pick(s, /<h1 class="matn">([\s\S]*?)<\/h1>/);
  if (matn) jobs.push({ name: `hikam-${n}`, lang: 'ar', hue: 175, quote: true, big: `«${matn}»`, small: `الحِكَم العطائية · ${pick(s, /<p class="kicker">([\s\S]*?)<\/p>/)}` });
}

const html = (j) => `<!doctype html><html lang="${j.lang}" dir="${j.lang === 'ar' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;position:relative;display:flex;align-items:center;gap:60px;padding:64px 84px;color:#FBF5E8;
background:radial-gradient(circle at 80% 0,hsl(${j.hue} 42% 30%),hsl(${j.hue} 46% 14%) 85%)}
body::before{content:"";position:absolute;inset:26px;border:2px solid #E9C877;opacity:.5}
.art svg{display:block;width:300px;height:400px;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.45)}.mark{width:260px;height:260px;border-radius:40px}
.t{flex:1;height:100%;display:flex;flex-direction:column;justify-content:center;gap:26px;${j.quote ? 'text-align:center' : ''}}
h1{font:700 78px/1.45 ${j.lang === 'ar' ? 'Amiri' : 'News,Amiri'},serif}.en h1{line-height:1.18}.quote h1{font-weight:400;line-height:1.75}
p{font:500 29px/1.6 Plex,sans-serif;color:rgba(251,245,232,.8)}.s{color:#E9C877;font-size:27px}</style>
<body class="${j.lang} ${j.quote ? 'quote' : ''}">${j.art ? `<div class="art">${j.art}</div>` : ''}<div class="t"><h1>${j.big}</h1>${j.small ? `<p>${j.small}</p>` : ''}<p class="s">${SITE_NAME[j.lang]}</p></div></body></html>`;

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let n = 0;
for (const j of jobs.filter((x) => !only.length || only.includes(x.name))) {
  await page.setContent(html(j));
  const ok = await page.evaluate(async () => {
    await document.fonts.ready;
    const h = document.querySelector('h1'), t = document.querySelector('.t');
    const over = () => t.scrollHeight > t.clientHeight + 1 || h.scrollWidth > h.clientWidth + 1;
    let size = 78;
    while (over() && size > 30) h.style.fontSize = `${size -= 2}px`;
    return !over() && [...document.fonts].some((f) => f.status === 'loaded' && getComputedStyle(h).fontFamily.startsWith(f.family.replace(/"/g, '')));
  });
  if (!ok) throw new Error(`${j.name}: text does not fit, or a font is missing`);
  await page.screenshot({ path: path.join(OUT, `${j.name}.jpg`), type: 'jpeg', quality: 84 });
  n++;
}
await browser.close();
console.log(`${n} pictures in assets/og/`);
