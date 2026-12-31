export type ScreenId =
  | 'home'
  | 'library'
  | 'recents'
  | 'browse'
  | 'more'
  | 'profile'
  | 'messages'
  | 'settings';

export type HomeTab = 'discover' | 'activity' | 'notifications';
export type LibraryTab = 'watching' | 'watchlist' | 'watched' | 'downloaded';
export type BrowseTab = 'discover' | 'sources' | 'extensions' | 'migrate';
export type LibrarySort = 'az' | 'rating' | 'year';

export type PosterMotif =
  | 'throne'
  | 'horizon'
  | 'noir'
  | 'grid'
  | 'circle'
  | 'diagonal'
  | 'bars'
  | 'moon'
  | 'diamond'
  | 'rings'
  | 'wave';

export interface MediaPoster {
  id: string;
  title: string;
  year: number;
  rating?: number;
  subtitle?: string;
  source?: string;
  downloaded?: boolean;
  watched?: boolean;
  watching?: boolean;
  placeholder?: boolean;
  gradient: string;
  accent: string;
  motif: PosterMotif;
  tag?: string;
}

export interface RecentItem {
  id: string;
  title: string;
  year: number;
  status: string;
  date: string;
  watchedMin: number;
  totalMin: number;
  hasBarInitially: boolean;
  poster: MediaPoster;
}

export interface ActivityItem {
  id: string;
  actor: string;
  initials: string;
  avatarColor: string;
  action: string;
  timestamp: string;
  rightType: 'avatar' | 'poster';
  rightInitials?: string;
  rightAvatarColor?: string;
  poster?: MediaPoster;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  targetScreen: ScreenId;
  targetHomeTab?: HomeTab;
  unread: boolean;
  kind: 'message' | 'rating' | 'download';
}

export interface ChatBubble {
  id: string;
  sender: 'them' | 'me';
  text?: string;
  time: string;
  sharedPoster?: {
    title: string;
    year: number;
    rating: string;
  };
}

export interface MessageThread {
  id: string;
  name: string;
  handle: string;
  initials: string;
  avatarColor: string;
  preview: string;
  date: string;
  unread?: boolean;
  messages: ChatBubble[];
}

export interface SettingsRowItem {
  id: string;
  title: string;
  subtitle: string;
  targetScreen?: ScreenId;
}

export interface PushAlertTemplate {
  id: string;
  title: string;
  body: string;
  kind: 'message' | 'rating' | 'download';
  targetScreen: ScreenId;
  targetHomeTab?: HomeTab;
}

// Keep base offset so Watchlist displays 62 initially (16 visible titles + 46 hidden catalog items)
export const BASE_EXTRA_WATCHLIST = 46;

export const DEMO_FRIENDS = [
  { id: 'alex', name: 'Alex', initials: 'A', color: '#4B6CB7' },
  { id: 'maya', name: 'Maya', initials: 'M', color: '#9D50BB' },
  { id: 'riya', name: 'Riya', initials: 'R', color: '#00838F' },
  { id: 'sam', name: 'Sam', initials: 'S', color: '#C06C84' },
  { id: 'kai', name: 'Kai', initials: 'K', color: '#3B6E5C' },
];

export const TRENDING_SLIDES: MediaPoster[] = [
  {
    id: 'avengers-doomsday',
    title: 'Avengers: Doomsday',
    year: 2026,
    rating: 6.5,
    gradient: 'linear-gradient(160deg, #0D2922 0%, #17493B 42%, #0B1916 74%, #3D2E14 100%)',
    accent: '#D4AF37',
    motif: 'throne',
    tag: 'TRENDING',
  },
  {
    id: 'the-batman-hero',
    title: 'The Batman',
    year: 2022,
    rating: 7.9,
    gradient: 'linear-gradient(155deg, #2D0C0E 0%, #631618 44%, #141016 82%)',
    accent: '#F0544F',
    motif: 'noir',
    tag: 'POPULAR',
  },
  {
    id: 'dune-part-two-hero',
    title: 'Dune: Part Two',
    year: 2024,
    rating: 8.5,
    gradient: 'linear-gradient(160deg, #4A2C12 0%, #A96E2D 45%, #241710 85%)',
    accent: '#F6C475',
    motif: 'horizon',
    tag: 'FEATURED',
  },
  {
    id: 'district-9-hero',
    title: 'District 9',
    year: 2009,
    rating: 7.5,
    gradient: 'linear-gradient(155deg, #1E2832 0%, #4E6070 48%, #1B1813 85%)',
    accent: '#B8B5E8',
    motif: 'grid',
    tag: 'SCI-FI',
  },
];

export const WATCHLIST_CATALOG: MediaPoster[] = [
  {
    id: '5cm-per-second',
    title: '5 Centimeters per Second',
    year: 2007,
    rating: 7.3,
    gradient: 'linear-gradient(165deg, #4D6298 0%, #C68FA8 55%, #F0C4B8 100%)',
    accent: '#FFE3D8',
    motif: 'horizon',
    source: 'TMDB',
  },
  {
    id: 'a-few-good-men',
    title: 'A Few Good Men',
    year: 1992,
    rating: 7.6,
    gradient: 'linear-gradient(160deg, #182334 0%, #3E4E65 55%, #16181F 100%)',
    accent: '#C4C1F5',
    motif: 'bars',
    downloaded: true,
    source: 'TMDB',
  },
  {
    id: 'a-quiet-place',
    title: 'A Quiet Place',
    year: 2018,
    rating: 7.4,
    gradient: 'linear-gradient(160deg, #161E21 0%, #3A4B4E 50%, #0F1114 100%)',
    accent: '#D8DEE9',
    motif: 'moon',
    source: 'TMDB',
  },
  {
    id: 'all-quiet',
    title: 'All Quiet on the Western Front',
    year: 2022,
    rating: 7.7,
    gradient: 'linear-gradient(165deg, #2C3639 0%, #5B6668 48%, #1E1C19 100%)',
    accent: '#C9B38C',
    motif: 'horizon',
    downloaded: true,
    source: 'TMDB',
  },
  {
    id: 'anatomy-murder',
    title: 'Anatomy of a Murder',
    year: 1959,
    rating: 7.8,
    gradient: 'linear-gradient(160deg, #5C221C 0%, #1F1D24 55%, #111116 100%)',
    accent: '#F59E0B',
    motif: 'diagonal',
    source: 'TMDB',
  },
  {
    id: 'bright',
    title: 'Bright',
    year: 2017,
    rating: 6.2,
    gradient: 'linear-gradient(155deg, #1D3B5E 0%, #2C5E8A 50%, #141928 100%)',
    accent: '#67E8F9',
    motif: 'circle',
    source: 'TMDB',
  },
  {
    id: 'caught-stealing',
    title: 'Caught Stealing',
    year: 2025,
    rating: 6.8,
    gradient: 'linear-gradient(160deg, #4B2A14 0%, #8C4E22 50%, #1E130D 100%)',
    accent: '#FDBA74',
    motif: 'diamond',
    source: 'TMDB',
  },
  {
    id: 'civil-war',
    title: 'Civil War',
    year: 2024,
    rating: 6.8,
    gradient: 'linear-gradient(165deg, #2B2E26 0%, #5B5848 52%, #191815 100%)',
    accent: '#FDE68A',
    motif: 'grid',
    source: 'TMDB',
  },
  {
    id: 'club-kid',
    title: 'Club Kid',
    year: 2024,
    rating: 7.9,
    gradient: 'linear-gradient(160deg, #3D1A5B 0%, #7F39A6 52%, #1A1025 100%)',
    accent: '#F472B6',
    motif: 'rings',
    source: 'TMDB',
  },
  {
    id: 'cowboy-bebop',
    title: 'Cowboy Bebop: The Movie',
    year: 2001,
    rating: 7.7,
    gradient: 'linear-gradient(160deg, #3B1824 0%, #7A2F35 45%, #161822 100%)',
    accent: '#FCD34D',
    motif: 'diagonal',
    downloaded: true,
    source: 'TMDB',
  },
  {
    id: 'dead-mans-wire',
    title: "Dead Man's Wire",
    year: 2025,
    placeholder: true,
    gradient: 'linear-gradient(160deg, #1E1D27 0%, #171620 100%)',
    accent: '#9E9CAA',
    motif: 'grid',
    source: 'TMDB',
  },
  {
    id: 'district-9',
    title: 'District 9',
    year: 2009,
    rating: 7.5,
    gradient: 'linear-gradient(160deg, #22303C 0%, #5E6E78 52%, #1B1D1E 100%)',
    accent: '#FBBF24',
    motif: 'bars',
    source: 'TMDB',
  },
  {
    id: 'drifting-home',
    title: 'Drifting Home',
    year: 2022,
    rating: 7.1,
    gradient: 'linear-gradient(165deg, #1C5A85 0%, #4FA3C7 55%, #1A3A54 100%)',
    accent: '#E0F2FE',
    motif: 'wave',
    source: 'TMDB',
  },
  {
    id: 'end-of-watch',
    title: 'End of Watch',
    year: 2012,
    rating: 7.6,
    gradient: 'linear-gradient(160deg, #1A202C 0%, #4A5568 50%, #111318 100%)',
    accent: '#93C5FD',
    motif: 'noir',
    source: 'TMDB',
  },
  {
    id: 'exhuma',
    title: 'Exhuma',
    year: 2024,
    rating: 7.5,
    gradient: 'linear-gradient(160deg, #18211C 0%, #3E4C43 52%, #0F1311 100%)',
    accent: '#A7F3D0',
    motif: 'moon',
    downloaded: true,
    source: 'TMDB',
  },
  {
    id: 'forgotten',
    title: 'Forgotten',
    year: 2017,
    rating: 7.4,
    gradient: 'linear-gradient(160deg, #1E1C29 0%, #494162 55%, #121118 100%)',
    accent: '#C4C1F5',
    motif: 'circle',
    source: 'TMDB',
  },
];

export const WATCHING_SUBSET: MediaPoster[] = [
  {
    id: 'mr-bean-w',
    title: 'Mr. Bean',
    year: 1990,
    rating: 8.0,
    watching: true,
    downloaded: true,
    gradient: 'linear-gradient(160deg, #3A542A 0%, #6A8C43 55%, #1C2617 100%)',
    accent: '#FDE68A',
    motif: 'circle',
  },
  {
    id: 'mmpr-w',
    title: 'Mighty Morphin Power Rangers: The Movie',
    year: 1995,
    rating: 5.9,
    watching: true,
    gradient: 'linear-gradient(160deg, #5A1E24 0%, #9E3044 50%, #181E38 100%)',
    accent: '#FDE047',
    motif: 'diamond',
  },
  {
    id: 'ben-10-w',
    title: 'Ben 10',
    year: 2005,
    rating: 8.1,
    watching: true,
    downloaded: true,
    gradient: 'linear-gradient(160deg, #13381E 0%, #248F44 55%, #0D1B12 100%)',
    accent: '#A3E635',
    motif: 'rings',
  },
];

export const WATCHED_SUBSET: MediaPoster[] = [
  {
    id: '12-angry-men-ed',
    title: '12 Angry Men',
    year: 1957,
    rating: 8.6,
    watched: true,
    gradient: 'linear-gradient(160deg, #27272A 0%, #52525B 55%, #141418 100%)',
    accent: '#F4F1EA',
    motif: 'bars',
  },
  {
    id: '3-idiots-ed',
    title: '3 Idiots',
    year: 2009,
    rating: 8.4,
    watched: true,
    gradient: 'linear-gradient(160deg, #6B4423 0%, #B87A3D 55%, #23180F 100%)',
    accent: '#FEF08A',
    motif: 'circle',
  },
  {
    id: 'geetha-govindam-ed',
    title: 'Geetha Govindam',
    year: 2018,
    rating: 7.7,
    watched: true,
    gradient: 'linear-gradient(160deg, #5C2B42 0%, #A14F6E 55%, #22131A 100%)',
    accent: '#FBCFE8',
    motif: 'horizon',
  },
  {
    id: 'spider-man-ed',
    title: 'Spider-Man',
    year: 2002,
    rating: 7.4,
    watched: true,
    downloaded: true,
    gradient: 'linear-gradient(160deg, #5E1418 0%, #1C3561 60%, #11131B 100%)',
    accent: '#FCA5A5',
    motif: 'diagonal',
  },
  {
    id: 'django-ed',
    title: 'Django Unchained',
    year: 2012,
    rating: 8.2,
    watched: true,
    gradient: 'linear-gradient(160deg, #5B1914 0%, #9E3422 50%, #2B1712 100%)',
    accent: '#FDE68A',
    motif: 'horizon',
  },
  {
    id: 'superbad-ed',
    title: 'Superbad',
    year: 2007,
    rating: 7.6,
    watched: true,
    gradient: 'linear-gradient(160deg, #7A1E24 0%, #BA3D34 55%, #261414 100%)',
    accent: '#FEF3C7',
    motif: 'diamond',
  },
  {
    id: '1408-ed',
    title: '1408',
    year: 2007,
    rating: 6.7,
    watched: true,
    gradient: 'linear-gradient(160deg, #1E2430 0%, #414B5C 55%, #11131A 100%)',
    accent: '#C4C1F5',
    motif: 'noir',
  },
  {
    id: 'the-batman-ed',
    title: 'The Batman',
    year: 2022,
    rating: 7.9,
    watched: true,
    gradient: 'linear-gradient(160deg, #3D0E10 0%, #7F1D1D 50%, #111014 100%)',
    accent: '#FCA5A5',
    motif: 'noir',
  },
];

export const HOME_RECENTLY_WATCHED: MediaPoster[] = [
  {
    id: 'home-mr-bean',
    title: 'Mr. Bean',
    year: 1990,
    rating: 8.0,
    gradient: 'linear-gradient(160deg, #3B542A 0%, #6A8C43 55%, #1C2617 100%)',
    accent: '#FDE68A',
    motif: 'circle',
  },
  {
    id: 'home-mmpr',
    title: 'Mighty Morphin Power Rangers: The Movie',
    year: 1995,
    rating: 5.9,
    gradient: 'linear-gradient(160deg, #5A1E24 0%, #9E3044 50%, #181E38 100%)',
    accent: '#FDE047',
    motif: 'diamond',
  },
  {
    id: 'home-ben-10',
    title: 'Ben 10',
    year: 2005,
    rating: 8.1,
    gradient: 'linear-gradient(160deg, #13381E 0%, #248F44 55%, #0D1B12 100%)',
    accent: '#A3E635',
    motif: 'rings',
  },
  {
    id: 'home-12-angry',
    title: '12 Angry Men',
    year: 1957,
    rating: 8.6,
    gradient: 'linear-gradient(160deg, #27272A 0%, #52525B 55%, #141418 100%)',
    accent: '#F4F1EA',
    motif: 'bars',
  },
];

export const TOP_CHARTS: MediaPoster[] = [
  WATCHLIST_CATALOG[9],
  WATCHLIST_CATALOG[3],
  WATCHLIST_CATALOG[14],
  WATCHLIST_CATALOG[12],
];

export const PROFILE_FAVORITES: MediaPoster[] = [
  {
    id: 'fav-superbad',
    title: 'Superbad',
    year: 2007,
    rating: 7.6,
    gradient: 'linear-gradient(160deg, #7A1E24 0%, #BA3D34 55%, #261414 100%)',
    accent: '#FEF3C7',
    motif: 'diamond',
  },
  {
    id: 'fav-django',
    title: 'Django Unchained',
    year: 2012,
    rating: 8.2,
    gradient: 'linear-gradient(160deg, #5B1914 0%, #9E3422 50%, #2B1712 100%)',
    accent: '#FDE68A',
    motif: 'horizon',
  },
  {
    id: 'fav-obsession',
    title: 'Obsession',
    year: 2024,
    rating: 7.4,
    gradient: 'linear-gradient(160deg, #1F1B2E 0%, #4C3F6B 55%, #14111D 100%)',
    accent: '#C4C1F5',
    motif: 'moon',
  },
  {
    id: 'fav-batman',
    title: 'The Batman',
    year: 2022,
    rating: 7.9,
    gradient: 'linear-gradient(160deg, #3D0E10 0%, #7F1D1D 50%, #111014 100%)',
    accent: '#FCA5A5',
    motif: 'noir',
  },
];

export const PROFILE_RECENTLY_WATCHED: MediaPoster[] = [
  HOME_RECENTLY_WATCHED[3],
  {
    id: 'prof-lebowski',
    title: 'The big lebowski...',
    year: 1998,
    placeholder: true,
    gradient: 'linear-gradient(160deg, #1E1D27 0%, #171620 100%)',
    accent: '#9E9CAA',
    motif: 'grid',
  },
  WATCHED_SUBSET[6],
  WATCHED_SUBSET[3],
];

export const INITIAL_RECENTS: RecentItem[] = [
  {
    id: 'rec-mr-bean',
    title: 'Mr. Bean',
    year: 1990,
    status: 'Watching',
    date: '25/12/26',
    watchedMin: 9,
    totalMin: 23,
    hasBarInitially: true,
    poster: HOME_RECENTLY_WATCHED[0],
  },
  {
    id: 'rec-mmpr',
    title: 'Mighty Morphin Power Rangers: The Movie',
    year: 1995,
    status: 'Watching',
    date: '24/12/26',
    watchedMin: 16,
    totalMin: 91,
    hasBarInitially: true,
    poster: HOME_RECENTLY_WATCHED[1],
  },
  {
    id: 'rec-ben-10',
    title: 'Ben 10',
    year: 2005,
    status: 'Watching',
    date: '24/12/26',
    watchedMin: 4,
    totalMin: 22,
    hasBarInitially: true,
    poster: HOME_RECENTLY_WATCHED[2],
  },
  {
    id: 'rec-12-angry',
    title: '12 Angry Men',
    year: 1957,
    status: 'Watching',
    date: '24/12/26',
    watchedMin: 0,
    totalMin: 96,
    hasBarInitially: false,
    poster: HOME_RECENTLY_WATCHED[3],
  },
];

export const BROWSE_DEFAULT_CATALOG: MediaPoster[] = [
  {
    id: 'br-justice',
    title: '...And Justice for All',
    year: 1979,
    rating: 7.1,
    source: 'TMDB',
    gradient: 'linear-gradient(160deg, #1E2538 0%, #3E4E68 55%, #12151E 100%)',
    accent: '#C4C1F5',
    motif: 'bars',
  },
  {
    id: 'br-12-angry',
    title: '12 Angry Men',
    year: 1957,
    rating: 8.6,
    source: 'TMDB',
    gradient: 'linear-gradient(160deg, #27272A 0%, #52525B 55%, #141418 100%)',
    accent: '#F4F1EA',
    motif: 'bars',
  },
  {
    id: 'br-12-angry-dup',
    title: '12 angry men 1957',
    year: 1957,
    source: 'TMDB',
    placeholder: true,
    gradient: 'linear-gradient(160deg, #1E1D27 0%, #171620 100%)',
    accent: '#9E9CAA',
    motif: 'grid',
  },
  {
    id: 'br-1408',
    title: '1408',
    year: 2007,
    rating: 6.7,
    source: 'TMDB',
    gradient: 'linear-gradient(160deg, #1E2430 0%, #414B5C 55%, #11131A 100%)',
    accent: '#C4C1F5',
    motif: 'noir',
  },
  {
    id: 'br-21-jump',
    title: '21 Jump Street',
    year: 2012,
    rating: 6.9,
    source: 'TMDB',
    gradient: 'linear-gradient(160deg, #1E3A5F 0%, #3B82F6 55%, #111827 100%)',
    accent: '#FDE047',
    motif: 'diagonal',
  },
];

export const INITIAL_ACTIVITY: ActivityItem[] = [
  {
    id: 'act-1',
    actor: 'Alex',
    initials: 'A',
    avatarColor: '#4B6CB7',
    action: 'connected with Maya on MediaHub',
    timestamp: '26 Dec 2026 · 8:42 pm',
    rightType: 'avatar',
    rightInitials: 'M',
    rightAvatarColor: '#9D50BB',
  },
  {
    id: 'act-2',
    actor: 'Riya',
    initials: 'R',
    avatarColor: '#00838F',
    action: 'rated 3 Idiots · ★ 5.0',
    timestamp: '25 Dec 2026 · 3:18 pm',
    rightType: 'poster',
    poster: WATCHED_SUBSET[1],
  },
  {
    id: 'act-3',
    actor: 'Riya',
    initials: 'R',
    avatarColor: '#00838F',
    action: 'liked 3 Idiots',
    timestamp: '25 Dec 2026 · 3:18 pm',
    rightType: 'poster',
    poster: WATCHED_SUBSET[1],
  },
  {
    id: 'act-4',
    actor: 'Riya',
    initials: 'R',
    avatarColor: '#00838F',
    action: 'rated Geetha Govindam · ★ 5.0',
    timestamp: '24 Dec 2026 · 10:06 pm',
    rightType: 'poster',
    poster: WATCHED_SUBSET[2],
  },
  {
    id: 'act-5',
    actor: 'Riya',
    initials: 'R',
    avatarColor: '#00838F',
    action: 'liked Geetha Govindam',
    timestamp: '24 Dec 2026 · 10:05 pm',
    rightType: 'poster',
    poster: WATCHED_SUBSET[2],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Riya shared 12 Angry Men',
    body: 'Open Messages to check out her note.',
    time: '12m ago',
    targetScreen: 'messages',
    unread: true,
    kind: 'message',
  },
  {
    id: 'notif-2',
    title: 'Letterboxd sync complete',
    body: '516 watched films and 62 watchlist titles synced.',
    time: '2h ago',
    targetScreen: 'library',
    unread: false,
    kind: 'download',
  },
];

export const PUSH_ALERT_TEMPLATES: PushAlertTemplate[] = [
  {
    id: 'push-maya',
    title: 'Maya shared 12 Angry Men',
    body: 'Tap to open thread in Messages',
    kind: 'message',
    targetScreen: 'messages',
  },
  {
    id: 'push-riya',
    title: 'Riya rated 3 Idiots - 5.0',
    body: 'New friend update on your Activity feed',
    kind: 'rating',
    targetScreen: 'home',
    targetHomeTab: 'activity',
  },
  {
    id: 'push-dl',
    title: 'Download complete: Ben 10 S1E1',
    body: 'Saved offline in your Library',
    kind: 'download',
    targetScreen: 'library',
  },
];

export const INITIAL_THREADS: MessageThread[] = [
  {
    id: 'thr-maya',
    name: 'Maya',
    handle: '@maya',
    initials: 'M',
    avatarColor: '#9D50BB',
    preview: 'hi',
    date: 'Dec 25',
    unread: false,
    messages: [
      { id: 'm-1', sender: 'them', text: 'hi', time: '10:12 pm' },
      { id: 'm-2', sender: 'me', text: 'hey! queuing a movie night soon?', time: '10:14 pm' },
    ],
  },
  {
    id: 'thr-alex',
    name: 'Alex',
    handle: '@alex',
    initials: 'A',
    avatarColor: '#4B6CB7',
    preview: '^_^',
    date: 'Dec 25',
    unread: false,
    messages: [
      { id: 'a-1', sender: 'them', text: 'Just imported my Letterboxd CSV!', time: '6:04 pm' },
      { id: 'a-2', sender: 'them', text: '^_^', time: '6:05 pm' },
    ],
  },
  {
    id: 'thr-riya',
    name: 'Riya',
    handle: '@riya',
    initials: 'R',
    avatarColor: '#00838F',
    preview: 'Shared: 12 Angry Men',
    date: 'Dec 25',
    unread: true,
    messages: [
      {
        id: 'r-1',
        sender: 'them',
        text: 'You have to rewatch this tonight.',
        time: '3:20 pm',
        sharedPoster: {
          title: '12 Angry Men',
          year: 1957,
          rating: '8.6',
        },
      },
      { id: 'r-2', sender: 'me', text: 'Added right to my Recents queue!', time: '3:25 pm' },
    ],
  },
  {
    id: 'thr-sam',
    name: 'Sam',
    handle: '@sam',
    initials: 'S',
    avatarColor: '#C06C84',
    preview: 'watching anything tonight?',
    date: 'Dec 25',
    unread: false,
    messages: [
      { id: 's-1', sender: 'them', text: 'watching anything tonight?', time: '9:02 pm' },
    ],
  },
  {
    id: 'thr-kai',
    name: 'Kai',
    handle: '@kai',
    initials: 'K',
    avatarColor: '#3B6E5C',
    preview: 'hey',
    date: 'Dec 25',
    unread: false,
    messages: [
      { id: 'k-1', sender: 'them', text: 'hey', time: '11:40 am' },
    ],
  },
];

export const SETTINGS_ROWS: SettingsRowItem[] = [
  { id: 'profile', title: 'Profile', subtitle: 'Privacy, badges, flair', targetScreen: 'profile' },
  { id: 'appearance', title: 'Appearance', subtitle: 'Theme, date & time format' },
  { id: 'library', title: 'Library', subtitle: 'Default view, sort order, display options' },
  { id: 'player', title: 'Player', subtitle: 'Playback, subtitles, gestures' },
  { id: 'downloads', title: 'Downloads', subtitle: 'Wi-Fi only, preferred quality' },
  { id: 'tracking', title: 'Tracking', subtitle: 'Letterboxd import, RSS, cloud sync' },
  { id: 'browse', title: 'Browse', subtitle: 'Sources, extensions, global search' },
  { id: 'storage', title: 'Data and storage', subtitle: 'Fetch missing posters, cache, backups' },
  { id: 'security', title: 'Security and privacy', subtitle: 'App lock, secure screen' },
  { id: 'advanced', title: 'Advanced', subtitle: 'Developer options, TMDB override, sync' },
  { id: 'about', title: 'About', subtitle: 'MediaHub v1.4' },
];
