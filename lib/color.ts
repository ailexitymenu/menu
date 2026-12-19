const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = channels(hex).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Darkens a colour step by step until it reaches the given contrast with a background. */
function darkenUntil(color: string, background: string, ratio: number): string {
  let out = color;
  while (contrast(out, background) < ratio) {
    out = '#' + channels(out).map((c) => Math.round(c * 0.88 * 255).toString(16).padStart(2, '0')).join('');
  }
  return out;
}

const INK = '#171717';
/** Menu colour for new restaurants. */
export const DEFAULT_THEME = '#171717';

/** A restaurant's theme plus text colours that stay readable on any pick. */
export function themeColors(color: string) {
  const theme = /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_THEME;
  const onTheme = contrast(theme, '#FFFFFF') >= contrast(theme, INK) ? '#FFFFFF' : INK;
  // Body-size text on a light background needs AA (4.5:1).
  const text = darkenUntil(theme, '#F5F5F5', 4.5);
  // Headlines are large text, where 3:1 is enough, so they keep more of the picked colour.
  const display = darkenUntil(theme, '#FFFFFF', 3);
  return { theme, onTheme, text, display };
}

export function themeVars(color: string): React.CSSProperties {
  const { theme, onTheme, text, display } = themeColors(color);
  return { '--theme': theme, '--on-theme': onTheme, '--theme-text': text, '--theme-display': display } as React.CSSProperties;
}
