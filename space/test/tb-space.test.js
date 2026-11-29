import {expect} from '@esm-bundle/chai';
import {sendKeys} from '@web/test-runner-commands';
import {loadCss, cleanup, near} from './helpers.js';
import {SpaceElement, LEVELS} from '../space.js';

const root = document.documentElement;

function mount(attrs = {}) {
  const el = document.createElement('tb-space');
  el.classList.add('fixture');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  return el;
}
const part = (el, name) => el.shadowRoot.querySelector(`[part="${name}"]`);
const nextEvent = (el) => new Promise((r) => el.addEventListener('tb-space-change', r, {once: true}));

describe('<tb-space>', () => {
  before(loadCss);
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('is defined as tb-space', () => {
    expect(customElements.get('tb-space')).to.equal(SpaceElement);
  });

  it('renders a labelled group: decrease, current level, increase; medium by default', () => {
    const el = mount();
    expect(part(el, 'group').getAttribute('role')).to.equal('group');
    expect(part(el, 'group').getAttribute('aria-label')).to.equal('Text size');
    expect(part(el, 'value').textContent).to.equal('Medium');
    expect(part(el, 'value').getAttribute('aria-live')).to.equal('polite');
    expect(part(el, 'decrease').getAttribute('aria-label')).to.equal('Smaller');
    expect(part(el, 'increase').getAttribute('aria-label')).to.equal('Larger');
    expect(root.getAttribute('data-space')).to.equal('medium');
  });

  it('increase / decrease step one level, set the target, reflect value, persist', () => {
    const el = mount();
    part(el, 'increase').click();
    expect(el.value).to.equal('large');
    expect(el.getAttribute('value')).to.equal('large');
    expect(root.getAttribute('data-space')).to.equal('large');
    expect(localStorage.getItem('tb-space')).to.equal('large');
    near(parseFloat(getComputedStyle(root).fontSize), 1.2 * 16);
    part(el, 'decrease').click();
    part(el, 'decrease').click();
    expect(el.value).to.equal('small');
    expect(part(el, 'value').textContent).to.equal('Small');
  });

  it('buttons are disabled at the ends and stepping clamps', () => {
    const el = mount({value: 'xx-small'});
    expect(part(el, 'decrease').disabled).to.equal(true);
    el.step(-5);
    expect(el.value).to.equal('xx-small');
    el.value = 'xxx-large';
    expect(part(el, 'increase').disabled).to.equal(true);
    expect(part(el, 'decrease').disabled).to.equal(false);
    el.step(3);
    expect(el.value).to.equal(LEVELS.at(-1));
  });

  it('for="<id>" sizes that element instead of the root', () => {
    const box = document.createElement('div');
    box.id = 'panel';
    box.className = 'fixture';
    document.body.append(box);
    const el = mount({for: 'panel'});
    part(el, 'increase').click();
    expect(box.getAttribute('data-space')).to.equal('large');
    expect(root.hasAttribute('data-space')).to.equal(false);
    expect(localStorage.getItem('tb-space:panel')).to.equal('large');
  });

  it('restores the stored value on load', () => {
    localStorage.setItem('tb-space', 'x-large');
    const el = mount();
    expect(el.value).to.equal('x-large');
    expect(root.getAttribute('data-space')).to.equal('x-large');
  });

  it('invalid stored value, attribute, or property → medium', () => {
    localStorage.setItem('tb-space', 'gigantic');
    const el = mount({value: '12px'});
    expect(el.value).to.equal('medium');
    el.value = 'huge';
    expect(el.getAttribute('value')).to.equal('medium');
  });

  it('works when localStorage throws', () => {
    const {getItem, setItem} = Storage.prototype;
    Storage.prototype.getItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Storage.prototype.setItem = Storage.prototype.getItem;
    try {
      const el = mount();
      part(el, 'increase').click();
      expect(root.getAttribute('data-space')).to.equal('large');
    } finally {
      Object.assign(Storage.prototype, {getItem, setItem});
    }
  });

  it('fires tb-space-change with value and computed font size (bubbles, composed)', async () => {
    const el = mount();
    const event = nextEvent(document);
    part(el, 'increase').click();
    const e = await event;
    expect(e.bubbles && e.composed).to.equal(true);
    expect(e.detail.value).to.equal('large');
    near(e.detail.fontSize, 1.2 * 16);
  });

  it('is operable by keyboard (Tab to a button, Enter / Space)', async () => {
    const el = mount();
    part(el, 'increase').focus();
    await sendKeys({press: 'Enter'});
    expect(el.value).to.equal('large');
    await sendKeys({press: 'Space'});
    expect(el.value).to.equal('x-large');
    part(el, 'decrease').focus();
    await sendKeys({press: 'Enter'});
    expect(el.value).to.equal('large');
  });
});
