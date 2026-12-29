export const SAFE_GIVEAWAY_SLUG_RE = /^[A-Za-z0-9_-]{2,64}$/;

export type GiveawayAccent = 'blue' | 'forest' | 'crimson' | 'slate' | 'gold';

export interface GiveawayFolderRecord {
  id: string;
  slug: string;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  descriptionEn: string;
  badgeTh?: string;
  badgeEn?: string;
  accent?: GiveawayAccent;
  order: number;
  isVisible: boolean;
  updatedAt?: string;
  updatedAtMs?: number;
}

export interface GiveawayCatalogState {
  version: 2;
  updatedAt: number;
  folders: GiveawayFolderRecord[];
  /** Lowercase folder slug -> deletion timestamp in ms */
  deletedFolders: Record<string, number>;
  /** "<slugLower>/<filename>" -> deletion timestamp in ms */
  deletedFiles: Record<string, number>;
}

const VALID_ACCENTS = new Set<GiveawayAccent>(['blue', 'forest', 'crimson', 'slate', 'gold']);

export function createEmptyGiveawayCatalogState(): GiveawayCatalogState {
  return {
    version: 2,
    updatedAt: 0,
    folders: [],
    deletedFolders: {},
    deletedFiles: {},
  };
}

export function normalizeGiveawaySlugKey(slug: string): string {
  return String(slug || '').trim().toLowerCase();
}

export function makeGiveawayFileTombstoneKey(slug: string, filename: string): string {
  return `${normalizeGiveawaySlugKey(slug)}/${String(filename || '').trim()}`;
}

export function resolveFolderUpdatedMs(entry: GiveawayFolderRecord): number {
  if (typeof entry.updatedAtMs === 'number' && Number.isFinite(entry.updatedAtMs) && entry.updatedAtMs > 0) {
    return entry.updatedAtMs;
  }
  if (typeof entry.updatedAt === 'string' && entry.updatedAt.trim()) {
    const parsed = Date.parse(entry.updatedAt);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

function sanitizeTimestampMap(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim();
    if (!key) continue;
    const num = typeof v === 'number' ? v : Number(v);
    if (Number.isFinite(num) && num > 0) {
      out[key] = num;
    }
  }
  return out;
}

export function sanitizeGiveawayFolderRecord(raw: unknown): GiveawayFolderRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const slug = typeof obj.slug === 'string' ? obj.slug.trim() : '';
  if (!SAFE_GIVEAWAY_SLUG_RE.test(slug)) return null;

  const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
  const id = rawId || slug.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const titleTh = String(obj.titleTh ?? obj.titleEn ?? slug).trim().slice(0, 120);
  const titleEn = String(obj.titleEn ?? titleTh).trim().slice(0, 120);
  const descriptionTh = String(obj.descriptionTh ?? '').trim().slice(0, 400);
  const descriptionEn = String(obj.descriptionEn ?? '').trim().slice(0, 400);
  const badgeTh = String(obj.badgeTh ?? '').trim().slice(0, 60);
  const badgeEn = String(obj.badgeEn ?? '').trim().slice(0, 60);
  const rawAccent = typeof obj.accent === 'string' ? obj.accent.trim() : 'blue';
  const accent: GiveawayAccent = VALID_ACCENTS.has(rawAccent as GiveawayAccent)
    ? (rawAccent as GiveawayAccent)
    : 'blue';
  const order = Number.isFinite(Number(obj.order)) ? Number(obj.order) : 99;
  const isVisible = obj.isVisible !== false;

  const candidateMs = resolveFolderUpdatedMs(obj as unknown as GiveawayFolderRecord);
  const updatedAt =
    candidateMs > 0
      ? new Date(candidateMs).toISOString()
      : typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
        ? obj.updatedAt
        : undefined;

  return {
    id,
    slug,
    titleTh,
    titleEn,
    descriptionTh,
    descriptionEn,
    badgeTh,
    badgeEn,
    accent,
    order,
    isVisible,
    ...(updatedAt ? { updatedAt } : {}),
    ...(candidateMs > 0 ? { updatedAtMs: candidateMs } : {}),
  };
}

export function sortGiveawayFolders(folders: GiveawayFolderRecord[]): GiveawayFolderRecord[] {
  return [...folders].sort((a, b) => {
    const orderDiff = (a.order ?? 99) - (b.order ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return a.slug.localeCompare(b.slug, 'en', { sensitivity: 'base' });
  });
}

/**
 * Parses either legacy plain-array `giveaways.json` or v2 `{ version: 2, folders, deletedFolders, deletedFiles }`.
 * Never auto-seeds placeholder data when empty or missing.
 */
export function parseGiveawayCatalogState(raw: unknown): GiveawayCatalogState {
  if (Array.isArray(raw)) {
    const folders: GiveawayFolderRecord[] = [];
    const seen = new Set<string>();
    let maxTs = 0;
    for (const item of raw) {
      const clean = sanitizeGiveawayFolderRecord(item);
      if (!clean) continue;
      const key = normalizeGiveawaySlugKey(clean.slug);
      if (seen.has(key)) continue;
      seen.add(key);
      const ms = resolveFolderUpdatedMs(clean);
      if (ms > maxTs) maxTs = ms;
      folders.push(clean);
    }
    return {
      version: 2,
      updatedAt: maxTs,
      folders: sortGiveawayFolders(folders),
      deletedFolders: {},
      deletedFiles: {},
    };
  }

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const rawFolders = Array.isArray(obj.folders) ? obj.folders : [];
    const deletedFolders = sanitizeTimestampMap(obj.deletedFolders);
    const deletedFiles = sanitizeTimestampMap(obj.deletedFiles);
    const byKey = new Map<string, GiveawayFolderRecord>();
    let maxTs =
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) && obj.updatedAt > 0
        ? obj.updatedAt
        : 0;

    for (const item of rawFolders) {
      const clean = sanitizeGiveawayFolderRecord(item);
      if (!clean) continue;
      const key = normalizeGiveawaySlugKey(clean.slug);
      const ms = resolveFolderUpdatedMs(clean);
      if (ms > maxTs) maxTs = ms;
      const existing = byKey.get(key);
      if (!existing || ms >= resolveFolderUpdatedMs(existing)) {
        byKey.set(key, clean);
      }
    }

    for (const [slugKey, delMs] of Object.entries(deletedFolders)) {
      if (delMs > maxTs) maxTs = delMs;
      const rec = byKey.get(slugKey);
      if (rec && delMs >= resolveFolderUpdatedMs(rec)) {
        byKey.delete(slugKey);
      }
    }

    for (const delMs of Object.values(deletedFiles)) {
      if (delMs > maxTs) maxTs = delMs;
    }

    return {
      version: 2,
      updatedAt: maxTs,
      folders: sortGiveawayFolders(Array.from(byKey.values())),
      deletedFolders,
      deletedFiles,
    };
  }

  return createEmptyGiveawayCatalogState();
}

export interface MergeGiveawayResult {
  state: GiveawayCatalogState;
  changed: boolean;
  /** Folders that exist in merged state and are newer than incoming (for pushing back to peer) */
  localWins: boolean;
  /** Folder slugs whose directories should be removed on disk due to tombstones */
  foldersToDelete: string[];
  /** File keys "<slugLower>/<filename>" that should be removed on disk due to tombstones */
  filesToDelete: Array<{ slugKey: string; filename: string; deletedAtMs: number }>;
}

function areFoldersEqual(a: GiveawayFolderRecord, b: GiveawayFolderRecord): boolean {
  return (
    a.id === b.id &&
    a.slug === b.slug &&
    a.titleTh === b.titleTh &&
    a.titleEn === b.titleEn &&
    a.descriptionTh === b.descriptionTh &&
    a.descriptionEn === b.descriptionEn &&
    (a.badgeTh ?? '') === (b.badgeTh ?? '') &&
    (a.badgeEn ?? '') === (b.badgeEn ?? '') &&
    (a.accent ?? 'blue') === (b.accent ?? 'blue') &&
    a.order === b.order &&
    a.isVisible === b.isVisible &&
    resolveFolderUpdatedMs(a) === resolveFolderUpdatedMs(b)
  );
}

/**
 * Deterministic CRDT-style per-folder Last-Write-Wins merge with deletion tombstones.
 * Prevents deleted folders or files from resurrecting during bidirectional sync.
 */
export function mergeGiveawayCatalogStates(
  localRaw: GiveawayCatalogState,
  incomingRaw: GiveawayCatalogState
): MergeGiveawayResult {
  const local = parseGiveawayCatalogState(localRaw);
  const incoming = parseGiveawayCatalogState(incomingRaw);

  const localMap = new Map<string, GiveawayFolderRecord>();
  for (const f of local.folders) localMap.set(normalizeGiveawaySlugKey(f.slug), f);
  const incomingMap = new Map<string, GiveawayFolderRecord>();
  for (const f of incoming.folders) incomingMap.set(normalizeGiveawaySlugKey(f.slug), f);

  const allSlugKeys = new Set<string>([
    ...localMap.keys(),
    ...incomingMap.keys(),
    ...Object.keys(local.deletedFolders),
    ...Object.keys(incoming.deletedFolders),
  ]);

  const mergedFolders: GiveawayFolderRecord[] = [];
  const mergedDeletedFolders: Record<string, number> = {};
  const foldersToDelete: string[] = [];
  let changed = false;
  let localWins = false;

  for (const key of allSlugKeys) {
    const lRec = localMap.get(key);
    const iRec = incomingMap.get(key);
    const lMs = lRec ? resolveFolderUpdatedMs(lRec) : 0;
    const iMs = iRec ? resolveFolderUpdatedMs(iRec) : 0;
    const lDel = local.deletedFolders[key] || 0;
    const iDel = incoming.deletedFolders[key] || 0;
    const maxDel = Math.max(lDel, iDel);

    let winner: GiveawayFolderRecord | null = null;
    let winnerMs = 0;
    if (lRec && (!iRec || lMs > iMs)) {
      winner = lRec;
      winnerMs = lMs;
    } else if (iRec) {
      winner = iRec;
      winnerMs = iMs;
    }

    if (maxDel > 0 && (!winner || maxDel >= winnerMs)) {
      mergedDeletedFolders[key] = maxDel;
      foldersToDelete.push(key);
      if (lRec) changed = true;
      if (lDel !== maxDel) changed = true;
      if (iRec || iDel < maxDel) localWins = true;
    } else if (winner) {
      mergedFolders.push(winner);
      if (!lRec || !areFoldersEqual(lRec, winner)) changed = true;
      if (!iRec || !areFoldersEqual(iRec, winner)) localWins = true;
      if (lDel > 0) changed = true;
      if (iDel > 0) localWins = true;
    }
  }

  const mergedDeletedFiles: Record<string, number> = {};
  const filesToDelete: Array<{ slugKey: string; filename: string; deletedAtMs: number }> = [];
  const allFileKeys = new Set<string>([
    ...Object.keys(local.deletedFiles),
    ...Object.keys(incoming.deletedFiles),
  ]);

  for (const fileKey of allFileKeys) {
    const lDel = local.deletedFiles[fileKey] || 0;
    const iDel = incoming.deletedFiles[fileKey] || 0;
    const maxDel = Math.max(lDel, iDel);
    if (maxDel <= 0) continue;
    mergedDeletedFiles[fileKey] = maxDel;
    if (lDel !== maxDel) changed = true;
    if (iDel < maxDel) localWins = true;
    const slashIdx = fileKey.indexOf('/');
    if (slashIdx > 0 && slashIdx < fileKey.length - 1) {
      filesToDelete.push({
        slugKey: fileKey.slice(0, slashIdx),
        filename: fileKey.slice(slashIdx + 1),
        deletedAtMs: maxDel,
      });
    }
  }

  const sorted = sortGiveawayFolders(mergedFolders);
  let maxTs = Math.max(local.updatedAt || 0, incoming.updatedAt || 0);
  for (const f of sorted) maxTs = Math.max(maxTs, resolveFolderUpdatedMs(f));
  for (const ts of Object.values(mergedDeletedFolders)) maxTs = Math.max(maxTs, ts);
  for (const ts of Object.values(mergedDeletedFiles)) maxTs = Math.max(maxTs, ts);

  return {
    state: {
      version: 2,
      updatedAt: maxTs,
      folders: sorted,
      deletedFolders: mergedDeletedFolders,
      deletedFiles: mergedDeletedFiles,
    },
    changed,
    localWins,
    foldersToDelete,
    filesToDelete,
  };
}

export function upsertGiveawayFolder(
  state: GiveawayCatalogState,
  entry: Omit<GiveawayFolderRecord, 'updatedAt' | 'updatedAtMs'>,
  nowMs: number = Date.now()
): { state: GiveawayCatalogState; entry: GiveawayFolderRecord } {
  const key = normalizeGiveawaySlugKey(entry.slug);
  const existing = state.folders.find((f) => normalizeGiveawaySlugKey(f.slug) === key);
  const prevMs = Math.max(
    existing ? resolveFolderUpdatedMs(existing) : 0,
    state.deletedFolders[key] || 0
  );
  const ts = Math.max(nowMs, prevMs + 1);
  const nextEntry: GiveawayFolderRecord = {
    ...entry,
    updatedAt: new Date(ts).toISOString(),
    updatedAtMs: ts,
  };
  const nextDeletedFolders = { ...state.deletedFolders };
  delete nextDeletedFolders[key];
  const nextFolders = sortGiveawayFolders([
    ...state.folders.filter((f) => normalizeGiveawaySlugKey(f.slug) !== key),
    nextEntry,
  ]);
  return {
    entry: nextEntry,
    state: {
      version: 2,
      updatedAt: Math.max(state.updatedAt || 0, ts),
      folders: nextFolders,
      deletedFolders: nextDeletedFolders,
      deletedFiles: { ...state.deletedFiles },
    },
  };
}

export function markGiveawayFolderDeleted(
  state: GiveawayCatalogState,
  slug: string,
  nowMs: number = Date.now()
): { state: GiveawayCatalogState; deletedAtMs: number } {
  const key = normalizeGiveawaySlugKey(slug);
  const existing = state.folders.find((f) => normalizeGiveawaySlugKey(f.slug) === key);
  const prevMs = Math.max(
    existing ? resolveFolderUpdatedMs(existing) : 0,
    state.deletedFolders[key] || 0
  );
  const ts = Math.max(nowMs, prevMs + 1);
  return {
    deletedAtMs: ts,
    state: {
      version: 2,
      updatedAt: Math.max(state.updatedAt || 0, ts),
      folders: state.folders.filter((f) => normalizeGiveawaySlugKey(f.slug) !== key),
      deletedFolders: { ...state.deletedFolders, [key]: ts },
      deletedFiles: { ...state.deletedFiles },
    },
  };
}

export function markGiveawayFileDeleted(
  state: GiveawayCatalogState,
  slug: string,
  filename: string,
  nowMs: number = Date.now()
): { state: GiveawayCatalogState; deletedAtMs: number } {
  const fileKey = makeGiveawayFileTombstoneKey(slug, filename);
  const slugKey = normalizeGiveawaySlugKey(slug);
  const prevFileDel = state.deletedFiles[fileKey] || 0;
  const ts = Math.max(nowMs, prevFileDel + 1);
  const nextFolders = state.folders.map((f) =>
    normalizeGiveawaySlugKey(f.slug) === slugKey
      ? {
          ...f,
          updatedAt: new Date(Math.max(ts, resolveFolderUpdatedMs(f) + 1)).toISOString(),
          updatedAtMs: Math.max(ts, resolveFolderUpdatedMs(f) + 1),
        }
      : f
  );
  return {
    deletedAtMs: ts,
    state: {
      version: 2,
      updatedAt: Math.max(state.updatedAt || 0, ts),
      folders: sortGiveawayFolders(nextFolders),
      deletedFolders: { ...state.deletedFolders },
      deletedFiles: { ...state.deletedFiles, [fileKey]: ts },
    },
  };
}

export function clearGiveawayFileDeleted(
  state: GiveawayCatalogState,
  slug: string,
  filename: string,
  nowMs: number = Date.now()
): GiveawayCatalogState {
  const fileKey = makeGiveawayFileTombstoneKey(slug, filename);
  const slugKey = normalizeGiveawaySlugKey(slug);
  const prevDel = state.deletedFiles[fileKey] || 0;
  const folder = state.folders.find((f) => normalizeGiveawaySlugKey(f.slug) === slugKey);
  const prevFolderMs = folder ? resolveFolderUpdatedMs(folder) : 0;

  if (prevDel <= 0 && nowMs <= prevFolderMs) {
    return state;
  }

  const nextDeletedFiles = { ...state.deletedFiles };
  const ts = prevDel > 0 ? Math.max(nowMs, prevDel + 1) : nowMs;
  if (prevDel > 0) delete nextDeletedFiles[fileKey];
  const nextFolders = state.folders.map((f) => {
    if (normalizeGiveawaySlugKey(f.slug) !== slugKey) return f;
    const currentMs = resolveFolderUpdatedMs(f);
    const nextMs = Math.max(ts, currentMs);
    if (nextMs === currentMs) return f;
    return {
      ...f,
      updatedAt: new Date(nextMs).toISOString(),
      updatedAtMs: nextMs,
    };
  });
  return {
    version: 2,
    updatedAt: Math.max(state.updatedAt || 0, ts),
    folders: sortGiveawayFolders(nextFolders),
    deletedFolders: { ...state.deletedFolders },
    deletedFiles: nextDeletedFiles,
  };
}
