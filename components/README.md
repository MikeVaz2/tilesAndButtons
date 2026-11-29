# @tilesbuttons/components

Small web components on a plain base class. A nine-slot `card`, a pill `button`, a config system and swipe gestures. No build step, no framework.

## Install

```
npm i @tilesbuttons/components
```

## Use

```js
import {CardElement, ButtonElement} from '@tilesbuttons/components';

CardElement.register();
ButtonElement.register();
```

```html
<tb-card><tb-button>Open</tb-button></tb-card>
```

Colors come from [`@tilesbuttons/theme`](https://www.npmjs.com/package/@tilesbuttons/theme). Docs and source: https://github.com/tilesbuttons/tilesAndButtons/tree/main/components

## Configuration

Every component built on `BaseElement` gets one built-in configuration method with two costs: **cheap** when it only uses static config, **powerful** when an app adds runtime config. Source: [`withConfig.js`](withConfig.js) (sync, always loaded) and [`configRuntime.js`](configRuntime.js) (loaded with `import()` the first time `applyConfig` / `loadConfig` runs). Showcase: [`dev/config.html`](dev/config.html) (`npx wds --root-dir .. --node-resolve --open /components/dev/config.html`). Tests: `npm run test:config`.

### Precedence (lowest → highest)

```
BaseElement.config → Button.config → app subclass.config → configure() subclass → runtime layer → element attributes
```

At each class level the runtime layer sits on top of that class's own static config, and a subclass beats its parent: **the closest class wins** (the same rule as the theme's "nearest ancestor wins"). A runtime value applied on a parent does not override a key a subclass declares itself; the runtime module logs when that happens.

### Flow 1: static (in code, inherited)

```js
class AppButton extends ButtonElement {
  static config = {surface: 'glass', labels: {ok: 'OK', cancel: 'Cancel'}};
}
class Check extends AppButton {
  static config = {space: 'larger', labels: {ok: 'Check'}}; // only its own keys
}
Check.resolvedConfig;
// → {nameSpace: 'tb-', surface: 'glass', space: 'larger', labels: {ok: 'Check', cancel: 'Cancel'}}
```

Use when a setting is part of what the component *is*. Resolved once per class, deep-frozen, cached. A static field in a subclass *replaces* the parent's field in JavaScript; `resolvedConfig` does the merge. Static config is read once: change it at runtime with `applyConfig`, not by editing `config`.

### Flow 2: dynamic (`configure()`, before registering)

```js
const GxButton = AppButton.configure({nameSpace: 'gx-', surface: 'solid'});
GxButton.resolvedConfig.surface; // 'solid'
AppButton.resolvedConfig.surface; // still 'glass': configure() returns a new subclass
```

Use when the *app* decides: its prefix, its default surface, two variants of one component on one page.

### Flow 3: runtime (after registration, e.g. fetched JSON)

```js
await AppButton.applyConfig({labels: {ok: 'Done'}}); // takes effect synchronously; resolves after elements update
await AppButton.loadConfig('/app-config.json'); // fetch + apply; resolves true, or false on failure
```

A file can target classes by full tag name; `"*"` is the base (every component):

```json
{ "*": { "surface": "solid" }, "gx-check": { "space": "medium", "labels": { "ok": "Done" } } }
```

- A change on a class reaches its subclasses and `configure()` variants, never its siblings. `"*"` is found by walking the prototype chain up to the base; tags through `customElements.get(tag)`. A tag defined later gets its part when it registers.
- Values only: `nameSpace` / `tagName` are ignored with a warning (the tag is already defined).
- Connected elements update in place: host attributes sync, `configChangedCallback(changed)` runs if defined, Lit re-renders, and a `tb-config-changed` event (bubbles, composed) carries `detail.changed`, e.g. `['labels.ok']`.
- While `loadConfig` is pending, elements have `:state(configuring)`. On failure the current values stay and a warning is logged.

### Deep merge

| Incoming value | Result |
|---|---|
| Plain object | merged key by key, any depth |
| Array, string, number, boolean | replaces |
| `null` | removes the runtime override → inherited value |
| Key not declared anywhere in the class chain | kept, with a warning |
| `__proto__`, `constructor`, `prototype` | ignored (prototype-pollution guard) |

Calls accumulate; `applyConfig(values, {replace: true})` drops the class's previous runtime layer first.

### Element attributes

Scalar keys listed in `static configAttributes` (default: `surface` → `data-surface`, `space` → `data-space`) are reflected onto the host. An attribute the author sets wins for that element; `el.config` returns the resolved config with the element's attributes on top.

### Notes

- Components use `this.internals` (lazily attached `ElementInternals`), never `attachInternals()` directly, so the base can share it.
- Registration still uses the legacy `static tagName` / `nameSpace` until #34; they are readable in `resolvedConfig`.

## Gestures

Three small files, no dependencies: [`withHandleEvent.js`](withHandleEvent.js), [`withSwipeGesture.js`](withSwipeGesture.js) and the plain core [`swipe.js`](swipe.js). Tests: `npm run test:gestures`.

### `withHandleEvent(Base)`

The element is its own listener: `addEventListener(type, this)`, so there are no bound functions to keep. One `handleEvent(event)` calls the method named `on<type>` (`onclick`, `onkeydown`, `onpointerdown`...). Listeners are added in `connectedCallback` and removed in `disconnectedCallback`.

```js
class Panel extends withHandleEvent(HTMLElement) {
  static events = ['click', {type: 'keydown', target: 'document'}];
  onclick(event) {}
  onkeydown(event) {}
}
```

`static events` lists what to listen for; each class in the chain adds its own list. An entry is a type, or `{type, target, passive, capture}`:

| Option | Default | Meaning |
|--------|---------|---------|
| `passive` | `true` | The handler cannot `preventDefault()`. Pass `false` when it must. |
| `capture` | `false` | Listen in the capture phase. |
| `target` | the element | `'document'`, `'window'`, or a function `(el) => target`, for one page-level handler. |

Note: avoid `on<type>` names you also set as DOM properties (`el.onclick = ...`); the browser would call those too.

### `withSwipeGesture(Base)`

Dispatches a bubbling `swipe` event with `detail: {direction, dx, dy}`; `direction` is `left`, `right`, `up` or `down`, the way the pointer moved.

```js
class Slide extends withHandleEvent(withSwipeGesture(HTMLElement)) {
  static swipe = {distance: 80}; // options, all optional
}
slide.addEventListener('swipe', (e) => go(e.detail.direction));
```

It works alone (the element then adds its own three passive listeners) and composed with `withHandleEvent` in either order (`withHandleEvent(withSwipeGesture(Base))` or `withSwipeGesture(withHandleEvent(Base))`), where the pointer events come through `handleEvent` next to the element's other events.

Only `pointerdown`, `pointerup` and `pointercancel` are used, all passive. Nothing runs on `pointermove`: the swipe is judged once, from the down point to the up point. Only the primary pointer counts; a second finger cancels the gesture. A browser scroll or pan ends in `pointercancel`, so a normal scroll is never a swipe. To receive vertical swipes on a touch screen, the element needs `touch-action` that leaves vertical panning to you (for example `pinch-zoom`); horizontal swipes work with `pan-y`.

| Option | Default | Meaning |
|--------|---------|---------|
| `distance` | `50` | Pixels the pointer must travel. |
| `time` | `600` | Milliseconds from down to up, at most. |
| `dominance` | `1.5` | The main axis must be this many times the other; diagonals are ignored. |
| `mouse` | `false` | Mouse pointers are ignored unless `true`. |
| `filter` | none | `(pointerdown event) => boolean`; return `false` to ignore a gesture that starts there. |

### `swipe(target, callback, options)`

The same detection without an element: one set of passive listeners on any target, typically `document` for a whole page. Returns a function that stops listening. tilesDeck uses this.

```js
import {swipe} from './swipe.js';
const stop = swipe(document, ({direction, dx, dy}) => console.log(direction), {distance: 80});
```

## Develop

Run `npm test` in this folder. The tests run in real browsers with web-test-runner.

## Releasing

Releases are made from the maintainers' main repository. Open a PR here. Maintainers handle changesets and versions.
