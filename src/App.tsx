import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Menu,
  Search,
  X,
  Home,
  Flame,
  Tv,
  Music2,
  Gamepad2,
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  BarChart3,
  Plus,
  Sun,
  Moon,
  Play,
  Trash2,
  Zap,
  Sparkles,
} from 'lucide-react';
import { CHANNELS, INITIAL_COMMENTS, INITIAL_VIDEOS } from './data/catalog';
import type {
  AppView,
  BellLevel,
  Playlist,
  VideoCategory,
  VideoComment,
  VideoItem,
  WatchHistoryEntry,
} from './types';
import { formatViews } from './utils/format';
import { SafeImage } from './components/SafeImage';
import { VideoCard } from './components/VideoCard';
import { WatchView } from './components/WatchView';
import { ShortsFeed } from './components/ShortsFeed';
import { ChannelView } from './components/ChannelView';
import { StudioView } from './components/StudioView';
import { VideoPlayer } from './components/VideoPlayer';
import {
  SavePlaylistModal,
  ShareModal,
  UploadVideoModal,
} from './components/Modals';

const STORAGE_KEY = 'yt_clone_pro_state_v1';

const CATEGORIES: VideoCategory[] = [
  'All',
  'Comedy',
  'Vlogs',
  'Gaming',
  'Music',
  'Roast',
  'Tech',
];

interface PersistedState {
  theme: 'dark' | 'light';
  likedIds: string[];
  dislikedIds: string[];
  subscribedIds: string[];
  bellPrefs: Record<string, BellLevel>;
  history: WatchHistoryEntry[];
  playlists: Playlist[];
  comments: VideoComment[];
  userVideos: VideoItem[];
  autoplayNext: boolean;
}

const DEFAULT_PLAYLISTS: Playlist[] = [
  {
    id: 'watch-later',
    name: 'Watch Later',
    description: 'Videos saved for later viewing.',
    videoIds: ['v-music-1', 'v-tech-1'],
    createdAt: 'System',
    isSystem: true,
  },
  {
    id: 'pl-favorites',
    name: 'Weekend Binge',
    description: 'Top comedy sketches and vlogs.',
    videoIds: ['v-harsh-1', 'v-bb-1', 'v-carry-1'],
    createdAt: 'Saved',
  },
];

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : ['v-harsh-1'],
        dislikedIds: Array.isArray(parsed.dislikedIds) ? parsed.dislikedIds : [],
        subscribedIds: Array.isArray(parsed.subscribedIds)
          ? parsed.subscribedIds
          : ['harsh', 'bbkivines', 'mythpat'],
        bellPrefs: parsed.bellPrefs || {},
        history: Array.isArray(parsed.history) ? parsed.history : [],
        playlists:
          Array.isArray(parsed.playlists) && parsed.playlists.length > 0
            ? parsed.playlists
            : DEFAULT_PLAYLISTS,
        comments:
          Array.isArray(parsed.comments) && parsed.comments.length > 0
            ? parsed.comments
            : INITIAL_COMMENTS,
        userVideos: Array.isArray(parsed.userVideos)
          ? parsed.userVideos.filter((v) => !v.videoUrl?.startsWith('blob:'))
          : [],
        autoplayNext: parsed.autoplayNext ?? true,
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    theme: 'dark',
    likedIds: ['v-harsh-1'],
    dislikedIds: [],
    subscribedIds: ['harsh', 'bbkivines', 'mythpat'],
    bellPrefs: {},
    history: [],
    playlists: DEFAULT_PLAYLISTS,
    comments: INITIAL_COMMENTS,
    userVideos: [],
    autoplayNext: true,
  };
}

export function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [theme, setTheme] = useState<'dark' | 'light'>(initial.theme);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [view, setView] = useState<AppView>('home');
  const [activeCategory, setActiveCategory] = useState<VideoCategory>('All');
  const [sortOrder, setSortOrder] = useState<'recommended' | 'latest' | 'popular'>('recommended');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const [userVideos, setUserVideos] = useState<VideoItem[]>(initial.userVideos);
  const [likedIds, setLikedIds] = useState<string[]>(initial.likedIds);
  const [dislikedIds, setDislikedIds] = useState<string[]>(initial.dislikedIds);
  const [subscribedIds, setSubscribedIds] = useState<string[]>(initial.subscribedIds);
  const [bellPrefs, setBellPrefs] = useState<Record<string, BellLevel>>(initial.bellPrefs);
  const [history, setHistory] = useState<WatchHistoryEntry[]>(initial.history);
  const [playlists, setPlaylists] = useState<Playlist[]>(initial.playlists);
  const [comments, setComments] = useState<VideoComment[]>(initial.comments);
  const [autoplayNext, setAutoplayNext] = useState<boolean>(initial.autoplayNext);

  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = useState<string>('harsh');
  const [activePlaylistId, setActivePlaylistId] = useState<string>('watch-later');
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isTheater, setIsTheater] = useState(false);
  const [isMiniplayer, setIsMiniplayer] = useState(false);

  // Modals & Toasts
  const [saveModalVideoId, setSaveModalVideoId] = useState<string | null>(null);
  const [shareModalData, setShareModalData] = useState<{
    video: VideoItem;
    time: number;
  } | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const allVideos = useMemo(
    () => [...userVideos, ...INITIAL_VIDEOS],
    [userVideos]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  // Sync theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Persist state to localStorage
  useEffect(() => {
    const payload: PersistedState = {
      theme,
      likedIds,
      dislikedIds,
      subscribedIds,
      bellPrefs,
      history,
      playlists,
      comments,
      userVideos: userVideos.map((v) => ({
        ...v,
        videoUrl: v.videoUrl?.startsWith('blob:') ? undefined : v.videoUrl,
      })),
      autoplayNext,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota limits
    }
  }, [
    theme,
    likedIds,
    dislikedIds,
    subscribedIds,
    bellPrefs,
    history,
    playlists,
    comments,
    userVideos,
    autoplayNext,
  ]);

  // Global "/" shortcut to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const watchLaterPlaylist = playlists.find((p) => p.id === 'watch-later');
  const watchLaterIds = watchLaterPlaylist?.videoIds || [];

  const getProgressFor = (videoId: string) =>
    history.find((h) => h.videoId === videoId)?.progressSeconds || 0;

  const navigateToView = (nextView: AppView) => {
    if (view === 'watch' && activeVideoId) {
      setIsMiniplayer(true);
    }
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playVideo = (videoId: string) => {
    setActiveVideoId(videoId);
    setIsMiniplayer(false);
    setView('watch');
    setMobileMenuOpen(false);
    setSearchFocused(false);

    setHistory((prev) => {
      const existing = prev.find((h) => h.videoId === videoId);
      const filtered = prev.filter((h) => h.videoId !== videoId);
      return [
        {
          videoId,
          watchedAt: Date.now(),
          progressSeconds: existing?.progressSeconds || 0,
        },
        ...filtered,
      ].slice(0, 50);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateWatchProgress = (videoId: string, seconds: number) => {
    setHistory((prev) => {
      const idx = prev.findIndex((h) => h.videoId === videoId);
      if (idx === -1) {
        return [{ videoId, watchedAt: Date.now(), progressSeconds: seconds }, ...prev];
      }
      const next = [...prev];
      next[idx] = { ...next[idx], watchedAt: Date.now(), progressSeconds: seconds };
      return next;
    });
  };

  const openChannel = (channelId: string) => {
    if (view === 'watch' && activeVideoId) {
      setIsMiniplayer(true);
    }
    setActiveChannelId(channelId);
    setView('channel');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleLike = (videoId: string) => {
    setDislikedIds((prev) => prev.filter((id) => id !== videoId));
    setLikedIds((prev) =>
      prev.includes(videoId) ? prev.filter((id) => id !== videoId) : [...prev, videoId]
    );
  };

  const toggleDislike = (videoId: string) => {
    setLikedIds((prev) => prev.filter((id) => id !== videoId));
    setDislikedIds((prev) =>
      prev.includes(videoId) ? prev.filter((id) => id !== videoId) : [...prev, videoId]
    );
  };

  const toggleSubscribe = (channelId: string) => {
    setSubscribedIds((prev) => {
      const exists = prev.includes(channelId);
      showToast(
        exists
          ? `Unsubscribed from ${CHANNELS[channelId]?.name}`
          : `Subscribed to ${CHANNELS[channelId]?.name}`
      );
      return exists ? prev.filter((id) => id !== channelId) : [...prev, channelId];
    });
  };

  const toggleWatchLater = (videoId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== 'watch-later') return pl;
        const has = pl.videoIds.includes(videoId);
        showToast(has ? 'Removed from Watch Later' : 'Saved to Watch Later');
        return {
          ...pl,
          videoIds: has
            ? pl.videoIds.filter((id) => id !== videoId)
            : [videoId, ...pl.videoIds],
        };
      })
    );
  };

  const toggleVideoInPlaylist = (playlistId: string, videoId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const has = pl.videoIds.includes(videoId);
        showToast(has ? `Removed from ${pl.name}` : `Added to ${pl.name}`);
        return {
          ...pl,
          videoIds: has
            ? pl.videoIds.filter((id) => id !== videoId)
            : [...pl.videoIds, videoId],
        };
      })
    );
  };

  const createPlaylist = (name: string, initialVideoId?: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      description: 'Custom user playlist',
      videoIds: initialVideoId ? [initialVideoId] : [],
      createdAt: 'Just now',
    };
    setPlaylists((prev) => [...prev, newPl]);
    showToast(`Created playlist "${name}"`);
  };

  const addToQueue = (videoId: string) => {
    setQueueIds((prev) => {
      if (prev.includes(videoId)) {
        showToast('Already in playback queue');
        return prev;
      }
      showToast('Added to playback queue');
      return [...prev, videoId];
    });
  };

  const removeFromQueue = (videoId: string) => {
    setQueueIds((prev) => prev.filter((id) => id !== videoId));
  };

  const playNextVideo = () => {
    if (!activeVideoId) return;
    if (queueIds.length > 0) {
      const idx = queueIds.indexOf(activeVideoId);
      if (idx !== -1 && idx + 1 < queueIds.length) {
        playVideo(queueIds[idx + 1]);
        return;
      }
      const firstOther = queueIds.find((id) => id !== activeVideoId);
      if (firstOther) {
        playVideo(firstOther);
        return;
      }
    }
    const regular = allVideos.filter((v) => !v.isShort);
    const currentIdx = regular.findIndex((v) => v.id === activeVideoId);
    const next = regular[(currentIdx + 1) % regular.length];
    if (next) playVideo(next.id);
  };

  const playPrevVideo = () => {
    if (history.length > 1) {
      playVideo(history[1].videoId);
      return;
    }
    const regular = allVideos.filter((v) => !v.isShort);
    const currentIdx = regular.findIndex((v) => v.id === activeVideoId);
    const prev = regular[(currentIdx - 1 + regular.length) % regular.length];
    if (prev) playVideo(prev.id);
  };

  const addComment = (videoId: string, text: string) => {
    const newComment: VideoComment = {
      id: `c-${Date.now()}`,
      videoId,
      author: 'You (@ritikbhanot)',
      avatar: '/media/channelphoto.jpg',
      text,
      createdAt: 'Just now',
      timestampMs: Date.now(),
      likes: 0,
      replies: [],
    };
    setComments((prev) => [newComment, ...prev]);
    showToast('Comment posted');
  };

  const toggleCommentLike = (commentId: string) => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== commentId) return c;
        const liked = !c.likedByMe;
        return {
          ...c,
          likedByMe: liked,
          likes: c.likes + (liked ? 1 : -1),
        };
      })
    );
  };

  const addReply = (commentId: string, text: string) => {
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== commentId) return c;
        return {
          ...c,
          replies: [
            ...c.replies,
            {
              id: `r-${Date.now()}`,
              author: 'You (@ritikbhanot)',
              avatar: '/media/channelphoto.jpg',
              text,
              createdAt: 'Just now',
              likes: 0,
            },
          ],
        };
      })
    );
  };

  const deleteComment = (commentId: string) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  // Filtered Feed Videos
  const homeVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = allVideos.filter((v) => {
      if (v.isShort && !q) return false;
      if (activeCategory !== 'All' && v.category !== activeCategory) return false;
      if (q) {
        const ch = CHANNELS[v.channelId];
        return (
          v.title.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          ch?.name.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortOrder === 'latest') {
      return [...base].sort((a, b) => b.publishedTimestamp - a.publishedTimestamp);
    }
    if (sortOrder === 'popular') {
      return [...base].sort((a, b) => b.views - a.views);
    }
    return base;
  }, [allVideos, activeCategory, searchQuery, sortOrder]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allVideos
      .filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          CHANNELS[v.channelId]?.name.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allVideos, searchQuery]);

  const activeWatchVideo = activeVideoId
    ? allVideos.find((v) => v.id === activeVideoId) || null
    : null;

  const shortsCatalog = useMemo(() => allVideos.filter((v) => v.isShort), [allVideos]);

  const navItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'shorts', label: 'Shorts', icon: <Zap className="w-5 h-5" /> },
    { id: 'trending', label: 'Trending', icon: <Flame className="w-5 h-5" /> },
    { id: 'subscriptions', label: 'Subscriptions', icon: <Tv className="w-5 h-5" /> },
    { id: 'music', label: 'Music', icon: <Music2 className="w-5 h-5" /> },
    { id: 'gaming', label: 'Gaming', icon: <Gamepad2 className="w-5 h-5" /> },
  ];

  const libraryItems: { id: AppView; label: string; icon: React.ReactNode }[] = [
    { id: 'history', label: 'History', icon: <History className="w-5 h-5" /> },
    { id: 'playlists', label: 'Playlists', icon: <ListVideo className="w-5 h-5" /> },
    { id: 'liked', label: 'Liked Videos', icon: <ThumbsUp className="w-5 h-5" /> },
    { id: 'studio', label: 'Creator Studio', icon: <BarChart3 className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 dark:bg-[#0b0d11] dark:text-neutral-50 transition-colors duration-200">
      {/* Top Bar */}
      <header className="fixed top-0 inset-x-0 h-14 bg-white/95 dark:bg-[#0b0d11]/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800/90 z-40 px-3 sm:px-5 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Menu + Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileMenuOpen((m) => !m);
              } else {
                setSidebarOpen((s) => !s);
              }
            }}
            aria-label="Toggle navigation sidebar"
            className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
              navigateToView('home');
            }}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-5 rounded-md bg-red-600 flex items-center justify-center shadow-xs">
              <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
            </span>
            <span className="text-lg font-bold tracking-tight font-display">
              YouTube
            </span>
          </button>
        </div>

        {/* Zone 2: Live Search with Instant Suggestions */}
        <div className="relative flex-1 max-w-xl">
          <div className="flex items-center rounded-lg border border-neutral-300 dark:border-neutral-700 bg-neutral-100/80 dark:bg-neutral-900 focus-within:border-red-600 dark:focus-within:border-red-500 transition-colors">
            <Search className="w-4 h-4 text-neutral-500 ml-3 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (view !== 'home') setView('home');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSearchFocused(false);
                  if (view !== 'home') navigateToView('home');
                }
              }}
              placeholder="Search videos, creators, or topics ( / )"
              className="w-full bg-transparent px-3 py-1.5 text-sm outline-none placeholder:text-neutral-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1.5 mr-1 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchFocused && searchSuggestions.length > 0 && (
            <div className="absolute top-11 inset-x-0 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl py-1.5 z-50">
              {searchSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={() => playVideo(item.id)}
                  className="w-full flex items-center gap-3 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left text-sm"
                >
                  <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span className="truncate flex-1 font-medium">{item.title}</span>
                  <span className="text-xs text-neutral-500 shrink-0">
                    {CHANNELS[item.channelId]?.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Zone 3: Theme Toggle + Upload Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Create</span>
          </button>
        </div>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed top-14 left-0 bottom-0 z-40 bg-white dark:bg-[#0b0d11] border-r border-neutral-200 dark:border-neutral-800/90 overflow-y-auto transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 w-60' : '-translate-x-full'
        } ${sidebarOpen ? 'lg:w-60' : 'lg:w-[72px]'}`}
      >
        <div className="p-2.5 space-y-5">
          <nav aria-label="Main navigation" className="space-y-0.5">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToView(item.id)}
                  className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-neutral-100 dark:bg-neutral-800/90 text-red-600 dark:text-red-400 font-semibold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className={`${sidebarOpen ? 'block' : 'lg:hidden'} truncate`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3">
            {sidebarOpen && (
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Library
              </p>
            )}
            <nav aria-label="Library navigation" className="space-y-0.5">
              {libraryItems.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToView(item.id)}
                    className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-neutral-100 dark:bg-neutral-800/90 text-red-600 dark:text-red-400 font-semibold'
                        : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className={`${sidebarOpen ? 'block' : 'lg:hidden'} truncate`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Subscribed Channels */}
          {sidebarOpen && subscribedIds.length > 0 && (
            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-3">
              <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Subscriptions ({subscribedIds.length})
              </p>
              <div className="space-y-0.5">
                {subscribedIds.map((cid) => {
                  const ch = CHANNELS[cid];
                  if (!ch) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => openChannel(cid)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                        view === 'channel' && activeChannelId === cid
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-semibold'
                          : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <SafeImage
                        src={ch.avatar}
                        alt={ch.name}
                        className="w-6 h-6 rounded-full object-cover shrink-0"
                      />
                      <span className="truncate">{ch.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main
        className={`pt-14 transition-all duration-200 ${
          sidebarOpen ? 'lg:pl-60' : 'lg:pl-[72px]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* HOME VIEW */}
          {view === 'home' && (
            <div className="space-y-6">
              {/* Category Filter Strip & Sort Control */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200 dark:border-neutral-800/80">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                        activeCategory === cat
                          ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950'
                          : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs shrink-0 self-start sm:self-auto">
                  {(['recommended', 'latest', 'popular'] as const).map((ord) => (
                    <button
                      key={ord}
                      type="button"
                      onClick={() => setSortOrder(ord)}
                      className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                        sortOrder === ord
                          ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                          : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
                      }`}
                    >
                      {ord}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Result Indicator */}
              {searchQuery.trim() && (
                <div className="flex items-center justify-between text-sm text-neutral-600 dark:text-neutral-400">
                  <span>
                    Showing{' '}
                    <span className="font-mono font-semibold text-neutral-950 dark:text-white">
                      {homeVideos.length}
                    </span>{' '}
                    results for "{searchQuery.trim()}"
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-red-600 dark:text-red-400 font-medium hover:underline"
                  >
                    Clear filter
                  </button>
                </div>
              )}

              {/* Video Grid */}
              {homeVideos.length === 0 ? (
                <div className="py-20 text-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50">
                  <p className="text-base font-semibold mb-1">No matching videos found</p>
                  <p className="text-sm text-neutral-500 mb-4">
                    Try another search query or reset the category filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('All');
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
                  >
                    Reset Feed
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                  {homeVideos.map((v) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      channel={CHANNELS[v.channelId]}
                      watchProgressSeconds={getProgressFor(v.id)}
                      isInWatchLater={watchLaterIds.includes(v.id)}
                      onPlay={playVideo}
                      onOpenChannel={openChannel}
                      onToggleWatchLater={toggleWatchLater}
                      onAddToQueue={addToQueue}
                      onOpenSaveModal={setSaveModalVideoId}
                    />
                  ))}
                </div>
              )}

              {/* Shorts Shelf Strip on Home */}
              {!searchQuery.trim() && activeCategory === 'All' && (
                <section className="pt-6 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <Zap className="w-5 h-5 text-red-600" /> Shorts
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateToView('shorts')}
                      className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                    >
                      Open Shorts feed
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {shortsCatalog.slice(0, 4).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => navigateToView('shorts')}
                        className="group text-left"
                      >
                        <div className="aspect-[9/16] rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 relative">
                          <SafeImage
                            src={s.thumbnail}
                            alt={s.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                          <div className="absolute bottom-3 inset-x-3 text-white">
                            <p className="text-xs sm:text-sm font-semibold line-clamp-2">
                              {s.title}
                            </p>
                            <p className="text-[11px] text-neutral-300 font-mono tabular-nums mt-1">
                              {formatViews(s.views)} views
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* SHORTS VIEW */}
          {view === 'shorts' && (
            <ShortsFeed
              shorts={shortsCatalog}
              channels={CHANNELS}
              likedIds={likedIds}
              dislikedIds={dislikedIds}
              subscribedIds={subscribedIds}
              onToggleLike={toggleLike}
              onToggleDislike={toggleDislike}
              onToggleSubscribe={toggleSubscribe}
              onOpenChannel={openChannel}
              onShare={(video) => setShareModalData({ video, time: 0 })}
              onOpenFullPlayer={playVideo}
            />
          )}

          {/* TRENDING VIEW */}
          {view === 'trending' && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <h1 className="text-2xl font-bold flex items-center gap-2.5">
                  <Flame className="w-6 h-6 text-red-600" /> Trending Now
                </h1>
                <p className="text-sm text-neutral-500 mt-1">
                  Ranked by total view velocity and audience engagement across all creators.
                </p>
              </div>
              <div className="space-y-4">
                {[...allVideos]
                  .filter((v) => !v.isShort)
                  .sort((a, b) => b.views - a.views)
                  .map((v, idx) => {
                    const ch = CHANNELS[v.channelId];
                    return (
                      <div
                        key={v.id}
                        className="flex flex-col sm:flex-row gap-4 p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
                      >
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="w-8 text-center text-lg font-bold font-mono tabular-nums text-neutral-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <button
                            type="button"
                            onClick={() => playVideo(v.id)}
                            className="w-full sm:w-64 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800"
                          >
                            <SafeImage
                              src={v.thumbnail}
                              alt={v.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0 py-1">
                          <button
                            type="button"
                            onClick={() => playVideo(v.id)}
                            className="text-left text-base sm:text-lg font-semibold hover:text-red-600 dark:hover:text-red-400"
                          >
                            {v.title}
                          </button>
                          <p className="mt-1 text-xs sm:text-sm text-neutral-500 font-mono tabular-nums">
                            {ch?.name} · {formatViews(v.views)} views · {v.publishedAt} ·{' '}
                            {v.category}
                          </p>
                          <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 line-clamp-2">
                            {v.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS VIEW */}
          {view === 'subscriptions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <h1 className="text-2xl font-bold">Subscriptions</h1>
                <span className="text-xs font-mono tabular-nums text-neutral-500">
                  {subscribedIds.length} channels
                </span>
              </div>

              {subscribedIds.length === 0 ? (
                <div className="py-20 text-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50">
                  <p className="text-base font-semibold mb-1">No subscriptions yet</p>
                  <p className="text-sm text-neutral-500 mb-4">
                    Subscribe to your favorite creators to see their latest uploads here.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToView('home')}
                    className="px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white"
                  >
                    Browse Creators
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-2">
                    {subscribedIds.map((cid) => {
                      const ch = CHANNELS[cid];
                      if (!ch) return null;
                      return (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => openChannel(cid)}
                          className="flex flex-col items-center gap-1.5 shrink-0 w-20 group"
                        >
                          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-neutral-200 dark:border-neutral-800 group-hover:border-red-600 transition-colors">
                            <SafeImage
                              src={ch.avatar}
                              alt={ch.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="text-xs font-medium truncate w-full text-center">
                            {ch.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                    {allVideos
                      .filter((v) => !v.isShort && subscribedIds.includes(v.channelId))
                      .sort((a, b) => b.publishedTimestamp - a.publishedTimestamp)
                      .map((v) => (
                        <VideoCard
                          key={v.id}
                          video={v}
                          channel={CHANNELS[v.channelId]}
                          watchProgressSeconds={getProgressFor(v.id)}
                          isInWatchLater={watchLaterIds.includes(v.id)}
                          onPlay={playVideo}
                          onOpenChannel={openChannel}
                          onToggleWatchLater={toggleWatchLater}
                          onAddToQueue={addToQueue}
                          onOpenSaveModal={setSaveModalVideoId}
                        />
                      ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* MUSIC & GAMING HUBS */}
          {(view === 'music' || view === 'gaming') && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <h1 className="text-2xl font-bold capitalize flex items-center gap-2.5">
                  {view === 'music' ? (
                    <Music2 className="w-6 h-6 text-red-600" />
                  ) : (
                    <Gamepad2 className="w-6 h-6 text-red-600" />
                  )}
                  {view} Hub
                </h1>
                <p className="text-sm text-neutral-500 mt-1">
                  {view === 'music'
                    ? 'Live analog studio sessions, synth performances, and creator audio.'
                    : 'Chaos mods, tournament grand finals, and gaming highlights.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                {allVideos
                  .filter(
                    (v) =>
                      !v.isShort &&
                      v.category.toLowerCase() === view.toLowerCase()
                  )
                  .map((v) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      channel={CHANNELS[v.channelId]}
                      watchProgressSeconds={getProgressFor(v.id)}
                      isInWatchLater={watchLaterIds.includes(v.id)}
                      onPlay={playVideo}
                      onOpenChannel={openChannel}
                      onToggleWatchLater={toggleWatchLater}
                      onAddToQueue={addToQueue}
                      onOpenSaveModal={setSaveModalVideoId}
                    />
                  ))}
              </div>
            </div>
          )}

          {/* HISTORY VIEW */}
          {view === 'history' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2.5">
                    <History className="w-6 h-6 text-red-600" /> Watch History
                  </h1>
                  <p className="text-sm text-neutral-500 mt-1">
                    Resume playback right where you left off.
                  </p>
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      showToast('Watch history cleared');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-red-600"
                  >
                    <Trash2 className="w-4 h-4" /> Clear all history
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-20 text-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50">
                  <p className="text-base font-semibold mb-1">Watch history is empty</p>
                  <p className="text-sm text-neutral-500 mb-4">
                    Videos you watch will appear here with saved progress.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToView('home')}
                    className="px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white"
                  >
                    Explore Videos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                  {history
                    .map((entry) => ({
                      entry,
                      video: allVideos.find((v) => v.id === entry.videoId),
                    }))
                    .filter((item): item is { entry: WatchHistoryEntry; video: VideoItem } =>
                      Boolean(item.video)
                    )
                    .map(({ entry, video }) => (
                      <VideoCard
                        key={video.id}
                        video={video}
                        channel={CHANNELS[video.channelId]}
                        watchProgressSeconds={entry.progressSeconds}
                        isInWatchLater={watchLaterIds.includes(video.id)}
                        onPlay={playVideo}
                        onOpenChannel={openChannel}
                        onToggleWatchLater={toggleWatchLater}
                        onAddToQueue={addToQueue}
                        onOpenSaveModal={setSaveModalVideoId}
                      />
                    ))}
                </div>
              )}
            </div>
          )}

          {/* PLAYLISTS VIEW */}
          {view === 'playlists' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <h1 className="text-2xl font-bold flex items-center gap-2.5">
                  <ListVideo className="w-6 h-6 text-red-600" /> Playlists
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    const name = `Collection ${playlists.length + 1}`;
                    createPlaylist(name);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
                >
                  <Plus className="w-4 h-4" /> New Playlist
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setActivePlaylistId(pl.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      activePlaylistId === pl.id
                        ? 'bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 border-transparent'
                        : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {pl.name}{' '}
                    <span className="ml-1 font-mono text-xs opacity-70">
                      ({pl.videoIds.length})
                    </span>
                  </button>
                ))}
              </div>

              {(() => {
                const selectedPl =
                  playlists.find((p) => p.id === activePlaylistId) || playlists[0];
                if (!selectedPl) return null;
                const plVideos = selectedPl.videoIds
                  .map((id) => allVideos.find((v) => v.id === id))
                  .filter((v): v is VideoItem => Boolean(v));

                return (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
                      <div>
                        <h2 className="text-lg font-bold flex items-center gap-2">
                          {selectedPl.id === 'watch-later' && (
                            <Clock className="w-4 h-4 text-red-600" />
                          )}
                          {selectedPl.name}
                        </h2>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {selectedPl.description} ·{' '}
                          <span className="font-mono tabular-nums">{plVideos.length}</span> videos
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {plVideos.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setQueueIds(plVideos.map((v) => v.id));
                              playVideo(plVideos[0].id);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" /> Play All
                          </button>
                        )}
                        {!selectedPl.isSystem && (
                          <button
                            type="button"
                            onClick={() => {
                              setPlaylists((prev) =>
                                prev.filter((p) => p.id !== selectedPl.id)
                              );
                              setActivePlaylistId('watch-later');
                              showToast(`Deleted "${selectedPl.name}"`);
                            }}
                            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                            aria-label="Delete playlist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {plVideos.length === 0 ? (
                      <p className="py-12 text-center text-sm text-neutral-500">
                        This playlist has no videos yet. Use "Save to playlist" on any video card.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                        {plVideos.map((v) => (
                          <VideoCard
                            key={v.id}
                            video={v}
                            channel={CHANNELS[v.channelId]}
                            watchProgressSeconds={getProgressFor(v.id)}
                            isInWatchLater={watchLaterIds.includes(v.id)}
                            onPlay={playVideo}
                            onOpenChannel={openChannel}
                            onToggleWatchLater={toggleWatchLater}
                            onAddToQueue={addToQueue}
                            onOpenSaveModal={setSaveModalVideoId}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* LIKED VIDEOS VIEW */}
          {view === 'liked' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <h1 className="text-2xl font-bold flex items-center gap-2.5">
                    <ThumbsUp className="w-6 h-6 text-red-600" /> Liked Videos
                  </h1>
                  <p className="text-sm text-neutral-500 mt-1 font-mono tabular-nums">
                    {likedIds.length} liked videos
                  </p>
                </div>
                {likedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const valid = likedIds.filter((id) =>
                        allVideos.some((v) => v.id === id)
                      );
                      if (valid.length > 0) {
                        setQueueIds(valid);
                        playVideo(valid[0]);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" /> Play All
                  </button>
                )}
              </div>

              {likedIds.length === 0 ? (
                <div className="py-20 text-center rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50">
                  <p className="text-base font-semibold mb-1">No liked videos yet</p>
                  <p className="text-sm text-neutral-500 mb-4">
                    Hit the Like button while watching to build your favorites library.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToView('home')}
                    className="px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white"
                  >
                    Browse Videos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-8">
                  {likedIds
                    .map((id) => allVideos.find((v) => v.id === id))
                    .filter((v): v is VideoItem => Boolean(v))
                    .map((v) => (
                      <VideoCard
                        key={v.id}
                        video={v}
                        channel={CHANNELS[v.channelId]}
                        watchProgressSeconds={getProgressFor(v.id)}
                        isInWatchLater={watchLaterIds.includes(v.id)}
                        onPlay={playVideo}
                        onOpenChannel={openChannel}
                        onToggleWatchLater={toggleWatchLater}
                        onAddToQueue={addToQueue}
                        onOpenSaveModal={setSaveModalVideoId}
                      />
                    ))}
                </div>
              )}
            </div>
          )}

          {/* WATCH PAGE VIEW */}
          {view === 'watch' && activeWatchVideo && (
            <WatchView
              video={activeWatchVideo}
              channel={CHANNELS[activeWatchVideo.channelId]}
              allVideos={allVideos}
              channels={CHANNELS}
              queueIds={queueIds}
              likedIds={likedIds}
              dislikedIds={dislikedIds}
              subscribedIds={subscribedIds}
              bellPrefs={bellPrefs}
              watchLaterIds={watchLaterIds}
              comments={comments.filter((c) => c.videoId === activeWatchVideo.id)}
              initialTime={getProgressFor(activeWatchVideo.id)}
              isTheater={isTheater}
              autoplayNext={autoplayNext}
              onToggleTheater={() => setIsTheater((t) => !t)}
              onToggleMiniplayer={() => {
                setIsMiniplayer(true);
                setView('home');
              }}
              onToggleAutoplay={() => setAutoplayNext((a) => !a)}
              onPlayVideo={playVideo}
              onNextVideo={playNextVideo}
              onPrevVideo={playPrevVideo}
              onProgressUpdate={(sec) => updateWatchProgress(activeWatchVideo.id, sec)}
              onOpenChannel={openChannel}
              onToggleLike={toggleLike}
              onToggleDislike={toggleDislike}
              onToggleSubscribe={toggleSubscribe}
              onSetBellLevel={(cid, level) =>
                setBellPrefs((prev) => ({ ...prev, [cid]: level }))
              }
              onOpenShare={(video, time) => setShareModalData({ video, time })}
              onOpenSaveModal={setSaveModalVideoId}
              onToggleWatchLater={toggleWatchLater}
              onAddToQueue={addToQueue}
              onRemoveFromQueue={removeFromQueue}
              onAddComment={addComment}
              onToggleCommentLike={toggleCommentLike}
              onAddReply={addReply}
              onDeleteComment={deleteComment}
            />
          )}

          {/* CHANNEL VIEW */}
          {view === 'channel' && CHANNELS[activeChannelId] && (
            <ChannelView
              channel={CHANNELS[activeChannelId]}
              videos={allVideos.filter((v) => v.channelId === activeChannelId)}
              isSubscribed={subscribedIds.includes(activeChannelId)}
              watchLaterIds={watchLaterIds}
              onToggleSubscribe={toggleSubscribe}
              onPlayVideo={playVideo}
              onToggleWatchLater={toggleWatchLater}
              onAddToQueue={addToQueue}
              onOpenSaveModal={setSaveModalVideoId}
            />
          )}

          {/* CREATOR STUDIO VIEW */}
          {view === 'studio' && (
            <StudioView
              videos={allVideos}
              channels={CHANNELS}
              onOpenUpload={() => setUploadModalOpen(true)}
              onPlayVideo={playVideo}
              onDeleteVideo={(vid) => {
                setUserVideos((prev) => prev.filter((v) => v.id !== vid));
                showToast('Video removed from catalog');
              }}
            />
          )}
        </div>
      </main>

      {/* Persistent Floating Miniplayer */}
      {isMiniplayer && activeWatchVideo && view !== 'watch' && (
        <VideoPlayer
          video={activeWatchVideo}
          channel={CHANNELS[activeWatchVideo.channelId]}
          initialTime={getProgressFor(activeWatchVideo.id)}
          isTheater={false}
          isMiniplayer
          autoplayNext={autoplayNext}
          hasNextVideo
          onToggleTheater={() => {}}
          onToggleMiniplayer={() => {
            setIsMiniplayer(false);
            setView('watch');
          }}
          onCloseMiniplayer={() => {
            setIsMiniplayer(false);
            setActiveVideoId(null);
          }}
          onToggleAutoplay={() => setAutoplayNext((a) => !a)}
          onNextVideo={playNextVideo}
          onPrevVideo={playPrevVideo}
          onProgressUpdate={(sec) => updateWatchProgress(activeWatchVideo.id, sec)}
        />
      )}

      {/* Modals */}
      {saveModalVideoId && (
        <SavePlaylistModal
          videoId={saveModalVideoId}
          playlists={playlists}
          onClose={() => setSaveModalVideoId(null)}
          onToggleVideoInPlaylist={toggleVideoInPlaylist}
          onCreatePlaylist={createPlaylist}
        />
      )}

      {shareModalData && (
        <ShareModal
          video={shareModalData.video}
          currentTimeSeconds={shareModalData.time}
          onClose={() => setShareModalData(null)}
        />
      )}

      {uploadModalOpen && (
        <UploadVideoModal
          onClose={() => setUploadModalOpen(false)}
          onPublish={(newVideo) => {
            setUserVideos((prev) => [newVideo, ...prev]);
            showToast(`Published "${newVideo.title}"`);
            playVideo(newVideo.id);
          }}
        />
      )}

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs sm:text-sm font-medium shadow-2xl flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-red-500 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
