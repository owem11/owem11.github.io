import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  LayoutGrid,
  List,
  MessageCircle,
  MoreVertical,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  BROWSE_DEFAULT_CATALOG,
  HOME_RECENTLY_WATCHED,
  TOP_CHARTS,
  TRENDING_SLIDES,
  WATCHED_SUBSET,
  WATCHING_SUBSET,
  WATCHLIST_CATALOG,
  type ActivityItem,
  type BrowseTab,
  type HomeTab,
  type LibrarySort,
  type LibraryTab,
  type MediaPoster,
  type NotificationItem,
  type RecentItem,
  type ScreenId,
} from './data';
import { MonogramAvatar, PosterArt } from './PosterArt';
import type { MediaHubTheme } from './theme';

const SCROLL_HIDDEN = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

function formatRemaining(watched: number, total: number): string {
  const left = Math.max(0, total - watched);
  if (left >= 60) {
    const h = Math.floor(left / 60);
    const m = left % 60;
    return `${h}h ${m}m left`;
  }
  return `${left}m left`;
}

export function HomeScreen({
  theme,
  homeTab,
  onSelectHomeTab,
  onOpenScreen,
  activityItems,
  notifications,
  hasUnreadNotifications,
  onOpenNotification,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  homeTab: HomeTab;
  onSelectHomeTab: (tab: HomeTab) => void;
  onOpenScreen: (screen: ScreenId) => void;
  activityItems: ActivityItem[];
  notifications: NotificationItem[];
  hasUnreadNotifications: boolean;
  onOpenNotification: (item: NotificationItem) => void;
  onShowSnack: (msg: string) => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const slide = TRENDING_SLIDES[slideIdx % TRENDING_SLIDES.length];

  const handleRefreshActivity = () => {
    setRefreshing(true);
    onShowSnack('Activity feed refreshed');
    window.setTimeout(() => setRefreshing(false), 650);
  };

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      {/* Top Bar */}
      <div className={`flex shrink-0 items-center justify-between px-3.5 pt-1.5 pb-1 transition-colors duration-200 ${theme.barBg}`}>
        <h3 className={`font-display text-[17px] font-bold tracking-tight ${theme.text}`}>
          Home
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenScreen('browse')}
            aria-label="Search movies"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenScreen('messages')}
            aria-label="Open messages"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
          >
            <MessageCircle className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className={`grid shrink-0 grid-cols-3 border-b px-2 transition-colors duration-200 ${theme.barBg} ${theme.barBorder}`}>
        {(
          [
            { id: 'discover', label: 'Discover' },
            { id: 'activity', label: 'Activity' },
            { id: 'notifications', label: 'Notifications' },
          ] as Array<{ id: HomeTab; label: string }>
        ).map((tab) => {
          const active = homeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectHomeTab(tab.id)}
              className={`relative flex cursor-pointer items-center justify-center gap-1 py-2 text-[10.5px] font-medium transition-colors ${
                active ? theme.accentText : `${theme.muted} hover:${theme.text}`
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'notifications' && hasUnreadNotifications && (
                <span className={`h-1.5 w-1.5 rounded-full ${theme.accent}`} />
              )}
              {active && (
                <span className={`absolute right-3 bottom-0 left-3 h-[2px] rounded-t-full ${theme.accentUnderline}`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div
        data-lenis-prevent
        className={`flex-1 overflow-y-auto px-3 py-2.5 ${SCROLL_HIDDEN}`}
      >
        {homeTab === 'discover' && (
          <div className="space-y-3.5 pb-2">
            {/* Trending Now Hero Carousel */}
            <div>
              <p className={`mb-1.5 text-[11px] font-semibold ${theme.text}`}>
                Trending Now
              </p>
              <div className={`relative overflow-hidden rounded-2xl border ${theme.cardBorder}`}>
                <div
                  className="relative flex h-[156px] w-full flex-col justify-between p-3"
                  style={{ background: slide.gradient }}
                >
                  <svg
                    viewBox="0 0 260 156"
                    preserveAspectRatio="xMidYMid slice"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id={`heroGlow-${slide.id}`} cx="50%" cy="42%" r="52%">
                        <stop offset="0%" stopColor={slide.accent} stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#08120F" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <rect width="260" height="156" fill={`url(#heroGlow-${slide.id})`} />
                    <path d="M90 156 L112 36 L148 36 L170 156 Z" fill="#07120E" opacity="0.7" />
                    <circle cx="130" cy="48" r="26" stroke={slide.accent} strokeWidth="1.2" fill="none" opacity="0.35" />
                    <path d="M40 156 L58 20 M220 156 L202 20" stroke={slide.accent} strokeWidth="1" opacity="0.22" />
                    <polygon points="130,22 140,42 120,42" fill={slide.accent} opacity="0.3" />
                  </svg>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/15" />

                  <div className="relative flex items-center justify-between">
                    <span className="rounded-full bg-black/55 px-2 py-0.5 font-mono text-[8px] font-bold tracking-wider text-[#E4E1F9]">
                      {slide.tag ?? 'TRENDING'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSlideIdx((p) => (p - 1 + TRENDING_SLIDES.length) % TRENDING_SLIDES.length)
                        }
                        aria-label="Previous trending slide"
                        className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlideIdx((p) => (p + 1) % TRENDING_SLIDES.length)}
                        aria-label="Next trending slide"
                        className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <p className="font-display text-[15px] font-bold leading-tight text-white">
                      {slide.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-white/80">
                      <span>{slide.year}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-[#FFD426]">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {slide.rating?.toFixed(1)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
              <p className={`mt-1 text-center font-mono text-[9px] ${theme.muted}`}>
                {slideIdx + 1} / 20
              </p>
            </div>

            {/* Recently Watched Horizontal Row */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className={`text-[11px] font-semibold ${theme.text}`}>
                  Recently Watched
                </p>
                <button
                  type="button"
                  onClick={() => onOpenScreen('recents')}
                  className={`cursor-pointer text-[9.5px] font-medium ${theme.accentText}`}
                >
                  See all
                </button>
              </div>
              <div
                data-lenis-prevent
                className={`flex gap-2 overflow-x-auto pb-1 ${SCROLL_HIDDEN}`}
              >
                {HOME_RECENTLY_WATCHED.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenScreen('recents')}
                    className="w-[74px] shrink-0 cursor-pointer text-left"
                  >
                    <PosterArt
                      poster={item}
                      theme={theme}
                      compact
                      className={`h-[104px] w-[74px] rounded-lg border ${theme.cardBorder}`}
                    />
                    <p className={`mt-1 truncate text-[8.5px] font-medium ${theme.text}`}>
                      {item.title}
                    </p>
                    <div className={`mt-0.5 flex items-center justify-between font-mono text-[8px] ${theme.muted}`}>
                      <span className={`inline-flex items-center gap-0.5 ${theme.accentText}`}>
                        <Star className="h-2 w-2" />
                        {item.rating?.toFixed(1)}
                      </span>
                      <Eye className="h-2.5 w-2.5 opacity-80" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Top Charts Horizontal Row */}
            <div>
              <p className={`mb-1.5 text-[11px] font-semibold ${theme.text}`}>
                Top Charts
              </p>
              <div
                data-lenis-prevent
                className={`flex gap-2 overflow-x-auto pb-1 ${SCROLL_HIDDEN}`}
              >
                {TOP_CHARTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenScreen('library')}
                    className="w-[74px] shrink-0 cursor-pointer text-left"
                  >
                    <PosterArt
                      poster={item}
                      theme={theme}
                      compact
                      className={`h-[100px] w-[74px] rounded-lg border ${theme.cardBorder}`}
                    />
                    <p className={`mt-1 truncate text-[8.5px] font-medium ${theme.text}`}>
                      {item.title}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {homeTab === 'activity' && (
          <div className="space-y-2 pb-2">
            <div className="flex items-center justify-between">
              <p className={`text-[11px] font-semibold ${theme.text}`}>
                Friends&apos; updates
              </p>
              <button
                type="button"
                onClick={handleRefreshActivity}
                aria-label="Refresh activity feed"
                className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {activityItems.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition-colors duration-200 ${theme.cardBg} ${theme.cardBorder}`}
              >
                <MonogramAvatar
                  initials={item.initials}
                  color={item.avatarColor}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className={`text-[10px] leading-snug ${theme.text}`}>
                    <span className="font-semibold">{item.actor}</span>{' '}
                    <span className={theme.textSecondary}>{item.action}</span>
                  </p>
                  <p className={`mt-0.5 font-mono text-[8.5px] ${theme.muted}`}>
                    {item.timestamp}
                  </p>
                </div>
                {item.rightType === 'avatar' && item.rightInitials && (
                  <MonogramAvatar
                    initials={item.rightInitials}
                    color={item.rightAvatarColor ?? '#9D50BB'}
                    size="sm"
                  />
                )}
                {item.rightType === 'poster' && item.poster && (
                  <PosterArt
                    poster={item.poster}
                    theme={theme}
                    hideTitle
                    className={`h-11 w-8 shrink-0 rounded border ${theme.cardBorder}`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {homeTab === 'notifications' && (
          <div className="space-y-2 pb-2">
            <p className={`text-[11px] font-semibold ${theme.text}`}>
              Alerts &amp; Updates
            </p>
            {notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => onOpenNotification(notif)}
                className={`flex w-full cursor-pointer items-start gap-2.5 rounded-2xl border p-2.5 text-left transition-colors duration-200 ${theme.cardBg} ${theme.cardBorder} ${theme.cardHoverBg}`}
              >
                <span className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${theme.navPillBg} ${theme.navPillText}`}>
                  {notif.kind === 'message' ? (
                    <MessageCircle className="h-3.5 w-3.5" />
                  ) : notif.kind === 'rating' ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className={`truncate text-[10.5px] font-semibold ${theme.text}`}>
                      {notif.title}
                    </p>
                    <span className={`shrink-0 font-mono text-[8px] ${theme.muted}`}>
                      {notif.time}
                    </span>
                  </div>
                  <p className={`mt-0.5 text-[9.5px] leading-snug ${theme.muted}`}>
                    {notif.body}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LibraryScreen({
  theme,
  libraryTab,
  onSelectLibraryTab,
  bookmarkedIds,
  watchlistCount,
  onToggleBookmark,
  downloadedOnly,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  libraryTab: LibraryTab;
  onSelectLibraryTab: (tab: LibraryTab) => void;
  bookmarkedIds: string[];
  watchlistCount: number;
  onToggleBookmark: (item: MediaPoster) => void;
  downloadedOnly: boolean;
  onShowSnack: (msg: string) => void;
}) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<LibrarySort>('az');

  const sortLabel = sortBy === 'az' ? 'A-Z' : sortBy === 'rating' ? 'Rating' : 'Year';

  const cycleSort = () => {
    const next: LibrarySort =
      sortBy === 'az' ? 'rating' : sortBy === 'rating' ? 'year' : 'az';
    setSortBy(next);
    onShowSnack(`Sorted by ${next === 'az' ? 'A-Z' : next === 'rating' ? 'Rating' : 'Year'}`);
  };

  const displayedItems = useMemo(() => {
    let base: MediaPoster[] = [];
    if (libraryTab === 'watching') {
      base = WATCHING_SUBSET;
    } else if (libraryTab === 'watchlist') {
      base = WATCHLIST_CATALOG;
    } else if (libraryTab === 'watched') {
      base = WATCHED_SUBSET;
    } else {
      base = [...WATCHING_SUBSET, ...WATCHLIST_CATALOG, ...WATCHED_SUBSET].filter(
        (p) => p.downloaded,
      );
    }

    if (downloadedOnly) {
      base = base.filter((p) => p.downloaded);
    }

    const sorted = [...base];
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    } else {
      sorted.sort((a, b) => b.year - a.year);
    }
    return sorted;
  }, [downloadedOnly, libraryTab, sortBy]);

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      {/* Top Bar */}
      <div className={`flex shrink-0 items-center justify-between px-3.5 pt-1.5 pb-1 transition-colors duration-200 ${theme.barBg}`}>
        <h3 className={`font-display text-[17px] font-bold tracking-tight ${theme.text}`}>
          Library
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'grid' ? 'list' : 'grid'))}
            aria-label={viewMode === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
          >
            {viewMode === 'grid' ? (
              <List className="h-4 w-4" />
            ) : (
              <LayoutGrid className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={cycleSort}
            aria-label={`Sort library (current: ${sortLabel})`}
            title={`Sort: ${sortLabel}`}
            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 font-mono text-[9px] font-semibold ${theme.accentText} ${theme.iconBtnHover}`}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{sortLabel}</span>
          </button>
        </div>
      </div>

      {/* Scrollable sub-tabs */}
      <div
        data-lenis-prevent
        className={`flex shrink-0 gap-3 overflow-x-auto border-b px-3.5 transition-colors duration-200 ${theme.barBg} ${theme.barBorder} ${SCROLL_HIDDEN}`}
      >
        {(
          [
            { id: 'watching', label: 'Watching (3)' },
            { id: 'watchlist', label: `Watchlist (${watchlistCount})` },
            { id: 'watched', label: 'Watched (516)' },
            { id: 'downloaded', label: 'Downloaded' },
          ] as Array<{ id: LibraryTab; label: string }>
        ).map((tab) => {
          const active = libraryTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectLibraryTab(tab.id)}
              className={`relative shrink-0 cursor-pointer whitespace-nowrap py-2 text-[10px] font-medium transition-colors ${
                active ? theme.accentText : theme.muted
              }`}
            >
              {tab.label}
              {active && (
                <span className={`absolute right-0 bottom-0 left-0 h-[2px] rounded-t-full ${theme.accentUnderline}`} />
              )}
            </button>
          );
        })}
      </div>

      {downloadedOnly && (
        <div
          className={`mx-2.5 mt-2 flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[9px] ${theme.navPillBg} ${theme.navPillText} ${
            theme.isDark ? 'border-[#B8B5E8]/30' : 'border-[#544F9E]/25'
          }`}
        >
          <Download className="h-3 w-3 shrink-0" />
          <span>Filtered: Downloaded Only</span>
        </div>
      )}

      {/* Body */}
      <div
        data-lenis-prevent
        className={`flex-1 overflow-y-auto px-2.5 py-2.5 ${SCROLL_HIDDEN}`}
      >
        {displayedItems.length === 0 ? (
          <div className={`flex h-40 flex-col items-center justify-center text-center ${theme.muted}`}>
            <Download className="h-6 w-6 opacity-50" />
            <p className={`mt-2 text-[11px] font-medium ${theme.text}`}>
              No downloaded entries here
            </p>
            <p className="mt-0.5 text-[9.5px]">Turn off Downloaded Only in More.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-4 gap-1.5 pb-2">
            {displayedItems.map((item) => {
              const saved = bookmarkedIds.includes(item.id);
              return (
                <div key={item.id} className="flex flex-col">
                  <div className={`relative overflow-hidden rounded-[6px] border ${theme.cardBorder}`}>
                    <PosterArt poster={item} theme={theme} compact className="aspect-[2/3] w-full" />
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item)}
                      aria-label={saved ? `Remove ${item.title} from watchlist` : `Bookmark ${item.title}`}
                      className="absolute top-0.5 right-0.5 inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/85"
                    >
                      {saved ? (
                        <BookmarkCheck className="h-2.5 w-2.5 text-[#E4E1F9]" />
                      ) : (
                        <Bookmark className="h-2.5 w-2.5 text-white/80" />
                      )}
                    </button>
                  </div>
                  <p className={`mt-0.5 line-clamp-2 text-[7px] font-medium leading-[1.15] ${theme.text}`}>
                    {item.title}
                  </p>
                  {typeof item.rating === 'number' && (
                    <span className={`mt-0.5 inline-flex items-center gap-0.5 font-mono text-[6.5px] ${theme.accentText}`}>
                      <Star className="h-2 w-2 fill-current" />
                      {item.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5 pb-2">
            {displayedItems.map((item) => {
              const saved = bookmarkedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 rounded-xl border p-1.5 ${theme.cardBg} ${theme.cardBorder}`}
                >
                  <PosterArt
                    poster={item}
                    theme={theme}
                    hideTitle
                    className={`h-12 w-8 shrink-0 rounded border ${theme.cardBorder}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[10.5px] font-semibold ${theme.text}`}>
                      {item.title}
                    </p>
                    <p className={`font-mono text-[8.5px] ${theme.muted}`}>
                      {item.year}
                      {typeof item.rating === 'number' ? ` · ★ ${item.rating.toFixed(1)}` : ''}
                      {item.downloaded ? ' · Offline' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(item)}
                    aria-label={`Toggle bookmark for ${item.title}`}
                    className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
                  >
                    {saved ? (
                      <BookmarkCheck className="h-3.5 w-3.5" />
                    ) : (
                      <Bookmark className={`h-3.5 w-3.5 ${theme.muted}`} />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function RecentsScreen({
  theme,
  recents,
  incognitoMode,
  onPlayRecent,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  recents: RecentItem[];
  incognitoMode: boolean;
  onPlayRecent: (id: string) => void;
  onShowSnack: (msg: string) => void;
}) {
  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      <div className={`flex shrink-0 items-center justify-between border-b px-3.5 py-2 transition-colors duration-200 ${theme.barBg} ${theme.barBorder}`}>
        <h3 className={`font-display text-[17px] font-bold tracking-tight ${theme.text}`}>
          Recents
        </h3>
        {incognitoMode && (
          <span
            className={`rounded-full border px-2 py-0.5 font-mono text-[8px] font-semibold ${theme.navPillBg} ${theme.navPillText} ${
              theme.isDark ? 'border-[#B8B5E8]/35' : 'border-[#544F9E]/25'
            }`}
          >
            Incognito paused
          </span>
        )}
      </div>

      <div
        data-lenis-prevent
        className={`flex-1 space-y-2.5 overflow-y-auto px-3 py-3 ${SCROLL_HIDDEN}`}
      >
        {recents.map((item) => {
          const pct =
            item.totalMin > 0
              ? Math.min(100, Math.round((item.watchedMin / item.totalMin) * 100))
              : 0;
          const showBar = item.hasBarInitially || item.watchedMin > 0;
          return (
            <div
              key={item.id}
              className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition-colors duration-200 ${theme.cardElevatedBg} ${theme.cardBorder}`}
            >
              <PosterArt
                poster={item.poster}
                theme={theme}
                hideTitle
                className={`h-[68px] w-[48px] shrink-0 rounded-lg border ${theme.cardBorder}`}
              />

              <div className="min-w-0 flex-1">
                <p className={`line-clamp-2 text-[11px] font-semibold leading-snug ${theme.text}`}>
                  {item.title}
                </p>
                <p className={`mt-0.5 font-mono text-[8.5px] ${theme.muted}`}>
                  {item.year} · {item.status} · {item.date}
                </p>

                {showBar && (
                  <div className="mt-2">
                    <div className={`h-1 w-full overflow-hidden rounded-full ${theme.isDark ? 'bg-white/10' : 'bg-slate-300/70'}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${theme.accent}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className={`mt-1 font-mono text-[8px] ${theme.muted}`}>
                      {item.watchedMin}m watched · {formatRemaining(item.watchedMin, item.totalMin)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPlayRecent(item.id)}
                  aria-label={`Resume ${item.title}`}
                  className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.navPillBg} ${theme.navPillText} transition-opacity hover:opacity-85`}
                >
                  <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => onShowSnack(`Options for ${item.title}`)}
                  aria-label={`More options for ${item.title}`}
                  className={`inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full ${theme.muted}`}
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BrowseScreen({
  theme,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  onShowSnack: (msg: string) => void;
}) {
  const [browseTab, setBrowseTab] = useState<BrowseTab>('discover');
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BROWSE_DEFAULT_CATALOG;
    const pool = [...BROWSE_DEFAULT_CATALOG, ...WATCHLIST_CATALOG];
    const seen = new Set<string>();
    return pool.filter((item) => {
      const k = `${item.title.toLowerCase()}-${item.year}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return item.title.toLowerCase().includes(q) || String(item.year).includes(q);
    });
  }, [query]);

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      <div className={`shrink-0 px-3.5 pt-1.5 pb-1 transition-colors duration-200 ${theme.barBg}`}>
        <h3 className={`font-display text-[17px] font-bold tracking-tight ${theme.text}`}>
          Browse
        </h3>
      </div>

      <div className={`grid shrink-0 grid-cols-4 border-b px-1 transition-colors duration-200 ${theme.barBg} ${theme.barBorder}`}>
        {(
          [
            { id: 'discover', label: 'Discover' },
            { id: 'sources', label: 'Sources' },
            { id: 'extensions', label: 'Extensions' },
            { id: 'migrate', label: 'Migrate' },
          ] as Array<{ id: BrowseTab; label: string }>
        ).map((tab) => {
          const active = browseTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBrowseTab(tab.id)}
              className={`relative cursor-pointer py-2 text-[9.5px] font-medium transition-colors ${
                active ? theme.accentText : theme.muted
              }`}
            >
              {tab.label}
              {active && (
                <span className={`absolute right-2 bottom-0 left-2 h-[2px] rounded-t-full ${theme.accentUnderline}`} />
              )}
            </button>
          );
        })}
      </div>

      <div
        data-lenis-prevent
        className={`flex-1 overflow-y-auto px-3 py-2.5 ${SCROLL_HIDDEN}`}
      >
        {browseTab === 'discover' && (
          <div className="space-y-2.5 pb-2">
            {/* Search Pill */}
            <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${theme.cardBg} ${theme.chipBorder}`}>
              <Search className={`h-3.5 w-3.5 shrink-0 ${theme.muted}`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search movies and series on TMDB"
                aria-label="Search movies and series on TMDB"
                className={`min-w-0 flex-1 bg-transparent text-[10px] focus:outline-none ${theme.text} ${
                  theme.isDark ? 'placeholder:text-[#9E9CAA]' : 'placeholder:text-[#5C5A6B]'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className={`cursor-pointer ${theme.muted}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {results.length === 0 ? (
              <p className={`py-10 text-center text-[10px] ${theme.muted}`}>
                No matches for &quot;{query}&quot;
              </p>
            ) : (
              results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onShowSnack(`Opened ${item.title} (${item.source ?? 'TMDB'})`)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-2xl border p-2 text-left transition-colors duration-200 ${theme.cardBg} ${theme.cardBorder} ${theme.cardHoverBg}`}
                >
                  <PosterArt
                    poster={item}
                    theme={theme}
                    hideTitle
                    className={`h-[58px] w-[40px] shrink-0 rounded-md border ${theme.cardBorder}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[11px] font-semibold ${theme.text}`}>
                      {item.title}
                    </p>
                    <p className={`mt-0.5 font-mono text-[8.5px] ${theme.muted}`}>
                      {item.year} · {item.source ?? 'TMDB'}
                    </p>
                    {typeof item.rating === 'number' && (
                      <span className={`mt-1 inline-flex items-center gap-0.5 font-mono text-[9px] ${theme.accentText}`}>
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {item.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {browseTab === 'sources' && (
          <div className="space-y-2 pb-2">
            {[
              { name: 'TMDB Catalog', desc: 'Metadata, ratings & trending lists', status: 'Enabled' },
              { name: 'Letterboxd CSV', desc: 'Diary, watchlist & rating import', status: 'Synced' },
              { name: 'Local Storage', desc: 'Offline saved episodes & backups', status: 'Active' },
            ].map((src) => (
              <div
                key={src.name}
                className={`flex items-center justify-between rounded-2xl border p-3 ${theme.cardBg} ${theme.cardBorder}`}
              >
                <div className="min-w-0">
                  <p className={`text-[11px] font-semibold ${theme.text}`}>{src.name}</p>
                  <p className={`mt-0.5 text-[9px] ${theme.muted}`}>{src.desc}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[8.5px] font-semibold ${theme.navPillBg} ${theme.navPillText}`}>
                  {src.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {browseTab === 'extensions' && (
          <div className="space-y-2 pb-2">
            {[
              { name: 'TMDB Metadata', ver: 'v1.4.2' },
              { name: 'Subtitle Fetcher', ver: 'v0.9.8' },
              { name: 'Letterboxd Bridge', ver: 'v1.1.0' },
            ].map((ext) => (
              <div
                key={ext.name}
                className={`flex items-center justify-between rounded-2xl border p-3 ${theme.cardBg} ${theme.cardBorder}`}
              >
                <div>
                  <p className={`text-[11px] font-semibold ${theme.text}`}>{ext.name}</p>
                  <p className={`font-mono text-[8.5px] ${theme.muted}`}>{ext.ver}</p>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono text-[8.5px] ${theme.navPillBg} ${theme.navPillText} ${
                    theme.isDark ? 'border-[#B8B5E8]/30' : 'border-[#544F9E]/25'
                  }`}
                >
                  Installed
                </span>
              </div>
            ))}
          </div>
        )}

        {browseTab === 'migrate' && (
          <div className={`rounded-2xl border p-3.5 text-center ${theme.cardBg} ${theme.cardBorder}`}>
            <p className={`text-[11.5px] font-semibold ${theme.text}`}>
              Migrate Library Entries
            </p>
            <p className={`mt-1 text-[9.5px] leading-relaxed ${theme.muted}`}>
              Move titles between sources while keeping ratings, watch progress, and custom tags synced in Supabase.
            </p>
            <button
              type="button"
              onClick={() => onShowSnack('Demo library already synced')}
              className={`mt-3 cursor-pointer rounded-full px-4 py-1.5 text-[10px] font-semibold ${theme.navPillBg} ${theme.navPillText}`}
            >
              Run Check
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
