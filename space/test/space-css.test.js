
import {loadCss, nest, cleanup, px, rem, near, nearWidth} from './helpers.js';

const RATIOS = {
  'xx-small': 0.6, 'x-small': 0.75, small: 0.889, medium: 1,
  large: 1.2, 'x-large': 1.5, 'xx-large': 2, 'xxx-large': 3,
};

describe('space.css', () => {
  before(loadCss);
  afterEach(cleanup);

  describe('levels are multiples of the root font size', () => {
    for (const [level, ratio] of Object.entries(RATIOS)) {
      it(`${level} = ${ratio}rem`, () => {
        near(px(nest(level), 'fontSize'), ratio * rem(), level);
      });
    }

    it('follow a change of the root font size (viewer preference / zoom)', () => {
      const el = nest('x-large');
      near(px(el, 'fontSize'), 1.5 * 16);
      document.documentElement.style.fontSize = '20px';
      near(px(el, 'fontSize'), 1.5 * 20);
    });

    it('ignore the parent: small inside xxx-large is still 0.889rem (absolute level)', () => {
      near(px(nest('xxx-large', 'small'), 'fontSize'), 0.889 * rem());
    });
  });

  describe('steps are relative to the parent and compose', () => {
    it('large > smaller = 1rem', () => {
      near(px(nest('large', 'smaller'), 'fontSize'), (1.2 / 1.2) * rem());
    });
    it('large > larger > larger = 1.2 × 1.44 rem', () => {
      near(px(nest('large', 'larger', 'larger'), 'fontSize'), 1.2 * 1.44 * rem());
    });
    it('larger under an unsized element uses the inherited size', () => {
      near(px(nest('xx-large', null, null, 'larger'), 'fontSize'), 2 * 1.2 * rem());
    });
    it('step size is a token (--tb-space-step)', () => {
      const parent = nest('medium');
      parent.style.setProperty('--tb-space-step', '2');
      const child = document.createElement('div');
      child.setAttribute('data-space', 'larger');
      parent.append(child);
      near(px(child, 'fontSize'), 2 * rem());
    });
  });

  describe('spacing follows each element’s own font size', () => {
    it('same --tb-padding: 2× font size → 2× padding', () => {
      const a = nest('medium');
      const b = nest('xx-large');
      near(px(b, 'paddingTop'), 2 * px(a, 'paddingTop'));
      near(px(a, 'paddingTop'), 0.5 * rem());
    });

    it('nested levels each resolve their own em', () => {
      const inner = nest('xx-large', 'small');
      near(px(inner.parentElement, 'paddingTop'), 0.5 * 2 * rem());
      near(px(inner, 'paddingTop'), 0.5 * 0.889 * rem());
    });

    it('gap, radius, border and outline scale too', () => {
      const el = nest('xx-large');
      el.style.display = 'flex';
      el.style.borderStyle = 'solid';
      el.style.outlineStyle = 'solid';
      const f = px(el, 'fontSize');
      near(px(el, 'columnGap'), 0.5 * f, 'gap');
      near(px(el, 'borderTopLeftRadius'), 0.25 * f, 'radius');
      nearWidth(px(el, 'borderTopWidth'), 0.0625 * f, 'border');
      nearWidth(px(el, 'outlineWidth'), 0.125 * f, 'outline');
    });

    it('outline-width uses --tb-outline-width, not padding (prototype bug)', () => {
      const el = nest('medium');
      el.style.outlineStyle = 'solid';
      el.style.setProperty('--tb-padding', '3em');
      nearWidth(px(el, 'outlineWidth'), 0.125 * rem());
    });
  });

  describe('line height', () => {
    it('child with a different size gets token × its own font size (prototype inherited a fixed length)', () => {
      const child = nest('xx-large', 'x-small');
      near(px(child, 'lineHeight'), 1.4 * 0.75 * rem());
      near(px(child.parentElement, 'lineHeight'), 1.4 * 2 * rem());
    });

    it('plain children of a sized element inherit the factor, not a length', () => {
      const parent = nest('xx-large');
      const p = document.createElement('p');
      p.style.fontSize = '10px';
      parent.append(p);
      near(px(p, 'lineHeight'), 14);
    });
  });

  describe('invalid values', () => {
    for (const bad of ['', 'huge', '12px']) {
      it(`data-space="${bad}" keeps the inherited size`, () => {
        near(px(nest('x-large', bad), 'fontSize'), 1.5 * rem());
      });
    }
  });
});
