// Configuration pattern (#35): static, dynamic (configure) and runtime (applyConfig / loadConfig).
import {expect} from '@esm-bundle/chai';
import {ButtonElement, CardElement} from '../index.js';
import {findBase} from '../withConfig.js';

const Base = findBase(ButtonElement);
let n = 0;
const tag = (p = 'cfg') => `${p}-t${++n}`;
const define = (C, name = tag()) => (customElements.define(name, C), name);

async function mount(markup) {
  const host = document.createElement('div');
  host.className = 'fixture';
  host.innerHTML = markup;
  document.body.append(host);
  await Promise.all([...host.querySelectorAll('*')].map((el) => el.updateComplete));
  return host;
}

function captureConsole() {
  const logs = {warn: [], info: []};
  const orig = {warn: console.warn, info: console.info};
  console.warn = (...a) => logs.warn.push(a.join(' '));
  console.info = (...a) => logs.info.push(a.join(' '));
  logs.restore = () => Object.assign(console, orig);
  return logs;
}

class AppButton extends ButtonElement {
  static config = {tagName: 'app-button', surface: 'glass', labels: {ok: 'OK', cancel: 'Cancel'}, steps: [1, 2]};
}
class CheckButton extends AppButton {
  static config = {tagName: 'check', space: 'larger'};
}
class OtherButton extends AppButton {
  static config = {tagName: 'other'};
}
const APP = define(AppButton);
const CHECK = define(CheckButton);
const OTHER = define(OtherButton);

afterEach(async () => {
  document.querySelectorAll('.fixture').forEach((f) => f.remove());
  for (const C of [Base, ButtonElement, AppButton, CheckButton, OtherButton]) await C.applyConfig({}, {replace: true});
});

describe('static config (inherited down the chain)', () => {
  it('a subclass inherits keys it does not set; its own keys win', () => {
    const c = CheckButton.resolvedConfig;
    expect(c).to.include({nameSpace: 'tb-', tagName: 'check', surface: 'glass', space: 'larger'});
    expect(c.labels).to.deep.equal({ok: 'OK', cancel: 'Cancel'});
  });

  it('nested objects merge along the chain', () => {
    class Labelled extends AppButton {
      static config = {labels: {ok: 'Done'}};
    }
    expect(Labelled.resolvedConfig.labels).to.deep.equal({ok: 'Done', cancel: 'Cancel'});
  });

  it('legacy static tagName / nameSpace are visible in config', () => {
    expect(CardElement.resolvedConfig).to.include({nameSpace: 'tb-', tagName: 'card'});
  });

  it('is deep-frozen and cached per class', () => {
    const c = AppButton.resolvedConfig;
    expect(Object.isFrozen(c)).to.equal(true);
    expect(Object.isFrozen(c.labels)).to.equal(true);
    expect(Object.isFrozen(c.steps)).to.equal(true);
    expect(AppButton.resolvedConfig).to.equal(c);
  });
});

describe('configure() (dynamic subclass)', () => {
  it('returns a new subclass and leaves the original untouched', () => {
    const before = AppButton.resolvedConfig;
    const Gx = AppButton.configure({nameSpace: 'gx-', surface: 'solid'});
    expect(Gx.prototype).to.be.instanceOf(AppButton);
    expect(Gx.resolvedConfig).to.include({nameSpace: 'gx-', surface: 'solid', tagName: 'app-button'});
    expect(AppButton.resolvedConfig).to.equal(before);
    expect(AppButton.resolvedConfig.nameSpace).to.equal('tb-');
  });

  it('two configure() results are independent', () => {
    const A = AppButton.configure({labels: {ok: 'A'}});
    const B = AppButton.configure({labels: {ok: 'B'}});
    expect(A.resolvedConfig.labels.ok).to.equal('A');
    expect(B.resolvedConfig.labels.ok).to.equal('B');
    expect(A.resolvedConfig.labels.cancel).to.equal('Cancel');
  });
});

describe('element attributes', () => {
  it('override config for that element only', async () => {
    const f = await mount(`<${APP} id="a"></${APP}><${APP} id="b" data-surface="solid"></${APP}>`);
    const a = f.querySelector('#a');
    const b = f.querySelector('#b');
    expect(a.getAttribute('data-surface')).to.equal('glass'); // reflected from config
    expect(b.getAttribute('data-surface')).to.equal('solid'); // author wins
    expect(a.config.surface).to.equal('glass');
    expect(b.config.surface).to.equal('solid');
  });
});

describe('applyConfig() (runtime, after registration)', () => {
  it('updates connected elements of the class and its subclasses, not siblings', async () => {
    const f = await mount(`<${APP}></${APP}><${CHECK}></${CHECK}><${OTHER}></${OTHER}>`);
    const [app, check, other] = f.children;
    const events = [];
    f.addEventListener('tb-config-changed', (e) => events.push([e.target.localName, e.detail.changed]));

    await CheckButton.applyConfig({surface: 'solid', labels: {ok: 'Done'}});
    expect(check.getAttribute('data-surface')).to.equal('solid');
    expect(app.getAttribute('data-surface')).to.equal('glass');
    expect(other.getAttribute('data-surface')).to.equal('glass');
    expect(events).to.deep.equal([[CHECK, ['surface', 'labels.ok']]]);

    events.length = 0;
    await AppButton.applyConfig({labels: {cancel: 'Back'}});
    expect(events.map((e) => e[0]).sort()).to.deep.equal([APP, CHECK, OTHER].sort());
    expect(events[0][1]).to.deep.equal(['labels.cancel']);
  });

  it('takes effect synchronously; recomputes only for the class and its subclasses', () => {
    const app = AppButton.resolvedConfig;
    const other = OtherButton.resolvedConfig;
    const check = CheckButton.resolvedConfig;
    CheckButton.applyConfig({labels: {ok: 'Now'}});
    expect(CheckButton.resolvedConfig.labels.ok).to.equal('Now');
    expect(CheckButton.resolvedConfig).to.not.equal(check);
    expect(OtherButton.resolvedConfig).to.equal(other); // sibling untouched
    expect(AppButton.resolvedConfig).to.equal(app); // parent untouched
    AppButton.applyConfig({labels: {ok: 'Parent'}});
    expect(OtherButton.resolvedConfig).to.not.equal(other); // ancestor change reaches it
  });

  it('closest class wins: a base runtime value does not override a key a subclass declares', async () => {
    const logs = captureConsole();
    try {
      await mount(`<${CHECK}></${CHECK}>`);
      await Base.applyConfig({space: 'small', surface: 'solid'});
      expect(CheckButton.resolvedConfig.space).to.equal('larger'); // declared by CheckButton
      expect(OtherButton.resolvedConfig.surface).to.equal('glass'); // declared by AppButton
      expect(Base.resolvedConfig.space).to.equal('small');
      expect(logs.info.some((l) => l.includes('"space"') && l.includes('shadowed'))).to.equal(true);
    } finally {
      logs.restore();
    }
  });

  it('nameSpace / tagName are ignored with a warning', async () => {
    const logs = captureConsole();
    try {
      await AppButton.applyConfig({nameSpace: 'zz-', tagName: 'zz', surface: 'solid'});
      expect(AppButton.resolvedConfig).to.include({nameSpace: 'tb-', tagName: 'app-button', surface: 'solid'});
      expect(logs.warn.some((l) => l.includes('nameSpace, tagName ignored'))).to.equal(true);
    } finally {
      logs.restore();
    }
  });
});

describe('deep merge', () => {
  it('objects merge, arrays and primitives replace', () => {
    AppButton.applyConfig({labels: {ok: 'Yes'}, steps: [9], surface: 'solid'});
    const c = AppButton.resolvedConfig;
    expect(c.labels).to.deep.equal({ok: 'Yes', cancel: 'Cancel'});
    expect(c.steps).to.deep.equal([9]);
    expect(c.surface).to.equal('solid');
  });

  it('null removes the override (back to the inherited value)', () => {
    AppButton.applyConfig({labels: {ok: 'Yes'}});
    AppButton.applyConfig({labels: {ok: null}});
    expect(AppButton.resolvedConfig.labels.ok).to.equal('OK');
  });

  it('unknown keys are kept with a warning', async () => {
    const logs = captureConsole();
    try {
      await AppButton.applyConfig({labelz: {ok: 'x'}, labels: {okk: 'y'}});
      expect(AppButton.resolvedConfig.labelz).to.deep.equal({ok: 'x'});
      expect(logs.warn.some((l) => l.includes('"labelz"'))).to.equal(true);
      expect(logs.warn.some((l) => l.includes('"labels.okk"'))).to.equal(true);
    } finally {
      logs.restore();
    }
  });

  it('__proto__ / constructor / prototype keys are ignored', async () => {
    const evil = JSON.parse('{"__proto__": {"polluted": 1}, "labels": {"constructor": {"x": 1}, "prototype": 2}}');
    const logs = captureConsole();
    try {
      await AppButton.applyConfig(evil);
    } finally {
      logs.restore();
    }
    expect(logs.warn.some((l) => l.includes('"__proto__" ignored'))).to.equal(true);
    expect(logs.warn.some((l) => l.includes('kept'))).to.equal(false);
    expect({}.polluted).to.equal(undefined);
    expect(Object.hasOwn(AppButton.resolvedConfig, '__proto__')).to.equal(false);
    expect(Object.hasOwn(AppButton.resolvedConfig.labels, 'constructor')).to.equal(false);
    expect(Object.hasOwn(AppButton.resolvedConfig.labels, 'prototype')).to.equal(false);
  });

  it('calls accumulate; replace: true drops the previous runtime layer', () => {
    AppButton.applyConfig({surface: 'solid'});
    AppButton.applyConfig({labels: {ok: 'Yes'}});
    expect(AppButton.resolvedConfig).to.include({surface: 'solid'});
    AppButton.applyConfig({labels: {ok: 'Only'}}, {replace: true});
    expect(AppButton.resolvedConfig.surface).to.equal('glass');
    expect(AppButton.resolvedConfig.labels.ok).to.equal('Only');
  });
});

describe('loadConfig() (fetched JSON)', () => {
  const url = (name) => new URL(`./fixtures/${name}`, import.meta.url).href;

  it('applies a plain config file to the class', async () => {
    const f = await mount(`<${APP}></${APP}>`);
    expect(await AppButton.loadConfig(url('plain.json'))).to.equal(true);
    expect(AppButton.resolvedConfig).to.include({surface: 'solid'});
    expect(AppButton.resolvedConfig.labels.ok).to.equal('Done');
    expect(f.firstElementChild.getAttribute('data-surface')).to.equal('solid');
  });

  it('a tag map: "*" reaches the base, tags resolve through customElements.get', async () => {
    const map = {'*': {space: 'small'}, [OTHER]: {labels: {ok: 'Other'}}};
    expect(await CardElement.loadConfig(map)).to.equal(true);
    expect(Base.resolvedConfig.space).to.equal('small');
    expect(CardElement.resolvedConfig.space).to.equal('small');
    expect(OtherButton.resolvedConfig.labels.ok).to.equal('Other');
    expect(AppButton.resolvedConfig.labels.ok).to.equal('OK');
  });

  it('a tag defined after the config loaded gets its part on registration', async () => {
    const logs = captureConsole();
    const late = tag('late');
    try {
      await AppButton.loadConfig({[late]: {labels: {ok: 'Late'}}});
      expect(logs.info.some((l) => l.includes(late))).to.equal(true);
    } finally {
      logs.restore();
    }
    class Late extends AppButton {}
    customElements.define(late, Late);
    await customElements.whenDefined(late);
    await new Promise((r) => setTimeout(r));
    expect(Late.resolvedConfig.labels.ok).to.equal('Late');
    await Late.applyConfig({}, {replace: true});
  });

  it('a failed fetch keeps static values, warns, resolves false', async () => {
    const logs = captureConsole();
    try {
      expect(await AppButton.loadConfig(url('missing.json'))).to.equal(false);
      expect(AppButton.resolvedConfig.surface).to.equal('glass');
      expect(logs.warn.some((l) => l.includes('loadConfig failed'))).to.equal(true);
    } finally {
      logs.restore();
    }
  });

  it('sets the "configuring" state while pending', async () => {
    const f = await mount(`<${APP}></${APP}>`);
    const el = f.firstElementChild;
    const origFetch = globalThis.fetch;
    let release;
    globalThis.fetch = () => new Promise((r) => (release = () => r(new Response('{"surface":"solid"}'))));
    expect(fetch).to.not.equal(origFetch, 'fetch stub installed');
    try {
      const pending = AppButton.loadConfig('/slow.json');
      for (let i = 0; !release && i < 100; i++) await new Promise((r) => setTimeout(r, 5)); // until fetch is issued
      expect(el.internals.states.has('configuring')).to.equal(true);
      release();
      await pending;
      expect(el.internals.states.has('configuring')).to.equal(false);
      expect(el.getAttribute('data-surface')).to.equal('solid');
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
