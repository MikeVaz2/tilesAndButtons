---
tile: 0-0
title: Problem
---

# Space: the problem

Text size and spacing drift apart.

- Grow the page text and the **padding, gaps and borders stay put**.
- A component that sets its own font size ignores its parent: after A+ the root went 16 → 19.2 px, a card's content stayed at 16 px.
- Keyword sizes were absolute, so nesting never composed; `line-height: 1.2em` inherited as a fixed length.

Both are fixed now. The space model sizes the tree, and components inherit from it.
