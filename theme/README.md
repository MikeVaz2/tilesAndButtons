# @tilesbuttons/theme

Color theming for tilesAndButtons: CSS custom-property tokens that follow the viewer's OS preference, an `inverse` theme that flips relative to its surroundings, and a `<tb-theme>` control. No build step, no dependencies.

## Install

```
npm i @tilesbuttons/theme
```

From npm the files are in `node_modules/@tilesbuttons/theme/`. Source and docs: https://github.com/tilesbuttons/tilesAndButtons/tree/main/theme

## Use

```html
<head>
  <!-- 1. No-flash snippet: inline, before stylesheets (contents of no-flash.js) -->
  <script>try{var t=localStorage.getItem('tb-theme');if(t==='light'||t==='dark'||t==='auto')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
  <!-- 2. Tokens and rules -->
  <link rel="stylesheet" href="theme/theme.css" />
  <!-- 3. The control (defines <tb-theme>) -->
  <script type="module" src="theme/theme.js"></script>
</head>
<body>
  <tb-theme></tb-theme>
  <section data-theme="inverse">Dark on a light page, light on a dark page.</section>
</body>
```

## `data-theme` values

Set on any element; applies to its subtree.

| Value | Result |
|---|---|
| `auto`, empty, or no attribute on the root | Follows `prefers-color-scheme` (updates live when the OS changes) |
| `light` / `dark` | Fixed, ignores the OS |
| `inverse` | Opposite of the nearest themed ancestor's **resolved** scheme (including auto). Nests: inverse inside inverse flips back. |

Every themed element paints its own `color` and `background-color` from the tokens.

## Tokens

| Token | Light | Dark |
|---|---|---|
| `--tb-font-color` | `#1b1f24` | `#e8eaed` |
| `--tb-background-color` | `#fafafa` | `#111418` |
| `--tb-border-color` | `#c9ced6` | `#3a414b` |
| `--tb-hover-color` | `#1b1f24` | `#e8eaed` |
| `--tb-hover-background` | `#eef0f3` | `#1d2228` |
| `--tb-hover-border-color` | `#1b1f24` | `#e8eaed` |
| `--tb-outline-color` (focus ring) | `#2f6fde` | `#7aa7ff` |
| `--tb-scheme` (read-only: resolved scheme) | `light` | `dark` |

Each color token is one `light-dark()` value; `data-theme` only sets `color-scheme`. Override a token anywhere with your own `light-dark(…)`.

### How `inverse` works

Each themed element sets `--tb-scheme` (registered with `@property`, inherited). `inverse` uses a container style query on its parent, `@container style(--tb-scheme: dark)`, so the nearest ancestor always decides. Browser support: Chrome 111+, Safari 18+, Firefox 151+ (May 2026); older browsers get a non-inverted subtree.

## Glass, gloss, and glow

| | How | Notes |
|---|---|---|
| **Glass surface** | `data-surface="glass"` (or class `glass`) on any element | Tint is the theme background at `--tb-glass-opacity` (60%) with `backdrop-filter: blur(--tb-glass-blur) saturate(1.5)` (12px), hairline border and top highlight. Follows light/dark and flips under `inverse`. Needs something behind it to frost (an image or a few soft gradients). |
| **Glossy buttons** | automatic for `<button>` inside a themed element | Highlight and shade are mixed from the surface token, so the gloss works in both schemes; hover and active move the base. Text keeps ≥ 4.5:1 on every gradient stop (tested). |
| **Glow focus ring** | automatic on `:focus-visible` | `--tb-glow-color` (green in light, neon in dark) plus the outline, which stays for high-contrast users. |

Viewers who ask for **more contrast** (`prefers-contrast: more`) or **less transparency** (`prefers-reduced-transparency: reduce`) get a solid surface with no blur. These are two separate `@media` rules on purpose: Firefox doesn't know `prefers-reduced-transparency` and drops a combined rule entirely, which would also lose the contrast fallback.

## Pill look

The default palette is the tilesDeck look. Add the class `pill` to a button or link for the deck button: a 1px border, round ends, accent color on hover and focus. A plain `button` keeps the glossy look. Add `glass` to a pill for a frosted one. `pill-nav` makes a wrapping, centered row of pills.

```html
<nav class="pill-nav glass"><a class="pill" href="#a">One</a> <button class="pill">Two</button></nav>
```

## `<tb-theme>`

| | |
|---|---|
| Choices | Auto / Light / Dark, a native radio group (Tab to focus, arrow keys to change) |
| `value` attribute/property | `auto` \| `light` \| `dark` (invalid → `auto`), reflected |
| `for` attribute | id of the element to theme; default the document root |
| Storage | `localStorage` key `tb-theme` (or `tb-theme:<for>`); restored on load; works without storage. Only viewer choices are saved, not programmatic `value` sets. |
| Event | `tb-theme-change`, `detail: {value, scheme}`, `bubbles` + `composed`. Also fires in auto when the OS preference changes. |
| Styling | `::part(group)`, `::part(option)` |

## Try it

From this folder: `npm run serve`, then open http://localhost:8090/playground.html. Click boxes to cycle their theme; switch Auto / Light / Dark or your OS mode.

## Test

From this folder:
```bat
npm install
npx playwright install chromium firefox webkit
npm test
set "BROWSERS=chromium" && npm test
```

Tests run in real browsers (web-test-runner + Playwright) and drive the OS preference with `emulateMedia`.
## Releasing

Releases are made from the maintainers' main repository. Open a PR here. Maintainers handle changesets and versions.
