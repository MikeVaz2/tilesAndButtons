/**
 * Relative space model for component styles (tokens and levels live in ../space/space.css).
 * - Font size is inherited, never reset, so components follow data-space and <tb-space>.
 * - `size` is an optional step relative to the parent: 'smaller' | 'larger'.
 *   Authors override it with data-space on the host (document styles beat :host).
 * - Spacing comes from the em tokens, resolved at each element.
 */
const STEPS = {
  smaller: 'calc(1em / var(--tb-space-step, 1.2))',
  larger: 'calc(1em * var(--tb-space-step, 1.2))',
};

export const spaceModel = ({size} = {}) => {
  const fontSize = STEPS[size] ? `font-size: ${STEPS[size]};` : '';
  return `
    box-sizing: border-box;
    ${fontSize}
    padding: var(--tb-padding, 0em);
    margin: var(--tb-margin, 0em);
    line-height: var(--tb-line-height, inherit);
    border-radius: var(--tb-border-radius, 0em);
    outline-width: var(--tb-outline-width, 0em);
    border-width: var(--tb-border-width, 0em);
  `;
};

export const colorModel = () => {
  return `
    background-color: var(--tb-background-color, inherit);
    color: var(--tb-font-color, inherit);
    border-color: var(--tb-border-color, inherit);
    outline-color: var(--tb-outline-color, inherit);
    box-shadow: var(--tb-box-shadow, inherit);
  `;
};
