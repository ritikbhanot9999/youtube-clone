import React, { useState } from 'react';
import { CheckCircle2, MapPin, Calendar, TrendingUp } from 'lucide-react';
import type { Channel, VideoItem } from '../types';
import { formatSubscribers } from '../utils/format';
import { SafeImage } from './SafeImage';
import { VideoCard } from './VideoCard';

interface ChannelViewProps {
  channel: Channel;
  videos: VideoItem[];
  isSubscribed: boolean;
  watchLaterIds: string[];
  onToggleSubscribe: (channelId: string) => void;
  onPlayVideo: (videoId: string) => void;
  onToggleWatchLater: (videoId: string) => void;
  onAddToQueue: (videoId: string) => void;
  onOpenSaveModal: (videoId: string) => void;
}

export const ChannelView: React.FC<ChannelViewProps> = ({
  channel,
  videos,
  isSubscribed,
  watchLaterIds,
  onToggleSubscribe,
  onPlayVideo,
  onToggleWatchLater,
  onAddToQueue,
  onOpenSaveModal,
}) => {
  const [tab, setTab] = useState<'videos' | 'shorts' | 'about'>('videos');
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');

  const regularVideos = videos
    .filter((v) => !v.isShort)
    .sort((a, b) =>
      sortBy === 'popular'
        ? b.views - a.views
        : b.publishedTimestamp - a.publishedTimestamp
    );

  const shortVideos = videos.filter((v) => v.isShort);

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div
        className="h-36 sm:h-48 rounded-2xl border border-neutral-200 dark:border-neutral-800 relative overflow-hidden"
        style={{ backgroundColor: channel.bannerColor }}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 50%, rgba(255,255,255,0.22), transparent 60%)',
          }}
        />
      </div>

      {/* Channel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-neutral-200 dark:border-neutral-800 shrink-0">
            <SafeImage
              src={channel.avatar}
              alt={channel.name}
              fallbackLabel={channel.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {channel.name}
              </h1>
              {channel.verified && <CheckCircle2 className="w-5 h-5 text-neutral-500" />}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 font-mono tabular-nums">
              {channel.handle} · {formatSubscribers(channel.subscribers + (isSubscribed ? 1 : 0))} ·{' '}
              {videos.length} videos
            </p>
            <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 max-w-2xl line-clamp-2">
              {channel.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleSubscribe(channel.id)}
          className={`px-5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            isSubscribed
              ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {isSubscribed ? 'Subscribed' : 'Subscribe'}
        </button>
      </div>

      {/* Channel Tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-6">
          {(['videos', 'shorts', 'about'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`pb-3 text-sm font-semibold capitalize border-b-2 transition-colors ${
                tab === t
                  ? 'border-red-600 text-neutral-950 dark:text-white'
                  : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'videos' && (
          <div className="flex items-center gap-1 pb-2 text-xs">
            <button
              type="button"
              onClick={() => setSortBy('latest')}
              className={`px-3 py-1.5 rounded-md font-medium ${
                sortBy === 'latest'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Latest
            </button>
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`px-3 py-1.5 rounded-md font-medium ${
                sortBy === 'popular'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              Popular
            </button>
          </div>
        )}
      </div>

      {tab === 'videos' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {regularVideos.map((v) => (
            <VideoCard
              key={v.id}
              video={v}
              channel={channel}
              isInWatchLater={watchLaterIds.includes(v.id)}
              onPlay={onPlayVideo}
              onOpenChannel={() => {}}
              onToggleWatchLater={onToggleWatchLater}
              onAddToQueue={onAddToQueue}
              onOpenSaveModal={onOpenSaveModal}
            />
          ))}
        </div>
      )}

      {tab === 'shorts' && (
        shortVideos.length === 0 ? (
          <p className="py-12 text-center text-sm text-neutral-500">
            This channel has not published any Shorts yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {shortVideos.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onPlayVideo(v.id)}
                className="group text-left"
              >
                <div className="aspect-[9/16] rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-800">
                  <SafeImage
                    src={v.thumbnail}
                    alt={v.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <p className="mt-2 text-sm font-semibold line-clamp-2">{v.title}</p>
              </button>
            ))}
          </div>
        )
      )}

      {tab === 'about' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
            <h3 className="text-sm font-semibold mb-2">Description</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {channel.description}
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-3 text-sm">
            <h3 className="font-semibold">Channel Details</h3>
            <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300">
              <MapPin className="w-4 h-4 text-neutral-400" />
              <span>Location: {channel.location}</span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300">
              <Calendar className="w-4 h-4 text-neutral-400" />
              <span>Joined {channel.joinedDate}</span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-600 dark:text-neutral-300 font-mono tabular-nums">
              <TrendingUp className="w-4 h-4 text-neutral-400" />
              <span>{channel.totalViews}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
