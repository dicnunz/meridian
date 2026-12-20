# Meridian field guide

Two editions share the same 28 pages. The HTML edition includes the relief map, the illustrated spreads, 20 panoramas in the index, 41 map stops and 36 Highlights visits. Links to the game and the panorama viewer use relative filenames. The PDF keeps the contents, page links and bookmarks. It works independently of the two HTML programs.

## Rebuild the book

Run these commands at the repository root after `npm ci`. The first two use Node, Playwright and a Chromium installation. The final check uses Python and PyMuPDF. See [browser setup](../TESTING.md) for the Chromium executable setting.

```sh
node guide/book.js
node guide/print.js qa/guideProof
python3 guide/check.py qa/guideProof
```

The HTML source is assembled into `guide/Meridian-field-guide.html`. Chromium writes `guide/Meridian-field-guide.pdf` using its print engine. The package builder renames them to `Meridian-Field-Guide.html` and `Meridian-Field-Guide.pdf` beside the game. Keep those names and the two programs together for the links to work. Typefaces and line wrapping can vary with installed system fonts. The proof stage reports overflow.

For screen tests alone, append `web` to the print command. For print alone, append `print`. The PDF checker rasterizes all pages and checks the outline, page boxes, text boundaries and link destinations.

## Map and picture sources

- `book.js`, `charts.js` and `book.css` supply the text, maps, page layouts and print rules. The charts use surface distances in metres inside the cylinder. North is towards decreasing Z. Left and right boundaries meet.
- `reader.html` and `reader.js` supply the offline search, index filters and reading controls. The reader inserts search text as text, never as markup. The destination set is built from game data.
- `atlas.json` and `relief.jpg` are exports from the in-game map. Regenerate from a built game with `node tools/atlas.js dist guide`. `node guide/survey.js` refreshes Bellwether's tram platforms and the 30 outing entrances in `bell.json`.
- The source archive includes the prepared images in `plates/`. They are frames and photographs from Meridian. The 36 Highlights photographs come from `assets/weekend.webp`. The 20 gallery thumbnails use actual views from `lookouts/capture.js`.
- `plates.js` documents the original selections and resize operations. Regenerating those prints needs the corresponding local film, playtest and panorama captures in `qa/` plus ImageMagick. Those working captures are separate from the source archive. They are unnecessary to rebuild either edition.
