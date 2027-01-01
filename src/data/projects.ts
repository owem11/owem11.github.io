export type SimKey =
  | 'deepfake'
  | 'nirvana'
  | 'raycast'
  | 'mediahub'
  | 'typing'
  | 'animerch'
  | 'more';

export type PrimaryType = 'app' | 'website';
export type CtaKind = 'repo' | 'app' | 'website';

export interface ProjectCta {
  kind: CtaKind;
  label: 'Visit Repository' | 'Get the App' | 'Visit Website';
  href?: string;
}

export interface ProjectItem {
  id: string;
  serial: string;
  backSerial?: string;
  backVersion?: string;
  backMode?: string;
  title: string;
  navLabel: string;
  shortPitch: string;
  description: string;
  color: string;
  textColor: string;
  stack: string[];
  isFeatured: boolean;
  primaryType: PrimaryType;
  simKey: SimKey;
  repoUrl: string;
  demoUrl?: string;
  downloadUrl?: string;
  expectsWebsite?: boolean;
  previewImageUrl?: string;
  coldStartNote?: string;
  version: string;
  year: string;
}

export interface ExtraRepo {
  id: string;
  name: string;
  summary: string;
  stack: string[];
  year: string;
  primaryType: PrimaryType;
  repoUrl: string;
  demoUrl?: string;
  downloadUrl?: string;
}

export const MORE_CARTRIDGE_META = {
  id: 'more',
  serial: 'OWEM-BAY',
  title: 'More Cartridges & Archive',
  navLabel: 'More',
  shortPitch: 'Overflow storage box holding bonus rigs, experiments, and archived repos.',
  color: '#38BDF8',
  textColor: '#11111F',
} as const;

export const projects: ProjectItem[] = [
  {
    id: 'deepfake',
    serial: 'OWEM-01',
    backSerial: 'Multimodal-Deepfake-Detection',
    backVersion: 'v1.4',
    backMode: 'Thesis',
    title: 'Multimodal Deepfake Detection',
    navLabel: 'Deepfake',
    shortPitch:
      'A dual-branch AI detector that catches audio-visual "half-fakes" at 99.62% accuracy.',
    description:
      'Modern deepfakes pair real video with cloned audio to slip past single-stream filters. This late-fusion framework runs Xception-LSTM on 10-frame video for micro-flickering and ResNet-18 on 16 kHz Mel-spectrograms for 8 kHz vocoder cutoffs, merging both 512-D embeddings in 115 ms with a 0.999 AUC. Built with PyTorch.',
    color: '#FF3358',
    textColor: '#FFFFFF',
    stack: ['PyTorch', 'XceptionNet', 'LSTM', 'ResNet-18', 'FakeAVCeleb'],
    isFeatured: true,
    primaryType: 'website',
    simKey: 'deepfake',
    repoUrl: 'https://github.com/owem11/Multimodal-Deepfake-Detection',
    demoUrl: '',
    coldStartNote:
      'B.Tech–M.Tech thesis · Interactive simulation uses exact FakeAVCeleb v1.2 results.',
    version: 'v1.4',
    year: '2026',
  },
  {
    id: 'nirvana',
    serial: 'OWEM-02',
    backSerial: 'nirvana-lucid-control',
    backVersion: 'v09.0',
    backMode: 'Windows Application',
    title: 'Nirvana Lucid Control',
    navLabel: 'Nirvana',
    shortPitch:
      'A Windows 11 app, taskbar widget, and notch overlay for boAt Nirvana Lucid earbuds—without your phone.',
    description:
      'Check live battery rings for both buds and the case, toggle SpeakThru, and dial in a 10-band EQ with per-app presets. Control playback from a floating flyout or a customizable Dynamic Island notch, synced across dark and zinc-white themes. Built with Python, PyQt6, Bluetooth RFCOMM, and Fast Pair BLE.',
    color: '#5B3DF5',
    textColor: '#FFFFFF',
    stack: ['Python 3.12', 'PyQt6', 'RFCOMM Ch. 3', 'Fast Pair 0xFE2C', 'Equalizer APO'],
    isFeatured: true,
    primaryType: 'app',
    simKey: 'nirvana',
    repoUrl: 'https://github.com/owem11/nirvana-lucid-control',
    downloadUrl: 'https://nirvana-website-gold.vercel.app/',
    demoUrl: undefined,
    coldStartNote: 'Windows 11 desktop utility · Interactive browser replica runs in offline demo mode.',
    version: 'v2.0',
    year: '2026',
  },
  {
    id: 'mediahub',
    serial: 'OWEM-03',
    backSerial: 'MediaHub-Releases',
    backVersion: 'v1.4',
    backMode: 'Android Application',
    title: 'MediaHub',
    navLabel: 'MediaHub',
    shortPitch:
      'A native Android app for tracking movies and series, browsing TMDB, and syncing watchlists with friends.',
    description:
      'Built with Kotlin and Supabase, MediaHub brings together TMDB catalog discovery, watch progress tracking, Letterboxd CSV import, extensible sources, and real-time messaging with Firebase Cloud Messaging push alerts in a dark Material 3 interface.',
    color: '#00A6B8',
    textColor: '#FFFFFF',
    stack: ['Kotlin', 'Supabase', 'Firebase FCM', 'TMDB API', 'Letterboxd Sync'],
    isFeatured: true,
    primaryType: 'app',
    simKey: 'mediahub',
    repoUrl: 'https://github.com/owem11/MediaHub-Releases',
    downloadUrl: 'https://github.com/owem11/MediaHub-Releases/releases',
    demoUrl: undefined,
    coldStartNote: 'Android application - Interactive browser replica runs in offline demo mode.',
    version: 'v1.8',
    year: '2026',
  },
  {
    id: 'animerch',
    serial: 'OWEM-04',
    backSerial: 'animerch',
    backVersion: 'v2',
    backMode: 'website',
    title: 'Animerch',
    navLabel: 'Animerch',
    shortPitch:
      'An AI-powered anime merchandise store that ranks products around what you browse.',
    description:
      'Explore curated apparel, figures, and accessories powered by a Learning-to-Rank model that adapts to your clicks. Includes dynamic theme switching, Google OAuth sign-in, an automated AI email support pipeline, and a live admin analytics dashboard. Built with Next.js, Node.js, Supabase, and Tailwind CSS.',
    color: '#FF6B2B',
    textColor: '#11111F',
    stack: ['Next.js', 'Tailwind CSS', 'Node.js', 'Supabase', 'LRS ML'],
    isFeatured: true,
    primaryType: 'website',
    simKey: 'animerch',
    repoUrl: 'https://github.com/owem11/animerch',
    demoUrl: undefined,
    expectsWebsite: true,
    coldStartNote:
      'Original backend is offline · Interactive frontend demo simulates the catalog, LRS ranking, auth, admin dashboard, and AI support.',
    version: 'v1.2',
    year: '2026',
  },
  {
    id: 'raycast',
    serial: 'OWEM-05',
    backSerial: 'RayCasting01',
    backVersion: 'v2',
    backMode: 'Windows Application',
    title: 'RayCast',
    navLabel: 'RayCast',
    shortPitch:
      'Watch flat 2D grid rays transform into a live 3D world—frame by frame.',
    description:
      'Move through the map with a synchronized top-down DDA grid and 2.5D view side by side. Flip off fisheye correction to watch straight walls bow, dial ray density from 40 to 640, inspect the pure grayscale depth buffer, and hot-swap 7 texture packs or individual walls on the fly. Every ray is traced once per frame with neutral directional shading and axis-colored hit markers. Built with Python 3.12 and Pygame.',
    color: '#00B86B',
    textColor: '#FFFFFF',
    stack: ['Python 3.12', 'Pygame 2.6.1', '2D DDA', '2.5D Projection'],
    isFeatured: true,
    primaryType: 'app',
    simKey: 'raycast',
    repoUrl: 'https://github.com/owem11/RayCasting01',
    demoUrl: undefined,
    coldStartNote: 'Python/Pygame desktop simulation · Interactive 2D DDA → 2.5D browser replica.',
    version: 'v1.2',
    year: '2026',
  },
  {
    id: 'typing',
    serial: 'OWEM-06',
    title: 'Typing Master',
    navLabel: 'Typing Master',
    shortPitch:
      'A calm, distraction-free typing test built for speed, rhythm, and accuracy.',
    description:
      'Test yourself across 15s to 120s runs with a drift-free wall-clock engine, a smooth gliding caret, and Monkeytype-style Net/Raw WPM and consistency scoring. Switch between five curated themes or generate a random one, toggle subtle synthesized keystroke sounds, and review every run on a dual-line analytics graph. Built with React 19, Vite 8, and Chart.js.',
    color: '#E5A00D',
    textColor: '#11111F',
    stack: ['React 19', 'Vite 8', 'styled-components', 'Chart.js', 'Web Audio'],
    isFeatured: false,
    primaryType: 'website',
    simKey: 'typing',
    repoUrl: 'https://github.com/owem11/typing-master',
    demoUrl: 'https://typing-master-eight-jade.vercel.app/',
    coldStartNote: '100% client-side. Click the test panel to capture keystrokes without hijacking page scroll.',
    version: 'v1.5',
    year: '2026',
  },
];

export const extraRepos: ExtraRepo[] = [
  {
    id: 'pygame-ii',
    name: 'Pygame-II',
    summary: 'A 2D arcade runner built in Python and Pygame where you jump over incoming obstacles.',
    stack: ['Python', 'Pygame'],
    year: '2023',
    primaryType: 'app',
    repoUrl: 'https://github.com/owem11/Pygame-II',
  },
  {
    id: 'minor-project',
    name: 'MinorProject',
    summary: 'A web-based notes-sharing platform where students upload, browse, and organize study materials.',
    stack: ['Python', 'Web', 'SQL'],
    year: '2023',
    primaryType: 'website',
    repoUrl: 'https://github.com/owem11/MinorProject',
  },
  {
    id: 'gdsc-gbu',
    name: 'GDSC GBU',
    summary: 'The official Google Developer Student Clubs GBU website built with HTML, CSS, and JavaScript.',
    stack: ['HTML', 'CSS', 'JavaScript'],
    year: '2023',
    primaryType: 'website',
    repoUrl: 'https://github.com/owem11',
    demoUrl: 'https://gdsc-gbu.netlify.app/',
  },
  {
    id: 'dxb-decor',
    name: 'DXB Decor',
    summary: 'A luxury e-commerce storefront and multi-warehouse backend built with Next.js for Planters House.',
    stack: ['Next.js', 'E-Commerce', 'Backend'],
    year: '2024',
    primaryType: 'website',
    repoUrl: 'https://github.com/owem11',
  },
];

export function getFeaturedProjects(): ProjectItem[] {
  return projects.filter((p) => p.isFeatured);
}

export function getOverflowProjects(): ProjectItem[] {
  return projects.filter((p) => !p.isFeatured);
}

export function getProjectCtas(item: {
  repoUrl?: string;
  demoUrl?: string;
  downloadUrl?: string;
  expectsWebsite?: boolean;
}): ProjectCta[] {
  const ctas: ProjectCta[] = [];

  if (item.repoUrl) {
    ctas.push({
      kind: 'repo',
      label: 'Visit Repository',
      href: item.repoUrl,
    });
  }

  if (item.downloadUrl) {
    ctas.push({
      kind: 'app',
      label: 'Get the App',
      href: item.downloadUrl,
    });
  } else if (item.demoUrl) {
    ctas.push({
      kind: 'website',
      label: 'Visit Website',
      href: item.demoUrl,
    });
  } else if (item.expectsWebsite) {
    ctas.push({
      kind: 'website',
      label: 'Visit Website',
    });
  }

  return ctas;
}
