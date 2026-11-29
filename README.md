# ALPENWACHT – team notes

A plain static site (HTML + CSS + a little JS, no build step) for sharing information inside the team.

| Page | File |
| --- | --- |
| Home | `index.html` |
| Reason to develop | `reason-to-develop.html` |

Shared styles are in `assets/style.css`. The chart tooltips and the slope illustration on
"Reason to develop" are in `assets/reason.js`.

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
