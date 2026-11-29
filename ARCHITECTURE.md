# tilesAndButtons — Architecture Directions

Status: **draft** (2026-11-06). A framework for building PWAs: architecture and standards.

## Principles

1. **The browser is the framework.** Use web platform features before any library. A dependency must justify itself against "the platform already does this" or "we can write it in under ~100 lines". Libraries like Elix and Lit are **studied for ideas, not installed** (see Patterns).
2. **Lightning-fast pipeline.** No build step in development. Edit a file, refresh, see it. Tests, lint, and deploy each run in seconds, not minutes.
3. **Real pages, enhanced.** Every screen is a real HTML document. JavaScript enhances; it does not replace the browser's navigation, history, or rendering.
4. **Small and low-maintenance.** Fewer moving parts beats clever abstractions. Code should be readable by a person and predictable for AI tools.

## Decisions

| # | Topic | Decision |
|---|-------|----------|
| 1 | Runtime dependencies | **Zero.** Components are native Custom Elements. Lit is phased out (see Migration). |
| 2 | Browser support | **Prototype:** latest Chromium only. **MVP:** current and previous major version (N-1) of Chrome, Edge, Safari, Firefox. Features outside that set are progressive enhancements. |
| 3 | App model | **Multi-page app (MPA).** Each tile is an HTML page. Navigation uses cross-document View Transitions. |
| 4 | Encapsulation | **Shadow DOM + design tokens.** Components style themselves; theming crosses the shadow boundary only through `--tb-*` custom properties and `::part()`. |
| 5 | Offline / install | **Hand-written service worker**, small and MPA-oriented. No Workbox. |
| 6 | Pipeline | **No build in dev.** Native ES modules + import maps. Optional production step only minifies and fingerprints, never transforms the code model. |

## 1. Components: native Custom Elements

- `BaseElement extends HTMLElement`, composed from small mixins: `withRegister`, `withEventHandler`, later `withTemplate`, `withState`.
- **Templates:** `<template>` elements and `cloneNode`, or a tiny tagged-template helper written in-house. No virtual DOM.
- **Styles:** constructable stylesheets (`new CSSStyleSheet()` + `adoptedStyleSheets`), shared across instances.
- **Reactivity:** `observedAttributes` + `attributeChangedCallback`; properties reflect to attributes where it makes sense. No reactive library.
- **Events:** `handleEvent` pattern via `withEventHandler` (`onClick`, `onPointerDown`...), already prototyped.
- **Registration:** one `withRegister` in core. Tag = `${namespace}${tagName}` with namespace `tb-` and `tagName` without prefix (`card` → `tb-card`). Fixes the current `tb-tb-button` bug.
- **Forms:** `ElementInternals` for form-associated components (button, inputs).

## Patterns

Rule: **adopt the idea, write our own code.** Each borrowed pattern is reimplemented in a few dozen lines on top of the platform.

### Our own patterns (keep and formalize)

| Pattern | What it is | Where today |
|---------|-----------|-------------|
| `with*` mixins | One behavior per mixin, composed onto `BaseElement`: `withRegister(withEventHandler(BaseElement))` | `withRegister`, `withEventHandler` |
| `handleEvent` dispatch | Element is its own listener; `click` → `onClick`, `pointer-down` → `onPointerDown`. No bound closures, easy cleanup | `withEventHandler` |
| Attribute-driven models | `data-space`, `data-theme`, `data-space-model`, `data-color-model` switch token sets; inherit down the tree | `models.css`, `styles.js` |
| Static registration | `static tagName` + `static nameSpace` + `Class.register()`; apps can re-register under their own prefix | `withRegister` |
| Nine-slot card | Named slots `top-left` … `bottom-right` around a default slot: one layout primitive for tiles | `CardElement` |
| Spatial tiles | Pages placed on a grid; direction of travel drives the transition | `View`, `TRANSITION_DIR` |

### Web component best practices (adopt as standards)

- **Declarative Shadow DOM** (`<template shadowrootmode="open">`) for server/static-rendered components: shadow content paints before JavaScript loads. A natural fit for the MPA model and the fast-pipeline goal.
- **Lifecycle hygiene:** nothing heavy in `constructor`; set up in `connectedCallback`, tear down in `disconnectedCallback`; never throw on missing attributes.
- **Lazy property upgrade:** capture properties set before the element was defined and re-apply them on upgrade.
- **Attributes vs properties:** primitives reflect to attributes; rich data stays property-only.
- **Events:** custom events are named in kebab-case, documented, and `bubbles: true, composed: true` when meant to cross shadow roots.
- **Host styling:** every component sets `:host { display: … }` and honors `:host([hidden]) { display: none }`.
- **Accessibility through `ElementInternals`:** default ARIA role and states (`internals.role`, `internals.ariaPressed`), custom states via `CustomStateSet` (`:state(open)`), form association where relevant.
- **Focus:** `delegatesFocus` on shadow roots for composite controls; visible focus via `:focus-visible`.

### Ideas from Elix

- **Fine-grained behavior mixins** (keyboard, focus, selection, swipe, …) composed per component; validates our `with*` approach, extend it rather than invent a new model.
- **Symbol-keyed internal API:** internal methods/state live behind module-private `Symbol`s so the public surface stays small and stable.
- **State + `render(changed)`:** one `state` object, `setState()` batches updates, `render` receives which keys changed and touches only those parts of the DOM.
- **Replaceable parts ("roles"):** a component can swap a sub-element type (e.g. which button a menu uses) via a property, without subclassing.

### Ideas from Lit and friends

- **Batched async updates:** coalesce many property changes into one render per microtask.
- **Tagged-template rendering with cached parts:** parse a template once, update only dynamic holes. Candidate for our own tiny `html` helper (see Open questions).
- **Reactive controllers:** reusable behavior as an object attached to a host (`host.addController(...)`) — an alternative to mixins when behavior needs its own lifecycle or several instances.
- **Community protocols** (Web Components Community Group): **context protocol** for passing theme/config down without prop drilling; **pending-task protocol** for loading states. Implementing the protocols keeps us interoperable with Lit-based components without depending on Lit.
- **Signals** as a watch item: adopt the TC39 proposal if/when it ships natively, not via a library.

## 2. Shell: tiles and navigation

- **Site map as data.** A `sitemap.json` lists pages with grid coordinates (`{ "row": 1, "col": 0, "url": "page1-0.html", "title": "..." }`). Navigation direction is derived from coordinates, not parsed from file names.
- **Cross-document View Transitions** via CSS `@view-transition { navigation: auto; }`.
- **Direction-aware animation** via `pageswap` / `pagereveal` events and View Transition **types** (`slide-left`, `slide-up`...), replacing the current `sessionStorage` + `startViewTransition` workaround.
- **Speculation Rules** (`<script type="speculationrules">`) to prerender neighboring tiles, so navigation feels instant.
- **Overlays:** native `popover`, `<dialog>`, and CSS anchor positioning for menus and settings (already prototyped).
- `tb-link` stays a plain `<a>` underneath: works without JavaScript, middle-click and history behave normally.

## 3. Design tokens and theming

- Token namespace `--tb-*`, grouped: space (`--tb-padding`, `--tb-margin`, `--tb-gap`, `--tb-border-radius`, `--tb-line-height`...), color (`--tb-background-color`, `--tb-font-color`, `--tb-border-color`...).
- **Attribute-driven models:** `data-space="small|medium|large..."` and `data-theme="light|dark|inverse"` set tokens; they inherit down the tree, so any subtree can re-theme.
- Respect user preferences by default: `prefers-color-scheme`, `prefers-reduced-motion` (disables tile transitions), `prefers-contrast`.
- Use `light-dark()`, `color-mix()`, and relative units; no CSS preprocessor.
- **Implemented in [`theme/`](theme/README.md) (#18):** color tokens are single `light-dark()` values; `data-theme` sets only `color-scheme`; `inverse` resolves against the nearest themed ancestor via an inherited `--tb-scheme` and `@container style()` queries (Baseline since Firefox 151, May 2026; Chrome 111, Safari 18). `<tb-theme>` is the first component on plain `HTMLElement` (no Lit).
- **Space model in [`space/`](space/README.md) (#24):** `data-space` levels are multiples of `1rem` (follow the viewer's font size, ignore the parent); `smaller` / `larger` step from the parent and compose; spacing tokens in `em` resolve per element, line height unitless. `data-space-model="relative"` applies the tokens. Components inherit it (#25): `spaceModel()` never sets a font size, its `size` option is a step (`smaller` / `larger`), and authors override with `data-space` on the host. Component space tests: `components/` `npm run test:space`.
- A tokens reference page lists every token with its default.

## 4. PWA layer

- `manifest.webmanifest` per app: name, icons, `display: standalone`, theme color from tokens.
- **Service worker** (hand-written, target < 150 lines):
  - Precache the shell: core modules, styles, icons, offline page.
  - Pages: network-first with cache fallback, so content stays fresh and works offline.
  - Static assets: cache-first with versioned (fingerprinted) URLs.
  - Update flow: new worker waits; the app shows "update available" and reloads on confirm.
- Offline fallback page for uncached tiles.

## 5. Pipeline

| Stage | Approach | Target |
|-------|----------|--------|
| Dev server | Any static file server; source files served as-is | Starts < 1s, no rebuild |
| Modules | Native ES modules, bare imports via import map | No bundler in dev |
| Lint / format | One fast tool (e.g. Biome) instead of ESLint + Prettier + Babel | < 2s for the repo |
| Tests | Browser-native tests (web-test-runner, or a minimal in-browser runner) on Chromium during prototype | < 10s |
| Production | Optional: minify + fingerprint + generate SW precache list | < 5s |
| CI | Lint + test + size budget on every push | < 1 min |
| Deploy | Copy static files (GitHub Pages or similar) | Seconds |

Dev tools are allowed in the pipeline when they are fast and permissively licensed; they must never become runtime dependencies.

## 6. Repository layout (planned)

```
projects/tilesAndButtons/
  packages/
    core/         BaseElement, mixins, registration, tokens
    components/   card, button, icon, menu, theme
  apps/
    demo/         tile demo (current shell/dev)
  ARCHITECTURE.md
```

Packages link through npm workspaces for tooling only; at runtime the browser loads them through the import map.

## 7. Quality standards

- **Performance budget:** core + shell under ~10 KB gzipped; each component under ~3 KB. Enforced in CI (`checksize` exists today).
- **Accessibility:** keyboard navigation for all tiles and controls, visible focus, ARIA only where native semantics fall short.
- **Docs:** each component has a short README (attributes, events, slots, parts, tokens) and a `custom-elements.json` entry, which keeps the framework readable for people and AI tools.
- **Tests:** every mixin and component has at least one browser test.

## Migration from the current prototype

1. Fix registration naming; remove duplicate `withRegister`.
2. Rewrite `BaseElement` on `HTMLElement`; port Card, Button, Icon, Menu, Theme off Lit one at a time.
3. Replace `sessionStorage` transitions with `pagereveal` + View Transition types; move site map to JSON.
4. Restructure into `packages/` and `apps/`; remove Lit starter leftovers (Google LLC headers, `my-element`).
5. Replace ESLint + Prettier + Babel + Rollup + 11ty with the lean pipeline above.
6. Add manifest + service worker; make the demo installable and offline-capable.

## Retired

- **Formatter** (`<tb-formatter>`, `withFormatter`, `withNumberFormat`; removed in #36, 2026-11-06): an experiment, not part of the framework. Apps format numbers with `Intl.NumberFormat` directly. Recoverable from git history.

## Open questions

- Template approach: plain `<template>` cloning vs a tiny in-house tagged-template helper.
- State model: Elix-style `state` + `render(changed)` for every component, or only for complex ones?
- Composition: mixins only, or mixins plus Lit-style reactive controllers?
- Test runner: keep web-test-runner (a dev tool, fast enough) or write a minimal in-browser runner.
- Docs site: drop 11ty for plain HTML docs pages built from `custom-elements.json`?
- License: plain MIT for the public packages (decided 2026-11-24); private code such as the shell is proprietary and lives outside this repository.
