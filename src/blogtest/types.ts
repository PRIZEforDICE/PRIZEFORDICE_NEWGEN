export type BlogLang = 'th' | 'en' | 'zh' | 'ja' | 'ko';

export type BlogSectionSlot =
  | 'latest'
  | 'discography'
  | 'story'
  | 'critic'
  | 'interview'
  | 'allthings';

export interface BlogArticle {
  id: string;
  slug: string;
  title: string;
  titleEn?: string;
  excerpt: string;
  body: string;
  category: string;
  section: BlogSectionSlot;
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  imageAlt?: string;
  featured?: boolean;
  heroRank?: number;
  tags: string[];
  originalLyrics?: string;
  thaiLyrics?: string;
  songMeta?: {
    album?: string;
    releaseDate?: string;
    label?: string;
    producers?: string;
    streamingUrl?: string;
  };
  callout?: {
    label: string;
    text: string;
  };
  status: 'published' | 'draft';
  hidden?: boolean;
  deleted?: boolean;
  updatedAt: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  section: BlogSectionSlot;
  description: string;
  order: number;
  hidden?: boolean;
}

export interface BlogSiteSettings {
  siteTitle: string;
  siteTagline: string;
  brandWordmark: string;
  diceMarqueeLogo: string;
  marqueeTopText: string;
  marqueeBottomText: string;
  manifestoEyebrow: string;
  manifestoQuote: string;
  manifestoSubtext: string;
  bannerKicker: string;
  bannerHeadline: string;
  bannerSubline: string;
  mainWebsiteUrl: string;
  socialX: string;
  socialFacebook: string;
  socialInstagram: string;
  footerCopyright: string;
  updatedAt: string;
}

export interface BlogActivityLog {
  id: string;
  action: 'create' | 'update' | 'delete' | 'hide' | 'restore' | 'settings' | 'import';
  targetType: 'article' | 'category' | 'settings' | 'system';
  targetId: string;
  targetTitle: string;
  actor: string;
  timestamp: string;
  snapshot?: unknown;
}

export interface BlogAdminUser {
  id: string;
  email: string;
  name: string;
  role: 'editor_in_chief' | 'editor' | 'contributor';
  active: boolean;
}

export interface BlogVisibilityState {
  hiddenIds: string[];
  deletedIds: string[];
}

export interface BlogBackupPayload {
  version: number;
  exportedAt: string;
  source: 'prize-for-dice-blog-test';
  articles: BlogArticle[];
  categories: BlogCategory[];
  settings: BlogSiteSettings;
  visibility: BlogVisibilityState;
  logs: BlogActivityLog[];
}

export interface BlogTranslatedContent {
  title: string;
  excerpt: string;
  body: string;
  translatedAt: string;
}

export const CURATED_EDITORIAL_IMAGES = [
  {
    id: 'dice-2027-stage',
    label: 'DICE 2027 Official Stage Poster',
    url: '/assets/aistudio/841465229_1427363702826066_5349752809897265780_n_c21460b4.jpg',
  },
  {
    id: 'dice-mona-lisa-mv',
    label: 'Mona Lisa — Official MV',
    url: 'https://i.ytimg.com/vi/36UMNT8Zy1Q/maxresdefault.jpg',
  },
  {
    id: 'dice-billionaire-mv',
    label: 'BILLIONAIRE — Official MV',
    url: 'https://i.ytimg.com/vi/1kFEkL7fiRM/maxresdefault.jpg',
  },
  {
    id: 'dice-season-mv',
    label: 'SEASON — Official MV',
    url: 'https://i.ytimg.com/vi/hmMXm0Wd548/maxresdefault.jpg',
  },
  {
    id: 'dice-first-concert-doc',
    label: 'THE MYSTIC ROLL Documentary EP.1',
    url: 'https://i.ytimg.com/vi/euq5-N7R-0k/maxresdefault.jpg',
  },
  {
    id: 'dice-entertainer-bts',
    label: 'THE ENTERTAINER Fancon BTS',
    url: 'https://i.ytimg.com/vi/r7EYTztREmc/maxresdefault.jpg',
  },
  {
    id: 'diceblue-logo',
    label: 'DICEBLUE Official Emblem',
    url: '/assets/aistudio/DICEBLUE_fa3c7675.png',
  },
  {
    id: 'dicered-logo',
    label: 'DICERED Official Emblem',
    url: '/assets/aistudio/DICERED_41e8cdc1.png',
  },
  {
    id: 'dice-new-logo',
    label: 'DICE New Logo (Black)',
    url: '/assets/aistudio/DICE_26f69836.png',
  },
  {
    id: 'dice-logo-concept',
    label: 'DICE New Logo Concept Sheet',
    url: '/assets/aistudio/DICENEW_3bd5ae27.png',
  },
] as const;

export const BLOG_BRAND_ASSETS = {
  favicon: '/favicon-192x192.png?v=20261225',
  wordmarkBlogDark: '/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png',
  wordmarkBlogWhite: '/assets/aistudio/6483cdd6-7235-4d71-bb90-de10b76dac8a-Photoroom_bad86ee3.png',
  wordmarkDark: '/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png',
  wordmarkWhite: '/assets/aistudio/6483cdd6-7235-4d71-bb90-de10b76dac8a-Photoroom_bad86ee3.png',
  mainLogoDark: '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png',
  mainLogoWhite: '/assets/aistudio/PRIZEFORDICE_NEWLOGO_BK-Photoroom_d3984671.png',
  diceWordmark: '/assets/aistudio/70a3b3a5-ffc0-45a9-93bd-d0d6a72cd7d1_8704abc2.png',
  diceWordmarkAlt: '/assets/aistudio/DICE_26f69836.png',
} as const;

export const BLOG_LANGUAGES: Array<{ code: BlogLang; label: string; native: string }> = [
  { code: 'th', label: 'TH', native: 'ภาษาไทย' },
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'zh', label: 'ZH', native: '中文' },
  { code: 'ja', label: 'JA', native: '日本語' },
  { code: 'ko', label: 'KO', native: '한국어' },
];
