import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Clapperboard,
  Code2,
  Database,
  Download,
  EyeOff,
  HardDrive,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  SquarePen,
  Star,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  DEMO_FRIENDS,
  PROFILE_FAVORITES,
  PROFILE_RECENTLY_WATCHED,
  SETTINGS_ROWS,
  type HomeTab,
  type MessageThread,
  type ScreenId,
} from './data';
import { BingusAvatar, MonogramAvatar, PosterArt } from './PosterArt';
import type { MediaHubTheme } from './theme';

const SCROLL_HIDDEN = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

function M3Toggle({
  theme,
  checked,
  onChange,
  label,
}: {
  theme: MediaHubTheme;
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
        checked
          ? `${theme.isDark ? 'border-[#B8B5E8]' : 'border-[#544F9E]'} ${theme.accent}`
          : `${theme.toggleOffBorder} ${theme.toggleOffTrack}`
      }`}
    >
      <span
        className={`h-3.5 w-3.5 rounded-full transition-transform ${
          checked
            ? `translate-x-[18px] ${theme.toggleOnThumb}`
            : `translate-x-[2px] ${theme.toggleOffThumb}`
        }`}
      />
    </button>
  );
}

export function MoreScreen({
  theme,
  watchlistCount,
  downloadedOnly,
  onToggleDownloadedOnly,
  incognitoMode,
  onToggleIncognito,
  syncing,
  onSync,
  onOpenScreen,
  onOpenHomeActivity,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  watchlistCount: number;
  downloadedOnly: boolean;
  onToggleDownloadedOnly: () => void;
  incognitoMode: boolean;
  onToggleIncognito: () => void;
  syncing: boolean;
  onSync: () => void;
  onOpenScreen: (screen: ScreenId) => void;
  onOpenHomeActivity: (tab: HomeTab) => void;
  onShowSnack: (msg: string) => void;
}) {
  const divideClass = theme.isDark ? 'divide-white/[0.06]' : 'divide-slate-200/80';

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      <div className={`shrink-0 px-3.5 py-2 transition-colors duration-200 ${theme.barBg}`}>
        <h3 className={`font-display text-[17px] font-bold tracking-tight ${theme.text}`}>
          More
        </h3>
      </div>

      <div
        data-lenis-prevent
        className={`flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5 ${SCROLL_HIDDEN}`}
      >
        {/* Profile Summary Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onOpenScreen('profile')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenScreen('profile');
            }
          }}
          className={`cursor-pointer rounded-2xl border p-3 transition-colors duration-200 ${theme.cardBg} ${theme.cardBorder} ${theme.cardHoverBg}`}
        >
          <div className="flex items-center gap-2.5">
            <BingusAvatar size="md" />
            <div className="min-w-0 flex-1">
              <p className={`font-display text-[13px] font-bold ${theme.text}`}>
                Bingus
              </p>
              <span className={`mt-0.5 inline-block max-w-full truncate rounded-full px-2 py-0.5 text-[8.5px] ${theme.navPillBg} ${theme.navPillText}`}>
                &quot; May the Force be with you
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSync();
              }}
              aria-label="Sync Letterboxd"
              className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full ${theme.navPillBg} ${theme.navPillText} transition-opacity hover:opacity-85`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className={`my-2.5 h-px ${theme.divider}`} />

          <div className="grid grid-cols-3 text-center">
            <div>
              <p className={`font-mono text-[12px] font-bold ${theme.text}`}>516</p>
              <p className={`text-[8.5px] ${theme.muted}`}>Films</p>
            </div>
            <div>
              <p className={`font-mono text-[12px] font-bold ${theme.text}`}>{watchlistCount}</p>
              <p className={`text-[8.5px] ${theme.muted}`}>Watchlist</p>
            </div>
            <div>
              <p className={`font-mono text-[12px] font-bold ${theme.text}`}>3.7★</p>
              <p className={`text-[8.5px] ${theme.muted}`}>Avg Rating</p>
            </div>
          </div>
        </div>

        {/* Toggles Card */}
        <div className={`divide-y rounded-2xl border ${theme.cardBg} ${theme.cardBorder} ${divideClass}`}>
          <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <Download className={`h-4 w-4 shrink-0 ${theme.accentText}`} />
              <div className="min-w-0">
                <p className={`text-[11px] font-medium ${theme.text}`}>Downloaded Only</p>
                <p className={`truncate text-[8.5px] ${theme.muted}`}>
                  Filters all entries in your library
                </p>
              </div>
            </div>
            <M3Toggle
              theme={theme}
              checked={downloadedOnly}
              onChange={onToggleDownloadedOnly}
              label="Downloaded Only"
            />
          </div>

          <div className="flex items-center justify-between gap-2.5 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <EyeOff className={`h-4 w-4 shrink-0 ${theme.accentText}`} />
              <div className="min-w-0">
                <p className={`text-[11px] font-medium ${theme.text}`}>Incognito Mode</p>
                <p className={`truncate text-[8.5px] ${theme.muted}`}>Pauses watch history</p>
              </div>
            </div>
            <M3Toggle
              theme={theme}
              checked={incognitoMode}
              onChange={onToggleIncognito}
              label="Incognito Mode"
            />
          </div>
        </div>

        {/* Menu Card */}
        <div className={`divide-y overflow-hidden rounded-2xl border ${theme.cardBg} ${theme.cardBorder} ${divideClass}`}>
          <button
            type="button"
            onClick={() => onOpenHomeActivity('activity')}
            className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left ${theme.cardHoverBg}`}
          >
            <div className="flex items-center gap-2.5">
              <Activity className={`h-4 w-4 ${theme.accentText}`} />
              <div>
                <p className={`text-[11px] font-medium ${theme.text}`}>Activity</p>
                <p className={`text-[8.5px] ${theme.muted}`}>Friends&apos; recent updates</p>
              </div>
            </div>
            <ChevronRight className={`h-3.5 w-3.5 ${theme.muted}`} />
          </button>

          <button
            type="button"
            onClick={() => onOpenScreen('profile')}
            className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left ${theme.cardHoverBg}`}
          >
            <div className="flex items-center gap-2.5">
              <Users className={`h-4 w-4 ${theme.accentText}`} />
              <div>
                <p className={`text-[11px] font-medium ${theme.text}`}>Friends</p>
                <p className={`text-[8.5px] ${theme.muted}`}>5 friends</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex -space-x-1.5">
                {DEMO_FRIENDS.slice(0, 3).map((f) => (
                  <MonogramAvatar
                    key={f.id}
                    initials={f.initials}
                    color={f.color}
                    size="xs"
                    className={theme.isDark ? 'border-[#1A1922]' : 'border-[#F2F1F8]'}
                  />
                ))}
              </div>
              <ChevronRight className={`h-3.5 w-3.5 ${theme.muted}`} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onShowSnack('Download queue is empty')}
            className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left ${theme.cardHoverBg}`}
          >
            <Download className={`h-4 w-4 ${theme.accentText}`} />
            <div>
              <p className={`text-[11px] font-medium ${theme.text}`}>Download Queue</p>
              <p className={`text-[8.5px] ${theme.muted}`}>Offline queue &amp; saved videos</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onShowSnack('516 films · 205 rated · 3.7 avg')}
            className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left ${theme.cardHoverBg}`}
          >
            <BarChart3 className={`h-4 w-4 ${theme.accentText}`} />
            <p className={`text-[11px] font-medium ${theme.text}`}>Statistics</p>
          </button>

          <button
            type="button"
            onClick={() => onShowSnack('Cache: 48.2 MB used')}
            className={`flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left ${theme.cardHoverBg}`}
          >
            <HardDrive className={`h-4 w-4 ${theme.accentText}`} />
            <p className={`text-[11px] font-medium ${theme.text}`}>Data and Storage</p>
          </button>
        </div>

        {/* Bottom Settings Card */}
        <button
          type="button"
          onClick={() => onOpenScreen('settings')}
          className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3 py-2.5 text-left ${theme.cardBg} ${theme.cardBorder} ${theme.cardHoverBg}`}
        >
          <div className="flex items-center gap-2.5">
            <Settings className={`h-4 w-4 ${theme.accentText}`} />
            <p className={`text-[11px] font-medium ${theme.text}`}>Settings</p>
          </div>
          <ChevronRight className={`h-3.5 w-3.5 ${theme.muted}`} />
        </button>
      </div>
    </div>
  );
}

export function ProfileScreen({
  theme,
  watchlistCount,
  onBack,
  onOpenMessages,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  watchlistCount: number;
  onBack: () => void;
  onOpenMessages: () => void;
  onShowSnack: (msg: string) => void;
}) {
  return (
    <div
      data-lenis-prevent
      className={`min-h-0 flex-1 overflow-y-auto pb-4 transition-colors duration-200 ${theme.phoneBg} ${SCROLL_HIDDEN}`}
    >
      {/* Monochrome Editorial Banner */}
      <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-[#2B2B33] via-[#17171C] to-[#0B0B0F]">
        <svg
          viewBox="0 0 300 112"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          aria-hidden="true"
        >
          <line x1="20" y1="0" x2="90" y2="112" stroke="white" strokeWidth="1" />
          <line x1="120" y1="0" x2="180" y2="112" stroke="white" strokeWidth="0.8" />
          <circle cx="235" cy="40" r="34" stroke="white" strokeWidth="1.2" fill="none" />
          <circle cx="235" cy="40" r="18" fill="white" opacity="0.15" />
        </svg>
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
            theme.isDark ? 'from-[#0E0E13]' : 'from-[#FFFFFF]'
          } via-transparent to-black/35`}
        />

        <div className="relative flex items-center justify-between px-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/75"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenMessages}
              aria-label="Open messages"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/75"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onShowSnack('Profile link copied (demo)')}
              aria-label="More profile options"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/75"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Overlapping Avatar & Identity */}
      <div className="-mt-8 flex flex-col items-center px-3 text-center">
        <BingusAvatar
          size="lg"
          className={theme.isDark ? 'border-[#0E0E13]' : 'border-white'}
        />
        <h3 className={`mt-2 font-display text-[16px] font-bold ${theme.text}`}>
          Bingus
        </h3>
        <p className={`font-mono text-[9.5px] ${theme.muted}`}>@bingus</p>

        <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9px] ${theme.cardBg} ${theme.cardBorder} ${theme.accentText}`}>
          &quot; May the Force be with you
          <Pencil className={`h-2.5 w-2.5 ${theme.muted}`} />
        </span>

        <button
          type="button"
          onClick={() => onShowSnack('Demo profile is read-only')}
          className={`mt-2 cursor-pointer rounded-full border px-4 py-1 text-[9.5px] font-medium ${theme.navPillBg} ${theme.navPillText} ${theme.cardBorder}`}
        >
          Edit Profile
        </button>
      </div>

      <div className="mt-3 space-y-3 px-3">
        {/* 4-column Stats Card */}
        <div className={`grid grid-cols-4 rounded-2xl border py-2.5 text-center ${theme.cardBg} ${theme.cardBorder}`}>
          <div>
            <p className={`font-mono text-[12px] font-bold ${theme.text}`}>516</p>
            <p className={`text-[8px] ${theme.muted}`}>Films</p>
          </div>
          <div>
            <p className={`font-mono text-[12px] font-bold ${theme.text}`}>{watchlistCount}</p>
            <p className={`text-[8px] ${theme.muted}`}>Watchlist</p>
          </div>
          <div>
            <p className={`font-mono text-[12px] font-bold ${theme.text}`}>205</p>
            <p className={`text-[8px] ${theme.muted}`}>Rated</p>
          </div>
          <div>
            <p className={`font-mono text-[12px] font-bold ${theme.text}`}>3.7★</p>
            <p className={`text-[8px] ${theme.muted}`}>Avg</p>
          </div>
        </div>

        {/* Favorites */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className={`text-[11px] font-semibold ${theme.text}`}>Favorites</p>
            <span className={`text-[9px] ${theme.accentText}`}>Edit</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PROFILE_FAVORITES.map((fav) => (
              <PosterArt
                key={fav.id}
                poster={fav}
                theme={theme}
                compact
                className={`aspect-[2/3] w-full rounded-md border ${theme.cardBorder}`}
              />
            ))}
          </div>
        </div>

        {/* Likes Row */}
        <button
          type="button"
          onClick={() => onShowSnack('6 liked films in demo')}
          className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border px-3 py-2 text-[11px] font-medium ${theme.cardBg} ${theme.cardBorder} ${theme.text} ${theme.cardHoverBg}`}
        >
          <span className="inline-flex items-center gap-2">
            <Heart className={`h-3.5 w-3.5 ${theme.accentText}`} />
            Likes
          </span>
          <span className={`inline-flex items-center gap-1 font-mono text-[10px] ${theme.muted}`}>
            6
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>

        {/* Badges */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className={`text-[11px] font-semibold ${theme.text}`}>Badges</p>
            <span className={`text-[9px] ${theme.accentText}`}>See All</span>
          </div>
          <div className={`grid grid-cols-4 gap-1.5 rounded-2xl border p-2.5 text-center ${theme.cardBg} ${theme.cardBorder}`}>
            {[
              { label: 'Developer', color: '#0D9488', icon: Code2 },
              { label: 'Early Access', color: '#D97706', icon: Sparkles },
              { label: 'Letterboxd', color: '#16A34A', icon: Clapperboard },
              { label: "Lumière's Spark", color: '#6366F1', icon: Sun },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.label} className="flex flex-col items-center gap-1">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${theme.cardBorder}`}
                    style={{ backgroundColor: `${b.color}22`, color: b.color }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className={`line-clamp-2 text-[7px] leading-tight ${theme.textSecondary}`}>
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Friends */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className={`text-[11px] font-semibold ${theme.text}`}>
              Friends <span className={`font-mono text-[9.5px] ${theme.muted}`}>5</span>
            </p>
            <span className={`text-[9px] ${theme.accentText}`}>See all</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {DEMO_FRIENDS.slice(0, 4).map((f) => (
              <div key={f.id} className="flex flex-col items-center gap-1">
                <MonogramAvatar initials={f.initials} color={f.color} size="lg" />
                <span className={`truncate text-[8.5px] ${theme.textSecondary}`}>{f.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recently Watched */}
        <div>
          <p className={`mb-1.5 text-[11px] font-semibold ${theme.text}`}>
            Recently Watched
          </p>
          <div
            data-lenis-prevent
            className={`flex gap-2 overflow-x-auto pb-1 ${SCROLL_HIDDEN}`}
          >
            {PROFILE_RECENTLY_WATCHED.map((item) => (
              <div key={item.id} className="w-[62px] shrink-0">
                <PosterArt
                  poster={item}
                  theme={theme}
                  compact
                  className={`h-[88px] w-[62px] rounded-md border ${theme.cardBorder}`}
                />
                <p className={`mt-1 truncate text-[7.5px] ${theme.text}`}>{item.title}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MessagesScreen({
  theme,
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onBack,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  threads: MessageThread[];
  activeThreadId: string | null;
  onSelectThread: (id: string | null) => void;
  onSendMessage: (threadId: string, text: string) => void;
  onBack: () => void;
  onShowSnack: (msg: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [activeThreadId, threads],
  );
  const divideClass = theme.isDark ? 'divide-white/[0.05]' : 'divide-slate-200/80';

  if (activeThread) {
    return (
      <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
        <div className={`flex shrink-0 items-center justify-between border-b px-3 py-2 ${theme.barBg} ${theme.barBorder}`}>
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectThread(null)}
              aria-label="Back to inbox"
              className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <MonogramAvatar
              initials={activeThread.initials}
              color={activeThread.avatarColor}
              size="sm"
            />
            <div className="min-w-0">
              <p className={`truncate text-[11.5px] font-semibold ${theme.text}`}>
                {activeThread.name}
              </p>
              <p className={`font-mono text-[8px] ${theme.muted}`}>{activeThread.handle}</p>
            </div>
          </div>
          <MoreVertical className={`h-3.5 w-3.5 ${theme.muted}`} />
        </div>

        <div
          data-lenis-prevent
          className={`flex-1 space-y-2 overflow-y-auto px-3 py-3 ${SCROLL_HIDDEN}`}
        >
          {activeThread.messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}
            >
              {m.sharedPoster && (
                <div className={`mb-1 flex w-[188px] items-center gap-2 rounded-xl border p-2 ${theme.cardElevatedBg} ${theme.cardBorder}`}>
                  <div className="h-12 w-8 shrink-0 rounded bg-gradient-to-b from-[#3F3F46] to-[#18181B]" />
                  <div className="min-w-0">
                    <p className={`text-[7.5px] uppercase tracking-wider ${theme.accentText}`}>
                      Shared film
                    </p>
                    <p className={`truncate text-[10px] font-semibold ${theme.text}`}>
                      {m.sharedPoster.title}
                    </p>
                    <p className={`inline-flex items-center gap-0.5 font-mono text-[8px] ${theme.muted}`}>
                      {m.sharedPoster.year} ·
                      <Star className="h-2 w-2 fill-current text-[#E5A00D]" />
                      {m.sharedPoster.rating}
                    </p>
                  </div>
                </div>
              )}
              {m.text && (
                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-1.5 text-[10.5px] leading-snug ${
                    m.sender === 'me'
                      ? `${theme.navPillBg} ${theme.text}`
                      : `${theme.cardBg} ${theme.textSecondary}`
                  }`}
                >
                  {m.text}
                </div>
              )}
              <span className={`mt-0.5 px-1 font-mono text-[7.5px] ${theme.muted}`}>
                {m.time}
              </span>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = draft.trim();
            if (!clean) return;
            onSendMessage(activeThread.id, clean);
            setDraft('');
          }}
          className={`flex shrink-0 items-center gap-1.5 border-t px-2.5 py-2 ${theme.barBg} ${theme.barBorder}`}
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message..."
            aria-label="Message input"
            className={`min-w-0 flex-1 rounded-full border px-3 py-1.5 text-[10.5px] focus:outline-none ${theme.cardBg} ${theme.chipBorder} ${theme.text} ${
              theme.isDark ? 'placeholder:text-[#9E9CAA]' : 'placeholder:text-[#5C5A6B]'
            }`}
          />
          <button
            type="submit"
            aria-label="Send message"
            className={`inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full ${theme.accent} ${
              theme.isDark ? 'text-[#121118]' : 'text-white'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      <div className={`flex shrink-0 items-center justify-between border-b px-3 py-2 ${theme.barBg} ${theme.barBorder}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h3 className={`font-display text-[16px] font-bold tracking-tight ${theme.text}`}>
            Messages
          </h3>
        </div>
        <button
          type="button"
          onClick={() => onShowSnack('Select a friend to start chatting')}
          aria-label="New message"
          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
        >
          <SquarePen className="h-4 w-4" />
        </button>
      </div>

      <div
        data-lenis-prevent
        className={`flex-1 divide-y overflow-y-auto px-2 py-1 ${divideClass} ${SCROLL_HIDDEN}`}
      >
        {threads.map((thr) => (
          <button
            key={thr.id}
            type="button"
            onClick={() => onSelectThread(thr.id)}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2.5 text-left transition-colors ${theme.cardHoverBg}`}
          >
            <div className="relative">
              <MonogramAvatar initials={thr.initials} color={thr.avatarColor} size="md" />
              {thr.unread && (
                <span
                  className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border ${theme.accent} ${
                    theme.isDark ? 'border-[#0E0E13]' : 'border-white'
                  }`}
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className={`truncate text-[11.5px] font-semibold ${theme.text}`}>
                  {thr.name}
                </p>
                <span className={`shrink-0 font-mono text-[8.5px] ${theme.muted}`}>
                  {thr.date}
                </span>
              </div>
              <p
                className={`mt-0.5 truncate text-[9.5px] ${
                  thr.unread ? `font-medium ${theme.accentText}` : theme.muted
                }`}
              >
                {thr.preview}
              </p>
            </div>
            <MoreVertical className={`h-3.5 w-3.5 shrink-0 ${theme.muted} opacity-70`} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsScreen({
  theme,
  onBack,
  onOpenScreen,
  onShowSnack,
}: {
  theme: MediaHubTheme;
  onBack: () => void;
  onOpenScreen: (screen: ScreenId) => void;
  onShowSnack: (msg: string) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const divideClass = theme.isDark ? 'divide-white/[0.05]' : 'divide-slate-200/80';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SETTINGS_ROWS;
    return SETTINGS_ROWS.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className={`flex min-h-0 flex-1 flex-col transition-colors duration-200 ${theme.phoneBg}`}>
      <div className={`flex shrink-0 items-center justify-between border-b px-3 py-2 ${theme.barBg} ${theme.barBorder}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to More"
            className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h3 className={`font-display text-[16px] font-bold tracking-tight ${theme.text}`}>
            Settings
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setSearchOpen((prev) => !prev);
            setQuery('');
          }}
          aria-label="Search settings"
          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full ${theme.accentText} ${theme.iconBtnHover}`}
        >
          {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </button>
      </div>

      {searchOpen && (
        <div className={`shrink-0 border-b px-3 pb-2 ${theme.barBg} ${theme.barBorder}`}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter settings..."
            aria-label="Filter settings"
            className={`w-full rounded-full border px-3 py-1.5 text-[10px] focus:outline-none ${theme.cardBg} ${theme.chipBorder} ${theme.text} ${
              theme.isDark ? 'placeholder:text-[#9E9CAA]' : 'placeholder:text-[#5C5A6B]'
            }`}
          />
        </div>
      )}

      <div
        data-lenis-prevent
        className={`flex-1 divide-y overflow-y-auto px-2 py-1 ${divideClass} ${SCROLL_HIDDEN}`}
      >
        {filtered.map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => {
              if (row.targetScreen) {
                onOpenScreen(row.targetScreen);
              } else {
                onShowSnack(`${row.title}: demo setting`);
              }
            }}
            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors ${theme.cardHoverBg}`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {row.id === 'storage' ? (
                <Database className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
              ) : (
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full opacity-75 ${theme.accent}`} />
              )}
              <div className="min-w-0">
                <p className={`truncate text-[11px] font-medium ${theme.text}`}>
                  {row.title}
                </p>
                <p className={`truncate text-[8.5px] ${theme.muted}`}>{row.subtitle}</p>
              </div>
            </div>
            <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${theme.muted} opacity-70`} />
          </button>
        ))}
      </div>
    </div>
  );
}
