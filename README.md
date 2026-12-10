# Interactive Birthday Keepsake Template

A modern, interactive birthday website template designed for your girlfriend—featuring an animated wax-seal envelope opening, love letter, jar of sweet notes, filterable photo gallery with lightbox, video theater (VDO), redeemable date coupons, interactive birthday cake candles, and a built-in slowed & reverb arrangement of **"Perfect"** (with support for your own `.mp3` file).

## Quick Start

1. Open `index.html` directly in your browser (no build tools or server required).
2. Click the **Customize** button in the bottom-right corner to test your own name, love letter, local photos, videos (`.mp4`/`.webm`), or background `.mp3` song live in the browser.

## Making Your Changes Permanent

1. Create folders (or drop your media files into):
   - `assets/photos/` for photos (`.jpg`, `.png`, `.webp`)
   - `assets/videos/` for videos (`.mp4`, `.webm`)
   - `assets/music/` for an optional background song (`.mp3`)
2. Edit `config.js` (or export an updated `config.js` from the **Customize → Save / Share** tab) and set each photo or video `src` path, for example:
   ```js
   src: "assets/photos/memory-1.jpg"
   ```
   and for videos:
   ```js
   src: "assets/videos/birthday-vdo.mp4"
   ```
3. When sharing or hosting the site (GitHub Pages, Netlify, Vercel, etc.), you can append `?preview=1` to the URL (e.g. `index.html?preview=1`) to hide the **Customize** button for a pure gift presentation push.
