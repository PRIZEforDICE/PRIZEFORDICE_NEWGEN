import type { DiceTubeCategoryKey, DiceTubeLang, DiceTubeVideo } from './types';

export type DiceTubeCategoryGroupId = 'all' | 'music' | 'stories' | 'formats';

export interface DiceTubeCategoryGroupDef {
  id: Exclude<DiceTubeCategoryGroupId, 'all'>;
  keys: DiceTubeCategoryKey[];
}

export interface DiceTubeCategoryStyle {
  /** Accent bar / indicator color (solid Tailwind classes for crisp light/dark parity). */
  barClass: string;
  textClass: string;
  softBgClass: string;
  ringClass: string;
}

export interface DiceTubeCategoryShelf {
  key: DiceTubeCategoryKey;
  groupId: Exclude<DiceTubeCategoryGroupId, 'all'>;
  totalCount: number;
  videos: DiceTubeVideo[];
  style: DiceTubeCategoryStyle;
}

export const DICETUBE_CATEGORY_GROUPS: DiceTubeCategoryGroupDef[] = [
  {
    id: 'music',
    keys: ['mv_reaction', 'stage', 'dance', 'studio', 'album_diceary'],
  },
  {
    id: 'stories',
    keys: ['documentary', 'vlog', 'behind', 'variety', 'year_one', 'playlist'],
  },
  {
    id: 'formats',
    keys: ['live', 'shorts'],
  },
];

/** Ordered priority for separated home shelves (live & shorts have dedicated hero shelves). */
export const DICETUBE_HOME_SHELF_ORDER: DiceTubeCategoryKey[] = [
  'mv_reaction',
  'stage',
  'dance',
  'studio',
  'album_diceary',
  'documentary',
  'vlog',
  'behind',
  'variety',
  'year_one',
  'playlist',
];

const DEFAULT_STYLE: DiceTubeCategoryStyle = {
  barClass: 'bg-[#6D4AFF] dark:bg-[#B9A7FF]',
  textClass: 'text-[#6D4AFF] dark:text-[#C5B6FF]',
  softBgClass: 'bg-[#6D4AFF]/10 dark:bg-[#B9A7FF]/12',
  ringClass: 'ring-[#6D4AFF]/20 dark:ring-[#B9A7FF]/25',
};

export const DICETUBE_CATEGORY_STYLES: Record<DiceTubeCategoryKey, DiceTubeCategoryStyle> = {
  all: DEFAULT_STYLE,
  mv_reaction: {
    barClass: 'bg-[#6D4AFF] dark:bg-[#B9A7FF]',
    textClass: 'text-[#6D4AFF] dark:text-[#C5B6FF]',
    softBgClass: 'bg-[#6D4AFF]/10 dark:bg-[#B9A7FF]/14',
    ringClass: 'ring-[#6D4AFF]/25 dark:ring-[#B9A7FF]/30',
  },
  stage: {
    barClass: 'bg-[#4F46E5] dark:bg-[#A5B4FC]',
    textClass: 'text-[#4F46E5] dark:text-[#C7D2FE]',
    softBgClass: 'bg-[#4F46E5]/10 dark:bg-[#A5B4FC]/14',
    ringClass: 'ring-[#4F46E5]/25 dark:ring-[#A5B4FC]/30',
  },
  dance: {
    barClass: 'bg-[#0284C7] dark:bg-[#38BDF8]',
    textClass: 'text-[#0284C7] dark:text-[#7DD3FC]',
    softBgClass: 'bg-[#0284C7]/10 dark:bg-[#38BDF8]/14',
    ringClass: 'ring-[#0284C7]/25 dark:ring-[#38BDF8]/30',
  },
  studio: {
    barClass: 'bg-[#2563EB] dark:bg-[#60A5FA]',
    textClass: 'text-[#2563EB] dark:text-[#93C5FD]',
    softBgClass: 'bg-[#2563EB]/10 dark:bg-[#60A5FA]/14',
    ringClass: 'ring-[#2563EB]/25 dark:ring-[#60A5FA]/30',
  },
  album_diceary: {
    barClass: 'bg-[#7C3AED] dark:bg-[#C4B5FD]',
    textClass: 'text-[#7C3AED] dark:text-[#DDD6FE]',
    softBgClass: 'bg-[#7C3AED]/10 dark:bg-[#C4B5FD]/14',
    ringClass: 'ring-[#7C3AED]/25 dark:ring-[#C4B5FD]/30',
  },
  documentary: {
    barClass: 'bg-[#475569] dark:bg-[#CBD5E1]',
    textClass: 'text-[#475569] dark:text-[#E2E8F0]',
    softBgClass: 'bg-[#475569]/10 dark:bg-[#CBD5E1]/14',
    ringClass: 'ring-[#475569]/25 dark:ring-[#CBD5E1]/30',
  },
  vlog: {
    barClass: 'bg-[#0D9488] dark:bg-[#5EEAD4]',
    textClass: 'text-[#0F766E] dark:text-[#99F6E4]',
    softBgClass: 'bg-[#0D9488]/10 dark:bg-[#5EEAD4]/14',
    ringClass: 'ring-[#0D9488]/25 dark:ring-[#5EEAD4]/30',
  },
  behind: {
    barClass: 'bg-[#5B21B6] dark:bg-[#C4B5FD]',
    textClass: 'text-[#5B21B6] dark:text-[#DDD6FE]',
    softBgClass: 'bg-[#5B21B6]/10 dark:bg-[#C4B5FD]/14',
    ringClass: 'ring-[#5B21B6]/25 dark:ring-[#C4B5FD]/30',
  },
  variety: {
    barClass: 'bg-[#9333EA] dark:bg-[#D8B4FE]',
    textClass: 'text-[#7E22CE] dark:text-[#E9D5FF]',
    softBgClass: 'bg-[#9333EA]/10 dark:bg-[#D8B4FE]/14',
    ringClass: 'ring-[#9333EA]/25 dark:ring-[#D8B4FE]/30',
  },
  year_one: {
    barClass: 'bg-[#C026D3] dark:bg-[#F0ABFC]',
    textClass: 'text-[#A21CAF] dark:text-[#F5D0FE]',
    softBgClass: 'bg-[#C026D3]/10 dark:bg-[#F0ABFC]/14',
    ringClass: 'ring-[#C026D3]/25 dark:ring-[#F0ABFC]/30',
  },
  playlist: {
    barClass: 'bg-[#5C586C] dark:bg-[#A19DB2]',
    textClass: 'text-[#5C586C] dark:text-[#C5C2D4]',
    softBgClass: 'bg-[#5C586C]/10 dark:bg-[#A19DB2]/14',
    ringClass: 'ring-[#5C586C]/25 dark:ring-[#A19DB2]/30',
  },
  live: {
    barClass: 'bg-[#E11D48] dark:bg-[#FB7185]',
    textClass: 'text-[#BE123C] dark:text-[#FDA4AF]',
    softBgClass: 'bg-[#E11D48]/10 dark:bg-[#FB7185]/14',
    ringClass: 'ring-[#E11D48]/25 dark:ring-[#FB7185]/30',
  },
  shorts: {
    barClass: 'bg-[#FF0033] dark:bg-[#FF4D6D]',
    textClass: 'text-[#D6002B] dark:text-[#FF8FA3]',
    softBgClass: 'bg-[#FF0033]/10 dark:bg-[#FF4D6D]/14',
    ringClass: 'ring-[#FF0033]/25 dark:ring-[#FF4D6D]/30',
  },
};

export function getCategoryGroupForKey(
  key: DiceTubeCategoryKey
): DiceTubeCategoryGroupId {
  for (const group of DICETUBE_CATEGORY_GROUPS) {
    if (group.keys.includes(key)) return group.id;
  }
  return 'all';
}

export function getCategoryKeysForGroup(
  groupId: DiceTubeCategoryGroupId
): DiceTubeCategoryKey[] {
  if (groupId === 'all') {
    return [
      'all',
      ...DICETUBE_CATEGORY_GROUPS.flatMap((g) => g.keys),
    ];
  }
  const found = DICETUBE_CATEGORY_GROUPS.find((g) => g.id === groupId);
  return found ? ['all', ...found.keys] : ['all'];
}

export function getGroupLabel(
  groupId: DiceTubeCategoryGroupId,
  lang: DiceTubeLang
): string {
  const th: Record<DiceTubeCategoryGroupId, string> = {
    all: 'ทุกหมวดหมู่',
    music: 'เพลงและการแสดง',
    stories: 'รายการและเรื่องราว',
    formats: 'ไลฟ์และ Shorts',
  };
  const en: Record<DiceTubeCategoryGroupId, string> = {
    all: 'All Categories',
    music: 'Music & Stage',
    stories: 'Shows & Stories',
    formats: 'Live & Shorts',
  };
  return lang === 'th' ? th[groupId] : en[groupId];
}

export function getGroupDescription(
  groupId: Exclude<DiceTubeCategoryGroupId, 'all'>,
  lang: DiceTubeLang
): string {
  const th = {
    music: 'MV, สเตจ, การซ้อมเต้น, สตูดิโอ และอัลบั้ม',
    stories: 'สารคดี, VLOG, เบื้องหลัง, วาไรตี้ และเพลย์ลิสต์',
    formats: 'บันทึกไลฟ์สดและคลิปสั้นแนวตั้ง',
  };
  const en = {
    music: 'MVs, live stages, dance practice, studio & albums',
    stories: 'Documentaries, vlogs, behind-the-scenes, variety & playlists',
    formats: 'Past live streams and vertical shorts',
  };
  return lang === 'th' ? th[groupId] : en[groupId];
}

export function computeCategoryCounts(
  videos: readonly DiceTubeVideo[]
): Record<DiceTubeCategoryKey, number> {
  const counts: Record<DiceTubeCategoryKey, number> = {
    all: videos.length,
    mv_reaction: 0,
    studio: 0,
    album_diceary: 0,
    year_one: 0,
    stage: 0,
    dance: 0,
    vlog: 0,
    documentary: 0,
    behind: 0,
    playlist: 0,
    variety: 0,
    live: 0,
    shorts: 0,
  };

  for (const video of videos) {
    if (video.type === 'short') {
      counts.shorts += 1;
    } else if (video.type === 'live') {
      counts.live += 1;
    } else if (
      video.category &&
      video.category !== 'all' &&
      video.category !== 'shorts' &&
      video.category !== 'live' &&
      video.category in counts
    ) {
      counts[video.category] += 1;
    }
  }
  return counts;
}

export interface PartitionedMedia {
  videos: DiceTubeVideo[];
  live: DiceTubeVideo[];
  shorts: DiceTubeVideo[];
}

export function partitionMediaByType(
  items: readonly DiceTubeVideo[]
): PartitionedMedia {
  const videos: DiceTubeVideo[] = [];
  const live: DiceTubeVideo[] = [];
  const shorts: DiceTubeVideo[] = [];

  for (const item of items) {
    if (item.type === 'short') {
      shorts.push(item);
    } else if (item.type === 'live') {
      live.push(item);
    } else {
      videos.push(item);
    }
  }

  return { videos, live, shorts };
}

export function buildCategoryShelves(
  videos: readonly DiceTubeVideo[],
  options: {
    perShelfLimit?: number;
    excludeTypes?: readonly ('short' | 'live')[];
  } = {}
): DiceTubeCategoryShelf[] {
  const perShelfLimit = options.perShelfLimit ?? 4;
  const excludeTypes = new Set(options.excludeTypes ?? ['short', 'live']);
  const buckets = new Map<DiceTubeCategoryKey, DiceTubeVideo[]>();

  for (const video of videos) {
    if (excludeTypes.has(video.type as 'short' | 'live')) continue;
    const cat = video.category;
    if (!cat || cat === 'all' || cat === 'shorts' || cat === 'live') continue;
    const list = buckets.get(cat);
    if (list) list.push(video);
    else buckets.set(cat, [video]);
  }

  const shelves: DiceTubeCategoryShelf[] = [];
  for (const key of DICETUBE_HOME_SHELF_ORDER) {
    const list = buckets.get(key);
    if (!list || list.length === 0) continue;
    const groupId = getCategoryGroupForKey(key);
    shelves.push({
      key,
      groupId: groupId === 'all' ? 'stories' : groupId,
      totalCount: list.length,
      videos: list.slice(0, perShelfLimit),
      style: DICETUBE_CATEGORY_STYLES[key] ?? DEFAULT_STYLE,
    });
  }
  return shelves;
}
