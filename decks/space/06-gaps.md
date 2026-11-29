---
tile: 0-5
title: Gaps and next
---

# Gaps and next

Found while building this deck:

- **Decks do not ship the space module.** The build copies only the theme assets, so slide 3 carries an inlined copy of `space.css` and `space.js` (`inline-space.mjs` keeps it in sync). A tilesDeck fix is planned.
- The demo uses `<tb-space for="demo">`, so it sizes only its own box, not the slide.

Next, drop the inline copy once tilesDeck ships the space module.
