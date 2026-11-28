# Midnight Brew Coffee

A coffee site where **the cup fills as you scroll**. A tall sticky section holds a large
iced-coffee cup drawn entirely in SVG/CSS; its fill level rises with scroll progress, with a
live percentage readout and stage labels (Brewing… → Pouring… → Almost there… → Full cup).
`prefers-reduced-motion` users see a full cup statically.

## Features

- Scroll-to-fill cup (progress computed from the section's bounding rect vs the viewport)
- Featured drink: Midnight Iced Coffee — **$5.99** (the price visible in the video)
- Night menu: 6 iced drinks / cold brews with prices and add-to-cart
- Brew-strength selector (Light / Medium / Dark) that changes the cup liquid colour live
- Cart drawer with quantities, subtotal, and a demo checkout (validated form + success state)
- Bilingual EN/AR toggle with full RTL; language, brew strength and cart persist in localStorage
- All visuals are CSS/SVG only — no external photos or images

## Honest note

**Cover-frame-only build.** Only the reel's cover frame was visible — Facebook's login wall
blocked watching the video — so this is a faithful interpretation of the type (a coffee site
whose cup fills as you scroll, built around the featured iced coffee at $5.99), not a
frame-by-frame copy of the video.

## Demo disclaimer

All drinks, prices and checkout are for demonstration only. No real orders are taken and no
payment is processed.

## Run

```bash
npm run build   # tsc + vite build
npm run dev     # local dev server
```
