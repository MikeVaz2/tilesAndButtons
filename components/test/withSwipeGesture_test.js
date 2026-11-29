import {expect} from '@esm-bundle/chai';
import {withHandleEvent} from '../withHandleEvent.js';
import {withSwipeGesture} from '../withSwipeGesture.js';
import {drag, pointer, spyListeners} from './gesture_helpers.js';

let n = 0;
const define = (C) => {
  customElements.define(`sw-test-${++n}`, C);
  return new C();
};

const variants = {
  'alone': () => withSwipeGesture(HTMLElement),
  'withHandleEvent(withSwipeGesture(Base))': () => withHandleEvent(withSwipeGesture(HTMLElement)),
  'withSwipeGesture(withHandleEvent(Base))': () => withSwipeGesture(withHandleEvent(HTMLElement)),
};

for (const [name, make] of Object.entries(variants)) {
  describe(`withSwipeGesture: ${name}`, () => {
    let el;
    let seen;
    beforeEach(() => {
      el = define(class extends make() {});
      seen = [];
      el.addEventListener('swipe', (e) => seen.push(e));
      document.body.append(el);
    });
    afterEach(() => el.remove());

    for (const [direction, from, to] of [
      ['left', [200, 100], [100, 100]],
      ['right', [100, 100], [200, 100]],
      ['up', [100, 200], [100, 100]],
      ['down', [100, 100], [100, 200]],
    ]) {
      it(`dispatches a bubbling swipe ${direction}`, async () => {
        const onBody = [];
        const grab = (e) => onBody.push(e.detail.direction);
        document.body.addEventListener('swipe', grab);
        await drag(el, from, to);
        document.body.removeEventListener('swipe', grab);
        expect(seen).to.have.length(1);
        expect(seen[0].bubbles).to.equal(true);
        expect(seen[0].detail.direction).to.equal(direction);
        expect(onBody).to.deep.equal([direction]);
      });
    }

    it('ignores short, multi-pointer and mouse gestures', async () => {
      await drag(el, [100, 100], [120, 100]);
      pointer(el, 'pointerdown', 100, 100);
      pointer(el, 'pointerdown', 100, 100, {pointerId: 2, isPrimary: false});
      pointer(el, 'pointerup', 200, 100);
      await drag(el, [100, 100], [200, 100], {pointerType: 'mouse', button: 0});
      expect(seen).to.have.length(0);
    });

    it('uses passive pointer listeners', () => {
      const other = define(class extends make() {});
      const {added} = spyListeners([other], () => document.body.append(other));
      const mine = added.filter((a) => a.target === other && a.type.startsWith('pointer'));
      expect(mine.map((a) => a.type)).to.have.members(['pointerdown', 'pointerup', 'pointercancel']);
      expect(mine.every((a) => a.options.passive === true)).to.equal(true);
      other.remove();
    });

    it('stops listening on disconnect', async () => {
      el.remove();
      await drag(el, [200, 100], [100, 100]);
      expect(seen).to.have.length(0);
      document.body.append(el);
      await drag(el, [200, 100], [100, 100]);
      expect(seen).to.have.length(1);
    });
  });
}

describe('withSwipeGesture: options', () => {
  it('reads static swipe options', async () => {
    const el = define(
      class extends withSwipeGesture(HTMLElement) {
        static swipe = {distance: 10};
      },
    );
    const seen = [];
    el.addEventListener('swipe', (e) => seen.push(e.detail.direction));
    document.body.append(el);
    await drag(el, [100, 100], [115, 100]);
    expect(seen).to.deep.equal(['right']);
    el.remove();
  });
});
