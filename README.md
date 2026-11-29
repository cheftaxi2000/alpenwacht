# ALPENWACHT – team notes

A plain static site (HTML + CSS + a little JS, no build step) for sharing information inside the team.

| Page | File |
| --- | --- |
| Home | `index.html` |
| Reason to develop | `reason-to-develop.html` |
| Pitch (slides) | `pitch.html` |
| Funding roadmap | `funding.html` |

Shared styles are in `assets/style.css`. The chart tooltips and the slope illustration on
"Reason to develop" are in `assets/reason.js`.

## Pitch slides

`pitch.html` is the jury deck (styles in `assets/deck.css`, logic in `assets/deck.js`). The whole pitch is
3 minutes, in 4 parts of about 45 seconds each: 1 the problem (3 slides), 2 the solution (1 slide: what the drone does, who buys), 3 business (roadmap with click-through phases, pricing), 4 funding (market, funding roadmap, revenue, closing). All sources are on the last slide only.
Every slide has `data-part`, so the part label and the 45 s stopwatch follow along.

- → / Space / clicker: next slide · ←: back · F: fullscreen · N: speaker notes with a 45 s stopwatch per phase · R: reset it
- `pitch.html#3` opens slide 3 directly.

Design: Swiss poster style. Paper, black ink and one red (#e2231a), Inter Tight only.
No glows or gradients; emphasis comes from size, weight and red.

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
