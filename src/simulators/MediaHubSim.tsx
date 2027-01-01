import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bluetooth,
  BookOpen,
  Compass,
  EyeOff,
  History,
  Home,
  Moon,
  MoreHorizontal,
  Signal,
  Smartphone,
  Sun,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';
import {
  BASE_EXTRA_WATCHLIST,
  INITIAL_ACTIVITY,
  INITIAL_NOTIFICATIONS,
  INITIAL_RECENTS,
  INITIAL_THREADS,
  PUSH_ALERT_TEMPLATES,
  WATCHLIST_CATALOG,
  type HomeTab,
  type LibraryTab,
  type MediaPoster,
  type MessageThread,
  type NotificationItem,
  type PushAlertTemplate,
  type RecentItem,
  type ScreenId,
} from './mediahub/data';
import {
  BrowseScreen,
  HomeScreen,
  LibraryScreen,
  RecentsScreen,
} from './mediahub/screensPrimary';
import {
  MessagesScreen,
  MoreScreen,
  ProfileScreen,
  SettingsScreen,
} from './mediahub/screensSecondary';
import { SimulatorToolsPanel } from './mediahub/SimulatorToolsPanel';
import { getMediaHubTheme } from './mediahub/theme';

const PHONE_W = 306;
const PHONE_H = 630;

const BOTTOM_TABS: Array<{ id: ScreenId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'recents', label: 'Recents', icon: History },
  { id: 'browse', label: 'Browse', icon: Compass },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

const TOP_LEVEL_SCREENS = new Set<ScreenId>([
  'home',
  'library',
  'recents',
  'browse',
  'more',
]);

function formatStatusTime(date: Date): string {
  return date
    .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
    .replace(/^24:/, '00:');
}

export default function MediaHubSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const phoneSlotRef = useRef<HTMLDivElement | null>(null);
  const [phoneScale, setPhoneScale] = useState(0.92);

  // Default Light (White) Theme
  const [isDark, setIsDark] = useState(false);
  const theme = useMemo(() => getMediaHubTheme(isDark), [isDark]);

  // Real-time local clock
  const [statusTime, setStatusTime] = useState<string>(() =>
    formatStatusTime(new Date()),
  );

  // Navigation state
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('home');
  const [homeTab, setHomeTab] = useState<HomeTab>('discover');
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('watchlist');

  // Shared app state
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    WATCHLIST_CATALOG.map((p) => p.id),
  );
  const [recents, setRecents] = useState<RecentItem[]>(INITIAL_RECENTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS,
  );
  const [threads, setThreads] = useState<MessageThread[]>(INITIAL_THREADS);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  // Toggles & telemetry
  const [downloadedOnly, setDownloadedOnly] = useState(false);
  const [incognitoMode, setIncognitoMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [apiLatency, setApiLatency] = useState(42);
  const [fcmStatus, setFcmStatus] = useState<'Cached' | 'Delivered'>('Cached');
  const [pushCursor, setPushCursor] = useState(0);
  const [activeNotification, setActiveNotification] =
    useState<PushAlertTemplate | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const pushTimerRef = useRef<number | null>(null);
  const fcmTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const snackTimerRef = useRef<number | null>(null);

  const watchlistCount = BASE_EXTRA_WATCHLIST + bookmarkedIds.length;
  const hasUnreadNotifications = useMemo(
    () => notifications.some((n) => n.unread),
    [notifications],
  );

  // Keep real-time status bar clock updated while simulator is active
  useEffect(() => {
    if (!simActive) return;
    setStatusTime(formatStatusTime(new Date()));
    const interval = window.setInterval(() => {
      setStatusTime(formatStatusTime(new Date()));
    }, 15000);
    return () => window.clearInterval(interval);
  }, [simActive]);

  // Responsive phone scaling based on available container height/width
  useEffect(() => {
    const el = phoneSlotRef.current;
    if (!el) return;

    const computeScale = () => {
      const rect = el.getBoundingClientRect();
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop) {
        const availH = Math.max(360, rect.height);
        setPhoneScale(Math.min(1, Math.max(0.62, availH / PHONE_H)));
      } else {
        const availW = Math.max(240, rect.width || window.innerWidth - 48);
        setPhoneScale(Math.min(1, Math.max(0.78, (availW - 12) / PHONE_W)));
      }
    };

    computeScale();
    const ro = new ResizeObserver(computeScale);
    ro.observe(el);
    window.addEventListener('resize', computeScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeScale);
    };
  }, []);

  // Cleanup timers cleanly when unmounted or inactive
  useEffect(() => {
    if (!simActive) {
      if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
      if (fcmTimerRef.current !== null) window.clearTimeout(fcmTimerRef.current);
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      if (snackTimerRef.current !== null) window.clearTimeout(snackTimerRef.current);
    }
    return () => {
      if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
      if (fcmTimerRef.current !== null) window.clearTimeout(fcmTimerRef.current);
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
      if (snackTimerRef.current !== null) window.clearTimeout(snackTimerRef.current);
    };
  }, [simActive]);

  const showSnack = useCallback((msg: string) => {
    setSnackbar(msg);
    if (snackTimerRef.current !== null) {
      window.clearTimeout(snackTimerRef.current);
    }
    snackTimerRef.current = window.setTimeout(() => {
      setSnackbar(null);
      snackTimerRef.current = null;
    }, 2400);
  }, []);

  const navigateTo = useCallback(
    (next: ScreenId, nextHomeTab?: HomeTab) => {
      if (next !== activeScreen && TOP_LEVEL_SCREENS.has(activeScreen)) {
        setPreviousScreen(activeScreen);
      }
      setActiveScreen(next);
      if (next === 'home' && nextHomeTab) {
        setHomeTab(nextHomeTab);
        if (nextHomeTab === 'notifications') {
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
        }
      }
      if (next !== 'messages') {
        setActiveThreadId(null);
      }
    },
    [activeScreen],
  );

  const handleSelectHomeTab = useCallback((tab: HomeTab) => {
    setHomeTab(tab);
    if (tab === 'notifications') {
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    }
  }, []);

  const handleToggleBookmark = useCallback(
    (item: MediaPoster) => {
      setBookmarkedIds((prev) => {
        const exists = prev.includes(item.id);
        showSnack(
          exists
            ? `Removed ${item.title} from Watchlist`
            : `Saved ${item.title} to Watchlist`,
        );
        return exists ? prev.filter((id) => id !== item.id) : [...prev, item.id];
      });
    },
    [showSnack],
  );

  const handlePlayRecent = useCallback(
    (id: string) => {
      if (incognitoMode) {
        showSnack('Incognito active - history paused');
        return;
      }
      setRecents((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextWatched = Math.min(item.totalMin, item.watchedMin + 2);
          showSnack(`Resumed ${item.title} (+2m)`);
          return { ...item, watchedMin: nextWatched, hasBarInitially: true };
        }),
      );
    },
    [incognitoMode, showSnack],
  );

  const handleToggleIncognito = useCallback(() => {
    setIncognitoMode((prev) => {
      const next = !prev;
      showSnack(
        next ? 'Incognito Mode enabled - history paused' : 'Incognito Mode turned off',
      );
      return next;
    });
  }, [showSnack]);

  const handleToggleDownloadedOnly = useCallback(() => {
    setDownloadedOnly((prev) => {
      const next = !prev;
      showSnack(next ? 'Filtering Downloaded Only' : 'Showing all library entries');
      return next;
    });
  }, [showSnack]);

  const handleSyncLetterboxd = useCallback(() => {
    if (syncing) return;
    setSyncing(true);
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      setSyncing(false);
      const nextLatency = 36 + ((Date.now() % 23) | 0);
      setApiLatency(nextLatency);
      showSnack('Letterboxd synced - 516 films');
      syncTimerRef.current = null;
    }, 850);
  }, [showSnack, syncing]);

  const handleTestPush = useCallback(() => {
    const alert = PUSH_ALERT_TEMPLATES[pushCursor % PUSH_ALERT_TEMPLATES.length];
    setPushCursor((c) => c + 1);
    setActiveNotification(alert);
    setFcmStatus('Delivered');

    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: alert.title,
        body: alert.body,
        time: 'now',
        targetScreen: alert.targetScreen,
        targetHomeTab: alert.targetHomeTab,
        unread: !(activeScreen === 'home' && homeTab === 'notifications'),
        kind: alert.kind,
      },
      ...prev,
    ]);

    if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      setActiveNotification(null);
      pushTimerRef.current = null;
    }, 4200);

    if (fcmTimerRef.current !== null) window.clearTimeout(fcmTimerRef.current);
    fcmTimerRef.current = window.setTimeout(() => {
      setFcmStatus('Cached');
      fcmTimerRef.current = null;
    }, 5200);
  }, [activeScreen, homeTab, pushCursor]);

  const handleOpenNotificationBanner = useCallback(() => {
    if (!activeNotification) return;
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
    const target = activeNotification;
    setActiveNotification(null);
    navigateTo(target.targetScreen, target.targetHomeTab);
  }, [activeNotification, navigateTo]);

  const handleOpenNotificationRow = useCallback(
    (item: NotificationItem) => {
      navigateTo(item.targetScreen, item.targetHomeTab);
    },
    [navigateTo],
  );

  const handleSendMessage = useCallback((threadId: string, text: string) => {
    setThreads((prev) =>
      prev.map((thr) =>
        thr.id === threadId
          ? {
              ...thr,
              preview: text,
              date: 'Now',
              unread: false,
              messages: [
                ...thr.messages,
                { id: `u-${Date.now()}`, sender: 'me', text, time: 'now' },
              ],
            }
          : thr,
      ),
    );
  }, []);

  const routeLabel = useMemo(() => {
    if (activeScreen === 'home') {
      return `Home / ${homeTab[0].toUpperCase()}${homeTab.slice(1)}`;
    }
    if (activeScreen === 'library') {
      return `Library / ${libraryTab[0].toUpperCase()}${libraryTab.slice(1)}`;
    }
    if (activeScreen === 'messages' && activeThreadId) {
      const thr = threads.find((t) => t.id === activeThreadId);
      return thr ? `Messages / ${thr.name}` : 'Messages';
    }
    return activeScreen[0].toUpperCase() + activeScreen.slice(1);
  }, [activeScreen, activeThreadId, homeTab, libraryTab, threads]);

  const showBottomNav = TOP_LEVEL_SCREENS.has(activeScreen);
  const scaledW = Math.round(PHONE_W * phoneScale);
  const scaledH = Math.round(PHONE_H * phoneScale);

  // Keep status bar legible above the dark editorial Profile banner even in light mode
  const isProfileScreen = activeScreen === 'profile';
  const statusBarBg = isProfileScreen ? 'bg-[#111018]' : theme.statusBarBg;
  const statusBarText = isProfileScreen ? 'text-[#F2F1F6]' : theme.statusBarText;
  const batteryBorder =
    isProfileScreen || isDark ? 'border-white/50' : 'border-[#14131B]/45';

  return (
    <div
      className={`flex h-auto min-h-0 w-full flex-col overflow-x-clip transition-colors duration-200 lg:h-full lg:overflow-hidden ${theme.stageBg} ${theme.text}`}
    >
      {/* Compact Non-Navigational Top Bar */}
      <div
        className={`flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3 transition-colors duration-200 ${theme.topBarBg} ${theme.topBarBorder}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5">
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-md font-mono text-[9px] font-bold ${
                isDark
                  ? 'bg-[#323045] text-[#C4C1F5]'
                  : 'bg-[#E4E1F9] text-[#2F2A6B]'
              }`}
            >
              <Smartphone className="h-3 w-3" />
            </span>
            <span className={`text-xs font-semibold tracking-tight ${theme.text}`}>
              MediaHub
            </span>
          </div>

          <span
            className={`hidden h-3.5 w-px sm:inline-block ${theme.isDark ? 'bg-white/10' : 'bg-slate-200'}`}
            aria-hidden="true"
          />

          <span className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${theme.muted}`}>
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
            Offline Demo
          </span>
        </div>

        {/* NirvanaSim-matched Dark / Light Theme Toggle */}
        <button
          type="button"
          onClick={() => setIsDark((d) => !d)}
          aria-pressed={isDark}
          aria-label="Toggle dark theme"
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors duration-200 ${
            isDark
              ? 'border-white/15 bg-[#191926] text-[#F2F1F6] hover:bg-[#232333]'
              : 'border-slate-200 bg-[#F5F5FA] text-[#14131B] hover:bg-slate-200/70'
          }`}
        >
          {isDark ? (
            <Sun className="h-3 w-3 text-[#FFD426]" />
          ) : (
            <Moon className="h-3 w-3" />
          )}
          <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      {/* Main Centered Workspace */}
      <div
        data-lenis-prevent
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 overflow-visible p-3 sm:p-4 lg:flex-row lg:gap-8 lg:overflow-hidden"
      >
        {/* Scaled Android Phone Frame */}
        <div
          ref={phoneSlotRef}
          className="flex min-h-0 w-full shrink-0 items-center justify-center lg:h-full lg:w-auto"
        >
          <div
            className="relative shrink-0"
            style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
          >
            <div
              className="relative flex flex-col overflow-hidden rounded-[38px] bg-[#1D1E26] p-[8px] shadow-2xl ring-1 ring-white/15"
              style={{
                width: `${PHONE_W}px`,
                height: `${PHONE_H}px`,
                transform: `scale(${phoneScale})`,
                transformOrigin: 'top left',
              }}
            >
              {/* Inner Phone Display */}
              <div
                className={`relative flex h-full w-full flex-col overflow-hidden rounded-[30px] transition-colors duration-200 ${theme.phoneBg}`}
              >
                {/* Punch-hole Camera */}
                <span
                  className="pointer-events-none absolute top-[9px] left-1/2 z-30 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10"
                  aria-hidden="true"
                />

                {/* Android Status Bar (Real-time clock + 80% battery) */}
                <div
                  className={`z-20 flex h-7 shrink-0 items-center justify-between px-5 text-[10px] font-medium transition-colors duration-200 ${statusBarBg} ${statusBarText}`}
                >
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <span>{statusTime}</span>
                    {incognitoMode && (
                      <EyeOff
                        className={`h-2.5 w-2.5 ${isProfileScreen ? 'text-[#C4C1F5]' : theme.accentText}`}
                        aria-label="Incognito active"
                      />
                    )}
                  </span>

                  <span className="inline-flex items-center gap-1 opacity-90">
                    <Bluetooth className="h-2.5 w-2.5" />
                    <Signal className="h-2.5 w-2.5" />
                    <Wifi className="h-2.5 w-2.5" />
                    <span
                      className={`ml-0.5 inline-flex items-center rounded-[4px] border px-1 py-0 text-[7.5px] font-bold leading-[11px] ${batteryBorder}`}
                    >
                      80
                    </span>
                  </span>
                </div>

                {/* In-Phone FCM Push Notification Banner */}
                {activeNotification && (
                  <div
                    className={`absolute top-7 right-2.5 left-2.5 z-40 rounded-2xl border p-2.5 shadow-xl backdrop-blur transition-all ${theme.bannerBg} ${theme.bannerBorder}`}
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={handleOpenNotificationBanner}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 text-left"
                      >
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${theme.navPillBg} ${theme.navPillText}`}
                        >
                          <Zap className="h-3 w-3" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`flex items-center gap-1 font-mono text-[8px] uppercase tracking-wider ${theme.accentText}`}
                          >
                            MediaHub · now
                          </span>
                          <span
                            className={`block truncate text-[10.5px] font-semibold ${theme.bannerText}`}
                          >
                            {activeNotification.title}
                          </span>
                          <span className={`block truncate text-[9px] ${theme.bannerMuted}`}>
                            {activeNotification.body}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveNotification(null)}
                        aria-label="Dismiss notification"
                        className={`inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full ${theme.bannerMuted} ${theme.iconBtnHover}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Screen Viewport */}
                <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                  {activeScreen === 'home' && (
                    <HomeScreen
                      theme={theme}
                      homeTab={homeTab}
                      onSelectHomeTab={handleSelectHomeTab}
                      onOpenScreen={(s) => navigateTo(s)}
                      activityItems={INITIAL_ACTIVITY}
                      notifications={notifications}
                      hasUnreadNotifications={hasUnreadNotifications}
                      onOpenNotification={handleOpenNotificationRow}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'library' && (
                    <LibraryScreen
                      theme={theme}
                      libraryTab={libraryTab}
                      onSelectLibraryTab={setLibraryTab}
                      bookmarkedIds={bookmarkedIds}
                      watchlistCount={watchlistCount}
                      onToggleBookmark={handleToggleBookmark}
                      downloadedOnly={downloadedOnly}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'recents' && (
                    <RecentsScreen
                      theme={theme}
                      recents={recents}
                      incognitoMode={incognitoMode}
                      onPlayRecent={handlePlayRecent}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'browse' && (
                    <BrowseScreen theme={theme} onShowSnack={showSnack} />
                  )}

                  {activeScreen === 'more' && (
                    <MoreScreen
                      theme={theme}
                      watchlistCount={watchlistCount}
                      downloadedOnly={downloadedOnly}
                      onToggleDownloadedOnly={handleToggleDownloadedOnly}
                      incognitoMode={incognitoMode}
                      onToggleIncognito={handleToggleIncognito}
                      syncing={syncing}
                      onSync={handleSyncLetterboxd}
                      onOpenScreen={(s) => navigateTo(s)}
                      onOpenHomeActivity={(tab) => navigateTo('home', tab)}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'profile' && (
                    <ProfileScreen
                      theme={theme}
                      watchlistCount={watchlistCount}
                      onBack={() => navigateTo('more')}
                      onOpenMessages={() => navigateTo('messages')}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'messages' && (
                    <MessagesScreen
                      theme={theme}
                      threads={threads}
                      activeThreadId={activeThreadId}
                      onSelectThread={setActiveThreadId}
                      onSendMessage={handleSendMessage}
                      onBack={() => navigateTo(previousScreen)}
                      onShowSnack={showSnack}
                    />
                  )}

                  {activeScreen === 'settings' && (
                    <SettingsScreen
                      theme={theme}
                      onBack={() => navigateTo('more')}
                      onOpenScreen={(s) => navigateTo(s)}
                      onShowSnack={showSnack}
                    />
                  )}
                </div>

                {/* Material 3 In-Phone Snackbar */}
                {snackbar && (
                  <div
                    role="status"
                    className={`pointer-events-none absolute right-3 left-3 z-30 rounded-xl border px-3 py-2 text-[10px] font-medium shadow-lg backdrop-blur ${theme.snackbarBg} ${theme.snackbarText} ${
                      showBottomNav ? 'bottom-16' : 'bottom-6'
                    }`}
                  >
                    {snackbar}
                  </div>
                )}

                {/* Material 3 Bottom Navigation Bar (5 top-level screens only) */}
                {showBottomNav && (
                  <nav
                    aria-label="MediaHub bottom navigation"
                    className={`grid shrink-0 grid-cols-5 border-t px-1 pt-1.5 pb-1 transition-colors duration-200 ${theme.barBg} ${theme.barBorder}`}
                  >
                    {BOTTOM_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeScreen === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => navigateTo(tab.id)}
                          className="flex cursor-pointer flex-col items-center gap-0.5"
                        >
                          <span
                            className={`inline-flex items-center justify-center rounded-full px-3.5 py-0.5 transition-colors duration-200 ${
                              active
                                ? `${theme.navPillBg} ${theme.navPillText}`
                                : theme.muted
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span
                            className={`text-[9.5px] leading-tight ${
                              active ? `font-medium ${theme.navActiveLabel}` : theme.muted
                            }`}
                          >
                            {tab.label}
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                )}

                {/* Gesture Navigation Indicator */}
                <div
                  className={`flex h-3 shrink-0 items-center justify-center transition-colors duration-200 ${theme.barBg}`}
                >
                  <span
                    className={`h-1 w-24 rounded-full ${theme.gestureBar}`}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Simulator Tools & Telemetry Panel */}
        <SimulatorToolsPanel
          theme={theme}
          routeLabel={routeLabel}
          fcmStatus={fcmStatus}
          apiLatency={apiLatency}
          syncing={syncing}
          incognitoMode={incognitoMode}
          onTestPush={handleTestPush}
          onSync={handleSyncLetterboxd}
          onToggleIncognito={handleToggleIncognito}
        />
      </div>
    </div>
  );
}
