// Swipe detection, no dependencies and no element needed. See README "Gestures".
//
// Only pointerdown, pointerup and pointercancel are used: the swipe is judged once, from
// where the pointer went down to where it came up, so nothing runs on pointermove.
// A browser that takes over the gesture (a scroll) sends pointercancel, which ends it.

export const SWIPE_DEFAULTS = {
  distance: 50, // px the pointer must travel
  time: 600, // ms from down to up, at most
  dominance: 1.5, // the main axis must be this many times the other
  mouse: false, // mouse pointers are ignored unless true
  filter: null, // (pointerdown event) => false to ignore a gesture that starts there
};

export const SWIPE_EVENTS = ['pointerdown', 'pointerup', 'pointercancel'];

export class SwipeTracker {
  #start = null;

  /** `emit({direction, dx, dy})` is called once per recognized swipe. */
  constructor(emit, options) {
    this.emit = emit;
    this.options = {...SWIPE_DEFAULTS, ...options};
  }

  down(e) {
    const o = this.options;
    this.#start = null; // any new pointer, even an ignored one, ends a gesture in progress
    if (!e.isPrimary || (e.pointerType === 'mouse' && (!o.mouse || e.button !== 0))) return;
    if (o.filter && !o.filter(e)) return;
    this.#start = {id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp};
  }

  up(e) {
    const s = this.#start;
    this.#start = null;
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const [ax, ay] = [Math.abs(dx), Math.abs(dy)];
    const {distance, time, dominance} = this.options;
    if (Math.max(ax, ay) < distance || e.timeStamp - s.t > time) return;
    if (ax >= ay * dominance) this.emit({direction: dx < 0 ? 'left' : 'right', dx, dy});
    else if (ay >= ax * dominance) this.emit({direction: dy < 0 ? 'up' : 'down', dx, dy});
  }

  cancel() {
    this.#start = null;
  }

  /** Makes the tracker usable as a listener: addEventListener(type, tracker). */
  handleEvent(e) {
    if (e.type === 'pointerdown') this.down(e);
    else if (e.type === 'pointerup') this.up(e);
    else this.cancel();
  }
}

/**
 * One passive listener set on any target (typically `document`).
 * `callback({direction, dx, dy})`. Returns a function that stops listening.
 */
export function swipe(target, callback, options) {
  const tracker = new SwipeTracker(callback, options);
  for (const type of SWIPE_EVENTS) target.addEventListener(type, tracker, {passive: true});
  return () => {
    for (const type of SWIPE_EVENTS) target.removeEventListener(type, tracker);
  };
}
