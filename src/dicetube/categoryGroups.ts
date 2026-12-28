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
  barClass: 'bg-[#A52B35] dark:bg-[#DEC084]',
  textClass: 'text-[#A52B35] dark:text-[#DEC084]',
  softBgClass: 'bg-[#A52B35]/10 dark:bg-[#DEC084]/12',
  ringClass: 'ring-[#A52B35]/20 dark:ring-[#DEC084]/25',
};

export const DICETUBE_CATEGORY_STYLES: Record<DiceTubeCategoryKey, DiceTubeCategoryStyle> = {
  all: DEFAULT_STYLE,
  mv_reaction: {
    barClass: 'bg-[#A52B35] dark:bg-[#E05A66]',
    textClass: 'text-[#A52B35] dark:text-[#F0959E]',
    softBgClass: 'bg-[#A52B35]/10 dark:bg-[#E05A66]/14',
    ringClass: 'ring-[#A52B35]/25 dark:ring-[#E05A66]/30',
  },
  stage: {
    barClass: 'bg-[#8A5A1B] dark:bg-[#DEC084]',
    textClass: 'text-[#8A5A1B] dark:text-[#EBD5A7]',
    softBgClass: 'bg-[#DEC084]/22 dark:bg-[#DEC084]/14',
    ringClass: 'ring-[#B5893D]/30 dark:ring-[#DEC084]/30',
  },
  dance: {
    barClass: 'bg-[#1F5A45] dark:bg-[#5DBB96]',
    textClass: 'text-[#1F5A45] dark:text-[#8CD4B7]',
    softBgClass: 'bg-[#1F5A45]/10 dark:bg-[#5DBB96]/14',
    ringClass: 'ring-[#1F5A45]/25 dark:ring-[#5DBB96]/30',
  },
  studio: {
    barClass: 'bg-[#3A4F7A] dark:bg-[#8FB0EC]',
    textClass: 'text-[#3A4F7A] dark:text-[#A9C4F2]',
    softBgClass: 'bg-[#3A4F7A]/10 dark:bg-[#8FB0EC]/14',
    ringClass: 'ring-[#3A4F7A]/25 dark:ring-[#8FB0EC]/30',
  },
  album_diceary: {
    barClass: 'bg-[#7A3F59] dark:bg-[#D99BB6]',
    textClass: 'text-[#7A3F59] dark:text-[#E4B0C6]',
    softBgClass: 'bg-[#7A3F59]/10 dark:bg-[#D99BB6]/14',
    ringClass: 'ring-[#7A3F59]/25 dark:ring-[#D99BB6]/30',
  },
  documentary: {
    barClass: 'bg-[#5A4636] dark:bg-[#D2B79E]',
    textClass: 'text-[#5A4636] dark:text-[#DFC8B2]',
    softBgClass: 'bg-[#5A4636]/10 dark:bg-[#D2B79E]/14',
    ringClass: 'ring-[#5A4636]/25 dark:ring-[#D2B79E]/30',
  },
  vlog: {
    barClass: 'bg-[#2C6B6E] dark:bg-[#70C0C4]',
    textClass: 'text-[#2C6B6E] dark:text-[#96D3D6]',
    softBgClass: 'bg-[#2C6B6E]/10 dark:bg-[#70C0C4]/14',
    ringClass: 'ring-[#2C6B6E]/25 dark:ring-[#70C0C4]/30',
  },
  behind: {
    barClass: 'bg-[#6F5233] dark:bg-[#D5AE82]',
    textClass: 'text-[#6F5233] dark:text-[#E4C5A1]',
    softBgClass: 'bg-[#6F5233]/10 dark:bg-[#D5AE82]/14',
    ringClass: 'ring-[#6F5233]/25 dark:ring-[#D5AE82]/30',
  },
  variety: {
    barClass: 'bg-[#B04B2D] dark:bg-[#EA8E70]',
    textClass: 'text-[#B04B2D] dark:text-[#F0A68E]',
    softBgClass: 'bg-[#B04B2D]/10 dark:bg-[#EA8E70]/14',
    ringClass: 'ring-[#B04B2D]/25 dark:ring-[#EA8E70]/30',
  },
  year_one: {
    barClass: 'bg-[#8D2C3A] dark:bg-[#E28593]',
    textClass: 'text-[#8D2C3A] dark:text-[#ECA2AD]',
    softBgClass: 'bg-[#8D2C3A]/10 dark:bg-[#E28593]/14',
    ringClass: 'ring-[#8D2C3A]/25 dark:ring-[#E28593]/30',
  },
  playlist: {
    barClass: 'bg-[#45564F] dark:bg-[#9FB9AE]',
    textClass: 'text-[#45564F] dark:text-[#B8CCC3]',
    softBgClass: 'bg-[#45564F]/10 dark:bg-[#9FB9AE]/14',
    ringClass: 'ring-[#45564F]/25 dark:ring-[#9FB9AE]/30',
  },
  live: {
    barClass: 'bg-[#B81D2E] dark:bg-[#F16575]',
    textClass: 'text-[#B81D2E] dark:text-[#F58C98]',
    softBgClass: 'bg-[#B81D2E]/10 dark:bg-[#F16575]/14',
    ringClass: 'ring-[#B81D2E]/25 dark:ring-[#F16575]/30',
  },
  shorts: {
    barClass: 'bg-[#A52B35] dark:bg-[#E05A66]',
    textClass: 'text-[#A52B35] dark:text-[#F0959E]',
    softBgClass: 'bg-[#A52B35]/10 dark:bg-[#E05A66]/14',
    ringClass: 'ring-[#A52B35]/25 dark:ring-[#E05A66]/30',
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
