import {expect} from '@esm-bundle/chai';
import {loadCss, os, nest, cleanup, look, contrast} from './helpers.js';

const is = (el, scheme) => expect(look(el)).to.deep.equal({scheme, colors: scheme});

describe('theme.css', () => {
  before(loadCss);
  afterEach(cleanup);
  after(() => os('light'));

  describe('auto follows the OS preference', () => {
    for (const pref of ['light', 'dark']) {
      it(`OS ${pref}: page root without data-theme → ${pref}`, async () => {
        await os(pref);
        is(document.documentElement, pref);
      });
      it(`OS ${pref}: data-theme="auto" and "" → ${pref}`, async () => {
        await os(pref);
        is(nest('auto'), pref);
        is(nest(''), pref);
      });
    }
  });

  describe('explicit light / dark ignore the OS', () => {
    for (const pref of ['light', 'dark']) {
      it(`OS ${pref}`, async () => {
        await os(pref);
        is(nest('light'), 'light');
        is(nest('dark'), 'dark');
      });
    }
  });

  describe('inverse flips its context', () => {
    it('under light → dark; under dark → light', async () => {
      await os('light');
      is(nest('light', 'inverse'), 'dark');
      is(nest('dark', 'inverse'), 'light');
    });

    it('under auto, OS dark → light; OS light → dark', async () => {
      const el = nest('auto', 'inverse');
      await os('dark');
      is(el, 'light');
      await os('light');
      is(el, 'dark');
    });

    it('under the page root (no data-theme) follows the OS', async () => {
      await os('dark');
      is(nest('inverse'), 'light');
    });

    it('context passes through unthemed elements', async () => {
      is(nest('dark', null, null, 'inverse'), 'light');
    });
  });

  describe('nesting: the nearest themed ancestor wins', () => {
    it('dark > light > inverse → dark (prototype rendered light)', () => {
      is(nest('dark', 'light', 'inverse'), 'dark');
    });
    it('light > dark > inverse → light', () => {
      is(nest('light', 'dark', 'inverse'), 'light');
    });
    it('inverse > inverse → original scheme', () => {
      is(nest('dark', 'inverse', 'inverse'), 'dark');
      is(nest('light', 'inverse', 'inverse'), 'light');
      is(nest('light', 'inverse', 'inverse', 'inverse'), 'dark');
    });
  });

  it('OS change at run time updates auto and inverse-under-auto without reload', async () => {
    await os('light');
    const auto = nest('auto');
    const inv = nest('auto', 'inverse');
    is(auto, 'light');
    is(inv, 'dark');
    await os('dark');
    is(auto, 'dark');
    is(inv, 'light');
  });

  describe('tokens', () => {
    for (const scheme of ['light', 'dark']) {
      it(`${scheme}: font vs background contrast ≥ 4.5:1, border visible`, () => {
        const s = getComputedStyle(nest(scheme));
        expect(contrast(s.color, s.backgroundColor)).to.be.at.least(4.5);
        const probe = nest(scheme);
        probe.style.borderColor = 'var(--tb-border-color)';
        // The deck palette uses a soft hairline border (about 1.5:1), so this only checks it shows.
        expect(contrast(getComputedStyle(probe).borderColor, s.backgroundColor)).to.be.at.least(1.3);
      });

      it(`${scheme}: buttons use tokens (gloss is derived from them; see glass.test.js)`, () => {
        const btn = document.createElement('button');
        nest(scheme).append(btn);
        const s = getComputedStyle(btn);
        expect(s.backgroundImage).to.not.match(/#1a1a1a|rgb\(26, 26, 26\)/);
        expect(contrast(s.color, s.backgroundColor)).to.be.at.least(4.5);
        expect(look(btn.parentElement).colors).to.equal(scheme);
      });
    }
  });

  describe('pill look (opt-in classes)', () => {
    const pill = (scheme, cls = 'pill') => {
      const btn = document.createElement('button');
      btn.className = cls;
      btn.textContent = 'Pill';
      nest(scheme).append(btn);
      return btn;
    };

    for (const scheme of ['light', 'dark']) {
      it(`${scheme}: .pill is a flat round button with a 1px token border`, () => {
        const s = getComputedStyle(pill(scheme));
        expect(s.borderTopWidth).to.equal('1px');
        expect(parseFloat(s.borderTopLeftRadius)).to.be.at.least(100);
        expect(s.backgroundImage).to.equal('none');
        expect(s.boxShadow).to.equal('none');
        expect(contrast(s.color, getComputedStyle(nest(scheme)).backgroundColor)).to.be.at.least(4.5);
      });
    }

    it('a plain button keeps the glossy look', () => {
      expect(getComputedStyle(pill('light', '')).backgroundImage).to.match(/linear-gradient/);
    });

    it('a glass pill keeps its glass surface', () => {
      const s = getComputedStyle(pill('light', 'pill glass'));
      expect(s.backdropFilter).to.match(/blur/);
      expect(s.backgroundImage).to.match(/linear-gradient/);
    });

    it('.pill-nav is a wrapping, centered row with round ends', () => {
      const nav = document.createElement('nav');
      nav.className = 'pill-nav';
      nest('light').append(nav);
      const s = getComputedStyle(nav);
      expect(s.display).to.equal('flex');
      expect(s.flexWrap).to.equal('wrap');
      expect(s.justifyContent).to.equal('center');
      expect(parseFloat(s.borderTopLeftRadius)).to.be.at.least(100);
    });
  });
});
