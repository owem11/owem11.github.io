import type { CSSProperties } from 'react';

export interface TypingTheme {
  id: string;
  name: string;
  isDark: boolean;
  bg: string;
  bgGlow: string;
  surface: string;
  surfaceBorder: string;
  pillBg: string;
  pillActiveBg: string;
  pillActiveBorder: string;
  text: string;
  subtext: string;
  untyped: string;
  accent: string;
  caret: string;
  error: string;
  errorExtra: string;
  kbdBg: string;
  kbdBorder: string;
  btnBg: string;
  btnText: string;
}

export const CURATED_THEMES: TypingTheme[] = [
  {
    id: 'obsidian',
    name: 'Obsidian',
    isDark: true,
    bg: '#0B0C0F',
    bgGlow: '#161A22',
    surface: '#13151B',
    surfaceBorder: 'rgba(255,255,255,0.09)',
    pillBg: 'rgba(255,255,255,0.04)',
    pillActiveBg: 'rgba(255,255,255,0.12)',
    pillActiveBorder: 'rgba(255,255,255,0.18)',
    text: '#F3F5F8',
    subtext: '#8A909E',
    untyped: '#5C6270',
    accent: '#F3F5F8',
    caret: '#F3F5F8',
    error: '#F05252',
    errorExtra: '#B94A4A',
    kbdBg: 'rgba(255,255,255,0.06)',
    kbdBorder: 'rgba(255,255,255,0.14)',
    btnBg: '#F3F5F8',
    btnText: '#111318',
  },
  {
    id: 'slate-glass',
    name: 'Slate Glass',
    isDark: true,
    bg: '#111722',
    bgGlow: '#1D2636',
    surface: '#171F2D',
    surfaceBorder: 'rgba(148,163,184,0.16)',
    pillBg: 'rgba(255,255,255,0.05)',
    pillActiveBg: 'rgba(125,211,252,0.16)',
    pillActiveBorder: 'rgba(125,211,252,0.34)',
    text: '#F1F5F9',
    subtext: '#94A3B8',
    untyped: '#64748B',
    accent: '#7DD3FC',
    caret: '#7DD3FC',
    error: '#F87171',
    errorExtra: '#C25959',
    kbdBg: 'rgba(255,255,255,0.06)',
    kbdBorder: 'rgba(148,163,184,0.22)',
    btnBg: '#7DD3FC',
    btnText: '#0F172A',
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    isDark: false,
    bg: '#F6F6F3',
    bgGlow: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceBorder: '#E2E4E8',
    pillBg: 'rgba(255,255,255,0.75)',
    pillActiveBg: '#E8EAEE',
    pillActiveBorder: '#D1D5DC',
    text: '#181A1F',
    subtext: '#5C6270',
    untyped: '#8E95A0',
    accent: '#181A1F',
    caret: '#181A1F',
    error: '#DC2626',
    errorExtra: '#A94444',
    kbdBg: '#FFFFFF',
    kbdBorder: '#D5D8DE',
    btnBg: '#181A1F',
    btnText: '#FFFFFF',
  },
  {
    id: 'phosphor-mono',
    name: 'Phosphor Mono',
    isDark: true,
    bg: '#0B110D',
    bgGlow: '#132018',
    surface: '#101913',
    surfaceBorder: 'rgba(74,222,128,0.16)',
    pillBg: 'rgba(74,222,128,0.05)',
    pillActiveBg: 'rgba(74,222,128,0.16)',
    pillActiveBorder: 'rgba(74,222,128,0.34)',
    text: '#DCFCE7',
    subtext: '#86B092',
    untyped: '#4D6655',
    accent: '#4ADE80',
    caret: '#4ADE80',
    error: '#FB7185',
    errorExtra: '#BE4D60',
    kbdBg: 'rgba(74,222,128,0.07)',
    kbdBorder: 'rgba(74,222,128,0.2)',
    btnBg: '#4ADE80',
    btnText: '#08120C',
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    isDark: false,
    bg: '#F3EDE0',
    bgGlow: '#FAF6EC',
    surface: '#FBF8F1',
    surfaceBorder: '#E0D6C4',
    pillBg: 'rgba(255,252,245,0.72)',
    pillActiveBg: '#E7DECC',
    pillActiveBorder: '#D4C8B2',
    text: '#2B241D',
    subtext: '#6B5F52',
    untyped: '#9A8E80',
    accent: '#C25934',
    caret: '#C25934',
    error: '#C83E3B',
    errorExtra: '#9E4846',
    kbdBg: '#FBF8F1',
    kbdBorder: '#D6CAB5',
    btnBg: '#2B241D',
    btnText: '#FBF8F1',
  },
];

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Generates a luminance-balanced dark or light theme with guaranteed readable contrast.
 */
export function generateRandomTheme(): TypingTheme {
  const hue = Math.floor(Math.random() * 360);
  const isDark = Math.random() > 0.35;
  const accentHue = (hue + 28 + Math.floor(Math.random() * 60)) % 360;

  if (isDark) {
    const bg = hslToHex(hue, 22, 6);
    const bgGlow = hslToHex(hue, 26, 13);
    const surface = hslToHex(hue, 22, 10);
    const accent = hslToHex(accentHue, 78, 70);
    const text = hslToHex(hue, 18, 94);
    const subtext = hslToHex(hue, 14, 62);
    const untyped = hslToHex(hue, 14, 42);
    return {
      id: 'random',
      name: 'Random',
      isDark: true,
      bg,
      bgGlow,
      surface,
      surfaceBorder: 'rgba(255,255,255,0.11)',
      pillBg: 'rgba(255,255,255,0.05)',
      pillActiveBg: 'rgba(255,255,255,0.14)',
      pillActiveBorder: 'rgba(255,255,255,0.22)',
      text,
      subtext,
      untyped,
      accent,
      caret: accent,
      error: '#F87171',
      errorExtra: '#C25A5A',
      kbdBg: 'rgba(255,255,255,0.07)',
      kbdBorder: 'rgba(255,255,255,0.16)',
      btnBg: text,
      btnText: '#111318',
    };
  }

  const bg = hslToHex(hue, 28, 95);
  const bgGlow = hslToHex(hue, 30, 99);
  const surface = hslToHex(hue, 25, 99);
  const accent = hslToHex(accentHue, 68, 42);
  const text = hslToHex(hue, 26, 13);
  const subtext = hslToHex(hue, 16, 38);
  const untyped = hslToHex(hue, 12, 58);
  return {
    id: 'random',
    name: 'Random',
    isDark: false,
    bg,
    bgGlow,
    surface,
    surfaceBorder: hslToHex(hue, 16, 86),
    pillBg: 'rgba(255,255,255,0.72)',
    pillActiveBg: hslToHex(hue, 18, 90),
    pillActiveBorder: hslToHex(hue, 16, 80),
    text,
    subtext,
    untyped,
    accent,
    caret: accent,
    error: '#DC2626',
    errorExtra: '#A94444',
    kbdBg: '#FFFFFF',
    kbdBorder: hslToHex(hue, 14, 82),
    btnBg: text,
    btnText: '#FFFFFF',
  };
}

export function getThemeById(id: string): TypingTheme {
  return CURATED_THEMES.find((t) => t.id === id) ?? CURATED_THEMES[0];
}

export function getTypingThemeCssVars(theme: TypingTheme): CSSProperties {
  return {
    '--tm-bg': theme.bg,
    '--tm-bg-glow': theme.bgGlow,
    '--tm-surface': theme.surface,
    '--tm-surface-border': theme.surfaceBorder,
    '--tm-pill-bg': theme.pillBg,
    '--tm-pill-active-bg': theme.pillActiveBg,
    '--tm-pill-active-border': theme.pillActiveBorder,
    '--tm-text': theme.text,
    '--tm-subtext': theme.subtext,
    '--tm-untyped': theme.untyped,
    '--tm-accent': theme.accent,
    '--tm-caret': theme.caret,
    '--tm-error': theme.error,
    '--tm-error-extra': theme.errorExtra,
    '--tm-kbd-bg': theme.kbdBg,
    '--tm-kbd-border': theme.kbdBorder,
    '--tm-btn-bg': theme.btnBg,
    '--tm-btn-text': theme.btnText,
  } as CSSProperties;
}
