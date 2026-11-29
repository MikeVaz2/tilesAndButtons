// Explicit, flexible registration (#34). Runs with web-test-runner.register.config.js.
import {expect} from '@esm-bundle/chai';
import {CardElement, ButtonElement} from '../index.js';

describe('registration', () => {
  it('importing the module defines nothing', () => {
    expect(customElements.get('tb-card')).to.equal(undefined);
    expect(customElements.get('tb-button')).to.equal(undefined);
  });

  it('register() defines tb-<tagName>', () => {
    ButtonElement.register();
    expect(customElements.get('tb-button')).to.equal(ButtonElement);
    expect(customElements.get('tb-tb-button')).to.equal(undefined);
  });

  it('register(name) defines that name, also when the class is already defined', () => {
    CardElement.register('gx-card');
    CardElement.register();
    const Sub = CardElement.register('gx-card-two');
    expect(customElements.get('gx-card')).to.equal(CardElement);
    expect(customElements.get('tb-card')).to.not.equal(undefined);
    expect(customElements.get('gx-card-two')).to.equal(Sub);
    expect(document.createElement('gx-card-two')).to.be.instanceOf(CardElement);
    expect(document.createElement('tb-card')).to.be.instanceOf(CardElement);
  });

  it('a taken name warns and does not throw', () => {
    const warns = [];
    const orig = console.warn;
    console.warn = (...a) => warns.push(a.join(' '));
    try {
      ButtonElement.register('tb-button');
    } finally {
      console.warn = orig;
    }
    expect(warns.some((w) => w.includes('tb-button already defined'))).to.equal(true);
  });

  it('no tb-tb-* or tb--* tag is defined', () => {
    for (const tag of ['tb-tb-button', 'tb-tb-card', 'tb--button', 'tb--card']) {
      expect(customElements.get(tag)).to.equal(undefined);
    }
  });
});
