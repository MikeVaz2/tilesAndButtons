---
tile: 0-2
title: Live demo
---

<!-- GENERATED from 03-demo.md.tpl by inline-space.mjs: edit the template, not 03-demo.md. -->
<style>
/*
 * tilesAndButtons relative space model.
 *
 * data-space on any element sets its font size; every spacing token is in em, so
 * padding, margins, gaps, radii and borders scale with the text of that subtree.
 * - Levels (xx-small … xxx-large) are multiples of 1rem: they follow the viewer's
 *   default font size and zoom, and ignore the parent.
 * - Steps (smaller | larger) move one --tb-space-step from the parent's size, so
 *   they compose: larger inside larger is 1.44×.
 */

:root {
  --tb-space-step: 1.2;
  --tb-padding: 0.5em;
  --tb-margin: 0em;
  --tb-gap: 0.5em;
  --tb-border-radius: 0.25em;
  --tb-border-width: 0.0625em;
  --tb-outline-width: 0.125em;
  --tb-line-height: 1.4; /* unitless, so each element multiplies its own font size */
  line-height: var(--tb-line-height);
}

/* Levels: CSS keyword ratios, anchored to the root font size. */
[data-space='xx-small'] { font-size: 0.6rem; }
[data-space='x-small'] { font-size: 0.75rem; }
[data-space='small'] { font-size: 0.889rem; }
[data-space='medium'] { font-size: 1rem; }
[data-space='large'] { font-size: 1.2rem; }
[data-space='x-large'] { font-size: 1.5rem; }
[data-space='xx-large'] { font-size: 2rem; }
[data-space='xxx-large'] { font-size: 3rem; }

/* Steps: relative to the parent's font size. */
[data-space='smaller'] { font-size: calc(1em / var(--tb-space-step)); }
[data-space='larger'] { font-size: calc(1em * var(--tb-space-step)); }

/* Apply the tokens. Each em resolves against this element's own font size. */
[data-space-model='relative'] {
  box-sizing: border-box;
  padding: var(--tb-padding);
  margin: var(--tb-margin);
  gap: var(--tb-gap);
  border-radius: var(--tb-border-radius);
  border-width: var(--tb-border-width);
  outline-width: var(--tb-outline-width);
  line-height: var(--tb-line-height);
}
.demo { border: solid var(--tb-border-width) var(--tb-border-color); border-radius: 0.5em; display: flex; flex-direction: column; }
.demo > .demo-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5em; justify-content: space-between; }
.demo .panes { display: grid; grid-template-columns: 1fr 1.1fr 1.3fr; align-items: start; }
.demo .pane { --tb-gap: 0.3em; display: flex; flex-direction: column; border: solid var(--tb-border-width) var(--tb-border-color); }
.demo .pane > strong { font-weight: 600; }
.demo .pick { display: flex; }
.demo .pick button { flex: 1; font: inherit; color: inherit; background: transparent; padding: 0.15em 0.4em; border: solid var(--tb-border-width) var(--tb-border-color); cursor: pointer; }
.demo .pick button[aria-pressed="true"] { background: var(--tb-hover-background); outline: solid var(--tb-outline-width) var(--tb-outline-color); outline-offset: -0.125em; }
.demo .card { --tb-gap: 0.2em; --tb-padding: 0.4em; border: solid var(--tb-border-width) var(--tb-border-color); display: flex; flex-direction: column; align-items: flex-start; background: var(--tb-hover-background); outline: solid var(--tb-outline-width) transparent; }
.demo .card.flash { animation: demo-flash 0.7s ease-out; }
@keyframes demo-flash { from { outline-color: var(--tb-outline-color); } to { outline-color: transparent; } }
@media (prefers-reduced-motion: reduce) { .demo .card.flash { animation: none; } }
.demo .card .name { font-weight: 600; }
.demo .chips { display: flex; flex-wrap: wrap; }
.demo .chips span { padding: 0.15em 0.6em; border: solid var(--tb-border-width) var(--tb-border-color); border-radius: 999px; }
.demo .card button { font: inherit; color: inherit; background: transparent; padding: 0.2em 0.9em; border: solid var(--tb-border-width) var(--tb-border-color); border-radius: var(--tb-border-radius); cursor: pointer; }
.demo .meta { color: var(--deck-muted); font-variant-numeric: tabular-nums; font-size: 0.9em; }
</style>
<script type="module">
/**
 * <tb-space>: lets the viewer make a page (or one element) smaller or larger.
 * Text and spacing scale together through the relative space model (space.css).
 *
 * Attributes: value (a level, reflected; default medium), for (id of the element to
 * size; default the document root). Persists the choice to localStorage when it can.
 * Event: tb-space-change { value, fontSize } (bubbles, composed), fontSize in px.
 */
export const LEVELS = ['xx-small', 'x-small', 'small', 'medium', 'large', 'x-large', 'xx-large', 'xxx-large'];
const DEFAULT = 'medium';
const STORAGE_KEY = 'tb-space';
const LABELS = {
  'xx-small': 'XX-Small', 'x-small': 'X-Small', small: 'Small', medium: 'Medium',
  large: 'Large', 'x-large': 'X-Large', 'xx-large': 'XX-Large', 'xxx-large': 'XXX-Large',
};
const label = (level) => LABELS[level];

const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
  },
};

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: inline-block; }
    :host([hidden]) { display: none; }
    [part='group'] { display: inline-flex; align-items: center; gap: 0.25em; padding: 0.25em; border: 1px solid var(--tb-border-color, currentColor); border-radius: 999px; }
    button { font: inherit; color: var(--tb-font-color, inherit); background: transparent; border: 0; border-radius: 999px; padding: 0.25em 0.75em; cursor: pointer; }
    button:hover:not(:disabled) { background: var(--tb-hover-background, #8884); }
    button:focus-visible { outline: 2px solid var(--tb-outline-color, Highlight); outline-offset: 2px; }
    button:disabled { opacity: 0.4; cursor: default; }
    output { min-width: 6em; text-align: center; }
  <\/style>
  <div part="group" role="group" aria-label="Text size">
    <button part="decrease" type="button" data-step="-1" aria-label="Smaller">A&minus;</button>
    <output part="value" aria-live="polite"></output>
    <button part="increase" type="button" data-step="1" aria-label="Larger">A+</button>
  </div>`;

export class SpaceElement extends HTMLElement {
  static observedAttributes = ['value'];

  constructor() {
    super();
    this.attachShadow({mode: 'open'}).append(template.content.cloneNode(true));
    this.shadowRoot.addEventListener('click', this);
  }

  get target() {
    const id = this.getAttribute('for');
    return (id && document.getElementById(id)) || document.documentElement;
  }

  get storageKey() {
    const id = this.getAttribute('for');
    return id ? `${STORAGE_KEY}:${id}` : STORAGE_KEY;
  }

  get value() {
    const v = this.getAttribute('value');
    return LEVELS.includes(v) ? v : DEFAULT;
  }

  set value(v) {
    this.setAttribute('value', LEVELS.includes(v) ? v : DEFAULT);
  }

  /** Computed font size of the target in px. */
  get fontSize() {
    return parseFloat(getComputedStyle(this.target).fontSize);
  }

  /** Move n levels (negative = smaller), clamped to the ends. */
  step(n) {
    const i = Math.min(LEVELS.length - 1, Math.max(0, LEVELS.indexOf(this.value) + n));
    this.value = LEVELS[i];
  }

  connectedCallback() {
    const stored = store.get(this.storageKey);
    if (LEVELS.includes(stored)) this.setAttribute('value', stored);
    this.#apply();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue !== newValue && this.isConnected) {
      this.#apply();
      this.dispatchEvent(
        new CustomEvent('tb-space-change', {
          bubbles: true,
          composed: true,
          detail: {value: this.value, fontSize: this.fontSize},
        })
      );
    }
  }

  handleEvent(event) {
    const button = event.target.closest?.('button[data-step]');
    if (event.type === 'click' && button && !button.disabled) {
      this.step(Number(button.dataset.step));
      store.set(this.storageKey, this.value);
    }
  }

  #apply() {
    const value = this.value;
    this.target.setAttribute('data-space', value);
    const i = LEVELS.indexOf(value);
    this.shadowRoot.querySelector('output').textContent = label(value);
    this.shadowRoot.querySelector('[data-step="-1"]').disabled = i === 0;
    this.shadowRoot.querySelector('[data-step="1"]').disabled = i === LEVELS.length - 1;
  }
}

if (!customElements.get('tb-space')) customElements.define('tb-space', SpaceElement);
const demo = document.getElementById('demo');
const px = (el) => parseFloat(getComputedStyle(el).fontSize);
const describe = (el) => `${Math.round(px(el) * 10) / 10} px · ×${(px(el) / px(el.parentElement)).toFixed(2)} of parent`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const refresh = () => {
  for (const pane of demo.querySelectorAll('.pane')) {
    const card = pane.querySelector('.card');
    pane.querySelector('.meta').innerHTML = `Card ${describe(card)}<br>Caption ${describe(card.querySelector('.caption'))}`;
  }
};
const flash = (card) => {
  if (reduced.matches) return;
  card.classList.remove('flash');
  void card.offsetWidth;
  card.classList.add('flash');
  card.addEventListener('animationend', () => card.classList.remove('flash'), {once: true});
};
demo.addEventListener('click', (e) => {
  const button = e.target.closest('.pick button');
  if (!button) return;
  const pane = button.closest('.pane');
  const card = pane.querySelector('.card');
  const step = button.dataset.step;
  if (step) card.setAttribute('data-space', step);
  else card.removeAttribute('data-space');
  for (const b of pane.querySelectorAll('.pick button')) b.setAttribute('aria-pressed', String(b === button));
  flash(card);
  refresh();
});
demo.addEventListener('tb-space-change', () => {
  for (const card of demo.querySelectorAll('.card')) flash(card);
  refresh();
});
refresh();

</script>

# Live demo

Pick a size under a card. Then try A+ on top.

<div class="demo" id="demo" data-surface="glass" data-space-model="relative">
<div class="demo-bar"><strong>GX470 parts</strong><tb-space for="demo" value="medium"></tb-space></div>
<div class="panes" data-space-model="relative">
<div class="pane" data-space-model="relative"><strong>Sidebar list</strong>
<div class="pick" role="group" aria-label="Sidebar list card size"><button type="button" data-step="smaller" aria-pressed="true">smaller</button><button type="button" aria-pressed="false">same</button><button type="button" data-step="larger" aria-pressed="false">larger</button></div>
<div class="card" data-space-model="relative" data-space="smaller"><div class="name">Busbar</div><div class="caption" data-space-model="relative" data-space="smaller">Blue Sea 2340</div>
<div class="chips" data-space-model="relative"><span>$28</span><span>In stock</span></div>
<button type="button">Add</button></div>
<div class="meta"></div></div>
<div class="pane" data-space-model="relative"><strong>Main list</strong>
<div class="pick" role="group" aria-label="Main list card size"><button type="button" data-step="smaller" aria-pressed="false">smaller</button><button type="button" aria-pressed="true">same</button><button type="button" data-step="larger" aria-pressed="false">larger</button></div>
<div class="card" data-space-model="relative"><div class="name">Busbar</div><div class="caption" data-space-model="relative" data-space="smaller">Blue Sea 2340</div>
<div class="chips" data-space-model="relative"><span>$28</span><span>In stock</span></div>
<button type="button">Add</button></div>
<div class="meta"></div></div>
<div class="pane" data-space-model="relative"><strong>Detail view</strong>
<div class="pick" role="group" aria-label="Detail view card size"><button type="button" data-step="smaller" aria-pressed="false">smaller</button><button type="button" aria-pressed="false">same</button><button type="button" data-step="larger" aria-pressed="true">larger</button></div>
<div class="card" data-space-model="relative" data-space="larger"><div class="name">Busbar</div><div class="caption" data-space-model="relative" data-space="smaller">Blue Sea 2340</div>
<div class="chips" data-space-model="relative"><span>$28</span><span>In stock</span></div>
<button type="button">Add</button></div>
<div class="meta"></div></div>
</div>
</div>
