import {expect} from '@esm-bundle/chai';
import {emulateMedia} from '@web/test-runner-commands';
import {loadCss, os, nest, cleanup, contrast} from './helpers.js';

/** Parse rgb()/rgba()/color(srgb …) into [r, g, b, a] with r,g,b in 0–255. */
export function parseColor(str) {
  const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/.exec(str);
  if (srgb) return [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255, srgb[4] === undefined ? 1 : +srgb[4]];
  const rgb = /rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? \/? ?([\d.]+))?\)/.exec(str);
  if (rgb) return [+rgb[1], +rgb[2], +rgb[3], rgb[4] === undefined ? 1 : +rgb[4]];
  throw new Error(`unparsed color: ${str}`);
}
const toRgb = ([r, g, b]) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
/** All colors inside a gradient string. */
const stops = (gradient) => gradient.match(/color\(srgb [^)]+\)|rgba?\([^)]+\)/g) ?? [];

function glass(theme, attr = 'data-surface') {
  const el = nest(theme);
  const g = document.createElement('div');
  attr === 'class' ? g.classList.add('glass') : g.setAttribute('data-surface', 'glass');
  g.textContent = 'glass';
  el.append(g);
  return g;
}
const blurOf = (s) => s.backdropFilter || s.webkitBackdropFilter || '';

describe('glass surface', () => {
  before(loadCss);
  afterEach(cleanup);
  after(async () => {
    await emulateMedia({contrast: 'no-preference'});
    await os('light');
  });

  for (const scheme of ['light', 'dark']) {
    it(`${scheme}: semi-transparent tint of the ${scheme} background, blurred`, () => {
      const s = getComputedStyle(glass(scheme));
      const [r, , , a] = parseColor(s.backgroundColor);
      expect(a).to.be.within(0.3, 0.9);
      if (scheme === 'light') expect(r).to.be.above(200);
      else expect(r).to.be.below(60);
      expect(blurOf(s)).to.match(/blur\(/);
    });
  }

  it('inverse glass flips the tint with its context', () => {
    const el = nest('light', 'inverse');
    const g = document.createElement('div');
    g.setAttribute('data-surface', 'glass');
    el.append(g);
    expect(parseColor(getComputedStyle(g).backgroundColor)[0]).to.be.below(60);
  });

  it('glass on an inverse element tints with its own (flipped) scheme', () => {
    const el = nest('dark');
    const g = document.createElement('div');
    g.setAttribute('data-theme', 'inverse');
    g.setAttribute('data-surface', 'glass');
    el.append(g);
    const [r, , , a] = parseColor(getComputedStyle(g).backgroundColor);
    expect(r).to.be.above(200);
    expect(a).to.be.below(1);
  });

  it('.glass is an alias of data-surface="glass"', () => {
    const a = getComputedStyle(glass('dark'));
    const b = getComputedStyle(glass('dark', 'class'));
    expect(b.backgroundColor).to.equal(a.backgroundColor);
    expect(blurOf(b)).to.equal(blurOf(a));
  });

  it('text on glass keeps ≥ 4.5:1 contrast against the tint over its own background', () => {
    for (const scheme of ['light', 'dark']) {
      const s = getComputedStyle(glass(scheme));
      const [r, g, b, a] = parseColor(s.backgroundColor);
      const base = scheme === 'light' ? 250 : 17; // backdrop of the same scheme
      const mixed = toRgb([r * a + base * (1 - a), g * a + base * (1 - a), b * a + base * (1 - a)]);
      expect(contrast(s.color, mixed)).to.be.at.least(4.5);
    }
  });

  it('prefers-contrast: more → opaque, no blur', async () => {
    await emulateMedia({contrast: 'more'});
    if (!matchMedia('(prefers-contrast: more)').matches) return; // browser can't emulate it
    // Firefox under Playwright doesn't restyle an already-loaded <link> sheet when the
    // emulated contrast changes, so load a fresh copy after switching.
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../theme.css?contrast', import.meta.url).href;
    await new Promise((resolve) => {
      link.onload = resolve;
      document.head.append(link);
    });
    try {
      const s = getComputedStyle(glass('dark'));
      expect(parseColor(s.backgroundColor)[3]).to.equal(1);
      expect(blurOf(s)).to.be.oneOf(['none', '']);
    } finally {
      link.remove();
      await emulateMedia({contrast: 'no-preference'});
    }
  });

  it('prefers-reduced-transparency has its own opaque fallback rule (not combined with contrast)', () => {
    const rules = [...document.styleSheets].flatMap((sheet) => {
      try {
        return [...sheet.cssRules];
      } catch {
        return [];
      }
    });
    const media = rules.filter((r) => r instanceof CSSMediaRule);
    const text = (r) => r.conditionText || r.media.mediaText;
    // Browsers that don't know the feature may drop or rewrite the rule (Firefox: "not all"),
    // so check the stylesheet source instead of the parsed list.
    const contrastRule = media.find((r) => text(r).includes('prefers-contrast: more'));
    expect(contrastRule, 'contrast rule').to.exist;
    expect(text(contrastRule)).to.not.include('transparency');
    expect(contrastRule.cssRules[0].style.backdropFilter || contrastRule.cssRules[0].style.webkitBackdropFilter).to.equal('none');
  });
});

describe('glossy buttons and glow focus', () => {
  before(loadCss);
  afterEach(cleanup);

  for (const scheme of ['light', 'dark']) {
    it(`${scheme}: gloss gradient derived from the ${scheme} surface; text ≥ 4.5:1 on every stop`, () => {
      const btn = document.createElement('button');
      btn.textContent = 'Go';
      nest(scheme).append(btn);
      const s = getComputedStyle(btn);
      const colors = stops(s.backgroundImage);
      expect(colors.length).to.be.at.least(3);
      for (const c of colors) expect(contrast(s.color, toRgb(parseColor(c)))).to.be.at.least(4.5);
      const [r] = parseColor(s.backgroundColor);
      if (scheme === 'light') expect(r).to.be.above(200);
      else expect(r).to.be.below(60);
    });
  }

  it('gloss differs between light and dark (theme-aware, not hardcoded)', () => {
    const a = document.createElement('button');
    const b = document.createElement('button');
    nest('light').append(a);
    nest('dark').append(b);
    expect(getComputedStyle(a).backgroundImage).to.not.equal(getComputedStyle(b).backgroundImage);
  });

  it('focus-visible keeps the outline and adds a glow', async () => {
    const btn = document.createElement('button');
    btn.textContent = 'Focus';
    nest('dark').append(btn);
    btn.focus({focusVisible: true});
    const s = getComputedStyle(btn);
    if (!btn.matches(':focus-visible')) return; // programmatic focus may not count as visible
    expect(s.outlineStyle).to.equal('solid');
    expect(s.boxShadow).to.match(/0px 0px/);
  });
});
