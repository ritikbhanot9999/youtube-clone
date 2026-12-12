import React, { useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  BookmarkPlus,
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Trash2,
  ListVideo,
  X,
} from 'lucide-react';
import type { BellLevel, Channel, VideoComment, VideoItem } from '../types';
import { formatDuration, formatSubscribers, formatViews } from '../utils/format';
import { SafeImage } from './SafeImage';
import { VideoPlayer } from './VideoPlayer';
import { VideoCard } from './VideoCard';

interface WatchViewProps {
  video: VideoItem;
  channel: Channel;
  allVideos: VideoItem[];
  channels: Record<string, Channel>;
  queueIds: string[];
  likedIds: string[];
  dislikedIds: string[];
  subscribedIds: string[];
  bellPrefs: Record<string, BellLevel>;
  watchLaterIds: string[];
  comments: VideoComment[];
  initialTime?: number;
  isTheater: boolean;
  autoplayNext: boolean;
  onToggleTheater: () => void;
  onToggleMiniplayer: () => void;
  onToggleAutoplay: () => void;
  onPlayVideo: (videoId: string) => void;
  onNextVideo: () => void;
  onPrevVideo: () => void;
  onProgressUpdate: (seconds: number) => void;
  onOpenChannel: (channelId: string) => void;
  onToggleLike: (videoId: string) => void;
  onToggleDislike: (videoId: string) => void;
  onToggleSubscribe: (channelId: string) => void;
  onSetBellLevel: (channelId: string, level: BellLevel) => void;
  onOpenShare: (video: VideoItem, currentTime: number) => void;
  onOpenSaveModal: (videoId: string) => void;
  onToggleWatchLater: (videoId: string) => void;
  onAddToQueue: (videoId: string) => void;
  onRemoveFromQueue: (videoId: string) => void;
  onAddComment: (videoId: string, text: string) => void;
  onToggleCommentLike: (commentId: string) => void;
  onAddReply: (commentId: string, text: string) => void;
  onDeleteComment: (commentId: string) => void;
}

export const WatchView: React.FC<WatchViewProps> = ({
  video,
  channel,
  allVideos,
  channels,
  queueIds,
  likedIds,
  dislikedIds,
  subscribedIds,
  bellPrefs,
  watchLaterIds,
  comments,
  initialTime = 0,
  isTheater,
  autoplayNext,
  onToggleTheater,
  onToggleMiniplayer,
  onToggleAutoplay,
  onPlayVideo,
  onNextVideo,
  onPrevVideo,
  onProgressUpdate,
  onOpenChannel,
  onToggleLike,
  onToggleDislike,
  onToggleSubscribe,
  onSetBellLevel,
  onOpenShare,
  onOpenSaveModal,
  onToggleWatchLater,
  onAddToQueue,
  onRemoveFromQueue,
  onAddComment,
  onToggleCommentLike,
  onAddReply,
  onDeleteComment,
}) => {
  const [descExpanded, setDescExpanded] = useState(false);
  const [bellMenuOpen, setBellMenuOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentFocus, setCommentFocus] = useState(false);
  const [commentSort, setCommentSort] = useState<'top' | 'newest'>('top');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [seekRequest, setSeekRequest] = useState<{ time: number; seq: number } | null>(null);
  const [latestTime, setLatestTime] = useState(initialTime);

  const isLiked = likedIds.includes(video.id);
  const isDisliked = dislikedIds.includes(video.id);
  const isSubscribed = subscribedIds.includes(channel.id);
  const bellLevel = bellPrefs[channel.id] || 'personalized';

  const queueVideos = queueIds
    .map((id) => allVideos.find((v) => v.id === id))
    .filter((v): v is VideoItem => Boolean(v));

  const relatedVideos = allVideos
    .filter((v) => v.id !== video.id && !v.isShort)
    .sort((a, b) => {
      const aMatch = a.category === video.category ? 1 : 0;
      const bMatch = b.category === video.category ? 1 : 0;
      return bMatch - aMatch || b.views - a.views;
    });

  const nextCandidate = queueVideos.find((v) => v.id !== video.id) || relatedVideos[0];

  const sortedComments = [...comments].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    if (commentSort === 'newest') return b.timestampMs - a.timestampMs;
    return b.likes - a.likes;
  });

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    onAddComment(video.id, commentDraft.trim());
    setCommentDraft('');
    setCommentFocus(false);
  };

  const handleReplySubmit = (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    onAddReply(commentId, replyDraft.trim());
    setReplyDraft('');
    setReplyTargetId(null);
  };

  const handleChapterJump = (time: number) => {
    setSeekRequest((prev) => ({ time, seq: (prev?.seq || 0) + 1 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playerNode = (
    <VideoPlayer
      video={video}
      channel={channel}
      initialTime={initialTime}
      isTheater={isTheater}
      isMiniplayer={false}
      autoplayNext={autoplayNext}
      hasNextVideo={Boolean(nextCandidate)}
      nextVideoTitle={nextCandidate?.title}
      onToggleTheater={onToggleTheater}
      onToggleMiniplayer={onToggleMiniplayer}
      onToggleAutoplay={onToggleAutoplay}
      onNextVideo={onNextVideo}
      onPrevVideo={onPrevVideo}
      onProgressUpdate={(s) => {
        setLatestTime(s);
        onProgressUpdate(s);
      }}
      seekRequest={seekRequest}
    />
  );

  const detailsAndCommentsNode = (
    <div className="min-w-0">
      <h1 className="mt-4 text-lg sm:text-xl font-bold tracking-tight text-neutral-950 dark:text-neutral-50 leading-snug">
        {video.title}
      </h1>

      {/* Channel + Action Toolbar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onOpenChannel(channel.id)}
            className="w-10 h-10 rounded-full overflow-hidden border border-neutral-200 dark:border-neutral-800 shrink-0"
          >
            <SafeImage
              src={channel.avatar}
              alt={channel.name}
              className="w-full h-full object-cover"
            />
          </button>

          <div className="min-w-0 mr-2">
            <button
              type="button"
              onClick={() => onOpenChannel(channel.id)}
              className="flex items-center gap-1.5 text-sm font-semibold text-neutral-950 dark:text-neutral-50 hover:text-red-600 dark:hover:text-red-400"
            >
              <span className="truncate">{channel.name}</span>
              {channel.verified && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-neutral-500" />}
            </button>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
              {formatSubscribers(channel.subscribers + (isSubscribed ? 1 : 0))}
            </p>
          </div>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSubscribe(channel.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                isSubscribed
                  ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 hover:bg-neutral-300 dark:hover:bg-neutral-700'
                  : 'bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 hover:opacity-90'
              }`}
            >
              {isSubscribed ? 'Subscribed' : 'Subscribe'}
            </button>

            {isSubscribed && (
              <button
                type="button"
                onClick={() => setBellMenuOpen((o) => !o)}
                aria-label="Notification preference"
                className="p-2 rounded-lg bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors"
              >
                {bellLevel === 'all' ? (
                  <BellRing className="w-4 h-4 text-red-600 dark:text-red-400" />
                ) : bellLevel === 'none' ? (
                  <BellOff className="w-4 h-4 text-neutral-500" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
              </button>
            )}

            {bellMenuOpen && isSubscribed && (
              <div
                onMouseLeave={() => setBellMenuOpen(false)}
                className="absolute left-0 top-11 z-30 w-44 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-xl py-1 text-xs"
              >
                {(['all', 'personalized', 'none'] as BellLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      onSetBellLevel(channel.id, lvl);
                      setBellMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 capitalize ${
                      bellLevel === lvl ? 'font-semibold text-red-600 dark:text-red-400' : ''
                    }`}
                  >
                    {lvl} notifications
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
            <button
              type="button"
              onClick={() => onToggleLike(video.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
                isLiked
                  ? 'bg-red-600/15 text-red-600 dark:text-red-400'
                  : 'hover:bg-neutral-200 dark:hover:bg-neutral-800'
              }`}
            >
              <ThumbsUp className="w-4 h-4" />
              <span className="font-mono tabular-nums">
                {formatViews(video.likes + (isLiked ? 1 : 0))}
              </span>
            </button>
            <div className="w-px h-5 bg-neutral-200 dark:bg-neutral-800" />
            <button
              type="button"
              onClick={() => onToggleDislike(video.id)}
              aria-label="Dislike"
              className={`px-3 py-2 text-xs sm:text-sm transition-colors ${
                isDisliked
                  ? 'bg-neutral-300 dark:bg-neutral-700 text-neutral-950 dark:text-white'
                  : 'hover:bg-neutral-200 dark:hover:bg-neutral-800'
              }`}
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenShare(video, latestTime)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-xs sm:text-sm font-medium whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>

          <button
            type="button"
            onClick={() => onOpenSaveModal(video.id)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 hover:bg-neutral-200 dark:hover:bg-neutral-800 text-xs sm:text-sm font-medium whitespace-nowrap"
          >
            <BookmarkPlus className="w-4 h-4" /> Save
          </button>
        </div>
      </div>

      {/* Description & Clickable Chapters */}
      <div className="mt-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-2">
          <span className="font-mono tabular-nums">{video.views.toLocaleString()} views</span>
          <span aria-hidden="true">·</span>
          <span>{video.publishedAt}</span>
          <span aria-hidden="true">·</span>
          <span className="text-neutral-500 dark:text-neutral-400">{video.category}</span>
        </div>

        <p className={`text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed ${descExpanded ? '' : 'line-clamp-2'}`}>
          {video.description}
        </p>

        {descExpanded && video.chapters.length > 0 && (
          <div className="mt-4 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2.5">
              Chapters
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {video.chapters.map((ch) => (
                <button
                  key={ch.time}
                  type="button"
                  onClick={() => handleChapterJump(ch.time)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:border-red-500/60 hover:bg-neutral-50 dark:hover:bg-neutral-800/70 text-left transition-colors"
                >
                  <span className="text-xs font-mono tabular-nums text-red-600 dark:text-red-400 font-semibold">
                    {formatDuration(ch.time)}
                  </span>
                  <span className="text-xs sm:text-sm font-medium truncate">{ch.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDescExpanded((e) => !e)}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:text-red-600 dark:hover:text-red-400"
        >
          {descExpanded ? (
            <>
              Show less <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              More & chapters <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Comments Section */}
      <section className="mt-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-base sm:text-lg font-bold font-display">
            <span className="font-mono tabular-nums">{comments.length}</span> Comments
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs">
            <button
              type="button"
              onClick={() => setCommentSort('top')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                commentSort === 'top'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Top
            </button>
            <button
              type="button"
              onClick={() => setCommentSort('newest')}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                commentSort === 'newest'
                  ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Newest
            </button>
          </div>
        </div>

        {/* Add Comment Form */}
        <form onSubmit={handleCommentSubmit} className="flex gap-3 items-start mb-6">
          <SafeImage
            src="/media/channelphoto.jpg"
            alt="Your avatar"
            fallbackLabel="You"
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-neutral-200 dark:border-neutral-800"
          />
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={commentDraft}
              onFocus={() => setCommentFocus(true)}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Add a comment..."
              className="w-full border-b border-neutral-300 dark:border-neutral-700 bg-transparent py-2 text-sm outline-none focus:border-red-600 transition-colors"
            />
            {(commentFocus || commentDraft.length > 0) && (
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCommentDraft('');
                    setCommentFocus(false);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-medium hover:bg-neutral-200 dark:hover:bg-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!commentDraft.trim()}
                  className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-40 text-xs font-semibold text-white"
                >
                  Comment
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Comment List */}
        <div className="space-y-5">
          {sortedComments.length === 0 ? (
            <p className="text-sm text-neutral-500 py-4">
              No comments yet. Be the first to share your thoughts.
            </p>
          ) : (
            sortedComments.map((c) => (
              <div key={c.id} className="flex gap-3 items-start">
                <SafeImage
                  src={c.avatar}
                  alt={c.author}
                  fallbackLabel={c.author}
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-neutral-200 dark:border-neutral-800"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                    {c.pinned && (
                      <span className="text-neutral-500 font-medium">Pinned by creator ·</span>
                    )}
                    <span className="font-semibold text-neutral-950 dark:text-neutral-100">
                      {c.author}
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400">{c.createdAt}</span>
                  </div>
                  <p className="text-sm text-neutral-800 dark:text-neutral-200 leading-relaxed">
                    {c.text}
                  </p>

                  <div className="mt-2 flex items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
                    <button
                      type="button"
                      onClick={() => onToggleCommentLike(c.id)}
                      className={`inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white ${
                        c.likedByMe ? 'text-red-600 dark:text-red-400 font-semibold' : ''
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">{formatViews(c.likes)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTargetId((prev) => (prev === c.id ? null : c.id));
                        setReplyDraft('');
                      }}
                      className="font-medium hover:text-neutral-900 dark:hover:text-white"
                    >
                      Reply
                    </button>
                    {!c.isCreator && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(c.id)}
                        aria-label="Delete comment"
                        className="hover:text-red-600 dark:hover:text-red-400 ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {replyTargetId === c.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, c.id)}
                      className="mt-3 flex gap-2 items-center"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder={`Reply to ${c.author}...`}
                        className="flex-1 border-b border-neutral-300 dark:border-neutral-700 bg-transparent py-1.5 text-xs outline-none focus:border-red-600"
                      />
                      <button
                        type="button"
                        onClick={() => setReplyTargetId(null)}
                        className="px-2.5 py-1 text-xs text-neutral-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-md bg-red-600 text-xs font-semibold text-white"
                      >
                        Reply
                      </button>
                    </form>
                  )}

                  {c.replies.length > 0 && (
                    <div className="mt-3 space-y-3 pl-4 border-l border-neutral-200 dark:border-neutral-800">
                      {c.replies.map((r) => (
                        <div key={r.id} className="flex gap-2.5 items-start">
                          <SafeImage
                            src={r.avatar}
                            alt={r.author}
                            fallbackLabel={r.author}
                            className="w-7 h-7 rounded-full object-cover shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold">{r.author}</span>
                              <span className="text-neutral-500">{r.createdAt}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 mt-0.5">
                              {r.text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );

  const upNextSidebar = (
    <aside className="space-y-5">
      {queueVideos.length > 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/70 p-3.5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ListVideo className="w-4 h-4 text-red-600" />
              <span>Playback Queue</span>
              <span className="font-mono text-xs text-neutral-500">({queueVideos.length})</span>
            </div>
          </div>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {queueVideos.map((qv) => (
              <div
                key={qv.id}
                className={`flex items-center gap-2.5 p-1.5 rounded-lg ${
                  qv.id === video.id
                    ? 'bg-red-600/10 text-red-600 dark:text-red-400'
                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPlayVideo(qv.id)}
                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                >
                  <SafeImage
                    src={qv.thumbnail}
                    alt={qv.title}
                    className="w-16 aspect-video rounded object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{qv.title}</p>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {channels[qv.channelId]?.name}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFromQueue(qv.id)}
                  aria-label="Remove from queue"
                  className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
          Up Next
        </h3>
        <div className="space-y-3.5">
          {relatedVideos.map((rv) => (
            <VideoCard
              key={rv.id}
              video={rv}
              channel={channels[rv.channelId]}
              isInWatchLater={watchLaterIds.includes(rv.id)}
              onPlay={onPlayVideo}
              onOpenChannel={onOpenChannel}
              onToggleWatchLater={onToggleWatchLater}
              onAddToQueue={onAddToQueue}
              onOpenSaveModal={onOpenSaveModal}
              compact
            />
          ))}
        </div>
      </div>
    </aside>
  );

  if (isTheater) {
    return (
      <div className="space-y-6">
        {playerNode}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8">
          {detailsAndCommentsNode}
          {upNextSidebar}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-7 items-start">
      <div className="min-w-0">
        {playerNode}
        {detailsAndCommentsNode}
      </div>
      {upNextSidebar}
    </div>
  );
};
