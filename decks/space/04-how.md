---
tile: 0-3
title: How it works
---

# How it works

```html
<article data-space-model="relative" data-space="large">
  Text, padding, gaps, borders scale together.
  <aside data-space-model="relative" data-space="smaller">
    One step smaller than the article.
  </aside>
</article>
```

- `data-space` sets the font size; `data-space-model="relative"` applies the tokens.
- **Levels** `xx-small` … `xxx-large`: 0.6 … 3 × `1rem`, parent ignored.
- **Steps**: ÷ / × `--tb-space-step` (1.2); `larger` in `larger` = 1.44×.
- **Tokens** in `em` (`--tb-padding`, `--tb-gap`, `--tb-border-radius`, …); `--tb-line-height` stays unitless.
