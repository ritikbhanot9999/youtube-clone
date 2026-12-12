import React, { useEffect, useState } from 'react';
import {
  ChevronUp,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Share2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  CheckCircle2,
} from 'lucide-react';
import type { Channel, VideoItem } from '../types';
import { formatViews } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ShortsFeedProps {
  shorts: VideoItem[];
  channels: Record<string, Channel>;
  likedIds: string[];
  dislikedIds: string[];
  subscribedIds: string[];
  onToggleLike: (videoId: string) => void;
  onToggleDislike: (videoId: string) => void;
  onToggleSubscribe: (channelId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onShare: (video: VideoItem) => void;
  onOpenFullPlayer: (videoId: string) => void;
}

export const ShortsFeed: React.FC<ShortsFeedProps> = ({
  shorts,
  channels,
  likedIds,
  dislikedIds,
  subscribedIds,
  onToggleLike,
  onToggleDislike,
  onToggleSubscribe,
  onOpenChannel,
  onShare,
  onOpenFullPlayer,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [quickComment, setQuickComment] = useState('');
  const [shortComments, setShortComments] = useState<Record<string, string[]>>({
    'short-1': ['That mic tap sound had me dying!', 'Pure comedy timing.'],
    'short-2': ['What synth oscillator waveform is that?'],
  });
  const [showComments, setShowComments] = useState(false);

  const current = shorts[activeIndex] || shorts[0];

  useEffect(() => {
    setProgress(0);
    setPlaying(true);
  }, [activeIndex]);

  useEffect(() => {
    if (!playing || !current) return;
    const interval = window.setInterval(() => {
      setProgress((p) => {
        if (p >= current.duration) return 0;
        return p + 0.25;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [playing, current]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(shorts.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shorts.length]);

  if (!current) {
    return (
      <div className="py-20 text-center text-neutral-500">
        No short clips available right now.
      </div>
    );
  }

  const channel = channels[current.channelId];
  const isLiked = likedIds.includes(current.id);
  const isDisliked = dislikedIds.includes(current.id);
  const isSubscribed = channel ? subscribedIds.includes(channel.id) : false;
  const pct = current.duration > 0 ? Math.min(100, (progress / current.duration) * 100) : 0;
  const commentsList = shortComments[current.id] || [];

  const handleAddShortComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickComment.trim()) return;
    setShortComments((prev) => ({
      ...prev,
      [current.id]: [quickComment.trim(), ...(prev[current.id] || [])],
    }));
    setQuickComment('');
  };

  return (
    <div className="flex flex-col lg:flex-row items-center justify-center gap-6 py-4 min-h-[calc(100vh-7rem)]">
      {/* Vertical 9:16 Stage */}
      <div className="flex items-end gap-4">
        <div className="relative w-[330px] sm:w-[370px] aspect-[9/16] rounded-2xl overflow-hidden bg-neutral-950 border border-neutral-800 shadow-2xl">
          <div
            onClick={() => setPlaying((p) => !p)}
            className="w-full h-full relative cursor-pointer"
          >
            <SafeImage
              src={current.thumbnail}
              alt={current.title}
              fallbackLabel={channel?.name}
              className={`w-full h-full object-cover transition-transform duration-700 ${
                playing ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/40" />

            {/* Top Controls */}
            <div className="absolute top-3 inset-x-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlaying((p) => !p);
                  }}
                  aria-label={playing ? 'Pause short' : 'Play short'}
                  className="p-2 rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMuted((m) => !m);
                  }}
                  aria-label={muted ? 'Unmute short' : 'Mute short'}
                  className="p-2 rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenFullPlayer(current.id);
                }}
                className="px-2.5 py-1 rounded-md bg-black/65 hover:bg-black text-xs font-medium text-white"
              >
                Open in player
              </button>
            </div>

            {/* Subtitle cue */}
            {current.subtitles[0] && (
              <div className="absolute bottom-28 inset-x-4 flex justify-center pointer-events-none">
                <span className="rounded bg-black/75 px-2.5 py-1 text-xs text-white text-center">
                  {current.subtitles[Math.floor(progress / 5) % current.subtitles.length]?.text}
                </span>
              </div>
            )}

            {/* Bottom Creator & Title Overlay */}
            <div className="absolute bottom-4 inset-x-4 text-white">
              {channel && (
                <div className="flex items-center gap-2.5 mb-2.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenChannel(channel.id);
                    }}
                    className="flex items-center gap-2 hover:opacity-90"
                  >
                    <SafeImage
                      src={channel.avatar}
                      alt={channel.name}
                      className="w-8 h-8 rounded-full object-cover border border-white/30"
                    />
                    <span className="text-sm font-semibold">{channel.handle}</span>
                    {channel.verified && <CheckCircle2 className="w-3.5 h-3.5 text-neutral-300" />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSubscribe(channel.id);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      isSubscribed
                        ? 'bg-white/20 text-white hover:bg-white/30'
                        : 'bg-white text-neutral-950 hover:bg-neutral-200'
                    }`}
                  >
                    {isSubscribed ? 'Subscribed' : 'Subscribe'}
                  </button>
                </div>
              )}
              <h2 className="text-sm font-medium leading-snug line-clamp-2">{current.title}</h2>
            </div>

            {/* Scrubber bar */}
            <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
              <div className="h-full bg-red-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        {/* Right Vertical Action Rail */}
        <div className="flex flex-col items-center gap-4 pb-2">
          <button
            type="button"
            onClick={() => onToggleLike(current.id)}
            className="flex flex-col items-center gap-1 group"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
                isLiked
                  ? 'bg-red-600 text-white border-red-500'
                  : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-800'
              }`}
            >
              <ThumbsUp className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
              {formatViews(current.likes + (isLiked ? 1 : 0))}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onToggleDislike(current.id)}
            className="flex flex-col items-center gap-1"
          >
            <span
              className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors ${
                isDisliked
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-700'
                  : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-800'
              }`}
            >
              <ThumbsDown className="w-5 h-5" />
            </span>
            <span className="text-xs text-neutral-600 dark:text-neutral-300">Dislike</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((s) => !s)}
            className="flex flex-col items-center gap-1"
          >
            <span className="w-11 h-11 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-800">
              <MessageSquare className="w-5 h-5" />
            </span>
            <span className="text-xs font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
              {commentsList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onShare(current)}
            className="flex flex-col items-center gap-1"
          >
            <span className="w-11 h-11 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-800">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-xs text-neutral-600 dark:text-neutral-300">Share</span>
          </button>

          {/* Up / Down Clip Navigators */}
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              aria-label="Previous short"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 disabled:opacity-35 hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <button
              type="button"
              disabled={activeIndex >= shorts.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(shorts.length - 1, i + 1))}
              aria-label="Next short"
              className="w-10 h-10 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 disabled:opacity-35 hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Optional Side Comments Drawer */}
      {showComments && (
        <div className="w-full max-w-sm rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 h-[520px] flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <h3 className="text-sm font-semibold">
              Comments <span className="font-mono text-neutral-500">({commentsList.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowComments(false)}
              className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
            >
              Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-3">
            {commentsList.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                No comments yet. Start the conversation below.
              </p>
            ) : (
              commentsList.map((txt, idx) => (
                <div key={idx} className="text-sm border-b border-neutral-100 dark:border-neutral-800 pb-2.5">
                  <p className="text-xs font-medium text-neutral-500 mb-0.5">@viewer · Just now</p>
                  <p className="text-neutral-900 dark:text-neutral-100">{txt}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddShortComment} className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex gap-2">
            <input
              type="text"
              value={quickComment}
              onChange={(e) => setQuickComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-600"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
