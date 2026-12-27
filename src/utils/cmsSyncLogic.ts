export interface PruneOptions {
  matchField?: string;
  matchValue?: string;
  allowEmpty?: boolean;
}

/**
 * Accepts a server snapshot only when local data is missing, forced, or strictly newer.
 * Using `>` instead of `!==` prevents older in-flight GET responses from reverting fresh deletes/edits.
 */
export function shouldAcceptServerSnapshot(
  hasLocal: boolean,
  force: boolean,
  serverTs: number,
  localTs: number
): boolean {
  if (!hasLocal || force) return true;
  if (!(typeof serverTs === 'number' && Number.isFinite(serverTs) && serverTs > 0)) {
    return false;
  }
  const safeLocalTs =
    typeof localTs === 'number' && Number.isFinite(localTs) && localTs > 0 ? localTs : 0;
  return safeLocalTs === 0 || serverTs > safeLocalTs;
}

/**
 * Returns record IDs that should be deleted from a PocketBase collection.
 * Supports scoping to a specific sub-kind (e.g. `kind === 'today_update'` inside `announcements`)
 * and explicitly allowing empty `keepKeys` so deleting the final item actually prunes it.
 */
export function selectStaleRecordIds<T extends Record<string, unknown>>(
  items: T[],
  uniqueField: string,
  keepKeys: Set<string>,
  options?: PruneOptions
): string[] {
  if (keepKeys.size === 0 && !options?.allowEmpty) return [];
  const staleIds: string[] = [];
  for (const raw of items) {
    if (options?.matchField && options.matchValue !== undefined) {
      if (String(raw[options.matchField] ?? '') !== options.matchValue) {
        continue;
      }
    }
    const id = String(raw.id ?? '');
    const keyVal = String(raw[uniqueField] ?? '');
    if (id && keyVal && !keepKeys.has(keyVal)) {
      staleIds.push(id);
    }
  }
  return staleIds;
}

/**
 * Separates PocketBase `announcements` rows by `kind` so timestamp bumps for
 * `system_notice` or `changelog` never leak into `todayUpdates` (and vice versa).
 */
export function partitionAnnouncementsByKind<T extends Record<string, unknown>>(
  items: T[]
): {
  todayRows: T[];
  noticeRows: T[];
  changelogRows: T[];
} {
  const todayRows: T[] = [];
  const noticeRows: T[] = [];
  const changelogRows: T[] = [];
  for (const row of items) {
    const kind = String(row.kind ?? '');
    if (kind === 'today_update') {
      todayRows.push(row);
    } else if (kind === 'system_notice') {
      noticeRows.push(row);
    } else if (kind === 'changelog') {
      changelogRows.push(row);
    }
  }
  return { todayRows, noticeRows, changelogRows };
}

/**
 * Emits a list when it has rows OR when an explicit meta timestamp proves an admin managed/cleared it.
 */
export function shouldEmitManagedList(
  rowCount: number,
  explicitMetaTs: number | undefined
): boolean {
  return rowCount > 0 || (typeof explicitMetaTs === 'number' && Number.isFinite(explicitMetaTs) && explicitMetaTs > 0);
}

export function maxRecordUpdatedTimestamp(items: Array<Record<string, unknown>>): number {
  let max = 0;
  for (const item of items) {
    const ts = typeof item.updated === 'string' ? Date.parse(item.updated) : 0;
    if (Number.isFinite(ts) && ts > max) max = ts;
  }
  return max;
}
