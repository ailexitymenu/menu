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

const INK = '#171717';
/** Menu colour for new restaurants. */
export const DEFAULT_THEME = '#171717';

/** A restaurant's theme plus text colours that stay readable on any pick. */
export function themeColors(color: string) {
  const theme = /^#[0-9a-f]{6}$/i.test(color) ? color : DEFAULT_THEME;
  const onTheme = contrast(theme, '#FFFFFF') >= contrast(theme, INK) ? '#FFFFFF' : INK;
  // Darken until it passes AA as text on a light background.
  let text = theme;
  while (contrast(text, '#F5F5F5') < 4.5) {
    text = '#' + channels(text).map((c) => Math.round(c * 0.88 * 255).toString(16).padStart(2, '0')).join('');
  }
  return { theme, onTheme, text };
}

export function themeVars(color: string): React.CSSProperties {
  const { theme, onTheme, text } = themeColors(color);
  return { '--theme': theme, '--on-theme': onTheme, '--theme-text': text } as React.CSSProperties;
}
