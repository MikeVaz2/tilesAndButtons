---
tile: 4-2
title: Eight colors, one line each
---

# Eight colors, one line each

```css
:root {
  --tb-font-color: light-dark(#000, #fff);
  --tb-background-color: light-dark(#fff, #000);
}
```

Here are two of the eight. Each color goes in once, with both values side by side. The first is for light and the second is for dark.

The `data-theme` attribute on an element sets which scheme it uses. You can override any color with your own `light-dark()` value.

Still missing. There are no ready-made palettes. There are light and dark only.

See [Frameworks redo what CSS does](tile:1-2).
