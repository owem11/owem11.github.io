export const theme = {
  colors: {
    backdrop: '#F4F1EA',
    ink: '#11111F',
    surface: '#FFFFFF',
    surfaceMuted: '#EAE5DA',
    chrome: '#11111F',
    chromeElevated: '#1C1C30',
    accentYellow: '#FFD426',
    moreCartridge: '#38BDF8',
    moreText: '#11111F',
    mutedText: '#4A4A5E',
    subtleBorder: 'rgba(17, 17, 31, 0.16)',
  },
  borders: {
    thin: '1.5px',
    default: '2px',
    thick: '3px',
  },
  radii: {
    sm: '6px',
    md: '10px',
    lg: '14px',
  },
  fonts: {
    display: "'Space Grotesk', system-ui, sans-serif",
    body: "'Inter', system-ui, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  shadows: {
    brutal: '4px 4px 0px #11111F',
    brutalSm: '2px 2px 0px #11111F',
    brutalLg: '6px 6px 0px #11111F',
  },
  layout: {
    navbarHeight: 68,
  },
} as const;

export type Theme = typeof theme;
