---
tile: 0-4
title: Tradeoffs
---

# Tradeoffs

- **Plain CSS, no build step.** Custom properties, `em`, `calc()`. No preprocessor, no dependencies.
- **Levels ignore the parent.** They never compose; use steps inside components.
- **Opt-in spacing.** `data-space` alone only changes text; add `data-space-model="relative"` to scale the box too.
- **`em` tokens resolve per element.** A token set on a parent is inherited as a formula and re-resolved at each child's size. That is the point, but it is not a fixed length.
- **Silent fallback.** An invalid value (`huge`, `12px`) is ignored and the size is inherited.
- **Not included:** spacing that follows the container's size. The model sizes by text only.
