import {expect} from '@esm-bundle/chai';
import {sendKeys} from '@web/test-runner-commands';
import {loadCss, os, cleanup} from './helpers.js';
import {ThemeElement} from '../theme.js';

const root = document.documentElement;

function mount(attrs = {}) {
  const el = document.createElement('tb-theme');
  el.classList.add('fixture');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  return el;
}
const radio = (el, value) => el.shadowRoot.querySelector(`input[value="${value}"]`);
const pick = (el, value) => {
  radio(el, value).click();
};
const nextEvent = (el) => new Promise((r) => el.addEventListener('tb-theme-change', r, {once: true}));

describe('<tb-theme>', () => {
  before(loadCss);
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });
  after(() => os('light'));

  it('is defined as tb-theme', () => {
    expect(customElements.get('tb-theme')).to.equal(ThemeElement);
  });

  it('renders Auto / Light / Dark as a labelled radio group, auto checked by default', () => {
    const el = mount();
    const group = el.shadowRoot.querySelector('fieldset');
    expect(group.querySelector('legend').textContent).to.equal('Theme');
    const labels = [...group.querySelectorAll('label')].map((l) => l.textContent.trim());
    expect(labels).to.deep.equal(['Auto', 'Light', 'Dark']);
    expect(radio(el, 'auto').checked).to.equal(true);
    expect(el.value).to.equal('auto');
    expect(root.getAttribute('data-theme')).to.equal('auto');
  });

  it('choosing an option sets data-theme on the page root, reflects value, persists', () => {
    const el = mount();
    pick(el, 'dark');
    expect(root.getAttribute('data-theme')).to.equal('dark');
    expect(el.getAttribute('value')).to.equal('dark');
    expect(localStorage.getItem('tb-theme')).to.equal('dark');
  });

  it('for="<id>" themes that element instead of the root', () => {
    const box = document.createElement('div');
    box.id = 'panel';
    box.className = 'fixture';
    document.body.append(box);
    const el = mount({for: 'panel'});
    pick(el, 'light');
    expect(box.getAttribute('data-theme')).to.equal('light');
    expect(root.hasAttribute('data-theme')).to.equal(false);
    expect(localStorage.getItem('tb-theme:panel')).to.equal('light');
  });

  it('restores the stored value on load', () => {
    localStorage.setItem('tb-theme', 'dark');
    const el = mount();
    expect(el.value).to.equal('dark');
    expect(radio(el, 'dark').checked).to.equal(true);
    expect(root.getAttribute('data-theme')).to.equal('dark');
  });

  it('invalid stored value → auto', () => {
    localStorage.setItem('tb-theme', 'purple');
    const el = mount();
    expect(el.value).to.equal('auto');
    expect(root.getAttribute('data-theme')).to.equal('auto');
  });

  it('invalid value attribute or property → auto', () => {
    const el = mount({value: 'neon'});
    expect(el.value).to.equal('auto');
    el.value = 'sepia';
    expect(el.getAttribute('value')).to.equal('auto');
  });

  it('works when localStorage throws', () => {
    const {getItem, setItem} = Storage.prototype;
    Storage.prototype.getItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    Storage.prototype.setItem = Storage.prototype.getItem;
    try {
      const el = mount();
      expect(el.value).to.equal('auto');
      pick(el, 'dark');
      expect(root.getAttribute('data-theme')).to.equal('dark');
    } finally {
      Object.assign(Storage.prototype, {getItem, setItem});
    }
  });

  it('fires tb-theme-change with value and resolved scheme (bubbles, composed)', async () => {
    await os('light');
    const el = mount();
    let event = nextEvent(document);
    pick(el, 'dark');
    let e = await event;
    expect(e.bubbles && e.composed).to.equal(true);
    expect(e.detail).to.deep.equal({value: 'dark', scheme: 'dark'});

    event = nextEvent(el);
    pick(el, 'auto');
    expect((await event).detail).to.deep.equal({value: 'auto', scheme: 'light'});
  });

  it('in auto, an OS change fires tb-theme-change with the new scheme', async () => {
    await os('light');
    const el = mount();
    const event = nextEvent(el);
    await os('dark');
    expect((await event).detail).to.deep.equal({value: 'auto', scheme: 'dark'});
  });

  it('is operable by keyboard (arrow keys move the choice)', async () => {
    const el = mount();
    radio(el, 'auto').focus();
    await sendKeys({press: 'ArrowRight'});
    expect(el.value).to.equal('light');
    expect(root.getAttribute('data-theme')).to.equal('light');
    await sendKeys({press: 'ArrowRight'});
    expect(el.value).to.equal('dark');
  });
});
