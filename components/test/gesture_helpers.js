// Synthetic pointer events for the gesture tests.
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function pointer(target, type, x, y, init = {}) {
  const e = new PointerEvent(type, {
    bubbles: true,
    composed: true,
    pointerId: 1,
    pointerType: 'touch',
    isPrimary: true,
    clientX: x,
    clientY: y,
    ...init,
  });
  target.dispatchEvent(e);
  return e;
}

/** A complete gesture: down at `from`, up at `to`, `wait` ms later. */
export async function drag(target, from, to, {wait = 0, ...init} = {}) {
  pointer(target, 'pointerdown', from[0], from[1], init);
  if (wait) await sleep(wait);
  pointer(target, 'pointerup', to[0], to[1], init);
}

/** Records addEventListener / removeEventListener calls on any target while `fn` runs. */
export function spyListeners(targets, fn) {
  const added = [];
  const removed = [];
  const restore = [];
  for (const t of targets) {
    const add = t.addEventListener;
    const rem = t.removeEventListener;
    t.addEventListener = function (type, listener, options) {
      added.push({target: this, type, listener, options});
      return add.call(this, type, listener, options);
    };
    t.removeEventListener = function (type, listener, options) {
      removed.push({target: this, type, listener, options});
      return rem.call(this, type, listener, options);
    };
    restore.push(() => {
      delete t.addEventListener;
      delete t.removeEventListener;
    });
  }
  try {
    fn();
  } finally {
    restore.forEach((r) => r());
  }
  return {added, removed};
}
