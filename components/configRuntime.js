// Runtime half of the configuration pattern (#35). Loaded with import() the first time
// applyConfig() or loadConfig() runs, so static-only components never pay for it.
import {connected, known, isPlainObject, findBase, isBase, ownStatic, syncConfigAttributes} from './withConfig.js';

const get = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
const same = (a, b) => a === b || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));

/** Leaf paths that differ between two resolved configs, e.g. ['labels.ok', 'surface']. */
export function diffPaths(a = {}, b = {}, prefix = []) {
  const out = [];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = [...prefix, key];
    if (isPlainObject(a[key]) && isPlainObject(b[key])) out.push(...diffPaths(a[key], b[key], p));
    else if (!same(a[key], b[key])) out.push(p.join('.'));
  }
  return out;
}

/** Leaf paths in an override object (null leaves included). */
function leafPaths(obj, prefix = []) {
  return Object.keys(obj).flatMap((k) =>
    isPlainObject(obj[k]) && Object.keys(obj[k]).length ? leafPaths(obj[k], [...prefix, k]) : [[...prefix, k]],
  );
}

/** Static-only config of a class (no runtime layers): what the code declares. */
function declared(C) {
  const chain = [];
  for (let c = C; c; c = Object.getPrototypeOf(c)) {
    chain.unshift(c);
    if (isBase(c)) break;
  }
  return chain.reduce((acc, c) => mergeDeclared(acc, ownStatic(c)), {});
}
const mergeDeclared = (a, b) => {
  const out = {...a};
  for (const [k, v] of Object.entries(b)) out[k] = isPlainObject(v) && isPlainObject(out[k]) ? mergeDeclared(out[k], v) : v;
  return out;
};

const label = (C) => customElements.getName?.(C) ?? C.name ?? 'component';

/** Warns about keys no class in the chain declares (shallowest missing level only). */
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);

function warnUnknown(C, values) {
  const decl = declared(C);
  for (const key of Object.keys(C.configAttributes ?? {})) if (!(key in decl)) decl[key] = undefined; // declared by the base
  const walk = (obj, d, prefix) => {
    for (const k of Object.keys(obj)) {
      const p = [...prefix, k];
      if (BLOCKED.has(k)) {
        console.warn(`[tb config] ${label(C)}: key "${p.join('.')}" ignored (reserved)`);
        continue;
      }
      if (!d || !(k in d)) console.warn(`[tb config] ${label(C)}: unknown key "${p.join('.')}" (not declared in the class chain; kept)`);
      else if (isPlainObject(obj[k]) && isPlainObject(d[k])) walk(obj[k], d[k], p);
    }
  };
  walk(values, decl, []);
}

/** Logs when a value applied on C is shadowed by a closer class that declares the key. */
function logShadowed(C, values) {
  const paths = leafPaths(values).filter((p) => get(values, p) !== null);
  for (const K of known) {
    if (K === C || !(K.prototype instanceof C)) continue;
    const mine = K.resolvedConfig;
    for (const p of paths) {
      if (!same(get(mine, p), get(C.resolvedConfig, p))) {
        console.info(`[tb config] "${p.join('.')}" applied on ${label(C)} is shadowed in ${label(K)} (closest class wins)`);
      }
    }
  }
}

/** Called by applyConfig() after the runtime layer is updated. */
export function afterApply(C, values, before, ignored) {
  if (ignored.length) {
    console.warn(`[tb config] ${label(C)}: ${ignored.join(', ')} ignored at runtime (the tag is already defined)`);
  }
  warnUnknown(C, values);
  logShadowed(C, values);

  const all = new Set();
  for (const [el, old] of before) {
    const changed = diffPaths(old, el.constructor.resolvedConfig);
    if (!changed.length) continue;
    changed.forEach((p) => all.add(p));
    syncConfigAttributes(el);
    el.configChangedCallback?.(changed);
    el.requestUpdate?.();
    el.dispatchEvent(new CustomEvent('tb-config-changed', {bubbles: true, composed: true, detail: {changed}}));
  }
  return {changed: [...all]};
}

const TAG = /^[a-z][a-z0-9._]*-[a-z0-9._-]*$/;
const isTagMap = (data) => {
  const keys = Object.keys(data);
  return keys.length > 0 && keys.every((k) => k === '*' || TAG.test(k));
};

// Hold each CustomStateSet: WebKit drops states when its wrapper object is collected.
const stateSets = new WeakMap();
const statesOf = (el) => {
  if (!stateSets.has(el)) stateSets.set(el, el.internals.states);
  return stateSets.get(el);
};

function setConfiguring(C, on) {
  for (const el of connected) {
    if (!(el instanceof C)) continue;
    try {
      if (on) statesOf(el).add('configuring');
      else statesOf(el).delete('configuring');
    } catch {
      // No CustomStateSet (or internals taken): the state is a progressive enhancement.
    }
  }
}

/**
 * Applies runtime config from a URL (fetched JSON) or an object.
 * - Plain config: applied to C.
 * - Tag map: { "*": {...}, "gx-check": {...} } — "*" goes to the base (found by walking
 *   the prototype chain), each tag to customElements.get(tag); a tag not defined yet
 *   gets its part when it registers (customElements.whenDefined).
 * Resolves true on success; on failure warns, keeps the current values, resolves false.
 */
export async function loadConfig(C, source, {replace = false} = {}) {
  setConfiguring(C, true);
  try {
    let data = source;
    if (typeof source === 'string' || source instanceof URL) {
      const res = await fetch(source);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
    }
    if (!isPlainObject(data)) throw new Error('config must be a JSON object');

    if (!isTagMap(data)) {
      await C.applyConfig(data, {replace});
      return true;
    }
    const jobs = [];
    if (data['*']) jobs.push(findBase(C).applyConfig(data['*'], {replace}));
    for (const [tag, values] of Object.entries(data)) {
      if (tag === '*') continue;
      const K = customElements.get(tag);
      if (K?.applyConfig) {
        jobs.push(K.applyConfig(values, {replace}));
      } else if (K) {
        console.warn(`[tb config] <${tag}> is not a configurable component; skipped`);
      } else {
        console.info(`[tb config] <${tag}> is not defined yet; its config applies when it registers`);
        customElements.whenDefined(tag).then((D) => (D ?? customElements.get(tag)).applyConfig?.(values, {replace}));
      }
    }
    await Promise.all(jobs);
    return true;
  } catch (err) {
    console.warn(`[tb config] loadConfig failed (${err.message}); keeping current values`);
    return false;
  } finally {
    setConfiguring(C, false);
  }
}
