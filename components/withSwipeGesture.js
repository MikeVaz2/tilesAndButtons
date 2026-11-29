// Adds a bubbling `swipe` event (detail: {direction, dx, dy}) to an element.
// See README "Gestures". Options: `static swipe = {distance, time, dominance, mouse, filter}`.
//
// Alone, the element listens for itself. Composed with withHandleEvent (in either order),
// the pointer events arrive through its handleEvent, together with the element's other events.
import {SwipeTracker, SWIPE_EVENTS} from './swipe.js';

export function withSwipeGesture(Base) {
  return class SwipeGesture extends Base {
    static events = SWIPE_EVENTS;
    static swipe = {};
    #tracker = null;
    #own = false;

    connectedCallback() {
      super.connectedCallback?.();
      this.#tracker ??= new SwipeTracker(
        (detail) => this.dispatchEvent(new CustomEvent('swipe', {bubbles: true, detail})),
        this.constructor.swipe,
      );
      // No handleEvent in the chain: listen directly (tracker as the listener object).
      if (!this.handleEvent && !this.#own) {
        this.#own = true;
        for (const type of SWIPE_EVENTS) this.addEventListener(type, this.#tracker, {passive: true});
      }
    }

    disconnectedCallback() {
      super.disconnectedCallback?.();
      this.#tracker?.cancel();
      if (!this.#own) return;
      this.#own = false;
      for (const type of SWIPE_EVENTS) this.removeEventListener(type, this.#tracker);
    }

    onpointerdown(e) {
      this.#tracker?.down(e);
    }
    onpointerup(e) {
      this.#tracker?.up(e);
    }
    onpointercancel() {
      this.#tracker?.cancel();
    }
  };
}
