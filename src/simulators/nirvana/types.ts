export type NirvanaSurface = 'app' | 'flyout' | 'notch';
export type NirvanaTab = 'overview' | 'modes' | 'eq' | 'personalise' | 'protocol';
export type NirvanaTheme = 'dark' | 'light';
export type RingView = 'three' | 'hero';
export type BaseListeningMode = 'normal' | 'anc' | 'ambient';
export type SoundPersonalisation = 'softer' | 'recommended' | 'richer';
export type EqSlot = 'A' | 'B';
export type NotchView = 'collapsed' | 'media' | 'battery';
export type NotchBackdrop = 'Solid' | 'Transparent' | 'Translucent' | 'Tint' | 'Glass';
export type HistoryRange = '2h' | 'today' | '7d';

export interface BatteryState {
  left: number;
  case: number;
  right: number;
  caseCharging: boolean;
  eta: string;
}

export interface EqPreset {
  name: string;
  bands: number[]; // 10 values (-12..+12)
  builtIn: boolean;
}

export interface MediaSession {
  id: string;
  app: 'SPOTIFY' | 'YOUTUBE' | 'CHROME';
  title: string;
  artist: string;
  duration: number;
  accentHue: string; // subtle warm tint variation on album art placeholder
  ringColor: string;
}

export interface PacketLogEntry {
  id: number;
  time: string;
  direction: 'TX' | 'RX' | 'BLE' | 'NOTIF';
  label: string;
  hex: string;
}

export interface AppEqRule {
  id: string;
  app: string;
  preset: string;
  enabled: boolean;
}

export interface NirvanaPalette {
  isDark: boolean;
  chrome: string;
  topbar: string;
  backdrop: string;
  card: string;
  cardAlt: string;
  border: string;
  borderStrong: string;
  controlBg: string;
  controlBorder: string;
  text: string;
  muted: string;
  subtle: string;
  ringTrack: string;
  accent: string;
  accentHover: string;
  accentTint: string;
  demoBg: string;
  demoBorder: string;
  demoText: string;
  demoDot: string;
}

export const ACCENT = '#16C65B';
export const ACCENT_HOVER = '#14B352';
export const MAC_DISPLAY = 'XX:XX:XX:XX:XX:XX';
export const DEVICE_NAME = "Abhishek's Nirvana Lucid";

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;
export const EQ_LABELS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'] as const;

export const BUILT_IN_EQ_PRESETS: EqPreset[] = [
  { name: 'Flat', bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], builtIn: true },
  { name: 'Bass Boost', bands: [6, 5.5, 4, 2, 0.5, 0, 0, 0.5, 1, 1], builtIn: true },
  { name: 'Vocal', bands: [-2.5, -2, -1, 1, 3.5, 4.5, 4, 2.5, 1, 0], builtIn: true },
  { name: 'Studio', bands: [1, 0.5, 0, 0, 0.5, 1, 1.5, 2, 2.5, 2], builtIn: true },
  { name: 'Late Night', bands: [3, 2.5, 1, -0.5, -1.5, -2, -2.5, -3.5, -4.5, -5], builtIn: true },
  { name: 'V-Shape', bands: [5, 4, 2, -1, -2.5, -2, 0.5, 2.5, 4, 4.5], builtIn: true },
];

export const OUTPUT_DEVICES = [
  'Headphones (Nirvana Lucid)',
  'Speakers (Realtek Audio)',
  'HDMI Monitor Output',
] as const;

export const MEDIA_SESSIONS: MediaSession[] = [
  {
    id: 'spotify',
    app: 'SPOTIFY',
    title: 'Midnight Synthwave (Demo Track)',
    artist: 'Lucid Studio',
    duration: 218,
    accentHue: '#C95A1F',
    ringColor: '#C59A2B',
  },
  {
    id: 'youtube',
    app: 'YOUTUBE',
    title: 'Late Night Lo-Fi Coding Mix',
    artist: 'Ambient Channel',
    duration: 312,
    accentHue: '#A83232',
    ringColor: '#D67B3E',
  },
  {
    id: 'chrome',
    app: 'CHROME',
    title: 'Acoustic Study Session',
    artist: 'Web Player',
    duration: 184,
    accentHue: '#236B7A',
    ringColor: '#4BA6A8',
  },
];

export const NOTCH_BACKDROPS: NotchBackdrop[] = [
  'Solid',
  'Transparent',
  'Translucent',
  'Tint',
  'Glass',
];

export const INITIAL_BATTERY: BatteryState = {
  left: 84,
  case: 92,
  right: 79,
  caseCharging: true,
  eta: '~6h 35m left',
};

export const INITIAL_APP_RULES: AppEqRule[] = [
  { id: 'r1', app: 'Spotify.exe', preset: 'Bass Boost', enabled: true },
  { id: 'r2', app: 'Discord.exe', preset: 'Vocal', enabled: true },
  { id: 'r3', app: 'VLC.exe', preset: 'Studio', enabled: false },
];

export const MODE_HEX: Record<BaseListeningMode | 'speakthru', string> = {
  normal: '055B05000901000000',
  anc: '055B05000901000300',
  ambient: '055B05000901000A00',
  speakthru: '055A040020030301',
};

export function formatTimestampMs(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  const ms = String(date.getMilliseconds()).padStart(3, '0');
  return `${h}:${m}:${s}.${ms}`;
}

export function createInitialPacketLog(now: Date = new Date()): PacketLogEntry[] {
  const baseMs = now.getTime();
  return [
    {
      id: 4,
      time: formatTimestampMs(new Date(baseMs - 1000)),
      direction: 'NOTIF',
      label: '0x0901 active mode sync -> ANC On (0x03)',
      hex: '055B05000901000300',
    },
    {
      id: 3,
      time: formatTimestampMs(new Date(baseMs - 2000)),
      direction: 'BLE',
      label: 'Fast Pair 0xFE2C case battery (92%, charging)',
      hex: '02FE2C80DC5C',
    },
    {
      id: 2,
      time: formatTimestampMs(new Date(baseMs - 3000)),
      direction: 'RX',
      label: 'Dual-bud battery 0x0CD6 + 0x0D01 relay (L=84%, R=79%)',
      hex: '055B06000CD600544F00',
    },
    {
      id: 1,
      time: formatTimestampMs(new Date(baseMs - 4000)),
      direction: 'RX',
      label: 'RFCOMM Ch. 3 connected (AB1562EU RACE demo)',
      hex: '055B04000D000100',
    },
  ];
}

export function getNirvanaPalette(theme: NirvanaTheme): NirvanaPalette {
  if (theme === 'dark') {
    return {
      isDark: true,
      chrome: '#0B0C0F',
      topbar: '#090A0D',
      backdrop: '#0F1115',
      card: '#15181E',
      cardAlt: '#111419',
      border: '#242833',
      borderStrong: '#2F3544',
      controlBg: '#1B1F27',
      controlBorder: '#2F3544',
      text: '#FFFFFF',
      muted: '#8E95A5',
      subtle: '#666D7D',
      ringTrack: '#272B36',
      accent: ACCENT,
      accentHover: ACCENT_HOVER,
      accentTint: 'rgba(22, 198, 91, 0.14)',
      demoBg: '#0E2436',
      demoBorder: '#1F5A8A',
      demoText: '#5CC2FF',
      demoDot: '#38BDF8',
    };
  }
  return {
    isDark: false,
    chrome: '#ECEEF2',
    topbar: '#E4E7EE',
    backdrop: '#F3F4F7',
    card: '#FFFFFF',
    cardAlt: '#F8F9FB',
    border: '#DFE3EB',
    borderStrong: '#CDD3DF',
    controlBg: '#F1F3F6',
    controlBorder: '#D5DBE5',
    text: '#111318',
    muted: '#5C6372',
    subtle: '#808796',
    ringTrack: '#DCE0E8',
    accent: ACCENT,
    accentHover: ACCENT_HOVER,
    accentTint: '#DCF7E6',
    demoBg: '#DCEFFB',
    demoBorder: '#82C8FA',
    demoText: '#0284C7',
    demoDot: '#38BDF8',
  };
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDb(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded.toFixed(1)}`;
}

export function nowTimestamp(): string {
  return formatTimestampMs(new Date());
}

export function buildEqualizerApoText(bands: number[], preamp: number, bassWarmth: number): string {
  const effectiveBands = bands.map((b, idx) => (idx <= 1 ? b + bassWarmth * (idx === 0 ? 0.85 : 0.45) : b));
  const pairs = EQ_FREQUENCIES.map((freq, idx) => `${freq} ${effectiveBands[idx].toFixed(1)}`).join('; ');
  return `Preamp: ${preamp.toFixed(1)} dB\nGraphicEQ: ${pairs}`;
}
