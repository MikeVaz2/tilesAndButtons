---
tile: 2-5
title: How inverse works
---

# How inverse works

```css
@property --tb-scheme {
  syntax: 'light | dark'; inherits: true; initial-value: light;
}
@container style(--tb-scheme: dark) {
  [data-theme='inverse'] { color-scheme: light; --tb-scheme: light; }
}
```

Add `data-theme="inverse"` to a section.

Every themed element stores its scheme in `--tb-scheme`. The `@property` rule registers `--tb-scheme` as `light` or `dark`. It inherits. The default is `light`.

A container style query lets a section read its parent's value. An inverse section flips it.

A dark parent gives a light section. A light parent gives a dark one. Inverse in inverse flips back.

Still missing. The control cannot switch one section to inverse. You set that in HTML.

Inverse needs container style queries. The minimum versions are Chrome 111, Safari 18 and Firefox 151. Older browsers show an inverse section without flipping it.

[A build step for one color](tile:2-1) is the next problem.
