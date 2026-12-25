# tools

The site's pages are built elsewhere and copied here. These scripts add what that build does not write,
so **run them after every new build is copied in**, before committing:

```
node tools/og.mjs        # only when a book, a title or an aphorism changed: link preview pictures
node tools/enhance.mjs   # always: reading memory, share cards, link previews, sitemap.xml
```

When copying a new build, keep what lives only in this repo: `mobile/`, `.github/`, `app/`, `privacy/`, `tools/`,
`sitemap.xml`, `assets/reading.js`, `assets/reading.css`, `assets/og/` and `assets/audio/`. For example:

```
rsync -a --delete --exclude .git --exclude .github --exclude .nojekyll --exclude mobile --exclude app \
  --exclude privacy --exclude tools --exclude sitemap.xml --exclude 'assets/reading.*' --exclude assets/og \
  --exclude assets/audio \
  <build>/ ./
```

`assets/reading.js` keeps each reader's place and bookmarks in their own browser (localStorage key `tr`).
Nothing is sent anywhere. A place is stored as the paragraph and its first words, so it survives a change of
font size and small edits to the text.

A recorded episode about a chapter goes in `assets/audio/`, with a line in `EPISODES` in `enhance.mjs`.
