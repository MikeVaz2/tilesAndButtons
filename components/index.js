/**
 * @license
 * Copyright (c) 2026 Mikhail Vazhenin
 * SPDX-License-Identifier: MIT
 */

import {BaseElement, withRegister, withConfig, h} from './base.js';
import {colorModel, spaceModel} from './styles.js';

export {BaseElement, withRegister, withConfig, h};

/**
 * A nine-slot card. One layout primitive for tiles: a thumbnail, a short name, actions.
 *
 * @slot - The center of the card
 * @slot top-left, top, top-right, left, right, bottom-left, bottom, bottom-right
 * @csspart root - The grid that holds the slots
 */
export class CardElement extends BaseElement {
  static styles = `
    :host,
    [data-root],
    ::slotted(*) {
      ${spaceModel()}
      ${colorModel()}
    }
    :host {
      display: block;
    }
  `;
  static tagName = 'card';

  render() {
    const slot = (name) => h('slot', {name});
    return h(
      'div',
      {'data-root': true, part: 'root'},
      slot('top-left'),
      slot('top'),
      slot('top-right'),
      slot('left'),
      slot(),
      slot('right'),
      slot('bottom-left'),
      slot('bottom'),
      slot('bottom-right'),
    );
  }
}

/**
 * A button. The look comes from the theme tokens: a pill, a 1px border, the accent on
 * hover, focus and press. data-surface="glass" on the host gives the glass surface.
 * Size comes from the space model (one step above its context).
 *
 * @slot - The label
 * @slot icon - An icon before the label
 * @csspart button - The inner button
 */
export class ButtonElement extends BaseElement {
  static styles = `
    :host {
      ${spaceModel({size: 'larger'})}
      ${colorModel()}
      display: inline-block;
      padding: 0;
      border: 0;
      background: none;
      --tb-border-radius: 999px;
    }
    button {
      display: inline-flex;
      align-items: center;
      gap: 0.4em;
      box-sizing: border-box;
      width: 100%;
      padding: 0.45em 1em;
      border: 1px solid var(--tb-border-color, currentColor);
      border-radius: 999px;
      background: transparent;
      color: var(--tb-font-color, inherit);
      font: inherit;
      cursor: pointer;
    }
    button:hover,
    button:focus-visible {
      color: var(--tb-accent-color, var(--tb-glow-color, var(--tb-hover-color, inherit)));
      border-color: var(--tb-accent-color, var(--tb-glow-color, var(--tb-hover-border-color, currentColor)));
    }
    button:focus-visible {
      outline: 2px solid var(--tb-outline-color, currentColor);
      outline-offset: 2px;
    }
    button:active {
      background: var(--tb-hover-background, transparent);
    }
    :host([data-surface='glass']) button {
      border-color: transparent;
    }
    :host([disabled]) button {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `;
  static tagName = 'button';

  static get observedAttributes() {
    return ['disabled'];
  }

  attributeChangedCallback() {
    this.requestUpdate();
  }

  render() {
    return h(
      'button',
      {part: 'button', type: 'button', disabled: this.hasAttribute('disabled')},
      h('slot', {name: 'icon'}),
      h('slot'),
    );
  }
}
