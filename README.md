# Arda.ir-TolkienTour
## visualizing important moments of J.R.R. Tolkien's life as a timeline

You can see the most important points in J.R.R. Tolkien's life and all his important publications to this date in a beautiful timeline.

Timeline code is based on [Mert Cukuren](https://codepen.io/knyttneve/pen/bgvmma) work

Back to top button is based on Claudia Romano work at https://github.com/CodyHouse/back-to-top

Using [Lalezar](https://fonts.google.com/specimen/Lalezar) font by [Borna Izadpanah](https://github.com/BornaIz), self-hosted in `fonts/` (SIL OFL 1.1, see `fonts/OFL.txt`)

**All rights of images used belong to Tolkien Estate or their respective owners, reproduced here under Fair Use for nonprofit educational purpose only**

The MIT `LICENSE` applies to the code only, not to the images.

Code © Mohammad H. ([MHShokuhi](https://github.com/MHShokuhi)), MIT - see `LICENSE`.

## Search

The box at the top corner searches title, description, year and `data-text` (`Ctrl+K` or `/` to focus, `Esc` to close, arrow keys + `Enter` to navigate). At least 2 characters are required and at most 20 results are listed. Persian/Arabic variants are normalized, so Arabic ي/ك, missing ZWNJ and Latin year digits (e.g. `1937`) all match. Selecting a result scrolls to the entry, highlights the matches and updates the URL.

## Deep links

Every entry has a stable `id`: `t<year>` (Latin digits, ranges keep both years, e.g. `t1896-1900`), with `-1`, `-2` … suffixes when several entries share a year (e.g. `t1937-1` = هابیت). Share links like `index.html#t1937-1`. The intro entry uses `id="intro"`.

## Adding an entry

Copy an existing `.timeline-item` block in `index.html` and change: `id` (unique, convention above; renumber same-year suffixes around it), `data-text` (the label drawn on the timeline and the search-result title), image `src`/`alt`, `width`/`height` (the image's real pixel size — prevents layout shift), year title and description. The optional `<p class="timeline__content-date">` line holds the exact date.

Add the WebP to `img/` with a descriptive name: year + short label, e.g. `1937-Hobbit.webp` (the file name does not have to match the `id`). Use `loading="lazy" decoding="async"` on every image except the first, which uses `fetchpriority="high"`. If the image is wider than 320 px, also generate `-320.webp` (and `-640.webp` when wider than 640 px) siblings and add a `srcset`/`sizes` pair as on the existing entries.

## Deployment

No build step: the site is plain static files.

- Upload only tracked files (e.g. `git archive`), never the `.git` directory. The included `.htaccess` also blocks `/.git` and `/.github` on Apache; on nginx use the `nginx.conf.example` snippet instead (`.htaccess` is ignored there).
- `css/index.php`, `js/index.php` and `img/index.php` (`<?php // Silence is golden.`) suppress directory listings on PHP/Apache hosts; they can be deleted on hosts without PHP.
- `og:url` and `og:image` in `index.html` are hardcoded to `https://arda.ir/tolkientour/`; update them if the site is hosted elsewhere.
- When deploying changed CSS or JS, bump the `?v=` query on the `css/*.css` and `js/*.js` references in `index.html` (e.g. `?v=20261222` → the deploy date). `.htaccess` marks those files `immutable` for a year, so visitors keep the old copy until the URL changes.
