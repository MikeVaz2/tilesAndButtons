// Cheap path (#35): static config only — no runtime module, no listeners, one resolve per class.
// Runs in its own page (separate file), before anything calls applyConfig/loadConfig.
import {expect} from '@esm-bundle/chai';

describe('configuration: cheap path', () => {
  it('static-only use loads no runtime module, adds no listeners, resolves once per class', async () => {
    const added = [];
    const orig = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, ...rest) {
      added.push(type);
      return orig.call(this, type, ...rest);
    };
    try {
      const {ButtonElement} = await import('../index.js');
      class CheapButton extends ButtonElement {
        static config = {surface: 'glass', labels: {ok: 'OK'}};
      }
      customElements.define('cheap-button', CheapButton);
      const Variant = CheapButton.configure({labels: {ok: 'Go'}});
      customElements.define('cheap-variant', Variant);

      const host = document.createElement('div');
      host.innerHTML = '<cheap-button></cheap-button><cheap-variant></cheap-variant>';
      document.body.append(host);
      await Promise.all([...host.children].map((el) => el.updateComplete));

      const first = CheapButton.resolvedConfig;
      expect(CheapButton.resolvedConfig).to.equal(first); // same object: computed once
      expect(Variant.resolvedConfig.labels.ok).to.equal('Go');
      expect(host.firstElementChild.getAttribute('data-surface')).to.equal('glass');

      const runtimeLoaded = performance
        .getEntriesByType('resource')
        .some((e) => e.name.includes('configRuntime.js'));
      expect(runtimeLoaded, 'configRuntime.js loaded').to.equal(false);
      expect(added, 'listeners added').to.deep.equal([]);
      host.remove();
    } finally {
      EventTarget.prototype.addEventListener = orig;
    }
  });
});
