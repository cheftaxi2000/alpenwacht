# ALPENWACHT – team notes

A plain static site (HTML + CSS + a little JS, no build step) for sharing information inside the team.

| Page | File |
| --- | --- |
| Home | `index.html` |
| Reason to develop | `reason-to-develop.html` |
| Pitch (slides) | `pitch.html` |

Shared styles are in `assets/style.css`. The chart tooltips and the slope illustration on
"Reason to develop" are in `assets/reason.js`.

## Pitch slides

`pitch.html` is the jury deck (styles in `assets/deck.css`, logic in `assets/deck.js`). The whole pitch is
3 minutes, in 4 phases of about 45 seconds each. Part 1 (the problem) has 3 slides, Part 3 (business) has 2: the roadmap slide opens each phase on click (overview → phase 1 → 2 → 3 → total), then unit economics. All sources are on the last slide only.
Phases 2 and 4 go between them later; every slide has `data-phase` so the phase bar and the 45 s stopwatch follow along.

- → / Space / clicker: next slide · ←: back · F: fullscreen · N: speaker notes with a 45 s stopwatch per phase · R: reset it
- `pitch.html#3` opens slide 3 directly.

Design: Inter Tight + Instrument Serif (Google Fonts). Part 1 is cold (glacier blue, red only for losses),
part 3 is warm (rescue orange). One highlighted word per headline, in italic serif.

## Publish on GitHub Pages

1. Create an empty repository on GitHub (e.g. `alpenwacht`) and push this folder to it:
   ```
   git remote add origin https://github.com/<user>/alpenwacht.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**,
   then branch `main` and folder `/ (root)`.
3. After about a minute, the site is live at `https://<user>.github.io/alpenwacht/`.

## Adding a page

Copy `reason-to-develop.html` and keep the header and the `assets/style.css` link. Then add a link to it in the
`<nav>` of every page and add a card on `index.html`.
