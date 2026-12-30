# The website

Astro, with no other framework. [Why](../docs/decisions/04-the-website.md).

```sh
npm ci
npm run dev      # http://localhost:4321/tingdong/
npm run build    # into dist/
npm run check    # types, then the built site in Chromium
```

- The documentation is the repository's own Markdown. `src/docs.ts` has the menu. A new decision shows up by itself.
- `src/sample.ts` has everything the home page lets you try: the lines in the box, the five questions and the six characters.
- Each part of the home page has a colour from `src/themes.ts`. `src/scripts/tide.ts` changes them as you scroll.
- `src/fonts/song.woff2` holds only the characters on the site. A new character needs a new cut of Noto Serif SC, or it shows in the reader's own font.
- Pictures come from `design` and `docs/images`.
- The tests drive `chromium`. Set `CHROMIUM` if yours has another name.
