export type VideoCategory =
  | 'All'
  | 'Comedy'
  | 'Vlogs'
  | 'Gaming'
  | 'Music'
  | 'Roast'
  | 'Tech';

export interface VideoChapter {
  time: number; // seconds
  title: string;
}

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

export interface Channel {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  bannerColor: string;
  subscribers: number;
  verified: boolean;
  description: string;
  joinedDate: string;
  totalViews: string;
  location: string;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelId: string;
  category: Exclude<VideoCategory, 'All'>;
  views: number;
  likes: number;
  dislikes: number;
  duration: number; // seconds
  publishedAt: string;
  publishedTimestamp: number;
  isShort?: boolean;
  accentColor: string;
  audioMood: 'synth' | 'gaming' | 'vlog' | 'comedy';
  chapters: VideoChapter[];
  subtitles: SubtitleCue[];
  videoUrl?: string; // ObjectURL for user-uploaded real video files
}

export interface CommentReply {
  id: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
}

export interface VideoComment {
  id: string;
  videoId: string;
  author: string;
  avatar: string;
  text: string;
  createdAt: string;
  timestampMs: number;
  likes: number;
  likedByMe?: boolean;
  pinned?: boolean;
  isCreator?: boolean;
  replies: CommentReply[];
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  videoIds: string[];
  createdAt: string;
  isSystem?: boolean;
}

export interface WatchHistoryEntry {
  videoId: string;
  watchedAt: number;
  progressSeconds: number;
}

export type AppView =
  | 'home'
  | 'shorts'
  | 'trending'
  | 'subscriptions'
  | 'music'
  | 'gaming'
  | 'history'
  | 'playlists'
  | 'liked'
  | 'watch'
  | 'channel'
  | 'studio';

export type BellLevel = 'all' | 'personalized' | 'none';
