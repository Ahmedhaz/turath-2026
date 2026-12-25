// Reading memory and share cards. Everything stays in this browser (localStorage, key "tr").
// Loaded on every page after site.js; see tools/README.md.
(function () {
  var d = document, w = window, body = d.body, AR = body.dataset.lang !== 'en', ROOT = body.dataset.root || './';
  var LIVE = 'ahmedhaz.github.io/turath-2026';
  function num(n) { return AR ? String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c] }) : String(n) }
  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim() }
  function el(tag, attrs, kids) {
    var e = d.createElement(tag), k;
    for (k in attrs || {}) { if (k === 'on') e.addEventListener('click', attrs[k]); else if (k === 'html') e.innerHTML = attrs[k]; else if (attrs[k] != null) e.setAttribute(k, attrs[k]) }
    [].concat(kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? d.createTextNode(c) : c) });
    return e;
  }
  var T = AR ? {
    cont: 'تابِع القراءة', left: 'بقي نحو ', min: ' دقيقة', done: 'أتممتَه', stopped: 'وقفتَ هنا من قبل، عند ',
    resume: 'تابِع من حيث وقفت', start: 'من البداية', mark: 'ضع علامة', unmark: 'أزل العلامة', marks: 'علاماتي',
    rm: 'احذف', marked: 'حُفظت العلامة. تجدها في صفحة المكتبة.', unmarked: 'أُزيلت العلامة', share: 'شارك كصورة', close: 'أغلق',
    save: 'نزّل الصورة', send: 'شارك', copy: 'انسخ النص', copied: 'نُسخ النص', long: 'المقطع طويل على صورة واحدة. اختر جملةً أو جملتين.',
    card: 'بطاقة الاقتباس', book: 'لون الكتاب', paper: 'ورق', night: 'ليل', site: 'مدونة استئناف التراث', hide: 'أخفِ',
    full: 'تعذّر الحفظ في هذا المتصفح'
  } : {
    cont: 'Continue reading', left: 'about ', min: ' min left', done: 'Finished', stopped: 'You stopped here before, at ',
    resume: 'Resume', start: 'From the start', mark: 'Bookmark', unmark: 'Remove bookmark', marks: 'My bookmarks',
    rm: 'Remove', marked: 'Bookmarked. Find it on the library page.', unmarked: 'Bookmark removed', share: 'Share as image', close: 'Close',
    save: 'Download image', send: 'Share', copy: 'Copy text', copied: 'Text copied', long: 'That passage is too long for one image. Pick a sentence or two.',
    card: 'Quote card', book: 'Book colour', paper: 'Paper', night: 'Night', site: 'The 2026 Heritage Canon', hide: 'Hide',
    full: 'This browser could not save it'
  };

  // ---- store: { pos: { "ihya/4": {...} }, marks: [ {...} ] }
  function load() {
    try { var s = JSON.parse(localStorage.getItem('tr')) || {}; return { pos: s.pos || {}, marks: Array.isArray(s.marks) ? s.marks : [] } }
    catch (e) { return { pos: {}, marks: [] } }
  }
  function save(s) { try { localStorage.setItem('tr', JSON.stringify(s)); return true } catch (e) { return false } }
  function url(id) { return ROOT + 'book/' + id + '/' }
  function pct(p) { return AR ? num(Math.round(p * 100)) + '٪' : Math.round(p * 100) + '%' }
  function leftText(x) { return x.done ? T.done : T.left + num(Math.max(1, Math.round((1 - x.p) * (x.m || 1)))) + T.min }

  var toastT;
  function toast(msg) {
    var t = d.querySelector('.tr-toast') || body.appendChild(el('div', { class: 'tr-toast', role: 'status' }));
    t.textContent = msg; t.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('on') }, 2600);
  }

  // ---- a chapter page
  var prose = body.classList.contains('is-reader') && d.querySelector('.reader .prose');
  var here = prose && (location.pathname.match(/book\/([a-z]+\/(?:\d+|intro))\/?(?:index\.html)?$/) || [])[1];
  if (here) reader();

  function reader() {
    var blocks = [].slice.call(prose.children).filter(function (b) { return !b.classList.contains('orn') });
    var h1 = d.querySelector('.unit-head h1'), sub = d.querySelector('.unit-head .sub');
    var info = {
      t: clean((h1.classList.contains('matn') && sub ? sub : h1).textContent),
      b: clean(d.querySelectorAll('.crumbs a')[1].textContent), n: clean(d.querySelector('.unit-head .kicker').textContent)
    };
    var mm = clean(d.querySelector('.unit-head .meta').textContent).split('·')[1] || '';
    info.m = +mm.replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c) }).replace(/\D/g, '') || 1;
    // reading ends where the closing notes begin, not at the last footnote
    var end = blocks.length;
    blocks.forEach(function (b, i) {
      if (end === blocks.length && i > blocks.length * .5 && /^H[2-4]$/.test(b.tagName) && /حواش|هوامش|المصادر|التوثيق/.test(b.textContent)) end = i;
    });

    function snip(b) { return clean(b.textContent).slice(0, 90) }
    function top() { return 90 }
    function current() {
      var line = top() + 8, i;
      for (i = 0; i < blocks.length; i++) if (blocks[i].getBoundingClientRect().bottom > line) return i;
      return blocks.length - 1;
    }
    function find(x) {
      if (blocks[x.k] && snip(blocks[x.k]) === x.x) return x.k;
      for (var i = 0; i < blocks.length; i++) if (snip(blocks[i]) === x.x) return i;
      return Math.min(x.k, blocks.length - 1);
    }
    function go(x) {
      var b = blocks[find(x)], r = b.getBoundingClientRect(), root = d.documentElement, sb = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      scrollTo(0, scrollY + r.top + r.height * (x.o || 0) - top());
      root.style.scrollBehavior = sb;
      b.classList.add('tr-flash'); setTimeout(function () { b.classList.remove('tr-flash') }, 1800);
    }
    function progress() {
      var a = blocks[0].getBoundingClientRect().top, z = (blocks[end] || prose).getBoundingClientRect(), e = blocks[end] ? z.top : z.bottom;
      return Math.min(1, Math.max(0, (innerHeight - a) / (e - a)));
    }

    // position
    var held = false, moved = false, timer;
    function keep() {
      if (held || !moved) return;
      var s = load(), p = progress(), k = current(), r = blocks[k].getBoundingClientRect(), old = s.pos[here];
      if (scrollY < 200 && !old) return;
      s.pos[here] = {
        k: k, x: snip(blocks[k]), o: +Math.min(1, Math.max(0, (top() - r.top) / (r.height || 1))).toFixed(3), p: +p.toFixed(3),
        done: p >= .985 || undefined, t: info.t, b: info.b, n: info.n, m: info.m, at: Date.now()
      };
      save(s);
    }
    function later() { moved = true; clearTimeout(timer); timer = setTimeout(keep, 350); }
    addEventListener('pagehide', keep);
    d.addEventListener('visibilitychange', function () { if (d.hidden) keep() });

    var was = load().pos[here], pill, hash = decodeURIComponent(location.hash.slice(1));
    function release() { held = false; if (pill) { pill.remove(); pill = null } }
    function ready(f) {
      // web fonts change line heights, so wait for them before jumping
      var once = function () { if (f) { var g = f; f = null; g() } };
      if (d.fonts && d.fonts.ready) { d.fonts.ready.then(once); setTimeout(once, 1500) } else once();
    }
    if (hash === 'resume') {
      history.replaceState(null, '', location.pathname);
      if (was && !was.done) { held = true; ready(function () { go(was); held = false }) }
    } else if (/^mark-\d+$/.test(hash)) {
      var want = load().marks.filter(function (m) { return m.u === here && m.at === +hash.slice(5) })[0];
      history.replaceState(null, '', location.pathname);
      if (want) { held = true; ready(function () { go(want); held = false }) }
    } else if (!hash && was && !was.done && was.k > 1) {
      held = true; // do not overwrite the old place until the reader chooses
      pill = body.appendChild(el('div', { class: 'tr-pill', role: 'region', 'aria-label': T.resume }, [
        el('span', {}, T.stopped + pct(was.p)),
        el('button', { type: 'button', class: 'tr-main', on: function () { release(); moved = true; go(was) } }, T.resume),
        el('button', { type: 'button', on: function () { release(); moved = true; keep() } }, T.start)
      ]));
    }
    addEventListener('scroll', function () {
      if (held && pill && current() > was.k) release();
      later(); syncMark();
    }, { passive: true });

    // bookmark
    var mb = el('button', { type: 'button', class: 'tr-mark', on: toggle }, [
      el('span', { class: 'tr-ic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.6L6 21z"/></svg>' }),
      el('span', { class: 'tr-lb' })
    ]);
    body.appendChild(el('div', { class: 'tr-dock' }, mb));
    function mine() { return load().marks.filter(function (m) { return m.u === here }) }
    var painted = [];
    function paint() {
      painted.forEach(function (x) { x.b.classList.remove('tr-marked') });
      painted = mine().map(function (m) { var b = blocks[find(m)]; b.classList.add('tr-marked'); return { b: b, m: m } });
      syncMark();
    }
    // the bookmark whose paragraph is on screen, nearest the top
    function visible() {
      return painted.filter(function (x) { var r = x.b.getBoundingClientRect(); return r.bottom > top() && r.top < innerHeight * .6 })[0];
    }
    function syncMark() {
      var on = !!visible();
      if (mb.classList.contains('on') === on && mb.lastChild.textContent) return;
      mb.classList.toggle('on', on); mb.lastChild.textContent = on ? T.unmark : T.mark;
      mb.setAttribute('aria-label', mb.lastChild.textContent); mb.title = mb.lastChild.textContent;
    }
    function toggle() {
      var s = load(), v = visible();
      if (v) s.marks = s.marks.filter(function (m) { return m.at !== v.m.at });
      else {
        var k = current(); // a heading alone says little, so mark the text under it
        while (k < blocks.length - 1 && /^H/.test(blocks[k].tagName)) k++;
        s.marks.unshift({ u: here, k: k, x: snip(blocks[k]), t: info.t, b: info.b, n: info.n, at: Date.now() });
      }
      var ok = save(s); paint(); toast(!ok ? T.full : v ? T.unmarked : T.marked);
    }
    paint();

    // share: select text, or the button under an aphorism's own words
    var src = info.b + ' · ' + info.n;
    var hue = +((d.querySelector('.uh-art') || body).getAttribute('style') || '').replace(/\D/g, '') || 168;
    if (h1.classList.contains('matn')) h1.insertAdjacentElement('afterend', el('button', {
      type: 'button', class: 'tr-share', on: function () { card(clean(h1.textContent), 'الحِكَم العطائية · ' + info.n, hue, 'book/' + here + '/') }
    }, T.share));
    var bar = body.appendChild(el('div', { class: 'tr-sel', hidden: '' }, el('button', { type: 'button' }, T.share)));
    var picked = '';
    function selection() {
      var g = getSelection(); if (!g.rangeCount || g.isCollapsed) return '';
      var r = g.getRangeAt(0); if (!prose.contains(r.commonAncestorContainer)) return '';
      return clean(whole(r));
    }
    d.addEventListener('selectionchange', function () {
      picked = selection(); bar.hidden = picked.length < 8; body.classList.toggle('tr-picking', !bar.hidden);
    });
    bar.firstChild.addEventListener('mousedown', function (e) { e.preventDefault() });
    bar.firstChild.addEventListener('click', function () { if (picked) card(picked, src, hue, 'book/' + here + '/') });
  }

  // the selected text, widened so that it never starts or ends inside a word
  function whole(range) {
    var r = range.cloneRange(), a = r.startContainer, z = r.endContainer, i = r.startOffset, j = r.endOffset;
    if (a.nodeType === 3) { while (i > 0 && /\S/.test(a.data[i - 1])) i--; r.setStart(a, i) }
    if (z.nodeType === 3 && j > 0 && /\S/.test(z.data[j - 1])) { while (j < z.data.length && /\S/.test(z.data[j])) j++; r.setEnd(z, j) }
    // block edges carry no space of their own
    var f = r.cloneContents(); [].forEach.call(f.querySelectorAll('p,li,h2,h3,h4,blockquote,br'), function (b) { b.insertAdjacentText('afterend', ' ') });
    return f.textContent;
  }

  // ---- the card: 1080×1350, the shape WhatsApp status and Instagram show uncropped (same look as the app)
  var W = 1080, H = 1350, MAX = 420;
  function wrap(ctx, text, max) {
    var lines = [], line = '';
    text.split(' ').forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (line && ctx.measureText(test).width > max) { lines.push(line); line = word } else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }
  function star(ctx, x, y, r, color) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 2.4; ctx.beginPath();
    for (var i = 0; i < 16; i++) { var a = Math.PI / 8 * i - Math.PI / 2, q = i % 2 ? r * .45 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) }
    ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); ctx.restore();
  }
  function draw(cv, q, src, hue, style) {
    var ctx = cv.getContext('2d'), pal = style === 'paper'
      ? { a: '#F7F1E4', b: '#EADFC9', ink: '#211D17', soft: 'rgba(33,29,23,.62)', gold: '#8F6A1F' }
      : style === 'night' ? { a: '#1C1914', b: '#0E0C09', ink: '#EFE6D3', soft: 'rgba(239,230,211,.62)', gold: '#D9B86E' }
        : { a: 'hsl(' + hue + ',42%,32%)', b: 'hsl(' + hue + ',46%,15%)', ink: '#FBF5E8', soft: 'rgba(251,245,232,.72)', gold: '#E9C877' };
    cv.width = W; cv.height = H;
    var g = ctx.createRadialGradient(W * .8, 0, 50, W * .5, H * .5, H);
    g.addColorStop(0, pal.a); g.addColorStop(1, pal.b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.gold; ctx.lineWidth = 2; ctx.globalAlpha = .55; ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.globalAlpha = .3; ctx.strokeRect(68, 68, W - 136, H - 136); ctx.globalAlpha = 1;
    star(ctx, W / 2, 150, 26, pal.gold);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.fillStyle = pal.ink;
    var size, lines, lh;
    for (size = 72; size >= 36; size -= 2) {
      ctx.font = '400 ' + size + 'px Amiri, "Noto Naskh Arabic", serif'; lines = wrap(ctx, q, W - 250); lh = size * 1.75;
      if (lines.length * lh < H - 500) break;
    }
    var y = (H - 40) / 2 - (lines.length - 1) * lh / 2 + size * .3;
    lines.forEach(function (l) { ctx.fillText(l, W / 2, y); y += lh });
    ctx.fillStyle = pal.soft;
    for (size = 32; size > 20; size -= 2) { ctx.font = '600 ' + size + 'px "IBM Plex Sans Arabic", sans-serif'; if (ctx.measureText(src).width < W - 200) break }
    ctx.fillText(src, W / 2, H - 200);
    ctx.fillStyle = pal.gold; ctx.font = '500 27px "IBM Plex Sans Arabic", sans-serif'; ctx.fillText('مدونة استئناف التراث', W / 2, H - 146);
    ctx.direction = 'ltr'; ctx.font = '400 23px "IBM Plex Sans Arabic", sans-serif'; ctx.fillText(LIVE, W / 2, H - 104);
  }

  function card(q, src, hue, path) {
    q = clean(q);
    if (/^«[^«»]*»$/.test(q)) q = q.slice(1, -1); // the card and the copied text bring their own marks
    if (q.length > MAX) { toast(T.long); return }
    var style = 'book', opener = d.activeElement, cv = el('canvas', { role: 'img', 'aria-label': q + ' · ' + src }), file = null;
    var link = 'https://' + LIVE + '/' + (path || ''), text = '«' + q + '»\n' + src + '\n' + link;
    var send = el('button', { type: 'button', class: 'btn', on: function () {
      navigator.share({ files: [file], text: text }).catch(function () {});
    } }, T.send);
    var dl = el('button', { type: 'button', class: 'btn ghost', on: function () {
      if (!file) return; var u = URL.createObjectURL(file), a = el('a', { href: u, download: file.name });
      body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u) }, 5000);
    } }, T.save);
    var cp = el('button', { type: 'button', class: 'btn ghost', on: function () {
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(T.copied) }, function () {});
    } }, T.copy);
    var tabs = el('div', { class: 'tr-styles' }, ['book', 'paper', 'night'].map(function (id) {
      return el('button', { type: 'button', 'data-s': id, on: function () { style = id; render() } }, T[id]);
    }));
    var dlg = el('dialog', { class: 'tr-dlg', 'aria-label': T.card }, [
      el('button', { type: 'button', class: 'tr-x', 'aria-label': T.close, on: function () { dlg.close() } }, '×'), cv, tabs, el('div', { class: 'tr-acts' }, [send, dl, cp])
    ]);
    send.hidden = true;
    function render() {
      draw(cv, q, src, hue, style); file = null;
      [].forEach.call(tabs.children, function (b) { b.setAttribute('aria-pressed', b.dataset.s === style) });
      cv.toBlob(function (blob) {
        file = new File([blob], 'turath-' + (path || 'quote').replace(/^book\/|\/$/g, '').replace(/\//g, '-') + '.png', { type: 'image/png' });
        send.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
      }, 'image/png');
    }
    dlg.addEventListener('close', function () { dlg.remove(); if (opener && opener.focus) opener.focus() });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close() });
    body.appendChild(dlg); dlg.showModal(); render();
    // the fonts are split by script, so ask for the ones these very letters need, then draw again
    if (d.fonts) Promise.all([d.fonts.load('400 60px Amiri', q), d.fonts.load('600 30px "IBM Plex Sans Arabic"', src), d.fonts.load('500 27px "IBM Plex Sans Arabic"', 'مدونة'), d.fonts.load('400 23px "IBM Plex Sans Arabic"', LIVE)])
      .then(function () { if (dlg.open) render() }, function () {});
  }

  // ---- home: the wisdom of the day
  var hk = d.getElementById('hk-q'), next = d.getElementById('hk-next');
  if (hk && next) next.insertAdjacentElement('afterend', el('button', { type: 'button', class: 'linkish', on: function () {
    var n = clean(d.getElementById('hk-n').textContent).replace(/^Aphorism (\d+)$/, function (_, x) { return 'الحكمة ' + x.replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c] }) });
    var href = d.getElementById('hk-link').getAttribute('href').slice(ROOT.length);
    card(hk.textContent, 'الحِكَم العطائية · ' + n, 175, href);
  } }, T.share));

  // ---- home, library: continue reading and bookmarks
  function entries() {
    var p = load().pos;
    return Object.keys(p).map(function (id) { var x = p[id]; x.id = id; return x }).sort(function (a, b) { return b.at - a.at });
  }
  function shelf() {
    var old = d.querySelector('.tr-shelf'); if (old) old.remove();
    var home = body.classList.contains('is-home'), lib = /\/library\/(?:index\.html)?$/.test(location.pathname);
    if (!home && !lib) return;
    var open = entries().filter(function (x) { return !x.done }).slice(0, 3), marks = lib ? load().marks : [], kids = [];
    if (open.length) kids.push(el('h2', {}, T.cont), el('div', { class: 'tr-cards' }, open.map(function (x) {
      return el('div', { class: 'tr-card' }, [
        el('a', { href: url(x.id) + '#resume' }, [
          el('small', { lang: 'ar', dir: 'rtl' }, x.b + ' · ' + x.n), el('strong', { lang: 'ar', dir: 'rtl' }, x.t),
          el('span', { class: 'tr-bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.round(x.p * 100) + '%' })),
          el('span', { class: 'tr-left' }, leftText(x))
        ]),
        el('button', { type: 'button', class: 'tr-x', 'aria-label': T.hide + ': ' + x.t, on: function () { var s = load(); delete s.pos[x.id]; save(s); shelf() } }, '×')
      ]);
    })));
    if (marks.length) kids.push(el('h2', { id: 'marks' }, T.marks), el('ul', { class: 'tr-marks' }, marks.map(function (m) {
      return el('li', {}, [
        el('a', { href: url(m.u) + '#mark-' + m.at }, [el('small', { lang: 'ar', dir: 'rtl' }, m.b + ' · ' + m.n + ' · ' + m.t), el('span', { lang: 'ar', dir: 'rtl' }, m.x.length < 90 ? m.x : m.x.replace(/ \S*$/, '…'))]),
        el('button', { type: 'button', class: 'linkish', on: function () { var s = load(); s.marks = s.marks.filter(function (y) { return y.at !== m.at }); save(s); shelf() } }, T.rm)
      ]);
    })));
    if (!kids.length) return;
    var sec = el('section', { class: 'wrap tr-shelf' }, kids), first = d.querySelector('#main > section');
    first.insertAdjacentElement('afterend', sec);
  }

  // ---- a book's contents: what is finished, what is under way
  function contents() {
    var m = location.pathname.match(/book\/([a-z]+)\/(?:index\.html)?$/); if (!m) return;
    var pos = load().pos, last = null;
    [].forEach.call(d.querySelectorAll('.unit-list li a'), function (a) {
      var id = (a.getAttribute('href').match(/book\/([a-z]+\/(?:\d+|intro))\//) || [])[1], x = pos[id]; if (!x) return;
      x.id = id; if (!x.done && (!last || x.at > last.at)) last = x;
      var t = a.querySelector('.t'), old = t.querySelector('.tr-st'); if (old) old.remove();
      t.appendChild(el('span', { class: 'tr-st' + (x.done ? ' done' : ''), dir: AR ? 'rtl' : 'ltr', lang: AR ? 'ar' : 'en' }, x.done ? '✓ ' + T.done : pct(x.p)));
    });
    var b = d.querySelector('.bh-text .btn');
    if (b && last) { b.href = url(last.id) + '#resume'; b.textContent = T.resume + (AR ? ': ' + last.n : '') }
  }
  shelf(); contents();
  // coming back with the browser's back button shows a cached page: refresh what it says
  addEventListener('pageshow', function (e) { if (e.persisted) { shelf(); contents() } });
})();
