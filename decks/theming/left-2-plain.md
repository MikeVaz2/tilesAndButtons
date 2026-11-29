---
tile: 2-0
title: One stylesheet, two scripts, one element
---

# One stylesheet, two scripts, one element

```html
<link rel="stylesheet" href="theme/theme.css" />
<script type="module" src="theme/theme.js"></script>
<tb-theme></tb-theme>
```

Put `theme.css` and `theme.js` in your site and point the tags at them. No build step and no dependencies.

One more inline script in the head stops the page from flashing the wrong colors. It is one line, in the theme README.

`tb-theme` is a custom element. That is an HTML tag you define yourself. This one is the Auto, Light and Dark control in the corner of this deck.

Still missing. You paste the inline script into every page's head by hand.

[Every color written twice](tile:3-2) shows how the colors are stored.
