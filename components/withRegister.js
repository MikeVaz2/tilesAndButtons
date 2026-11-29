export function capitalize(word) {
    if (word.length === 0) {
        return ""; // Handle empty strings
    }
    return word.charAt(0).toUpperCase() + word.slice(1);
}

const DEFINED = Symbol('defined');

export function withRegister(Base) {
    return class Register extends Base {
        constructor() {
            super();
        }

        static nameSpace = 'tb-';
        static register(tagName) {
            tagName = tagName ?? `${this.nameSpace}${this.tagName}`
            if (!tagName) {
                throw `Tag name required`
            }

            if (!window?.customElements) {
                throw `Invalid environment`;
            }

            const registry = window.customElements;
            if (registry.get(tagName)) {
                console.warn(`Custom element ${tagName} already defined`);
                return registry.get(tagName);
            }
            // One constructor cannot be defined under two names.
            const Ctor = Object.hasOwn(this, DEFINED) ? class extends this {} : this;
            registry.define(tagName, Ctor);
            this[DEFINED] = true;
            return Ctor;
        }
    }
}
