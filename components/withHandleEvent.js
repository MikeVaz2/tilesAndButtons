// The element is its own listener (`addEventListener(type, this)`): one handleEvent(event)
// calls `on<type>` (onclick, onpointerdown, ...). No bound functions to keep or remove.
// See README "Gestures".
//
//   class X extends withHandleEvent(HTMLElement) {
//     static events = ['click', {type: 'keydown', target: 'document'}];
//     onclick(event) {}
//     onkeydown(event) {}
//   }
//
// Entries are a type or {type, target, passive, capture}. Passive is the default, so a
// handler cannot preventDefault(); pass `passive: false` when it must. `target` is
// 'document', 'window', a function returning the target, or omitted (the element).
// Each class adds its own `static events`; the lists of the whole class chain are used.

const targetOf = (el, target) =>
  target === 'document' ? document : target === 'window' ? window : typeof target === 'function' ? target(el) : el;

export function withHandleEvent(Base) {
  return class HandleEvent extends Base {
    #added = [];

    handleEvent(event) {
      this[`on${event.type}`]?.(event);
    }

    connectedCallback() {
      super.connectedCallback?.();
      if (this.#added.length) return;
      for (let C = this.constructor; C && C !== HTMLElement; C = Object.getPrototypeOf(C)) {
        if (!Object.hasOwn(C, 'events')) continue;
        for (const entry of C.events) {
          const {type, target, passive = true, capture = false} = typeof entry === 'string' ? {type: entry} : entry;
          const t = targetOf(this, target);
          t.addEventListener(type, this, {passive, capture});
          this.#added.push([t, type, capture]);
        }
      }
    }

    disconnectedCallback() {
      super.disconnectedCallback?.();
      for (const [t, type, capture] of this.#added) t.removeEventListener(type, this, {capture});
      this.#added = [];
    }
  };
}
