---
tile: 0-2
title: CSS can pick the colors
---

# CSS can pick the colors

```css
:root { color-scheme: light dark; }
body { color: light-dark(#000, #fff); }
```

`color-scheme` says which scheme an element uses. `light-dark()` returns the first value in light and the second in dark. The browser does the switching.

Still missing. `light-dark()` alone cannot make a section the opposite of its parent. This theme does that with a container style query on a registered custom property.

[A dark section in a light page](tile:2-3) is where CSS alone was not enough.
