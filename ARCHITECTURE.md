# tilesAndButtons — Architecture

A framework for building PWAs on native Custom Elements. This page covers how the packages are built and the standards they follow.

## Principles

1. **The browser is the framework.** Use web platform features before any library. A dependency must justify itself against "the platform already does this" or "we can write it in under ~100 lines". Libraries like Elix and Lit are **studied for ideas, not installed** (see Patterns).
2. **Fast feedback.** No build step in development. Edit a file, refresh, see it.
3. **Real pages, enhanced.** Every screen is a real HTML document. JavaScript enhances; it does not replace the browser's navigation, history, or rendering.
4. **Small and low-maintenance.** Fewer moving parts beats clever abstractions. Code should be readable by a person and predictable for AI tools.

## Decisions

| # | Topic | Decision |
|---|-------|----------|
| 1 | Runtime dependencies | **Zero.** Components are native Custom Elements. |
| 2 | Browser support | Current and previous major version (N-1) of Chrome, Edge, Safari, Firefox. Features outside that set are progressive enhancements. |
| 3 | App model | **Multi-page app (MPA).** Each screen is an HTML page. Navigation uses cross-document View Transitions. |
| 4 | Encapsulation | **Shadow DOM + design tokens.** Components style themselves; theming crosses the shadow boundary only through `--tb-*` custom properties and `::part()`. |
| 5 | Modules | **No build in dev.** Native ES modules + import maps. An optional production step may minify and fingerprint, never transform the code model. |

## Components

- `BaseElement extends HTMLElement`, composed from small mixins: `withRegister`, `withHandleEvent`, `withConfig`, `withSwipeGesture`.
- **Templates:** `<template>` elements and `cloneNode`. No virtual DOM.
- **Styles:** constructable stylesheets (`new CSSStyleSheet()` + `adoptedStyleSheets`), shared across instances.
- **Reactivity:** `observedAttributes` + `attributeChangedCallback`; properties reflect to attributes where it makes sense. No reactive library.
- **Events:** the `handleEvent` pattern via `withHandleEvent` (`onClick`, `onPointerDown`, …).
- **Registration:** `withRegister`. Tag = namespace + tag name, with namespace `tb-` (`card` → `tb-card`). Apps can re-register a component under their own prefix.
- **Forms:** `ElementInternals` for form-associated components.

## Patterns

Rule: **adopt the idea, write our own code.** Each borrowed pattern is reimplemented in a few dozen lines on top of the platform.

### Our own patterns

| Pattern | What it is | Where |
|---------|-----------|-------|
| `with*` mixins | One behavior per mixin, composed onto `BaseElement`: `withRegister(withHandleEvent(BaseElement))` | `components/with*.js` |
| `handleEvent` dispatch | The element is its own listener; `click` → `onClick`, `pointerdown` → `onPointerDown`. No bound closures, easy cleanup | `withHandleEvent` |
| Attribute-driven models | `data-space`, `data-theme`, `data-space-model` switch token sets and inherit down the tree | `theme/`, `space/` |
| Static registration | `static tagName` + `static nameSpace` + `Class.register()` | `withRegister` |
| Nine-slot card | Named slots `top-left` … `bottom-right` around a default slot: one layout primitive for tiles | `CardElement` |

### Web component practices we follow

- **Declarative Shadow DOM** (`<template shadowrootmode="open">`) for static-rendered components: shadow content paints before JavaScript loads.
- **Lifecycle hygiene:** nothing heavy in `constructor`; set up in `connectedCallback`, tear down in `disconnectedCallback`; never throw on missing attributes.
- **Lazy property upgrade:** capture properties set before the element was defined and re-apply them on upgrade.
- **Attributes vs properties:** primitives reflect to attributes; rich data stays property-only.
- **Events:** custom events are named in kebab-case, documented, and `bubbles: true, composed: true` when meant to cross shadow roots.
- **Host styling:** every component sets `:host { display: … }` and honors `:host([hidden]) { display: none }`.
- **Accessibility through `ElementInternals`:** default ARIA role and states, custom states via `CustomStateSet` (`:state(open)`), form association where relevant.
- **Focus:** `delegatesFocus` on shadow roots for composite controls; visible focus via `:focus-visible`.

### Ideas from Elix

- **Fine-grained behavior mixins** (keyboard, focus, selection, swipe, …) composed per component.
- **Symbol-keyed internal API:** internal methods and state live behind module-private `Symbol`s, so the public surface stays small and stable.
- **State + `render(changed)`:** one `state` object, batched updates, and a render that touches only what changed.
- **Replaceable parts:** a component can swap a sub-element type via a property, without subclassing.

### Ideas from Lit and friends

- **Batched async updates:** coalesce many property changes into one render per microtask.
- **Tagged-template rendering with cached parts:** parse a template once, update only the dynamic holes.
- **Reactive controllers:** reusable behavior as an object attached to a host, when behavior needs its own lifecycle.
- **Community protocols** (Web Components Community Group): the context protocol for passing theme and config down, and the pending-task protocol for loading states. They keep us interoperable with Lit-based components without depending on Lit.
- **Signals:** adopt the TC39 proposal if and when it ships natively, not via a library.

## Design tokens and theming

- Token namespace `--tb-*`, grouped: space (`--tb-padding`, `--tb-margin`, `--tb-gap`, `--tb-border-radius`, `--tb-line-height`, …) and color (`--tb-background-color`, `--tb-font-color`, `--tb-border-color`, …).
- **Attribute-driven models:** `data-space` and `data-theme="light|dark|inverse"` set tokens; they inherit down the tree, so any subtree can re-theme.
- Respect user preferences by default: `prefers-color-scheme`, `prefers-reduced-motion`, `prefers-contrast`. No font family is set, so text uses the reader's browser default font.
- Use `light-dark()`, `color-mix()` and relative units. No CSS preprocessor.
- **Theme ([`theme/`](theme/README.md)):** color tokens are single `light-dark()` values; `data-theme` sets only `color-scheme`; `inverse` resolves against the nearest themed ancestor via an inherited `--tb-scheme` and `@container style()` queries. `<tb-theme>` is the theme switcher.
- **Space ([`space/`](space/README.md)):** `data-space` levels are multiples of `1rem` (they follow the reader's font size); `smaller` / `larger` step from the parent and compose; spacing tokens in `em` resolve per element, line height is unitless. `data-space-model="relative"` applies the tokens. Components inherit it: authors override with `data-space` on the host.

## Quality standards

- **Performance budget (target):** each component under ~3 KB gzipped.
- **Accessibility:** keyboard navigation for all controls, visible focus, ARIA only where native semantics fall short.
- **Docs:** each package has a short README (attributes, events, slots, parts, tokens).
- **Tests:** every mixin and component has at least one browser test, run in Chromium, Firefox and WebKit.
