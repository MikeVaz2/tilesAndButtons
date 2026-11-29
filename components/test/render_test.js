// tb-button and tb-card render without Lit (#108). Runs with web-test-runner.render.config.js.
import {expect} from '@esm-bundle/chai';
import {CardElement, ButtonElement, h} from '../index.js';

CardElement.register();
const CARD = 'tb-card';
ButtonElement.register();
const BUTTON = 'tb-button';

async function mount(markup) {
  const host = document.createElement('div');
  host.className = 'fixture';
  host.innerHTML = markup;
  document.body.append(host);
  await Promise.all([...host.querySelectorAll('*')].map((el) => el.updateComplete));
  return host;
}

describe('native components', () => {
  afterEach(() => document.querySelectorAll('.fixture').forEach((f) => f.remove()));

  it('registers tb-button and tb-card (no tb-tb-button)', () => {
    expect(BUTTON).to.equal('tb-button');
    expect(CARD).to.equal('tb-card');
    expect(customElements.get('tb-tb-button')).to.equal(undefined);
  });

  it('a button renders an inner button with a label slot and an icon slot', async () => {
    const f = await mount(`<${BUTTON}><svg slot="icon" width="8" height="8"></svg>Go</${BUTTON}>`);
    const el = f.querySelector(BUTTON);
    const inner = el.shadowRoot.querySelector('button[part="button"]');
    expect(inner).to.not.equal(null);
    expect(el.shadowRoot.querySelector('slot[name="icon"]').assignedElements()).to.have.length(1);
    expect(el.shadowRoot.querySelector('slot:not([name])').assignedNodes()[0].textContent).to.equal('Go');
  });

  it('a button is a pill with a 1px border', async () => {
    const f = await mount(`<${BUTTON}>Go</${BUTTON}>`);
    const cs = getComputedStyle(f.querySelector(BUTTON).shadowRoot.querySelector('button'));
    // The CSS says 1px (index.js). Firefox reports the border snapped down to a whole device
    // pixel using the OS display scale, even though window.devicePixelRatio reads 1: on Windows
    // at 125% scaling the computed value is 0.8px (1 device px). So accept 1 device px up to 1px.
    const width = parseFloat(cs.borderTopWidth);
    expect(width).to.be.within(0.75, 1);
    expect(parseFloat(cs.borderTopLeftRadius)).to.be.above(100);
  });

  it('the disabled attribute disables the inner button', async () => {
    const f = await mount(`<${BUTTON}>Go</${BUTTON}>`);
    const el = f.querySelector(BUTTON);
    el.setAttribute('disabled', '');
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('button').disabled).to.equal(true);
    el.removeAttribute('disabled');
    await el.updateComplete;
    expect(el.shadowRoot.querySelector('button').disabled).to.equal(false);
  });

  it('a card has nine slots and routes named children to them', async () => {
    const f = await mount(`<${CARD}><b slot="top-left">a</b><i slot="bottom">b</i><p>c</p></${CARD}>`);
    const el = f.querySelector(CARD);
    expect(el.shadowRoot.querySelectorAll('slot')).to.have.length(9);
    expect(el.shadowRoot.querySelector('slot[name="top-left"]').assignedElements()[0].tagName).to.equal('B');
    expect(el.shadowRoot.querySelector('slot[name="bottom"]').assignedElements()[0].tagName).to.equal('I');
    expect(el.shadowRoot.querySelector('slot:not([name])').assignedElements()[0].tagName).to.equal('P');
  });

  it('a string from render() is text, never markup', async () => {
    class Plain extends CardElement {
      render() {
        return '<img src=x onerror="window.pwned=1">';
      }
    }
    customElements.define('x-plain', Plain);
    const f = await mount('<x-plain></x-plain>');
    const el = f.querySelector('x-plain');
    expect(el.shadowRoot.querySelector('img')).to.equal(null);
    expect(el.shadowRoot.textContent).to.equal('<img src=x onerror="window.pwned=1">');
  });

  it('requestUpdate renders again and updateComplete waits for it', async () => {
    class Counter extends CardElement {
      n = 0;
      render() {
        return h('span', {}, String(this.n));
      }
    }
    customElements.define('x-counter', Counter);
    const f = await mount('<x-counter></x-counter>');
    const el = f.querySelector('x-counter');
    expect(el.shadowRoot.textContent).to.equal('0');
    el.n = 3;
    el.requestUpdate();
    await el.updateComplete;
    expect(el.shadowRoot.textContent).to.equal('3');
  });
});
