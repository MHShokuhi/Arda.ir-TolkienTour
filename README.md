# Arda.ir-TolkienTour
## visualizing important moments of J.R.R. Tolkien's life as a timeline

You can see the most important points in J.R.R. Tolkien's life and all his important publications to this date in a beautiful timeline.

Timeline code is based on [Mert Cukuren](https://codepen.io/knyttneve/pen/bgvmma) work

Back to top button is based on Claudia Romano work at https://github.com/CodyHouse/back-to-top

Using [Lalezar](https://fonts.google.com/specimen/Lalezar) font by [Borna Izadpanah](https://github.com/BornaIz)

**All rights of images used belong to Tolkien Estate or their respective owners, reproduced here under Fair Use for nonprofit educational purpose only**

The MIT `LICENSE` applies to the code only, not to the images.

## Search

The box at the top corner searches title, description, year and image alt text (`Ctrl+K` or `/` to focus, `Esc` to close, arrow keys + `Enter` to navigate). Persian/Arabic variants are normalized, so Arabic ي/ك, missing ZWNJ and Latin year digits (e.g. `1937`) all match. Selecting a result scrolls to the entry, highlights the matches and updates the URL.

## Deep links

Every entry has a stable `id`: `t<year>` (Latin digits, ranges keep both years, e.g. `t1896-1900`), with `-1`, `-2` … suffixes when several entries share a year (e.g. `t1937-1` = هابیت). Share links like `index.html#t1937-1`.

## Adding an entry

Copy an existing `.timeline-item` block in `index.html` and change: `id` (unique, convention above; renumber same-year suffixes around it), `data-text`, image `src`/`alt`, `width`/`height` (the image's real pixel size — prevents layout shift), year title and description. Add the WebP to `img/` with the matching name. No build step: upload the static files as-is.
