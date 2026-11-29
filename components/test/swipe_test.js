import {expect} from '@esm-bundle/chai';
import {swipe} from '../swipe.js';
import {drag, pointer} from './gesture_helpers.js';

describe('swipe(): direction detection', () => {
  let box;
  let seen;
  let stop;
  beforeEach(() => {
    box = document.createElement('div');
    document.body.append(box);
    seen = [];
    stop = swipe(box, (d) => seen.push(d));
  });
  afterEach(() => {
    stop();
    box.remove();
  });

  const cases = {
    left: [[200, 100], [100, 100]],
    right: [[100, 100], [200, 100]],
    up: [[100, 200], [100, 100]],
    down: [[100, 100], [100, 200]],
  };
  for (const [direction, [from, to]] of Object.entries(cases)) {
    it(`reports ${direction}`, async () => {
      await drag(box, from, to);
      expect(seen).to.have.length(1);
      expect(seen[0].direction).to.equal(direction);
      expect(seen[0].dx).to.equal(to[0] - from[0]);
      expect(seen[0].dy).to.equal(to[1] - from[1]);
    });
  }

  it('ignores a move below the distance threshold', async () => {
    await drag(box, [100, 100], [130, 100]);
    expect(seen).to.have.length(0);
  });

  it('ignores a diagonal with no dominant direction', async () => {
    await drag(box, [100, 100], [180, 170]);
    expect(seen).to.have.length(0);
  });

  it('ignores a gesture that took too long', async () => {
    stop();
    stop = swipe(box, (d) => seen.push(d), {time: 30});
    await drag(box, [100, 100], [200, 100], {wait: 80});
    expect(seen).to.have.length(0);
  });

  it('ignores a pointercancel (the browser took over, e.g. a scroll)', async () => {
    pointer(box, 'pointerdown', 100, 100);
    pointer(box, 'pointercancel', 100, 200);
    pointer(box, 'pointerup', 100, 200);
    expect(seen).to.have.length(0);
  });

  it('ignores a second pointer, and ends the gesture in progress', async () => {
    pointer(box, 'pointerdown', 100, 100);
    pointer(box, 'pointerdown', 150, 100, {pointerId: 2, isPrimary: false});
    pointer(box, 'pointerup', 200, 100);
    expect(seen).to.have.length(0);
    await drag(box, [100, 100], [200, 100], {pointerId: 2, isPrimary: false});
    expect(seen).to.have.length(0);
  });

  it('ignores the mouse unless enabled', async () => {
    await drag(box, [100, 100], [200, 100], {pointerType: 'mouse', button: 0});
    expect(seen).to.have.length(0);
    stop();
    stop = swipe(box, (d) => seen.push(d), {mouse: true});
    await drag(box, [100, 100], [200, 100], {pointerType: 'mouse', button: 0});
    expect(seen.map((d) => d.direction)).to.deep.equal(['right']);
  });

  it('honors custom distance and the filter', async () => {
    stop();
    stop = swipe(box, (d) => seen.push(d), {distance: 10, filter: (e) => e.clientY < 150});
    await drag(box, [100, 100], [120, 100]);
    expect(seen).to.have.length(1);
    await drag(box, [100, 200], [120, 200]);
    expect(seen).to.have.length(1);
  });

  it('works on document, with one set of passive listeners, and stops on request', async () => {
    const added = [];
    const orig = document.addEventListener;
    document.addEventListener = function (type, listener, options) {
      added.push({type, options});
      return orig.call(this, type, listener, options);
    };
    let off;
    const got = [];
    try {
      off = swipe(document, (d) => got.push(d));
    } finally {
      delete document.addEventListener;
    }
    expect(added.map((a) => a.type)).to.deep.equal(['pointerdown', 'pointerup', 'pointercancel']);
    expect(added.every((a) => a.options.passive === true)).to.equal(true);
    await drag(box, [100, 100], [200, 100]);
    expect(got).to.have.length(1);
    off();
    await drag(box, [100, 100], [200, 100]);
    expect(got).to.have.length(1);
  });
});
