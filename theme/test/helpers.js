import {emulateMedia} from '@web/test-runner-commands';

// The default palette (the tilesDeck look): text on background, per resolved scheme.
export const LIGHT_TEXT = 'rgb(27, 31, 36)';
export const LIGHT_BG = 'rgb(250, 250, 250)';
export const DARK_TEXT = 'rgb(232, 234, 237)';
export const DARK_BG = 'rgb(17, 20, 24)';

let loaded;
/** Load theme.css once per test file. */
export function loadCss() {
  loaded ??= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('../theme.css', import.meta.url).href;
    link.onload = resolve;
    link.onerror = reject;
    document.head.append(link);
  });
  return loaded;
}

const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Set the OS color preference and wait for styles to update. */
export async function os(scheme) {
  await emulateMedia({colorScheme: scheme});
  await frame();
}

/** Build nested elements: nest('dark', 'light', 'inverse') → innermost element. */
export function nest(...themes) {
  let parent = document.createElement('div');
  parent.className = 'fixture';
  document.body.append(parent);
  for (const t of themes) {
    const el = document.createElement('div');
    if (t !== null) el.setAttribute('data-theme', t);
    el.textContent = t ?? 'unthemed';
    parent.append(el);
    parent = el;
  }
  return parent;
}

export function cleanup() {
  document.querySelectorAll('.fixture').forEach((f) => f.remove());
  document.documentElement.removeAttribute('data-theme');
}

/** Resolved look of an element: which scheme its colors show. */
export function look(el) {
  const s = getComputedStyle(el);
  const scheme = s.getPropertyValue('--tb-scheme').trim();
  if (s.color === LIGHT_TEXT && s.backgroundColor === LIGHT_BG) return {scheme, colors: 'light'};
  if (s.color === DARK_TEXT && s.backgroundColor === DARK_BG) return {scheme, colors: 'dark'};
  return {scheme, colors: `${s.color} on ${s.backgroundColor}`};
}

/** WCAG contrast ratio of two rgb() strings. */
export function contrast(a, b) {
  const lum = (rgb) => {
    const [r, g, bl] = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
