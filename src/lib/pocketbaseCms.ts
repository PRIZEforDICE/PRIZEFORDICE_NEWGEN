import type { LogicalCmsKey } from '../services/cmsStore';
import {
  getPocketBaseClient,
  getPocketBaseFileUrl,
  isPocketBaseAdminAuthenticated,
  isPocketBaseEnvConfigured,
  probePocketBaseHealth,
  sanitizePlainText,
  sanitizeSafeUrl,
  withPocketBaseReadRetry,
} from './pocketbaseClient';
import type { OptimizedImageResult } from '../utils/imageOptimizer';
import {
  partitionAnnouncementsByKind,
  selectStaleRecordIds,
  shouldEmitManagedList,
  type PruneOptions,
} from '../utils/cmsSyncLogic';

export interface PocketBaseMediaRecord {
  id: string;
  assetKey: string;
  title: string;
  alt: string;
  category: string;
  sha256: string;
  originalBytes: number;
  optimizedBytes: number;
  width: number;
  height: number;
  mimeType: string;
  qualityMode: string;
  file: string;
  url: string;
  thumbUrl: string;
  legacyUrl?: string;
  uploadedBy?: string;
  created?: string;
}

const CMS_REFERENCE_COLLECTIONS: Array<{ name: string; label: string }> = [
  { name: 'banners', label: 'Hero Banners' },
  { name: 'news', label: 'News' },
  { name: 'schedules', label: 'Schedules' },
  { name: 'announcements', label: 'Announcements / Today Update' },
  { name: 'campaigns', label: 'Campaigns / Works / Artists' },
  { name: 'site_settings', label: 'Site Settings' },
  { name: 'navigation', label: 'Navigation & Spotlights' },
];

export async function canUsePocketBaseRuntime(): Promise<boolean> {
  if (!isPocketBaseEnvConfigured()) {
    return false;
  }
  const health = await probePocketBaseHealth();
  return health.available;
}

export async function listPocketBaseMediaAssets(
  page = 1,
  perPage = 40
): Promise<{ items: PocketBaseMediaRecord[]; totalItems: number; totalPages: number }> {
  const pb = getPocketBaseClient();
  if (!pb) return { items: [], totalItems: 0, totalPages: 1 };

  const res = await withPocketBaseReadRetry(() =>
    pb.collection('media_assets').getList(page, perPage, {
      sort: '-created',
    })
  );

  const items: PocketBaseMediaRecord[] = res.items.map((rec) => {
    const raw = rec as unknown as Record<string, unknown>;
    const fileName = typeof raw.file === 'string' ? raw.file : '';
    const url = getPocketBaseFileUrl(raw, fileName);
    const thumbUrl = getPocketBaseFileUrl(raw, fileName, '480x0') || url;
    return {
      id: rec.id,
      assetKey: String(raw.assetKey || rec.id),
      title: String(raw.title || fileName || 'image'),
      alt: String(raw.alt || raw.title || ''),
      category: String(raw.category || 'admin'),
      sha256: String(raw.sha256 || ''),
      originalBytes: Number(raw.originalBytes || 0),
      optimizedBytes: Number(raw.optimizedBytes || 0),
      width: Number(raw.width || 0),
      height: Number(raw.height || 0),
      mimeType: String(raw.mimeType || 'image/webp'),
      qualityMode: String(raw.qualityMode || 'standard'),
      file: fileName,
      url,
      thumbUrl,
      legacyUrl: typeof raw.legacyUrl === 'string' ? raw.legacyUrl : undefined,
      uploadedBy: typeof raw.uploadedBy === 'string' ? raw.uploadedBy : undefined,
      created: typeof raw.created === 'string' ? raw.created : undefined,
    };
  });

  return {
    items,
    totalItems: res.totalItems,
    totalPages: res.totalPages,
  };
}

export async function uploadOptimizedImageToPocketBase(
  optimized: OptimizedImageResult,
  options?: {
    title?: string;
    alt?: string;
    category?: 'admin' | 'banner' | 'schedule' | 'news' | 'artist' | 'work' | 'site';
    uploadedBy?: string;
  }
): Promise<{
  ok: boolean;
  record?: PocketBaseMediaRecord;
  deduplicated?: boolean;
  error?: string;
}> {
  const pb = getPocketBaseClient();
  if (!pb || !isPocketBaseAdminAuthenticated()) {
    return { ok: false, error: 'POCKETBASE_AUTH_REQUIRED' };
  }

  // Duplicate prevention: return existing file URL if SHA-256 already exists in PocketBase
  try {
    const existing = await withPocketBaseReadRetry(
      () =>
        pb
          .collection('media_assets')
          .getFirstListItem(`sha256 = "${optimized.sha256.replace(/"/g, '')}"`),
      { maxRetries: 1, timeoutMs: 8000 }
    );
    if (existing && typeof existing.file === 'string' && existing.file) {
      const raw = existing as unknown as Record<string, unknown>;
      const url = getPocketBaseFileUrl(raw, String(existing.file));
      return {
        ok: true,
        deduplicated: true,
        record: {
          id: existing.id,
          assetKey: String(raw.assetKey || existing.id),
          title: String(raw.title || existing.file),
          alt: String(raw.alt || raw.title || ''),
          category: String(raw.category || 'admin'),
          sha256: String(raw.sha256 || optimized.sha256),
          originalBytes: Number(raw.originalBytes || optimized.originalBytes),
          optimizedBytes: Number(raw.optimizedBytes || optimized.optimizedBytes),
          width: Number(raw.width || optimized.width),
          height: Number(raw.height || optimized.height),
          mimeType: String(raw.mimeType || optimized.mimeType),
          qualityMode: String(raw.qualityMode || optimized.qualityMode),
          file: String(existing.file),
          url,
          thumbUrl: getPocketBaseFileUrl(raw, String(existing.file), '480x0') || url,
        },
      };
    }
  } catch {
    // 404 when no duplicate exists — proceed to upload
  }

  const formData = new FormData();
  const safeTitle = sanitizePlainText(options?.title || optimized.file.name, 200) || 'image.webp';
  const safeAlt = sanitizePlainText(options?.alt || safeTitle, 280);
  const assetKey = `pfd-${Date.now()}-${optimized.sha256.slice(0, 10)}`;

  formData.append('assetKey', assetKey);
  formData.append('title', safeTitle);
  formData.append('alt', safeAlt);
  formData.append('category', options?.category || 'admin');
  formData.append('sha256', optimized.sha256);
  formData.append('originalBytes', String(optimized.originalBytes));
  formData.append('optimizedBytes', String(optimized.optimizedBytes));
  formData.append('width', String(optimized.width));
  formData.append('height', String(optimized.height));
  formData.append('mimeType', optimized.mimeType);
  formData.append(
    'qualityMode',
    optimized.qualityMode === 'original' ? 'typography' : optimized.qualityMode
  );
  formData.append('uploadedBy', sanitizePlainText(options?.uploadedBy || 'admin', 120));
  formData.append('file', optimized.file);

  const created = await pb.collection('media_assets').create(formData);
  const raw = created as unknown as Record<string, unknown>;
  const fileName = typeof raw.file === 'string' ? raw.file : '';
  const url = getPocketBaseFileUrl(raw, fileName);

  void logPocketBaseAudit({
    actorEmail: options?.uploadedBy || 'admin',
    action: 'media.upload',
    target: assetKey,
    summary:
      optimized.qualityMode === 'original'
        ? `Uploaded original image ${safeTitle} (${optimized.optimizedBytes} bytes, uncompressed)`
        : `Uploaded optimized image ${safeTitle} (${optimized.optimizedBytes} bytes)`,
  });

  return {
    ok: true,
    deduplicated: false,
    record: {
      id: created.id,
      assetKey,
      title: safeTitle,
      alt: safeAlt,
      category: options?.category || 'admin',
      sha256: optimized.sha256,
      originalBytes: optimized.originalBytes,
      optimizedBytes: optimized.optimizedBytes,
      width: optimized.width,
      height: optimized.height,
      mimeType: optimized.mimeType,
      qualityMode: optimized.qualityMode,
      file: fileName,
      url,
      thumbUrl: getPocketBaseFileUrl(raw, fileName, '480x0') || url,
    },
  };
}

export async function findMediaAssetReferences(
  assetUrl: string,
  localCmsJson?: string
): Promise<string[]> {
  const hits: string[] = [];
  const target = assetUrl.trim();
  if (!target) return hits;

  const targetFilename = target.split('/').pop()?.split('?')[0] || '';
  if (localCmsJson && (localCmsJson.includes(target) || (targetFilename && localCmsJson.includes(targetFilename)))) {
    hits.push('Active CMS Content');
  }

  const pb = getPocketBaseClient();
  if (!pb || !targetFilename) return hits;

  const escapedFile = targetFilename.replace(/"/g, '');
  for (const col of CMS_REFERENCE_COLLECTIONS) {
    try {
      const list = await pb.collection(col.name).getList(1, 20);
      const matched = list.items.some((item) => {
        const serialized = JSON.stringify(item);
        return serialized.includes(target) || serialized.includes(escapedFile);
      });
      if (matched && !hits.includes(col.label)) {
        hits.push(col.label);
      }
    } catch {
      // Ignore unavailable collection during check
    }
  }
  return hits;
}

export async function deletePocketBaseMediaAsset(
  recordId: string,
  assetUrl: string,
  localCmsJson?: string
): Promise<{ ok: boolean; error?: string }> {
  const pb = getPocketBaseClient();
  if (!pb || !isPocketBaseAdminAuthenticated()) {
    return { ok: false, error: 'ต้องเข้าสู่ระบบแอดมินผ่าน PocketBase ก่อนลบไฟล์' };
  }

  const refs = await findMediaAssetReferences(assetUrl, localCmsJson);
  if (refs.length > 0) {
    return {
      ok: false,
      error: `ไม่สามารถลบไฟล์ได้ เนื่องจากถูกใช้งานอยู่ใน: ${refs.join(', ')}`,
    };
  }

  await pb.collection('media_assets').delete(recordId);
  void logPocketBaseAudit({
    action: 'media.delete',
    target: recordId,
    summary: `Deleted unreferenced media asset (${assetUrl})`,
  });
  return { ok: true };
}

export async function logPocketBaseAudit(entry: {
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  target?: string;
  summary?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const pb = getPocketBaseClient();
  if (!pb || !isPocketBaseAdminAuthenticated()) return;
  try {
    const authRec = pb.authStore.record as Record<string, unknown> | null;
    await pb.collection('audit_logs').create({
      actorId: entry.actorId || (typeof authRec?.id === 'string' ? authRec.id : ''),
      actorEmail:
        entry.actorEmail ||
        (typeof authRec?.email === 'string' ? authRec.email : 'admin'),
      actorRole:
        entry.actorRole ||
        (typeof authRec?.role === 'string' ? authRec.role : 'Admin'),
      action: sanitizePlainText(entry.action, 120),
      target: sanitizePlainText(entry.target || '', 240),
      summary: sanitizePlainText(entry.summary || '', 900),
      metadata: entry.metadata || {},
    });
  } catch {
    // Non-blocking audit log write
  }
}

async function upsertByKey(
  collection: string,
  uniqueField: string,
  uniqueValue: string,
  data: Record<string, unknown>
): Promise<void> {
  const pb = getPocketBaseClient();
  if (!pb) return;
  const cleanVal = uniqueValue.replace(/"/g, '');
  try {
    const existing = await pb
      .collection(collection)
      .getFirstListItem(`${uniqueField} = "${cleanVal}"`);
    await pb.collection(collection).update(existing.id, data);
  } catch {
    await pb.collection(collection).create({ [uniqueField]: uniqueValue, ...data });
  }
}

async function pruneStaleRecords(
  collection: string,
  uniqueField: string,
  keepKeys: Set<string>,
  options?: PruneOptions
): Promise<void> {
  const pb = getPocketBaseClient();
  if (!pb || (keepKeys.size === 0 && !options?.allowEmpty)) return;
  try {
    let items: Array<Record<string, unknown>> = [];
    if (options?.matchField && options.matchValue !== undefined) {
      const cleanMatch = options.matchValue.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      try {
        items = (await pb.collection(collection).getFullList({
          filter: `${options.matchField} = "${cleanMatch}"`,
        })) as unknown as Array<Record<string, unknown>>;
      } catch {
        const list = await pb.collection(collection).getList(1, 250);
        items = list.items as unknown as Array<Record<string, unknown>>;
      }
    } else {
      try {
        items = (await pb.collection(collection).getFullList()) as unknown as Array<
          Record<string, unknown>
        >;
      } catch {
        const list = await pb.collection(collection).getList(1, 250);
        items = list.items as unknown as Array<Record<string, unknown>>;
      }
    }
    const staleIds = selectStaleRecordIds(items, uniqueField, keepKeys, options);
    for (const id of staleIds) {
      await pb.collection(collection).delete(id).catch(() => {});
    }
  } catch {
    // Non-blocking stale cleanup
  }
}

export async function fetchCmsSnapshotFromPocketBase(): Promise<Record<string, unknown> | null> {
  const pb = getPocketBaseClient();
  if (!pb) return null;
  const available = await canUsePocketBaseRuntime();
  if (!available) return null;

  try {
    const [
      settingsRes,
      sectionsRes,
      bannersRes,
      announcementsRes,
      schedulesRes,
      newsRes,
      campaignsRes,
      navRes,
    ] = await Promise.all([
      withPocketBaseReadRetry(() => pb.collection('site_settings').getList(1, 10)).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('homepage_sections').getList(1, 50, { sort: 'order' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('banners').getList(1, 50, { sort: 'order' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('announcements').getList(1, 100, { sort: 'order,-created' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('schedules').getList(1, 200, { sort: '-date' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('news').getList(1, 100, { sort: 'order,-created' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('campaigns').getList(1, 250, { sort: 'order' })
      ).catch(() => null),
      withPocketBaseReadRetry(() =>
        pb.collection('navigation').getList(1, 100, { sort: 'order' })
      ).catch(() => null),
    ]);

    const maxRecordUpdatedMs = (items: Array<unknown> | undefined): number => {
      if (!items || items.length === 0) return 0;
      let max = 0;
      for (const item of items) {
        const raw = item as Record<string, unknown>;
        const ts = typeof raw.updated === 'string' ? Date.parse(raw.updated) : 0;
        if (Number.isFinite(ts) && ts > max) max = ts;
      }
      return max;
    };

    const snapshot: Record<string, unknown> = {};
    const pbMeta: Record<string, number> = {};
    let hasAny = false;

    const mainSettings = settingsRes?.items.find((r) => (r as Record<string, unknown>).settingKey === 'main');
    if (mainSettings) {
      hasAny = true;
      const raw = mainSettings as unknown as Record<string, unknown>;
      if (raw.payload && typeof raw.payload === 'object') {
        Object.assign(snapshot, raw.payload as Record<string, unknown>);
      }
      if (raw.translations && typeof raw.translations === 'object') {
        snapshot.cmsTranslations = raw.translations;
      }
      if (raw.notificationCenter && typeof raw.notificationCenter === 'object') {
        snapshot.notificationCenter = raw.notificationCenter;
      }
      if (raw.metaTimestamps && typeof raw.metaTimestamps === 'object') {
        for (const [k, v] of Object.entries(raw.metaTimestamps as Record<string, unknown>)) {
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
            pbMeta[k] = v;
          }
        }
      }
      const settingsUpdated = maxRecordUpdatedMs([mainSettings]);
      if (settingsUpdated > (pbMeta.siteSettings || 0)) pbMeta.siteSettings = settingsUpdated;
      if (settingsUpdated > (pbMeta.megaColumns || 0) && snapshot.megaColumns) {
        pbMeta.megaColumns = settingsUpdated;
      }
      if (settingsUpdated > (pbMeta.fanbases || 0) && snapshot.fanbases) {
        pbMeta.fanbases = settingsUpdated;
      }
      if (settingsUpdated > (pbMeta.cmsTranslations || 0) && snapshot.cmsTranslations) {
        pbMeta.cmsTranslations = settingsUpdated;
      }
      if (settingsUpdated > (pbMeta.notificationCenter || 0) && snapshot.notificationCenter) {
        pbMeta.notificationCenter = settingsUpdated;
      }
    }

    if (sectionsRes && sectionsRes.items.length > 0) {
      hasAny = true;
      snapshot.homepageSections = sectionsRes.items.map((r) => {
        const raw = r as unknown as Record<string, unknown>;
        return {
          id: raw.sectionId,
          title: raw.title,
          description: raw.description || '',
          visible: raw.visible !== false,
          order: Number(raw.order || 1),
        };
      });
    }

    if (bannersRes && bannersRes.items.length > 0) {
      hasAny = true;
      snapshot.banners = bannersRes.items.map((r) => {
        const raw = r as unknown as Record<string, unknown>;
        return {
          id: raw.bannerId,
          image: raw.image,
          imageAlt: raw.imageAlt || '',
          linkUrl: raw.linkUrl || '',
          platformName: raw.platformName || '',
          order: Number(raw.order || 1),
          isActive: raw.isActive !== false,
        };
      });
    }

    let todayAnnouncementRows: Array<Record<string, unknown>> = [];
    let noticeAnnouncementRows: Array<Record<string, unknown>> = [];
    let changelogAnnouncementRows: Array<Record<string, unknown>> = [];
    if (announcementsRes !== null) {
      const partitioned = partitionAnnouncementsByKind(
        announcementsRes.items as unknown as Array<Record<string, unknown>>
      );
      todayAnnouncementRows = partitioned.todayRows;
      noticeAnnouncementRows = partitioned.noticeRows;
      changelogAnnouncementRows = partitioned.changelogRows;

      if (announcementsRes.items.length > 0) {
        hasAny = true;
      }
      const todayUpdates: unknown[] = [];
      const systemNotices: unknown[] = [];
      const changelogEntries: unknown[] = [];
      for (const raw of todayAnnouncementRows) {
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        todayUpdates.push({ ...extra, id: raw.itemId, title: raw.title, summary: raw.summary, image: raw.image, linkUrl: raw.linkUrl, publishedDate: raw.publishedDate });
      }
      for (const raw of noticeAnnouncementRows) {
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        systemNotices.push({ ...extra, id: raw.itemId, type: raw.noticeType || 'update', severity: raw.severity || 'info', title: raw.title, titleEn: raw.titleEn, summary: raw.summary, summaryEn: raw.summaryEn, date: raw.publishedDate, isPinned: Boolean(raw.isPinned), isVisible: raw.isVisible !== false });
      }
      for (const raw of changelogAnnouncementRows) {
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        changelogEntries.push({ ...extra, id: raw.itemId, title: raw.title, titleEn: raw.titleEn, date: raw.publishedDate, isVisible: raw.isVisible !== false });
      }
      if (shouldEmitManagedList(todayUpdates.length, pbMeta.todayUpdates)) {
        hasAny = true;
        snapshot.todayUpdates = todayUpdates;
      }
      if (systemNotices.length > 0) snapshot.systemNotices = systemNotices;
      if (changelogEntries.length > 0) snapshot.changelogEntries = changelogEntries;
    }

    if (schedulesRes && schedulesRes.items.length > 0) {
      hasAny = true;
      snapshot.schedules = schedulesRes.items.map((r) => {
        const raw = r as unknown as Record<string, unknown>;
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        return {
          ...extra,
          id: raw.scheduleId,
          title: raw.title,
          date: raw.date,
          endDate: raw.endDate || undefined,
          startTime: raw.startTime || '',
          endTime: raw.endTime || undefined,
          timeDisplay: raw.timeDisplay || '',
          location: raw.location || '',
          eventType: raw.eventType || 'event',
          accessType: raw.accessType || 'open',
          description: raw.description || '',
          relatedArtist: raw.relatedArtist || 'DICE',
          posterImage: raw.posterImage || undefined,
          status:
            typeof extra.status === 'string' && extra.status
              ? extra.status
              : raw.status || 'Confirmed',
        };
      });
    }

    if (newsRes && newsRes.items.length > 0) {
      hasAny = true;
      snapshot.news = newsRes.items.map((r) => {
        const raw = r as unknown as Record<string, unknown>;
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        return {
          ...extra,
          id: raw.articleId,
          slug: raw.slug,
          title: raw.title,
          description: raw.description || '',
          content: Array.isArray(raw.content) ? raw.content : [],
          category: raw.category || 'News',
          status: raw.status || 'published',
          placement: raw.placement || 'auto',
          order: Number(raw.order || 1),
          coverImage: raw.coverImage || undefined,
          author: raw.author || 'PRIZE FOR DICE',
          publishedAt: raw.publishedAt || '',
          displayDate: raw.displayDate || '',
          sourceUrl: raw.sourceUrl || undefined,
          seoTitle: raw.seoTitle || undefined,
          seoDescription: raw.seoDescription || undefined,
          likesCount: Number(raw.likesCount || 0),
          viewsCount: Number(raw.viewsCount || 0),
        };
      });
    }

    if (campaignsRes && campaignsRes.items.length > 0) {
      hasAny = true;
      const groups: Record<string, unknown[]> = {
        dice_pick: [],
        work: [],
        work_block: [],
        artist: [],
        artist_fact: [],
        dice_block: [],
        faq: [],
        chart: [],
        live_counter: [],
      };
      for (const r of campaignsRes.items) {
        const raw = r as unknown as Record<string, unknown>;
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        const kind = String(raw.kind || '');
        if (kind === 'prize_guide') {
          snapshot.prizeGuide = extra;
        } else if (kind in groups) {
          const cleanId =
            typeof extra.id === 'string' && extra.id
              ? extra.id
              : String(raw.campaignId || '').replace(`${kind}:`, '');
          groups[kind].push({ ...extra, id: cleanId });
        }
      }
      if (groups.dice_pick.length > 0) snapshot.dicePicks = groups.dice_pick;
      if (groups.work.length > 0) snapshot.works = groups.work;
      if (groups.work_block.length > 0) snapshot.workCategoryBlocks = groups.work_block;
      if (groups.artist.length > 0) snapshot.artists = groups.artist;
      if (groups.artist_fact.length > 0) snapshot.artistFacts = groups.artist_fact;
      if (groups.dice_block.length > 0) snapshot.diceCategoryBlocks = groups.dice_block;
      if (groups.faq.length > 0) snapshot.faqs = groups.faq;
      if (groups.chart.length > 0) snapshot.charts = groups.chart;
      if (groups.live_counter.length > 0) snapshot.liveCounters = groups.live_counter;
    }

    if (navRes && navRes.items.length > 0) {
      hasAny = true;
      const menus: unknown[] = [];
      const spotlights: unknown[] = [];
      for (const r of navRes.items) {
        const raw = r as unknown as Record<string, unknown>;
        const extra =
          raw.extraJson && typeof raw.extraJson === 'object'
            ? (raw.extraJson as Record<string, unknown>)
            : {};
        if (raw.kind === 'spotlight') {
          spotlights.push({ ...extra, id: raw.navId });
        } else {
          menus.push({
            ...extra,
            id: raw.navId,
            label: raw.label,
            href: raw.href || '/',
            order: Number(raw.order || 1),
            isVisible: raw.isVisible !== false,
            hasMegaMenu: Boolean(raw.hasMegaMenu),
          });
        }
      }
      if (menus.length > 0) snapshot.menus = menus;
      if (spotlights.length > 0) snapshot.spotlights = spotlights;
    }

    if (hasAny) {
      const bump = (key: string, items: Array<unknown> | undefined) => {
        const ts = maxRecordUpdatedMs(items);
        if (ts > (pbMeta[key] || 0)) pbMeta[key] = ts;
      };
      if (snapshot.homepageSections) bump('homepageSections', sectionsRes?.items);
      if (snapshot.banners) bump('banners', bannersRes?.items);
      if (snapshot.todayUpdates) bump('todayUpdates', todayAnnouncementRows);
      if (snapshot.systemNotices) bump('systemNotices', noticeAnnouncementRows);
      if (snapshot.changelogEntries) bump('changelogEntries', changelogAnnouncementRows);
      if (snapshot.schedules) bump('schedules', schedulesRes?.items);
      if (snapshot.news) bump('news', newsRes?.items);
      if (snapshot.menus) bump('menus', navRes?.items);
      if (snapshot.spotlights) bump('spotlights', navRes?.items);
      for (const ck of [
        'dicePicks',
        'works',
        'workCategoryBlocks',
        'artists',
        'artistFacts',
        'diceCategoryBlocks',
        'faqs',
        'prizeGuide',
        'charts',
        'liveCounters',
      ]) {
        if (ck in snapshot) bump(ck, campaignsRes?.items);
      }
      snapshot._meta = pbMeta;
      const maxTs = Object.values(pbMeta).reduce((acc, v) => Math.max(acc, v), 0);
      if (maxTs > 0) snapshot._updatedAt = maxTs;
    }

    return hasAny ? snapshot : null;
  } catch {
    return null;
  }
}

export async function syncCmsKeysToPocketBase(
  keys: LogicalCmsKey[],
  payloadByKey: Record<string, unknown>,
  meta: Record<string, number>
): Promise<boolean> {
  if (!isPocketBaseAdminAuthenticated()) return false;
  const available = await canUsePocketBaseRuntime();
  if (!available) return false;

  try {
    if (
      keys.includes('siteSettings') ||
      keys.includes('megaColumns') ||
      keys.includes('fanbases') ||
      keys.includes('cmsTranslations') ||
      keys.includes('notificationCenter') ||
      keys.includes('todayUpdates')
    ) {
      const pb = getPocketBaseClient();
      const existingSettings = pb
        ? await pb
            .collection('site_settings')
            .getFirstListItem(`settingKey="main"`)
            .catch(() => null)
        : null;
      const existingPayload =
        existingSettings &&
        (existingSettings as unknown as Record<string, unknown>).payload &&
        typeof (existingSettings as unknown as Record<string, unknown>).payload === 'object'
          ? { ...((existingSettings as unknown as Record<string, unknown>).payload as Record<string, unknown>) }
          : {};
      const existingMeta =
        existingSettings &&
        (existingSettings as unknown as Record<string, unknown>).metaTimestamps &&
        typeof (existingSettings as unknown as Record<string, unknown>).metaTimestamps === 'object'
          ? { ...((existingSettings as unknown as Record<string, unknown>).metaTimestamps as Record<string, number>) }
          : {};
      const settingsPatch: Record<string, unknown> = {
        metaTimestamps: { ...existingMeta, ...meta },
      };
      if (keys.includes('siteSettings') && payloadByKey.siteSettings) {
        const settingsObj = payloadByKey.siteSettings as Record<string, unknown>;
        settingsPatch.websiteName = sanitizePlainText(settingsObj.websiteName || 'PRIZE FOR DICE', 180);
        settingsPatch.websiteLogo = String(settingsObj.websiteLogo || '');
        settingsPatch.artistLogo = String(settingsObj.artistLogo || '');
        settingsPatch.tagline = sanitizePlainText(settingsObj.tagline || '', 360);
        settingsPatch.description = sanitizePlainText(settingsObj.description || '', 1800);
        settingsPatch.contactEmail = sanitizePlainText(settingsObj.contactEmail || '', 150);
        settingsPatch.maintenanceMode = settingsObj.maintenanceMode || {};
        existingPayload.siteSettings = settingsObj;
      }
      if (keys.includes('megaColumns') && Array.isArray(payloadByKey.megaColumns)) {
        existingPayload.megaColumns = payloadByKey.megaColumns;
      }
      if (keys.includes('fanbases') && Array.isArray(payloadByKey.fanbases)) {
        existingPayload.fanbases = payloadByKey.fanbases;
      }
      settingsPatch.payload = existingPayload;
      if (keys.includes('notificationCenter') && payloadByKey.notificationCenter) {
        settingsPatch.notificationCenter = payloadByKey.notificationCenter;
      }
      if (keys.includes('cmsTranslations') && payloadByKey.cmsTranslations) {
        settingsPatch.translations = payloadByKey.cmsTranslations;
      }
      await upsertByKey('site_settings', 'settingKey', 'main', settingsPatch);
      const settingsObj = (payloadByKey.siteSettings || {}) as Record<string, unknown>;

      const socials = Array.isArray(settingsObj.socialLinks)
        ? (settingsObj.socialLinks as Array<Record<string, unknown>>)
        : [];
      for (let i = 0; i < socials.length; i += 1) {
        const s = socials[i];
        const url = sanitizeSafeUrl(s?.url);
        if (!url) continue;
        await upsertByKey('social_links', 'linkId', `site-soc-${i + 1}`, {
          label: sanitizePlainText(s?.label || 'Social', 100),
          handle: sanitizePlainText(s?.handle || '', 100),
          url,
          category: 'site',
          order: i + 1,
          isVisible: true,
        });
      }
    }

    if (keys.includes('homepageSections') && Array.isArray(payloadByKey.homepageSections)) {
      for (const item of payloadByKey.homepageSections as Array<Record<string, unknown>>) {
        if (!item?.id) continue;
        await upsertByKey('homepage_sections', 'sectionId', String(item.id), {
          title: sanitizePlainText(item.title, 180),
          description: sanitizePlainText(item.description || '', 900),
          visible: item.visible !== false,
          order: Number(item.order || 1),
        });
      }
    }

    if (keys.includes('banners') && Array.isArray(payloadByKey.banners)) {
      const keepBannerIds = new Set<string>();
      for (const item of payloadByKey.banners as Array<Record<string, unknown>>) {
        if (!item?.id) continue;
        const bannerId = String(item.id);
        keepBannerIds.add(bannerId);
        await upsertByKey('banners', 'bannerId', bannerId, {
          image: String(item.image || ''),
          imageAlt: sanitizePlainText(item.imageAlt || '', 260),
          linkUrl: sanitizeSafeUrl(item.linkUrl) || String(item.linkUrl || ''),
          platformName: sanitizePlainText(item.platformName || '', 100),
          order: Number(item.order || 1),
          isActive: item.isActive !== false,
          status: item.isActive === false ? 'hidden' : 'published',
        });
      }
      await pruneStaleRecords('banners', 'bannerId', keepBannerIds);
    }

    if (keys.includes('schedules') && Array.isArray(payloadByKey.schedules)) {
      const keepScheduleIds = new Set<string>();
      for (const item of payloadByKey.schedules as Array<Record<string, unknown>>) {
        if (!item?.id) continue;
        const scheduleId = String(item.id);
        keepScheduleIds.add(scheduleId);
        await upsertByKey('schedules', 'scheduleId', scheduleId, {
          title: sanitizePlainText(item.title || 'Schedule', 360),
          date: sanitizePlainText(item.date || '', 40),
          endDate: sanitizePlainText(item.endDate || '', 40),
          startTime: sanitizePlainText(item.startTime || '', 40),
          endTime: sanitizePlainText(item.endTime || '', 40),
          timeDisplay: sanitizePlainText(item.timeDisplay || '', 120),
          location: sanitizePlainText(item.location || '', 260),
          eventType: sanitizePlainText(item.eventType || 'event', 80),
          accessType: sanitizePlainText(item.accessType || 'open', 80),
          description: sanitizePlainText(item.description || '', 3500),
          relatedArtist: sanitizePlainText(item.relatedArtist || 'DICE', 180),
          posterImage: String(item.posterImage || ''),
          status: item.status === 'draft' || item.status === 'hidden' ? item.status : 'published',
          extraJson: item,
        });
      }
      await pruneStaleRecords('schedules', 'scheduleId', keepScheduleIds);
    }

    if (keys.includes('todayUpdates') && Array.isArray(payloadByKey.todayUpdates)) {
      const keepTodayIds = new Set<string>();
      for (let idx = 0; idx < payloadByKey.todayUpdates.length; idx += 1) {
        const item = payloadByKey.todayUpdates[idx] as Record<string, unknown>;
        if (!item?.id) continue;
        const itemId = String(item.id);
        keepTodayIds.add(itemId);
        await upsertByKey('announcements', 'itemId', itemId, {
          kind: 'today_update',
          title: sanitizePlainText(item.title || 'Update', 360),
          summary: sanitizePlainText(item.summary || '', 1800),
          tags: Array.isArray(item.tags) ? item.tags : [],
          publishedDate: sanitizePlainText(item.publishedDate || '', 60),
          image: String(item.image || ''),
          linkUrl: String(item.linkUrl || ''),
          isVisible: true,
          status: 'published',
          order: idx + 1,
          extraJson: item,
        });
      }
      await pruneStaleRecords('announcements', 'itemId', keepTodayIds, {
        matchField: 'kind',
        matchValue: 'today_update',
        allowEmpty: true,
      });
    }

    if (keys.includes('news') && Array.isArray(payloadByKey.news)) {
      for (let idx = 0; idx < payloadByKey.news.length; idx += 1) {
        const item = payloadByKey.news[idx] as Record<string, unknown>;
        if (!item?.id) continue;
        const status =
          item.status === 'draft' || item.status === 'hidden' ? item.status : 'published';
        await upsertByKey('news', 'articleId', String(item.id), {
          slug: sanitizePlainText(item.slug || item.id, 170) || String(item.id),
          title: sanitizePlainText(item.title || 'Story', 380),
          description: sanitizePlainText(item.description || '', 1900),
          content: Array.isArray(item.content) ? item.content : [],
          category: sanitizePlainText(item.category || 'News', 90),
          status,
          placement: sanitizePlainText(item.placement || 'auto', 50),
          order: Number(item.order ?? idx + 1),
          coverImage: String(item.coverImage || ''),
          author: sanitizePlainText(item.author || 'PRIZE FOR DICE', 110),
          publishedAt: sanitizePlainText(item.publishedAt || '', 40),
          displayDate: sanitizePlainText(item.displayDate || '', 75),
          sourceUrl: String(item.sourceUrl || ''),
          seoTitle: sanitizePlainText(item.seoTitle || '', 190),
          seoDescription: sanitizePlainText(item.seoDescription || '', 480),
          likesCount: Number(item.likesCount || 0),
          viewsCount: Number(item.viewsCount || 0),
          extraJson: item,
        });
      }
    }

    if (keys.includes('systemNotices') && Array.isArray(payloadByKey.systemNotices)) {
      for (let idx = 0; idx < payloadByKey.systemNotices.length; idx += 1) {
        const item = payloadByKey.systemNotices[idx] as Record<string, unknown>;
        if (!item?.id) continue;
        await upsertByKey('announcements', 'itemId', String(item.id), {
          kind: 'system_notice',
          noticeType: sanitizePlainText(item.type || 'update', 50),
          severity: sanitizePlainText(item.severity || 'info', 35),
          title: sanitizePlainText(item.title || 'Notice', 380),
          titleEn: sanitizePlainText(item.titleEn || '', 380),
          summary: sanitizePlainText(item.summary || '', 1800),
          summaryEn: sanitizePlainText(item.summaryEn || '', 1800),
          publishedDate: sanitizePlainText(item.date || '', 60),
          isPinned: Boolean(item.isPinned),
          isVisible: item.isVisible !== false,
          status: item.isVisible === false ? 'hidden' : 'published',
          order: idx + 1,
          extraJson: item,
        });
      }
    }

    if (keys.includes('changelogEntries') && Array.isArray(payloadByKey.changelogEntries)) {
      for (let idx = 0; idx < payloadByKey.changelogEntries.length; idx += 1) {
        const item = payloadByKey.changelogEntries[idx] as Record<string, unknown>;
        if (!item?.id) continue;
        await upsertByKey('announcements', 'itemId', String(item.id), {
          kind: 'changelog',
          title: sanitizePlainText(item.title || 'Changelog', 380),
          titleEn: sanitizePlainText(item.titleEn || '', 380),
          publishedDate: sanitizePlainText(item.date || '', 60),
          isVisible: item.isVisible !== false,
          status: item.isVisible === false ? 'hidden' : 'published',
          order: idx + 1,
          extraJson: item,
        });
      }
    }

    if (keys.includes('menus') && Array.isArray(payloadByKey.menus)) {
      for (const item of payloadByKey.menus as Array<Record<string, unknown>>) {
        if (!item?.id) continue;
        await upsertByKey('navigation', 'navId', String(item.id), {
          kind: 'menu',
          label: sanitizePlainText(item.label || '', 180),
          href: String(item.href || '/'),
          order: Number(item.order || 1),
          isVisible: item.isVisible !== false,
          hasMegaMenu: Boolean(item.hasMegaMenu),
          extraJson: item,
        });
      }
    }

    if (keys.includes('spotlights') && Array.isArray(payloadByKey.spotlights)) {
      for (let idx = 0; idx < payloadByKey.spotlights.length; idx += 1) {
        const item = payloadByKey.spotlights[idx] as Record<string, unknown>;
        if (!item?.id) continue;
        await upsertByKey('navigation', 'navId', String(item.id), {
          kind: 'spotlight',
          label: sanitizePlainText(item.title || item.label || 'Spotlight', 180),
          href: String(item.href || item.targetPath || '/'),
          order: Number(item.order ?? idx + 1),
          isVisible: item.isVisible !== false,
          hasMegaMenu: false,
          extraJson: item,
        });
      }
    }

    const campaignSyncMap: Array<{ key: LogicalCmsKey; kind: string }> = [
      { key: 'dicePicks', kind: 'dice_pick' },
      { key: 'works', kind: 'work' },
      { key: 'workCategoryBlocks', kind: 'work_block' },
      { key: 'artists', kind: 'artist' },
      { key: 'artistFacts', kind: 'artist_fact' },
      { key: 'diceCategoryBlocks', kind: 'dice_block' },
      { key: 'faqs', kind: 'faq' },
      { key: 'charts', kind: 'chart' },
      { key: 'liveCounters', kind: 'live_counter' },
    ];

    for (const mapping of campaignSyncMap) {
      if (!keys.includes(mapping.key) || !Array.isArray(payloadByKey[mapping.key])) continue;
      const items = payloadByKey[mapping.key] as Array<Record<string, unknown>>;
      for (let idx = 0; idx < items.length; idx += 1) {
        const item = items[idx];
        const rawId = item?.id ? String(item.id) : `${mapping.kind}-${idx + 1}`;
        const campaignId = rawId.startsWith(`${mapping.kind}:`)
          ? rawId
          : `${mapping.kind}:${rawId}`;
        await upsertByKey('campaigns', 'campaignId', campaignId, {
          kind: mapping.kind,
          title: sanitizePlainText(
            item.title || item.name || item.question || item.label || rawId,
            380
          ),
          subtitle: sanitizePlainText(item.subtitle || item.role || item.englishName || '', 380),
          category: sanitizePlainText(item.category || '', 110),
          targetPath: String(item.targetPath || item.url || item.href || ''),
          accentImage: String(item.accentImage || item.image || item.coverImage || ''),
          isVisible: item.isVisible !== false,
          status: item.status === 'draft' || item.status === 'hidden' ? item.status : 'published',
          order: Number(item.order ?? idx + 1),
          extraJson: item,
        });
      }
    }

    if (keys.includes('prizeGuide') && payloadByKey.prizeGuide && typeof payloadByKey.prizeGuide === 'object') {
      const guide = payloadByKey.prizeGuide as Record<string, unknown>;
      await upsertByKey('campaigns', 'campaignId', 'prize_guide:main', {
        kind: 'prize_guide',
        title: sanitizePlainText(guide.documentaryButtonLabel || 'PRIZE GUIDE', 380),
        subtitle: sanitizePlainText(guide.heroBannerAlt || '', 380),
        category: 'guide',
        targetPath: String(guide.documentaryUrl || '/guide'),
        accentImage: String(guide.heroBannerImage || ''),
        isVisible: true,
        status: 'published',
        order: 1,
        extraJson: guide,
      });
    }

    void logPocketBaseAudit({
      action: 'cms.update',
      target: keys.join(','),
      summary: `Updated CMS sections in PocketBase (${keys.join(', ')})`,
    });

    return true;
  } catch {
    return false;
  }
}
