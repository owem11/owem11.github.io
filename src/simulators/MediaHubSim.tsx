import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Battery,
  Bell,
  Bookmark,
  BookmarkCheck,
  Check,
  Compass,
  Film,
  MessageCircle,
  RotateCcw,
  Send,
  Signal,
  Sparkles,
  Star,
  Trash2,
  Tv,
  Wifi,
  X,
} from 'lucide-react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

type SourceId = 'ALL' | 'TMDB' | 'AniStream' | 'CinemaHub';
type PhoneTab = 'discover' | 'watchlist' | 'chat';

interface MediaItem {
  id: string;
  title: string;
  year: string;
  rating: string;
  source: Exclude<SourceId, 'ALL'>;
  genres: string[];
  synopsis: string;
  gradient: string;
  motif: 'circle' | 'bars' | 'grid' | 'diamond';
}

interface ChatMessage {
  id: string;
  sender: 'them' | 'me';
  author: string;
  text: string;
  time: string;
}

interface PushPayload {
  id: string;
  title: string;
  body: string;
  kind: 'chat' | 'media';
  targetId?: string;
}

const SOURCES: Array<{ id: SourceId; label: string }> = [
  { id: 'ALL', label: 'All Sources' },
  { id: 'TMDB', label: 'TMDB' },
  { id: 'AniStream', label: 'AniStream' },
  { id: 'CinemaHub', label: 'CinemaHub' },
];

const MEDIA_CATALOG: MediaItem[] = [
  {
    id: 'severance',
    title: 'Severance',
    year: '2025',
    rating: '9.1',
    source: 'TMDB',
    genres: ['Sci-Fi', 'Thriller'],
    synopsis: 'Office workers split their memories between work and personal lives while uncovering Lumon secrets.',
    gradient: 'linear-gradient(135deg, #005F73 0%, #0A9396 100%)',
    motif: 'grid',
  },
  {
    id: 'frieren',
    title: 'Frieren',
    year: '2024',
    rating: '9.3',
    source: 'AniStream',
    genres: ['Fantasy', 'Drama'],
    synopsis: 'An immortal elf mage journeys northward reflecting on the quiet memories of her former party.',
    gradient: 'linear-gradient(135deg, #3A0CA3 0%, #4CC9F0 100%)',
    motif: 'circle',
  },
  {
    id: 'dune-2',
    title: 'Dune: Part Two',
    year: '2024',
    rating: '8.9',
    source: 'CinemaHub',
    genres: ['Sci-Fi', 'Epic'],
    synopsis: 'Paul Atreides unites with the Fremen across the dunes of Arrakis against House Harkonnen.',
    gradient: 'linear-gradient(135deg, #9B2226 0%, #EE9B00 100%)',
    motif: 'diamond',
  },
  {
    id: 'pluto',
    title: 'Pluto',
    year: '2023',
    rating: '8.5',
    source: 'AniStream',
    genres: ['Cyberpunk', 'Mystery'],
    synopsis: 'A Europol detective investigates the destruction of the world’s most advanced robots.',
    gradient: 'linear-gradient(135deg, #1D3557 0%, #457B9D 100%)',
    motif: 'bars',
  },
  {
    id: 'fallout',
    title: 'Fallout',
    year: '2024',
    rating: '8.6',
    source: 'TMDB',
    genres: ['Action', 'Sci-Fi'],
    synopsis: 'A vault dweller steps into a darkly ironic wasteland two centuries after nuclear war.',
    gradient: 'linear-gradient(135deg, #283618 0%, #DDA15E 100%)',
    motif: 'circle',
  },
  {
    id: 'memories',
    title: 'Past Lives',
    year: '2023',
    rating: '8.3',
    source: 'CinemaHub',
    genres: ['Drama', 'Romance'],
    synopsis: 'Two childhood sweethearts reunite in New York for one contemplative week.',
    gradient: 'linear-gradient(135deg, #5F0F40 0%, #FB8B24 100%)',
    motif: 'diamond',
  },
  {
    id: 'dandadan',
    title: 'Dandadan',
    year: '2024',
    rating: '8.7',
    source: 'AniStream',
    genres: ['Action', 'Supernatural'],
    synopsis: 'Two high schoolers bet on ghosts vs. aliens and end up battling both at chaotic speed.',
    gradient: 'linear-gradient(135deg, #FF3358 0%, #FF9F1C 100%)',
    motif: 'bars',
  },
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm1',
    sender: 'them',
    author: 'Aanya',
    text: 'Did you finish Severance S02E04 yet?',
    time: '9:34',
  },
  {
    id: 'm2',
    sender: 'me',
    author: 'You',
    text: 'Queuing it on MediaHub right now!',
    time: '9:36',
  },
];

const PUSH_PAYLOADS: PushPayload[] = [
  {
    id: 'p1',
    title: 'New episode · Severance S02E05',
    body: 'Available via TMDB extension · Tap to open',
    kind: 'media',
    targetId: 'severance',
  },
  {
    id: 'p2',
    title: 'New message · Aanya',
    body: 'Watch this tonight! The ending is wild.',
    kind: 'chat',
  },
  {
    id: 'p3',
    title: 'Letterboxd sync · 3 titles matched',
    body: 'Frieren, Dune: Part Two & Past Lives synced',
    kind: 'media',
    targetId: 'dune-2',
  },
];

const QUICK_REPLIES = [
  'Added to watchlist!',
  'Streaming it now',
  '10/10 recommendation',
];

function PosterArtwork({ motif }: { motif: MediaItem['motif'] }) {
  return (
    <svg
      viewBox="0 0 100 60"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
      aria-hidden="true"
    >
      {motif === 'circle' && (
        <>
          <circle cx="78" cy="18" r="24" fill="white" />
          <circle cx="22" cy="52" r="14" stroke="white" strokeWidth="3" fill="none" />
        </>
      )}
      {motif === 'grid' && (
        <>
          <line x1="20" y1="0" x2="20" y2="60" stroke="white" strokeWidth="2" />
          <line x1="50" y1="0" x2="50" y2="60" stroke="white" strokeWidth="2" />
          <line x1="80" y1="0" x2="80" y2="60" stroke="white" strokeWidth="2" />
          <line x1="0" y1="30" x2="100" y2="30" stroke="white" strokeWidth="2" />
        </>
      )}
      {motif === 'bars' && (
        <>
          <rect x="62" y="8" width="10" height="44" fill="white" />
          <rect x="78" y="20" width="10" height="32" fill="white" />
          <rect x="46" y="30" width="10" height="22" fill="white" />
        </>
      )}
      {motif === 'diamond' && (
        <>
          <polygon points="75,6 96,30 75,54 54,30" fill="white" />
          <polygon points="24,18 36,30 24,42 12,30" stroke="white" strokeWidth="2.5" fill="none" />
        </>
      )}
    </svg>
  );
}

function formatLocalClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function MediaHubSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [source, setSource] = useState<SourceId>('ALL');
  const [activeTab, setActiveTab] = useState<PhoneTab>('discover');
  const [watchlistIds, setWatchlistIds] = useState<string[]>(['frieren', 'dune-2']);
  const [detailItem, setDetailItem] = useState<MediaItem | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [chatInput, setChatInput] = useState('');
  const [unreadChat, setUnreadChat] = useState(false);
  const [pushIndex, setPushIndex] = useState(0);
  const [activePush, setActivePush] = useState<PushPayload | null>(null);
  const [clockText, setClockText] = useState<string>(formatLocalClock);

  const pushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!simActive) return;
    setClockText(formatLocalClock());
    const id = window.setInterval(() => {
      setClockText(formatLocalClock());
    }, 15000);
    return () => window.clearInterval(id);
  }, [simActive]);

  const filteredItems = useMemo(
    () =>
      source === 'ALL'
        ? MEDIA_CATALOG
        : MEDIA_CATALOG.filter((item) => item.source === source),
    [source],
  );

  const watchlistItems = useMemo(
    () => MEDIA_CATALOG.filter((item) => watchlistIds.includes(item.id)),
    [watchlistIds],
  );

  const clearPushTimer = () => {
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!simActive) {
      clearPushTimer();
    }
    return () => clearPushTimer();
  }, [simActive]);

  const toggleWatchlist = (id: string) => {
    setWatchlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSimulatePush = () => {
    const payload = PUSH_PAYLOADS[pushIndex % PUSH_PAYLOADS.length];
    setPushIndex((prev) => prev + 1);
    setActivePush(payload);
    if (payload.kind === 'chat' && activeTab !== 'chat') {
      setUnreadChat(true);
    }

    clearPushTimer();
    pushTimerRef.current = window.setTimeout(() => {
      setActivePush(null);
      pushTimerRef.current = null;
    }, 4500);
  };

  const handlePushClick = (payload: PushPayload) => {
    clearPushTimer();
    setActivePush(null);
    if (payload.kind === 'chat') {
      setMessages((prev) => {
        const exists = prev.some((m) => m.text === payload.body);
        if (exists) return prev;
        return [
          ...prev,
          {
            id: `push-${Date.now()}`,
            sender: 'them',
            author: 'Aanya',
            text: payload.body,
            time: '9:41',
          },
        ];
      });
      setActiveTab('chat');
      setUnreadChat(false);
      setDetailItem(null);
    } else {
      setActiveTab('discover');
      if (payload.targetId) {
        const found = MEDIA_CATALOG.find((item) => item.id === payload.targetId);
        if (found) setDetailItem(found);
      }
    }
  };

  const handleSendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `me-${Date.now()}`,
        sender: 'me',
        author: 'You',
        text: clean,
        time: '9:41',
      },
    ]);
    setChatInput('');
  };

  const handleReset = () => {
    clearPushTimer();
    setSource('ALL');
    setActiveTab('discover');
    setWatchlistIds(['frieren', 'dune-2']);
    setDetailItem(null);
    setMessages(INITIAL_MESSAGES);
    setChatInput('');
    setUnreadChat(false);
    setActivePush(null);
    setPushIndex(0);
  };

  return (
    <div className="paper-grid flex h-full flex-1 flex-col items-center justify-center gap-5 bg-[#E6F4F6] p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-center lg:gap-8">
      {/* Centered Mock Pixel-Style Phone Frame */}
      <div className="relative flex h-[500px] w-[280px] shrink-0 flex-col overflow-hidden rounded-[34px] border-[6px] border-[#11111F] bg-[#0F172A] text-[#F4F1EA] shadow-[6px_6px_0_#11111F] sm:h-[520px] sm:w-[300px] lg:h-[min(62vh,575px)] lg:w-[320px]">
        {/* Status Bar + Punch-hole Camera */}
        <div className="relative flex h-7 shrink-0 items-center justify-between bg-[#11111F] px-4 font-mono text-[10px] font-semibold text-white/85">
          <span>{clockText}</span>
          <span
            className="h-2.5 w-2.5 rounded-full border border-white/20 bg-black"
            aria-hidden="true"
          />
          <span className="inline-flex items-center gap-1">
            <Signal className="h-2.5 w-2.5" />
            <Wifi className="h-2.5 w-2.5" />
            <Battery className="h-3 w-3" />
          </span>
        </div>

        {/* Simulated FCM Push Notification Banner */}
        {activePush && (
          <button
            type="button"
            onClick={() => handlePushClick(activePush)}
            className="absolute top-8 right-2 left-2 z-30 flex items-start gap-2 rounded-[12px] border-2 border-[#11111F] bg-white p-2.5 text-left text-[#11111F] shadow-[0_6px_18px_rgba(0,0,0,0.4)] transition-transform hover:scale-[1.01] cursor-pointer"
          >
            <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00A6B8] text-white">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[11px] font-bold">
                {activePush.title}
              </span>
              <span className="block truncate text-[10px] text-[#4A4A5E]">
                {activePush.body}
              </span>
            </span>
          </button>
        )}

        {/* App Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#131C31] px-3.5 py-2.5">
          <span className="font-display text-sm font-bold tracking-tight text-white">
            MediaHub
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#00B86B]/20 px-2 py-0.5 font-mono text-[9px] font-bold text-[#00E676]">
            <Check className="h-2.5 w-2.5" />
            Letterboxd Synced
          </span>
        </div>

        {/* Scrollable Screen Body (data-lenis-prevent) */}
        <div
          data-lenis-prevent
          className="relative flex-1 overflow-y-auto bg-[#0F172A] px-3 py-3"
        >
          {activeTab === 'discover' && (
            <>
              {/* Extension-Source Switcher Pills */}
              <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
                {SOURCES.map((src) => {
                  const selected = src.id === source;
                  return (
                    <button
                      key={src.id}
                      type="button"
                      onClick={() => setSource(src.id)}
                      className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[9px] font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#00A6B8] text-white'
                          : 'bg-white/10 text-white/70 hover:bg-white/20'
                      }`}
                    >
                      {src.label}
                    </button>
                  );
                })}
              </div>

              {/* 2-Column Poster Card Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {filteredItems.map((item) => {
                  const saved = watchlistIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDetailItem(item)}
                      className="group flex flex-col overflow-hidden rounded-[10px] border border-white/15 bg-[#192338] text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <div
                        className="relative flex h-[76px] items-start justify-between p-1.5"
                        style={{ background: item.gradient }}
                      >
                        <PosterArtwork motif={item.motif} />
                        <span className="relative rounded bg-black/50 px-1.5 py-0.5 font-mono text-[8px] font-bold text-white">
                          {item.source}
                        </span>
                        {saved && (
                          <BookmarkCheck className="relative h-3.5 w-3.5 text-[#FFD426]" />
                        )}
                      </div>
                      <div className="p-2">
                        <div className="truncate font-display text-[11px] font-bold text-white">
                          {item.title}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between font-mono text-[9px] text-white/60">
                          <span>{item.year}</span>
                          <span className="inline-flex items-center gap-0.5 text-[#FFD426]">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            {item.rating}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'watchlist' && (
            <div className="space-y-2.5">
              {watchlistItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center text-white/55">
                  <Film className="h-8 w-8 opacity-50" />
                  <p className="mt-2 font-display text-xs font-bold text-white/80">
                    Your watchlist is empty
                  </p>
                  <p className="mt-1 text-[10px]">
                    Tap any title in Discover to save it here.
                  </p>
                </div>
              ) : (
                watchlistItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-[10px] border border-white/12 bg-[#192338] p-2"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailItem(item)}
                      className="h-12 w-12 shrink-0 rounded-[7px] cursor-pointer"
                      style={{ background: item.gradient }}
                      aria-label={`Open ${item.title}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-xs font-bold text-white">
                        {item.title}
                      </div>
                      <div className="font-mono text-[9px] text-white/60">
                        {item.source} · {item.year} · ★ {item.rating}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleWatchlist(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-white/10 text-white/70 hover:bg-[#FF3358] hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex h-full flex-col justify-between gap-2">
              <div className="space-y-2">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'me' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-[10px] px-2.5 py-1.5 text-[11px] leading-snug ${
                        msg.sender === 'me'
                          ? 'bg-[#00A6B8] text-white'
                          : 'bg-white/12 text-white/90'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="mt-0.5 font-mono text-[8px] text-white/40">
                      {msg.author} · {msg.time}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                {/* Quick replies */}
                <div className="mb-2 flex flex-wrap gap-1">
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => handleSendMessage(reply)}
                      className="rounded-full border border-[#00A6B8]/50 bg-[#00A6B8]/15 px-2 py-0.5 font-mono text-[9px] text-[#7FE2EE] hover:bg-[#00A6B8]/30 cursor-pointer"
                    >
                      {reply}
                    </button>
                  ))}
                </div>

                {/* Message input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage(chatInput);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Reply..."
                    aria-label="Chat message"
                    className="min-w-0 flex-1 rounded-[8px] border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/40 focus:border-[#00A6B8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#00A6B8] text-white cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Inline Slide-Up Detail Sheet inside the Phone */}
        {detailItem && (
          <div className="absolute inset-x-0 bottom-[52px] z-20 flex flex-col overflow-hidden rounded-t-[16px] border-t-2 border-[#00A6B8] bg-[#131C31] shadow-[0_-10px_24px_rgba(0,0,0,0.55)]">
            <div
              className="relative flex h-20 items-end justify-between p-3"
              style={{ background: detailItem.gradient }}
            >
              <PosterArtwork motif={detailItem.motif} />
              <div className="relative">
                <span className="rounded bg-black/55 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">
                  {detailItem.source} · ★ {detailItem.rating}
                </span>
                <h4 className="mt-1 font-display text-sm font-bold text-white">
                  {detailItem.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label="Close details"
                className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/50 text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-3">
              <div className="mb-1.5 flex flex-wrap gap-1">
                {detailItem.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/80"
                  >
                    {g}
                  </span>
                ))}
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/65">
                  {detailItem.year}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-white/80">
                {detailItem.synopsis}
              </p>
              <button
                type="button"
                onClick={() => toggleWatchlist(detailItem.id)}
                className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-[8px] py-2 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                  watchlistIds.includes(detailItem.id)
                    ? 'bg-[#00B86B] text-[#11111F]'
                    : 'bg-[#00A6B8] text-white'
                }`}
              >
                {watchlistIds.includes(detailItem.id) ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" />
                    + Add to Watchlist
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Tab Bar */}
        <div className="grid h-[52px] shrink-0 grid-cols-3 border-t border-white/10 bg-[#11111F]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('discover');
              setDetailItem(null);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 font-mono text-[9px] font-bold cursor-pointer ${
              activeTab === 'discover' ? 'text-[#38BDF8]' : 'text-white/50'
            }`}
          >
            <Compass className="h-4 w-4" />
            Discover
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('watchlist');
              setDetailItem(null);
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 font-mono text-[9px] font-bold cursor-pointer ${
              activeTab === 'watchlist' ? 'text-[#38BDF8]' : 'text-white/50'
            }`}
          >
            <Tv className="h-4 w-4" />
            <span>Watchlist</span>
            {watchlistIds.length > 0 && (
              <span className="absolute top-1.5 right-6 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00A6B8] px-1 font-mono text-[8px] font-bold text-white">
                {watchlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('chat');
              setUnreadChat(false);
              setDetailItem(null);
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 font-mono text-[9px] font-bold cursor-pointer ${
              activeTab === 'chat' ? 'text-[#38BDF8]' : 'text-white/50'
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat</span>
            {unreadChat && (
              <span className="absolute top-1.5 right-7 h-2 w-2 rounded-full bg-[#FF3358]" />
            )}
          </button>
        </div>
      </div>

      {/* Side Control Strip */}
      <div className="flex w-full max-w-[290px] flex-col gap-3 rounded-[14px] border-2 border-[#11111F] bg-white p-4 text-[#11111F] brutal-shadow">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-[6px] border border-[#11111F]/25 bg-[#E6F4F6] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#007B89]">
          <Sparkles className="h-3 w-3" />
          Supabase · Mock Sync
        </div>

        <h3 className="font-display text-lg font-bold leading-snug">
          Unified Media Hub Demo
        </h3>
        <p className="text-xs leading-relaxed text-[#4A4A5E]">
          Filter extension sources, save shows to your Watchlist, chat with quick replies, or fire a mock FCM push alert inside the phone.
        </p>

        {/* Live telemetry readout */}
        <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
          <div className="rounded-[7px] border border-[#11111F]/20 bg-[#F4F1EA] px-2.5 py-2">
            <div className="text-[#4A4A5E]">Watchlist</div>
            <div className="mt-0.5 text-sm font-bold text-[#11111F]">
              {watchlistIds.length} saved
            </div>
          </div>
          <div className="rounded-[7px] border border-[#11111F]/20 bg-[#F4F1EA] px-2.5 py-2">
            <div className="text-[#4A4A5E]">Source</div>
            <div className="mt-0.5 truncate text-sm font-bold text-[#11111F]">
              {source === 'ALL' ? 'All' : source}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleSimulatePush}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] border-2 border-[#11111F] bg-[#00A6B8] px-4 py-2 font-mono text-xs font-bold text-white brutal-shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5" />
            Simulate push
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] border-2 border-[#11111F] bg-[#F4F1EA] px-4 py-2 font-mono text-xs font-bold text-[#11111F] hover:bg-[#EAE5DA] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo
          </button>
        </div>

        <p className="font-mono text-[9px] text-[#4A4A5E]">
          Scroll freely inside the phone · Zero external APIs or image URLs.
        </p>
      </div>
    </div>
  );
}
