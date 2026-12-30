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
- On the home page things slide in from the side named in `data-from`. `src/scripts/arrive.ts` does that, and moves one word through the four shapes of the section `#word`. With less motion asked for, or without scripts, everything is simply there.
- `src/fonts/song.woff2` holds only the characters on the site. After adding Chinese, run `tools/song.py`, or it shows in the reader's own font.
- Pictures come from `design` and `docs/images`.
- The tests drive `chromium`. Set `CHROMIUM` if yours has another name.
