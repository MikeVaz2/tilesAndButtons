---
tile: 0-1
title: Principle
---

# One size per subtree

- **One attribute** (`data-space`) sizes a subtree.
- **Text and spacing scale together**: every spacing token is in `em`, so it follows the font size of the element it lands on.
- **Levels follow the viewer**: multiples of `1rem`, so the browser's font size and zoom still count.
- **Steps follow the context**: `smaller` / `larger` move from the parent, the size analog of `inverse`.
- **Components inherit**: they never reset the font size.
