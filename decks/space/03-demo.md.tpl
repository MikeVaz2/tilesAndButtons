---
tile: 0-2
title: Live demo
---

<!-- GENERATED from 03-demo.md.tpl by inline-space.mjs: edit the template, not 03-demo.md. -->
<style>
/*SPACE_CSS*/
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
/*SPACE_JS*/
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
