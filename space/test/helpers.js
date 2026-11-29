let loaded;
/** Load space.css once per test file. */
export function loadCss() {
  loaded ??= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../space.css', import.meta.url).href;
    link.onload = resolve;
    link.onerror = reject;
    document.head.append(link);
  });
  return loaded;
}

/**
 * Build nested elements: nest('large', 'larger') → innermost element.
 * null = no data-space. Every element uses the relative space model.
 */
export function nest(...spaces) {
  let parent = document.createElement('div');
  parent.className = 'fixture';
  document.body.append(parent);
  for (const s of spaces) {
    const el = document.createElement('div');
    if (s !== null) el.setAttribute('data-space', s);
    el.setAttribute('data-space-model', 'relative');
    el.textContent = s ?? 'none';
    parent.append(el);
    parent = el;
  }
  return parent;
}

export function cleanup() {
  document.querySelectorAll('.fixture').forEach((f) => f.remove());
  document.documentElement.removeAttribute('data-space');
  document.documentElement.style.fontSize = '';
}

/** Computed px value of a property. */
export const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]);

/** Root font size in px. */
export const rem = () => px(document.documentElement, 'fontSize');

/** Assert a ≈ b within 0.05 px (browsers round differently). */
export function near(a, b, msg = '', tolerance = 0.05) {
  if (Math.abs(a - b) > tolerance) throw new Error(`${msg} expected ${a} ≈ ${b}`);
}

/**
 * Border and outline widths snap to whole device pixels (Firefox at 125% display
 * scaling turns 2px into 1.6px), so allow one device pixel.
 */
export const nearWidth = (a, b, msg = '') => near(a, b, msg, 1 / devicePixelRatio + 0.01);
