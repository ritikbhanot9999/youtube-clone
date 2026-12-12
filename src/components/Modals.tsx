import React, { useState } from 'react';
import { X, Copy, Check, Plus, Upload, Film } from 'lucide-react';
import type { Playlist, VideoCategory, VideoItem } from '../types';
import { formatDuration } from '../utils/format';

interface SavePlaylistModalProps {
  videoId: string;
  playlists: Playlist[];
  onClose: () => void;
  onToggleVideoInPlaylist: (playlistId: string, videoId: string) => void;
  onCreatePlaylist: (name: string, initialVideoId?: string) => void;
}

export const SavePlaylistModal: React.FC<SavePlaylistModalProps> = ({
  videoId,
  playlists,
  onClose,
  onToggleVideoInPlaylist,
  onCreatePlaylist,
}) => {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreatePlaylist(newName.trim(), videoId);
    setNewName('');
    setCreating(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold">Save video to...</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
          {playlists.map((pl) => {
            const checked = pl.videoIds.includes(videoId);
            return (
              <label
                key={pl.id}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-sm"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleVideoInPlaylist(pl.id, videoId)}
                    className="w-4 h-4 accent-red-600 rounded"
                  />
                  <span className="truncate">{pl.name}</span>
                </span>
                <span className="text-xs font-mono tabular-nums text-neutral-500">
                  {pl.videoIds.length}
                </span>
              </label>
            );
          })}
        </div>

        {creating ? (
          <form onSubmit={handleCreate} className="space-y-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Playlist name..."
              autoFocus
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm outline-none focus:border-red-600"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
              >
                Create
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Create new playlist
          </button>
        )}
      </div>
    </div>
  );
};

interface ShareModalProps {
  video: VideoItem;
  currentTimeSeconds: number;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  video,
  currentTimeSeconds,
  onClose,
}) => {
  const [includeTimestamp, setIncludeTimestamp] = useState(false);
  const [copied, setCopied] = useState(false);

  const baseUrl = `${window.location.origin}/?v=${video.id}`;
  const shareUrl =
    includeTimestamp && currentTimeSeconds > 0
      ? `${baseUrl}&t=${Math.floor(currentTimeSeconds)}`
      : baseUrl;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold">Share video</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3 line-clamp-1">
          {video.title}
        </p>

        <div className="flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 p-2 mb-4">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 bg-transparent text-xs font-mono outline-none px-1.5 text-neutral-800 dark:text-neutral-200"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <label className="flex items-center gap-2.5 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={includeTimestamp}
            onChange={(e) => setIncludeTimestamp(e.target.checked)}
            className="w-4 h-4 accent-red-600 rounded"
          />
          <span>
            Start at{' '}
            <span className="font-mono tabular-nums text-neutral-500">
              {formatDuration(currentTimeSeconds)}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
};

interface UploadVideoModalProps {
  onClose: () => void;
  onPublish: (newVideo: VideoItem) => void;
}

const PRESET_THUMBS = [
  { label: 'Studio Edit Desk', url: '/media/1000171567.jpg' },
  { label: 'Gaming Action', url: '/media/mythpat.thumbnail.jpg' },
  { label: 'Vlog Adventure', url: '/media/sour2.jpg' },
  { label: 'House Tour', url: '/media/purav.thumbnail.jpg' },
];

export const UploadVideoModal: React.FC<UploadVideoModalProps> = ({ onClose, onPublish }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Exclude<VideoCategory, 'All'>>('Tech');
  const [thumbnail, setThumbnail] = useState(PRESET_THUMBS[0].url);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [duration, setDuration] = useState(245);
  const [isShort, setIsShort] = useState(false);

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    setVideoUrl(objUrl);
    if (!title) {
      setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }

    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = objUrl;
    tempVideo.onloadedmetadata = () => {
      if (tempVideo.duration && Number.isFinite(tempVideo.duration)) {
        setDuration(Math.max(5, Math.round(tempVideo.duration)));
      }
    };
  };

  const handleThumbFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnail(URL.createObjectURL(file));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newVideo: VideoItem = {
      id: `v-user-${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() ||
        'Published directly from Creator Studio with full chapter navigation and captions.',
      thumbnail,
      channelId: 'craftcircuit',
      category,
      views: 1,
      likes: 1,
      dislikes: 0,
      duration: isShort ? Math.min(58, duration) : duration,
      publishedAt: 'Just now',
      publishedTimestamp: Date.now(),
      isShort,
      accentColor: '#dc2626',
      audioMood: category === 'Music' ? 'synth' : category === 'Gaming' ? 'gaming' : 'vlog',
      chapters: [
        { time: 0, title: 'Intro' },
        { time: Math.floor(duration * 0.4), title: 'Main Segment' },
      ],
      subtitles: [
        { start: 0, end: 8, text: `${title.trim()} — live stream preview.` },
      ],
      videoUrl,
    };

    onPublish(newVideo);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl p-6 my-8">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <Upload className="w-5 h-5 text-red-600" />
            <h3 className="text-lg font-semibold">Publish Video to Studio</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload modal"
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Optional real video file drop */}
          <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 p-4 cursor-pointer hover:border-red-500 transition-colors">
            <Film className="w-6 h-6 text-neutral-500 mb-1.5" />
            <span className="text-sm font-medium">
              {videoUrl ? 'Local video attached (ready for playback)' : 'Attach MP4 / WebM video file (optional)'}
            </span>
            <span className="text-xs text-neutral-500 mt-0.5">
              Or leave blank to synthesize an interactive HD stream
            </span>
            <input type="file" accept="video/*" onChange={handleVideoFile} className="hidden" />
          </label>

          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your video a clear, engaging title"
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm outline-none focus:border-red-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Exclude<VideoCategory, 'All'>)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-red-600"
              >
                <option value="Tech">Tech</option>
                <option value="Comedy">Comedy</option>
                <option value="Vlogs">Vlogs</option>
                <option value="Gaming">Gaming</option>
                <option value="Music">Music</option>
                <option value="Roast">Roast</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                Duration (seconds)
              </label>
              <input
                type="number"
                min={10}
                max={7200}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 60)}
                className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm font-mono tabular-nums outline-none focus:border-red-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell viewers about your video..."
              className="w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent px-3 py-2 text-sm outline-none focus:border-red-600 resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Thumbnail Preset or Upload
              </span>
              <label className="text-xs font-medium text-red-600 hover:underline cursor-pointer">
                Upload image
                <input type="file" accept="image/*" onChange={handleThumbFile} className="hidden" />
              </label>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_THUMBS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setThumbnail(preset.url)}
                  className={`aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                    thumbnail === preset.url ? 'border-red-600' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isShort}
              onChange={(e) => setIsShort(e.target.checked)}
              className="w-4 h-4 accent-red-600 rounded"
            />
            <span>Publish as vertical Short (&lt; 60s)</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-semibold text-white"
            >
              Publish Video
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
