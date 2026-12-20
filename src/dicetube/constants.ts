import type { DiceTubeCategoryKey, DiceTubeLang, DiceTubeVideo } from './types';

export const DICETUBE_BASE = '/dicetube';
export const DICETUBE_CANONICAL_ORIGIN = 'https://prizefordice.com/dicetube';
export const DICETUBE_PRIMARY_CHANNEL_ID = 'UCxmo74UP2OUMJehxTkV3Gvw';
export const DICETUBE_YOUTUBE_URL = 'https://www.youtube.com/@dice.sonray';
export const DICETUBE_TADA_YOUTUBE_URL = 'https://www.youtube.com/@TADALABELS';

export const DICETUBE_LOGO_LIGHT =
  'https://prizefordice.com/api/files/pbc_4100000008/t4b3mdql4s4qppx/dicetubebk_photoroom_2epu93gwdr.png';
export const DICETUBE_LOGO_DARK =
  'https://prizefordice.com/api/files/pbc_4100000008/fp7ofxz75eay31m/dicetubewt_photoroom_8vx0bz4s96.png';

export const DICETUBE_CATEGORY_ORDER: DiceTubeCategoryKey[] = [
  'all',
  'mv_reaction',
  'studio',
  'album_diceary',
  'year_one',
  'stage',
  'dance',
  'vlog',
  'documentary',
  'behind',
  'playlist',
  'variety',
  'live',
  'shorts',
];

export interface QuickSearchPreset {
  label: string;
  query: string;
  keywords: string[];
}

export const QUICK_SEARCH_PRESETS: QuickSearchPreset[] = [
  { label: 'DOCUMENTARY ทั้งหมด', query: 'DOCUMENTARY', keywords: ['documentary', 'สารคดี'] },
  { label: 'VLOG ทั้งหมด', query: 'VLOG', keywords: ['vlog', 'travel', 'trip'] },
  {
    label: 'ตั้งแต่เดบิวต์ & คลิปเก่า',
    query: 'DEBUT',
    keywords: ['debut', 'เดบิวต์', 'first', 'prologue', 'teaser'],
  },
  {
    label: 'ROLLING OF THE DICE (ยุคแรก)',
    query: 'ROLLING OF THE DICE',
    keywords: ['rolling of the dice', 'rolling'],
  },
  {
    label: 'ตลก & วาไรตี้',
    query: 'วาไรตี้',
    keywords: ['variety', 'game', 'funny', 'ฮา', 'ตลก', 'เกม', 'วาไรตี้'],
  },
  {
    label: 'DICE TO MEET YOU',
    query: 'DICE TO MEET YOU',
    keywords: ['dice to meet you', 'meet you'],
  },
  {
    label: 'MV & เพลงทั้งหมด',
    query: 'OFFICIAL MV',
    keywords: ['official mv', 'music video', 'mv', 'lyric', 'audio'],
  },
  {
    label: 'BUSDICE & SONRAY SHOWCASE',
    query: 'SONRAY SHOWCASE',
    keywords: ['busdice', 'bus', 'sonray', 'showcase'],
  },
  {
    label: 'กิน & อาหาร',
    query: 'กิน',
    keywords: ['กิน', 'อาหาร', 'eat', 'food', 'mukbang', 'อร่อย', 'cafe'],
  },
  {
    label: 'ผี & บ้านผีสิง',
    query: 'ผี',
    keywords: ['ผี', 'บ้านผีสิง', 'ghost', 'halloween', 'horror', 'สยอง'],
  },
  {
    label: 'เต้น & Challenge',
    query: 'CHALLENGE',
    keywords: ['challenge', 'dance', 'choreography', 'practice', 'เต้น'],
  },
  {
    label: 'เบื้องหลัง & Fancon',
    query: 'BEHIND',
    keywords: ['behind', 'bts', 'เบื้องหลัง', 'fancon', 'making'],
  },
];

export function matchesVideoSearch(video: DiceTubeVideo, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const preset = QUICK_SEARCH_PRESETS.find(
    (p) => p.label.toLowerCase() === q || p.query.toLowerCase() === q
  );
  const hay = `${video.title} ${video.description} ${video.channelTitle} ${video.channelHandle}`.toLowerCase();
  if (preset) {
    return preset.keywords.some((kw) => hay.includes(kw.toLowerCase()));
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => hay.includes(tok));
}

export function formatCompactViews(num: number, lang: DiceTubeLang): string {
  if (!num || num <= 0) return '0';
  try {
    return new Intl.NumberFormat(lang === 'th' ? 'th-TH' : lang, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(num);
  } catch {
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
    return String(num);
  }
}

export function formatRelativeDate(
  iso: string,
  lang: DiceTubeLang,
  fallbackText?: string
): string {
  if (!iso || iso.startsWith('1970-')) return fallbackText || '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return fallbackText || '';
  const diffSec = Math.round((ts - Date.now()) / 1000);
  const absSec = Math.abs(diffSec);
  const locale = lang === 'th' ? 'th-TH' : lang;
  try {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    if (absSec < 60) return rtf.format(diffSec, 'second');
    if (absSec < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
    if (absSec < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
    if (absSec < 2_592_000) return rtf.format(Math.round(diffSec / 86400), 'day');
    if (absSec < 31_536_000) return rtf.format(Math.round(diffSec / 2_592_000), 'month');
    return rtf.format(Math.round(diffSec / 31_536_000), 'year');
  } catch {
    return new Date(ts).toLocaleDateString(locale);
  }
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /\b(LINE|Instagram|FBAN|FBAV|FB_IAB|TikTok|BytedanceWebview|Twitter|MicroMessenger)\b/i.test(
    ua
  );
}
