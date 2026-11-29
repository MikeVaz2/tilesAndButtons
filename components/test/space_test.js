// Components inherit the relative space model (#25). Runs with web-test-runner.space.config.js.
import {expect} from '@esm-bundle/chai';
import {CardElement, ButtonElement} from '../index.js';

CardElement.register();
const CARD = 'tb-card';
ButtonElement.register();
const BUTTON = 'tb-button';
const REM = 16;

function loadSpaceCss() {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../../space/space.css', import.meta.url).href;
    link.onload = resolve;
    link.onerror = reject;
    document.head.append(link);
  });
}

async function mount(markup) {
  const host = document.createElement('div');
  host.className = 'fixture';
  host.innerHTML = markup;
  document.body.append(host);
  await Promise.all([...host.querySelectorAll(`${CARD}, ${BUTTON}`)].map((el) => el.updateComplete));
  return host;
}

const px = (el, prop = 'fontSize') => parseFloat(getComputedStyle(el)[prop]);
const near = (a, b, msg = '') => {
  if (Math.abs(a - b) > 0.05) throw new Error(`${msg} expected ${a} ≈ ${b}`);
};

describe('components inherit the space model', () => {
  before(loadSpaceCss);
  afterEach(() => {
    document.querySelectorAll('.fixture').forEach((f) => f.remove());
    document.documentElement.removeAttribute('data-space');
  });

  it('registers tb-card', () => {
    expect(CARD).to.equal('tb-card');
  });

  it('a card inherits its parent size (was reset to 16px)', async () => {
    const f = await mount(`<div data-space="x-large"><${CARD}><p>text</p></${CARD}></div>`);
    near(px(f.querySelector(CARD)), 1.5 * REM, 'card');
  });

  it('slotted content inherits too (was reset by ::slotted(*))', async () => {
    const f = await mount(`<div data-space="x-large"><${CARD}><p>text</p></${CARD}></div>`);
    near(px(f.querySelector('p')), 1.5 * REM, 'slotted p');
  });

  it('nested cards inherit through each other', async () => {
    const f = await mount(`<div data-space="xx-large"><${CARD}><${CARD} id="inner"><p>deep</p></${CARD}></${CARD}></div>`);
    near(px(f.querySelector('#inner')), 2 * REM, 'inner card');
    near(px(f.querySelector('p')), 2 * REM, 'deep p');
  });

  it('data-space on a card works (level and step)', async () => {
    const f = await mount(`<div data-space="large"><${CARD} data-space="small"><p>a</p></${CARD}><${CARD} data-space="larger"><p>b</p></${CARD}></div>`);
    const [small, larger] = f.querySelectorAll(CARD);
    near(px(small), 0.889 * REM, 'small card');
    near(px(larger), 1.2 * 1.2 * REM, 'larger card');
  });

  it('page-level size (<tb-space> on the root) reaches card content', async () => {
    const f = await mount(`<${CARD}><p>text</p></${CARD}>`);
    document.documentElement.setAttribute('data-space', 'large');
    near(px(f.querySelector('p')), 1.2 * REM, 'p in card');
  });

  it('card spacing uses the em tokens at the card’s own size', async () => {
    const f = await mount(`<div data-space="xx-large"><${CARD}><p>text</p></${CARD}></div>`);
    near(px(f.querySelector(CARD), 'paddingTop'), 0.5 * 2 * REM, 'padding');
  });

  it('a button is one step larger than its context (spaceModel applied at :host)', async () => {
    const f = await mount(`<div data-space="x-large"><${BUTTON}>Go</${BUTTON}></div>`);
    near(px(f.querySelector(BUTTON)), 1.5 * 1.2 * REM, 'button');
  });

  it('data-space on a button overrides its built-in step', async () => {
    const f = await mount(`<div data-space="x-large"><${BUTTON} data-space="small">Go</${BUTTON}></div>`);
    near(px(f.querySelector(BUTTON)), 0.889 * REM, 'button');
  });

  it('outline width uses --tb-outline-width, not padding', async () => {
    const f = await mount(`<div data-space="medium"><${CARD} style="outline-style: solid; --tb-padding: 3em"><p>x</p></${CARD}></div>`);
    const w = px(f.querySelector(CARD), 'outlineWidth');
    expect(Math.abs(w - 0.125 * REM)).to.be.below(1 / devicePixelRatio + 0.01);
  });
});
