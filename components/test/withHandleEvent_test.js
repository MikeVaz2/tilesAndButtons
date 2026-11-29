import {expect} from '@esm-bundle/chai';
import {withHandleEvent} from '../withHandleEvent.js';
import {spyListeners} from './gesture_helpers.js';

let n = 0;
const tag = () => `he-test-${++n}`;

describe('withHandleEvent', () => {
  it('routes events through handleEvent to on<type> methods, element as listener', () => {
    const calls = [];
    class X extends withHandleEvent(HTMLElement) {
      static events = ['click', 'keydown'];
      onclick() {
        calls.push('click');
      }
      onkeydown(e) {
        calls.push(e.type);
      }
    }
    customElements.define(tag(), X);
    const el = new X();
    const {added} = spyListeners([el], () => document.body.append(el));
    expect(added.map((a) => a.type)).to.deep.equal(['click', 'keydown']);
    expect(added.every((a) => a.listener === el)).to.equal(true);
    el.click();
    el.dispatchEvent(new KeyboardEvent('keydown'));
    el.dispatchEvent(new Event('keyup')); // no handler, no error
    expect(calls).to.deep.equal(['click', 'keydown']);
    el.remove();
  });

  it('listeners are passive by default; options can override; capture is honored', () => {
    class X extends withHandleEvent(HTMLElement) {
      static events = ['click', {type: 'keydown', passive: false}, {type: 'focusin', capture: true}];
    }
    customElements.define(tag(), X);
    const el = new X();
    const {added} = spyListeners([el], () => document.body.append(el));
    const by = Object.fromEntries(added.map((a) => [a.type, a.options]));
    expect(by.click).to.deep.equal({passive: true, capture: false});
    expect(by.keydown).to.deep.equal({passive: false, capture: false});
    expect(by.focusin).to.deep.equal({passive: true, capture: true});
    el.remove();
  });

  it('removes its listeners on disconnect and re-adds them on reconnect', () => {
    let clicks = 0;
    class X extends withHandleEvent(HTMLElement) {
      static events = ['click', {type: 'focusin', capture: true}];
      onclick() {
        clicks++;
      }
    }
    customElements.define(tag(), X);
    const el = new X();
    document.body.append(el);
    const {removed} = spyListeners([el], () => el.remove());
    expect(removed.map((r) => r.type)).to.have.members(['click', 'focusin']);
    expect(removed.find((r) => r.type === 'focusin').options.capture).to.equal(true);
    el.click();
    expect(clicks).to.equal(0);
    document.body.append(el);
    el.click();
    expect(clicks).to.equal(1);
    el.remove();
  });

  it('supports another target (document, window, function) and cleans it up', () => {
    const seen = [];
    class X extends withHandleEvent(HTMLElement) {
      static events = [
        {type: 'tb-doc', target: 'document'},
        {type: 'tb-win', target: 'window'},
        {type: 'tb-fn', target: () => document.body},
      ];
      handleEvent(e) {
        seen.push(`${e.type}:${e.currentTarget === this ? 'self' : 'other'}`);
      }
    }
    customElements.define(tag(), X);
    const el = new X();
    document.body.append(el);
    document.dispatchEvent(new Event('tb-doc'));
    window.dispatchEvent(new Event('tb-win'));
    document.body.dispatchEvent(new Event('tb-fn'));
    expect(seen.length).to.equal(3);
    el.remove();
    document.dispatchEvent(new Event('tb-doc'));
    window.dispatchEvent(new Event('tb-win'));
    document.body.dispatchEvent(new Event('tb-fn'));
    expect(seen.length).to.equal(3);
  });

  it('collects static events along the class chain', () => {
    const calls = [];
    class A extends withHandleEvent(HTMLElement) {
      static events = ['click'];
      onclick() {
        calls.push('a');
      }
    }
    class B extends A {
      static events = ['dblclick'];
      ondblclick() {
        calls.push('b');
      }
    }
    customElements.define(tag(), B);
    const el = new B();
    document.body.append(el);
    el.click();
    el.dispatchEvent(new MouseEvent('dblclick'));
    expect(calls).to.deep.equal(['a', 'b']);
    el.remove();
  });
});
