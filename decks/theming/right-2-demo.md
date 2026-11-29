---
tile: 2-4
title: Same component, three places
---

<style>
  .demo { display: grid; gap: 0.75rem; padding: 1rem; border-radius: 1rem; font-size: 0.85em; border: 1px solid var(--tb-border-color); }
  .demo-row { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  .demo-row > * { flex: 1 1 10rem; padding: 0.75rem 1rem; border-radius: 0.75rem; border: 1px solid var(--tb-border-color); }
  .demo-row p { margin: 0 0 0.5rem; }
  .demo-backdrop { padding: 0.75rem; border-radius: 0.75rem; background: radial-gradient(circle at 30% 50%, light-dark(#7aa7ff, #2f6fde) 0 1.3rem, transparent calc(1.3rem + 1px)), radial-gradient(circle at 72% 40%, light-dark(#c9a4ff, #8b5cf6) 0 1.5rem, transparent calc(1.5rem + 1px)); }
</style>

# Same component, three places

Switch the control inside this box to Dark.

<div class="demo" id="demo" data-theme="auto">
  <tb-theme for="demo" value="auto"></tb-theme>
  <div class="demo-row">
    <section><p><strong>Themed</strong><br />Follows its parent.</p><button type="button">Button</button></section>
    <section data-theme="inverse"><p><strong>Inverse</strong><br />Opposite of its parent.</p><button type="button">Button</button></section>
    <section data-theme="inverse"><p><strong>Inverse</strong><br />Its button is inverse too.</p><button type="button" data-theme="inverse">Button</button></section>
  </div>
  <div class="demo-row demo-backdrop"><div data-surface="glass">Glass surface</div><div data-surface="glass" data-theme="inverse">Inverse glass</div></div>
</div>
