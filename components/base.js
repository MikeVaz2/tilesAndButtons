/**
 * @license
 * Copyright (c) 2026 Mikhail Vazhenin
 * SPDX-License-Identifier: MIT
 */

import {withRegister} from './withRegister.js';
import {withConfig} from './withConfig.js';
import {withHandleEvent} from './withHandleEvent.js';
import {withSwipeGesture} from './withSwipeGesture.js';
export {withRegister, withConfig, withHandleEvent, withSwipeGesture};

const SHEETS = Symbol('tb.sheets');

/**
 * Builds an element with the DOM API, so no markup string is ever parsed.
 * Props are set as attributes (`true` sets an empty attribute, `false` or null skips it).
 * Children are nodes or strings. Strings become text nodes.
 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props ?? {})) {
    if (value === false || value == null) continue;
    el.setAttribute(name, value === true ? '' : String(value));
  }
  el.append(...children.flat());
  return el;
}

/** One constructable stylesheet per class, built once from its own `static styles`. */
function sheetsOf(C) {
  if (!Object.hasOwn(C, SHEETS)) {
    const styles = Object.hasOwn(C, 'styles') ? [C.styles].flat() : [];
    C[SHEETS] = styles.map((s) => {
      if (typeof s !== 'string') return s;
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(s);
      return sheet;
    });
  }
  return C[SHEETS];
}

/**
 * Base for every component: registration, configuration (static config inherited
 * down the class chain, configure(), runtime applyConfig/loadConfig), a shadow root with
 * constructable stylesheets, and a small render loop. No framework, no build.
 *
 * - `static styles`: a CSS string or an array of them, adopted into the shadow root.
 * - `render()`: returns a node, an array of nodes or a string. Build nodes with `h()`. A string is
 *   text, never markup.
 * - `requestUpdate()`: renders again on the next microtask. `updateComplete` resolves after it.
 */
export class BaseElement extends withConfig(withRegister(HTMLElement)) {
  #complete = Promise.resolve(true);
  #pending = false;
  #first = false;

  constructor() {
    super();
    this.attachShadow({mode: 'open'});
    const own = [];
    // Parent styles first, so subclasses can override them.
    for (let C = this.constructor; C && C !== HTMLElement; C = Object.getPrototypeOf(C)) own.unshift(...sheetsOf(C));
    this.shadowRoot.adoptedStyleSheets = own;
  }

  get updateComplete() {
    return this.#complete;
  }

  connectedCallback() {
    super.connectedCallback?.();
    this.requestUpdate();
  }

  requestUpdate() {
    if (this.#pending) return;
    this.#pending = true;
    this.#complete = Promise.resolve().then(() => {
      this.#pending = false;
      this.#update();
      return true;
    });
  }

  #update() {
    this.shadowRoot.replaceChildren(...[this.render()].flat());
    if (!this.#first) {
      this.#first = true;
      this.firstUpdated?.();
    }
  }

  /** Override: the shadow root's content, built with `h()`. */
  render() {
    return h('slot');
  }
}
