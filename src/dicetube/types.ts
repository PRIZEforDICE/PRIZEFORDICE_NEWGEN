export type DiceTubeLang = 'th' | 'en' | 'zh' | 'ja' | 'ko' | 'id' | 'vi' | 'ms';

export type DiceTubeVideoType = 'video' | 'short' | 'live';

export type DiceTubeCategoryKey =
  | 'all'
  | 'mv_reaction'
  | 'studio'
  | 'album_diceary'
  | 'year_one'
  | 'stage'
  | 'dance'
  | 'vlog'
  | 'documentary'
  | 'behind'
  | 'playlist'
  | 'variety'
  | 'live'
  | 'shorts';

export type DiceTubeSortOrder = 'newest' | 'oldest' | 'popular';

export type DiceTubeRouteKey =
  | 'home'
  | 'videos'
  | 'shorts'
  | 'live'
  | 'history'
  | 'watch-later'
  | 'liked'
  | 'terms';

export interface DiceTubeVideo {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  channelHandle: string;
  publishedAt: string;
  publishedTimeText?: string;
  thumbnail: string;
  thumbnailHigh: string;
  durationSec: number;
  durationText: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  type: DiceTubeVideoType;
  category: DiceTubeCategoryKey;
  url: string;
  isLiveNow?: boolean;
  sortOrderIndex?: number;
}

export interface DiceTubeChannelStats {
  total: number;
  videos: number;
  shorts: number;
  lives: number;
  oldestYear?: number | null;
}

export interface DiceTubeChannelInfo {
  id: string;
  title: string;
  handle: string;
  description: string;
  avatar: string;
  banner: string;
  subscriberCount: number;
  viewCount: number;
  youtubeUrl: string;
  secondaryChannel: {
    id: string;
    title: string;
    handle: string;
    youtubeUrl: string;
  };
}

export interface DiceTubeChannelResponse {
  ok: boolean;
  source?: string;
  fetchedAt: string;
  channel: DiceTubeChannelInfo;
  stats: DiceTubeChannelStats;
  videos: DiceTubeVideo[];
  warning?: string | null;
}

export interface HistoryEntry {
  id: string;
  watchedAt: number;
}
