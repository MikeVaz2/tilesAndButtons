# @tilesbuttons/space

The relative space model for tilesAndButtons: one attribute sizes a subtree, and text and spacing scale together because every spacing token is in `em`. Includes a `<tb-space>` control. No build step, no dependencies.

## Use

```html
<head>
  <!-- 1. No-flash snippet: inline, before stylesheets (contents of no-flash.js) -->
  <script>try{var s=localStorage.getItem('tb-space');if(/^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large)$/.test(s))document.documentElement.setAttribute('data-space',s)}catch(e){}</script>
  <!-- 2. Tokens and rules -->
  <link rel="stylesheet" href="space/space.css" />
  <!-- 3. The control (defines <tb-space>) -->
  <script type="module" src="space/space.js"></script>
</head>
<body>
  <tb-space></tb-space>
  <article data-space-model="relative" data-space="large">
    Larger text, and padding, gaps, radius and borders to match.
    <aside data-space-model="relative" data-space="smaller">One step smaller than the article.</aside>
  </article>
</body>
```

## `data-space` values

| Value | Font size | Relative to |
|---|---|---|
| `xx-small` `x-small` `small` `medium` `large` `x-large` `xx-large` `xxx-large` | 0.6, 0.75, 0.889, 1, 1.2, 1.5, 2, 3 × `1rem` | The page root, so the viewer's default font size and zoom. A level ignores its parent. |
| `smaller` / `larger` | ÷ / × `--tb-space-step` (1.2) | The parent. Steps compose: `larger` inside `larger` is 1.44×. |

Anything else (empty, `huge`, `12px`) is ignored and the size is inherited.

**Choosing:** use levels for page regions (header, article, sidebar) and steps inside components (a caption one step smaller than its card). `<tb-space for="…">` on a container scales that container's steps and unsized content; levels inside it stay anchored to the root.

## Tokens

All in `em` (resolved at each element, so they follow that element's font size) except the unitless line height.

| Token | Default | Applied by `data-space-model="relative"` to |
|---|---|---|
| `--tb-padding` | `0.5em` | `padding` |
| `--tb-margin` | `0em` | `margin` |
| `--tb-gap` | `0.5em` | `gap` |
| `--tb-border-radius` | `0.25em` | `border-radius` |
| `--tb-border-width` | `0.0625em` (1px at 16px) | `border-width` |
| `--tb-outline-width` | `0.125em` | `outline-width` |
| `--tb-line-height` | `1.4` (unitless; keep it unitless) | `line-height` (also set on `:root`) |
| `--tb-space-step` | `1.2` | ratio for `smaller` / `larger` |

`data-space` only sets the font size; add `data-space-model="relative"` where an element should also apply the spacing tokens. Override any token on any element; children inherit the token and resolve it at their own size.

## `<tb-space>`

| | |
|---|---|
| UI | A− / current level / A+ as native buttons in a labelled group; ends disabled; level announced (`aria-live`) |
| `value` attribute/property | a level (invalid → `medium`), reflected; `step(n)` moves n levels, clamped |
| `for` attribute | id of the element to size; default the document root |
| Storage | `localStorage` key `tb-space` (or `tb-space:<for>`); restored on load; works without storage. Only viewer clicks are saved. |
| Event | `tb-space-change`, `detail: {value, fontSize}` (px), `bubbles` + `composed` |
| Styling | `::part(group)`, `::part(decrease)`, `::part(value)`, `::part(increase)` |

## Try it

From this folder:
```bat
npm run serve
```
Open http://localhost:8090/playground.html: click boxes to cycle their size, use A− / A+ to rescale the page.

## Test

```bat
npm install
npx playwright install chromium firefox webkit
npm test
set "BROWSERS=chromium" && npm test
```

Border and outline widths are compared within one device pixel: browsers snap them (Firefox at 125% display scaling draws a 2px border as 1.6px).
## Releasing

Releases are made from the maintainers' main repository. Open a PR here. Maintainers handle changesets and versions.
