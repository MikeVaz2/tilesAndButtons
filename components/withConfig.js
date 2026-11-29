// Configuration pattern for the base component (#35). See README "Configuration".
//
// Cheap path (this file, synchronous): `static config` per class, merged down the
// prototype chain, frozen and cached; `configure()` returns a configured subclass.
// Powerful path (configRuntime.js, loaded with import() on first use): change
// notification, warnings, shadowing logs, `loadConfig()` with fetched JSON.
//
// Precedence, lowest → highest, per class level (closest class wins):
//   parent resolved → own static config → own runtime layer → element attributes

const IS_BASE = Symbol('tb.configBase'); // marks the class withConfig() creates
const RUNTIME = Symbol('tb.runtimeConfig'); // a class's own runtime layer
const CACHE = Symbol('tb.configCache'); // a class's own resolved cache
const WRITTEN = Symbol('tb.configWritten'); // attribute values an element wrote from config
const INTERNALS = Symbol('tb.internals');
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']); // prototype-pollution guard
const NAME_KEYS = ['nameSpace', 'tagName']; // fixed once the element is defined
const ROOT = Object.freeze({}); // the base's parent: one object, so its cache holds

/** Connected elements built on withConfig; read only when runtime config is applied. */
export const connected = new Set();
/** Classes whose config has been resolved (for shadowing reports). */
export const known = new Set();

export const isPlainObject = (v) =>
  v !== null &&
  typeof v === 'object' &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

const copy = (v) => (Array.isArray(v) ? v.map(copy) : isPlainObject(v) ? deepMerge({}, v) : v);

/** Objects merge key by key at any depth; arrays and primitives replace. */
export function deepMerge(base, over) {
  const out = {...base};
  for (const key of Object.keys(over)) {
    if (BLOCKED.has(key)) continue;
    const v = over[key];
    out[key] = isPlainObject(v) && isPlainObject(out[key]) ? deepMerge(out[key], v) : copy(v);
  }
  return out;
}

/** Runtime layers accumulate; `null` removes an override (back to the inherited value). */
function mergeLayer(layer, over) {
  const out = {...layer};
  for (const key of Object.keys(over)) {
    if (BLOCKED.has(key)) continue;
    const v = over[key];
    if (v === null) {
      delete out[key];
    } else if (isPlainObject(v)) {
      const merged = mergeLayer(isPlainObject(out[key]) ? out[key] : {}, v);
      if (Object.keys(merged).length) out[key] = merged;
      else delete out[key];
    } else {
      out[key] = copy(v);
    }
  }
  return out;
}

function deepFreeze(v) {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.values(v).forEach(deepFreeze);
    Object.freeze(v);
  }
  return v;
}

/** A class's own static config, plus legacy `static tagName` / `nameSpace` (until #34). */
export function ownStatic(C) {
  const own = Object.hasOwn(C, 'config') && isPlainObject(C.config) ? {...C.config} : {};
  for (const key of NAME_KEYS) {
    if (!(key in own) && Object.hasOwn(C, key) && typeof C[key] === 'string') own[key] = C[key];
  }
  return own;
}

export const isBase = (C) => Object.hasOwn(C, IS_BASE);

/** Walks a class up to its withConfig base. */
export function findBase(C) {
  for (let c = C; c && c !== HTMLElement; c = Object.getPrototypeOf(c)) if (isBase(c)) return c;
  return undefined;
}

function resolve(C) {
  const parent = isBase(C) ? ROOT : resolve(Object.getPrototypeOf(C));
  const rt = Object.hasOwn(C, RUNTIME) ? C[RUNTIME] : undefined;
  const cache = Object.hasOwn(C, CACHE) ? C[CACHE] : undefined;
  if (cache && cache.parent === parent && cache.rt === rt) return cache.value;
  const value = deepFreeze(deepMerge(deepMerge(parent, ownStatic(C)), rt ?? {}));
  C[CACHE] = {parent, rt, value};
  known.add(C);
  return value;
}

/** Reflects scalar config keys listed in `configAttributes` onto the host; author attributes win. */
export function syncConfigAttributes(el) {
  const map = el.constructor.configAttributes ?? {};
  const cfg = el.constructor.resolvedConfig;
  for (const [key, attr] of Object.entries(map)) {
    const cur = el.getAttribute(attr);
    const mine = el[WRITTEN]?.[key];
    if (cur !== null && cur !== mine) {
      if (el[WRITTEN]) delete el[WRITTEN][key]; // the author set it: theirs from now on
      continue;
    }
    const want = cfg[key];
    if (want === undefined || want === null || typeof want === 'object') {
      if (cur !== null) el.removeAttribute(attr);
      if (el[WRITTEN]) delete el[WRITTEN][key];
      continue;
    }
    const s = String(want);
    if (cur !== s) el.setAttribute(attr, s);
    (el[WRITTEN] ??= {})[key] = s;
  }
}

const runtime = () => import('./configRuntime.js');

export function withConfig(Base) {
  return class Config extends Base {
    static [IS_BASE] = true;

    /** Each class declares only its own keys; resolvedConfig merges the chain. */
    static config = {nameSpace: 'tb-'};

    /** Scalar config keys that reflect to host attributes (attributes win per element). */
    static configAttributes = {surface: 'data-surface', space: 'data-space'};

    /** Merged along the prototype chain, deep-frozen, cached per class. */
    static get resolvedConfig() {
      return resolve(this);
    }

    /** Dynamic: a new subclass with `overrides` merged in; this class is untouched. */
    static configure(overrides = {}) {
      const Parent = this;
      const Configured = class extends Parent {
        static config = overrides;
      };
      Object.defineProperty(Configured, 'name', {value: `${Parent.name}Configured`});
      return Configured;
    }

    /**
     * Runtime layer on this class (reaches its subclasses). Takes effect synchronously;
     * the returned promise resolves once connected elements are notified.
     * Options: { replace: true } drops the previous runtime layer first.
     */
    static applyConfig(overrides, {replace = false} = {}) {
      if (!isPlainObject(overrides)) throw new TypeError('applyConfig expects a plain object');
      const ignored = NAME_KEYS.filter((k) => k in overrides);
      const values = {...overrides};
      ignored.forEach((k) => delete values[k]);

      const before = new Map();
      for (const el of connected) if (el instanceof this) before.set(el, el.constructor.resolvedConfig);

      const prev = Object.hasOwn(this, RUNTIME) ? this[RUNTIME] : {};
      this[RUNTIME] = mergeLayer(replace ? {} : prev, values);

      return runtime().then((m) => m.afterApply(this, values, before, ignored));
    }

    /** Fetches JSON (URL) or takes an object, then applies it; see configRuntime.js. */
    static loadConfig(source, options) {
      return runtime().then((m) => m.loadConfig(this, source, options));
    }

    /** Resolved config for this element, with its own attributes on top. */
    get config() {
      const cfg = this.constructor.resolvedConfig;
      const map = this.constructor.configAttributes ?? {};
      let out = cfg;
      for (const [key, attr] of Object.entries(map)) {
        const v = this.getAttribute(attr);
        if (v !== null && v !== cfg[key]) out = {...out, [key]: v};
      }
      return out === cfg ? cfg : Object.freeze(out);
    }

    /** Lazily attached ElementInternals. Components use this, never attachInternals(). */
    get internals() {
      return (this[INTERNALS] ??= this.attachInternals());
    }

    connectedCallback() {
      super.connectedCallback?.();
      connected.add(this);
      syncConfigAttributes(this);
    }

    disconnectedCallback() {
      super.disconnectedCallback?.();
      connected.delete(this);
    }
  };
}
