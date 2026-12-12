import React, { useState } from 'react';
import {
  Clock,
  ListPlus,
  MoreVertical,
  CheckCircle2,
  BookmarkPlus,
  Tv,
  Play,
} from 'lucide-react';
import type { Channel, VideoItem } from '../types';
import { formatDuration, formatViews } from '../utils/format';
import { SafeImage } from './SafeImage';

interface VideoCardProps {
  video: VideoItem;
  channel: Channel;
  watchProgressSeconds?: number;
  isInWatchLater: boolean;
  onPlay: (videoId: string) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleWatchLater: (videoId: string) => void;
  onAddToQueue: (videoId: string) => void;
  onOpenSaveModal: (videoId: string) => void;
  compact?: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  video,
  channel,
  watchProgressSeconds = 0,
  isInWatchLater,
  onPlay,
  onOpenChannel,
  onToggleWatchLater,
  onAddToQueue,
  onOpenSaveModal,
  compact = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const progressPct =
    video.duration > 0 && watchProgressSeconds > 2
      ? Math.min(100, (watchProgressSeconds / video.duration) * 100)
      : 0;

  if (compact) {
    return (
      <div className="group flex gap-3 items-start relative">
        <button
          type="button"
          onClick={() => onPlay(video.id)}
          className="relative w-40 shrink-0 aspect-video rounded-lg overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 text-left"
        >
          <SafeImage
            src={video.thumbnail}
            alt={video.title}
            fallbackLabel={channel.name}
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/85 text-[11px] font-mono tabular-nums text-white">
            {formatDuration(video.duration)}
          </span>
          {progressPct > 0 && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
              <div className="h-full bg-red-600" style={{ width: `${progressPct}%` }} />
            </div>
          )}
        </button>

        <div className="flex-1 min-w-0 pr-6">
          <button
            type="button"
            onClick={() => onPlay(video.id)}
            className="text-left text-sm font-semibold leading-snug text-neutral-900 dark:text-neutral-100 line-clamp-2 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            {video.title}
          </button>
          <button
            type="button"
            onClick={() => onOpenChannel(channel.id)}
            className="mt-1 flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
          >
            <span className="truncate">{channel.name}</span>
            {channel.verified && <CheckCircle2 className="w-3 h-3 shrink-0 text-neutral-500" />}
          </button>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
            {formatViews(video.views)} views · {video.publishedAt}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="More options"
          className="absolute top-0 right-0 p-1 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div
            onMouseLeave={() => setMenuOpen(false)}
            className="absolute right-0 top-7 z-30 w-48 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl py-1 text-xs"
          >
            <button
              type="button"
              onClick={() => {
                onAddToQueue(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <ListPlus className="w-4 h-4" /> Add to queue
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleWatchLater(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <Clock className="w-4 h-4" />
              {isInWatchLater ? 'Remove Watch Later' : 'Save to Watch Later'}
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenSaveModal(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <BookmarkPlus className="w-4 h-4" /> Save to playlist
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <article className="group flex flex-col relative">
      {/* Thumbnail Surface */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => onPlay(video.id)}
          className="w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-red-600"
        >
          <SafeImage
            src={video.thumbnail}
            alt={video.title}
            fallbackLabel={channel.name}
            className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.025]"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-opacity w-11 h-11 rounded-full bg-black/75 text-white flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </span>
          </div>
        </button>

        {/* Quick Hover Actions */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchLater(video.id);
            }}
            title={isInWatchLater ? 'Saved in Watch Later' : 'Watch Later'}
            aria-label="Toggle Watch Later"
            className={`p-1.5 rounded-lg backdrop-blur-md border transition-colors ${
              isInWatchLater
                ? 'bg-red-600 text-white border-red-500'
                : 'bg-black/75 text-white border-white/15 hover:bg-black'
            }`}
          >
            <Clock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToQueue(video.id);
            }}
            title="Add to queue"
            aria-label="Add to queue"
            className="p-1.5 rounded-lg bg-black/75 text-white border border-white/15 hover:bg-black backdrop-blur-md transition-colors"
          >
            <ListPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Duration Timestamp */}
        <span className="pointer-events-none absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-[11px] font-mono font-medium tabular-nums text-white">
          {formatDuration(video.duration)}
        </span>

        {/* Resume Watch Progress Bar */}
        {progressPct > 0 && (
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-1 bg-white/25">
            <div className="h-full bg-red-600" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </div>

      {/* Metadata Row — Zero-pill discipline */}
      <div className="mt-3 flex gap-3 items-start relative">
        <button
          type="button"
          onClick={() => onOpenChannel(channel.id)}
          aria-label={`Visit ${channel.name}`}
          className="shrink-0 rounded-full overflow-hidden w-9 h-9 border border-neutral-200 dark:border-neutral-800 hover:opacity-90 transition-opacity"
        >
          <SafeImage
            src={channel.avatar}
            alt={channel.name}
            fallbackLabel={channel.name}
            className="w-full h-full object-cover"
          />
        </button>

        <div className="flex-1 min-w-0 pr-6">
          <button
            type="button"
            onClick={() => onPlay(video.id)}
            className="text-left text-[15px] font-semibold leading-snug text-neutral-950 dark:text-neutral-50 line-clamp-2 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            {video.title}
          </button>

          <button
            type="button"
            onClick={() => onOpenChannel(channel.id)}
            className="mt-1 flex items-center gap-1.5 text-[13px] text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100 transition-colors"
          >
            <span className="truncate">{channel.name}</span>
            {channel.verified && (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-neutral-500 dark:text-neutral-400" />
            )}
          </button>

          <p className="mt-0.5 text-[13px] text-neutral-500 dark:text-neutral-400 truncate">
            <span className="font-mono tabular-nums">{formatViews(video.views)}</span> views ·{' '}
            {video.publishedAt} · {video.category}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Video actions"
          className="absolute top-0 right-0 p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800/60"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {menuOpen && (
          <div
            onMouseLeave={() => setMenuOpen(false)}
            className="absolute right-0 top-8 z-30 w-52 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl py-1.5 text-xs text-neutral-800 dark:text-neutral-200"
          >
            <button
              type="button"
              onClick={() => {
                onAddToQueue(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <ListPlus className="w-4 h-4" /> Add to playback queue
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleWatchLater(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <Clock className="w-4 h-4" />
              {isInWatchLater ? 'Remove from Watch Later' : 'Save to Watch Later'}
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenSaveModal(video.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left"
            >
              <BookmarkPlus className="w-4 h-4" /> Save to playlist...
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenChannel(channel.id);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-left border-t border-neutral-100 dark:border-neutral-800 mt-1 pt-2"
            >
              <Tv className="w-4 h-4" /> Go to channel
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
