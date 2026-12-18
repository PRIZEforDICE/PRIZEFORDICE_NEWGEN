#!/usr/bin/env node
/**
 * Idempotent migration script: Local CMS JSON + /uploads images -> Hostinger Managed PocketBase
 *
 * Usage:
 *   node scripts/migrate-to-pocketbase.mjs --dry-run
 *   POCKETBASE_URL="https://prizefordice.com" PB_SUPERUSER_EMAIL="..." PB_SUPERUSER_PASSWORD="..." \
 *     node scripts/migrate-to-pocketbase.mjs
 *
 * Supported env vars:
 *   POCKETBASE_URL | VITE_POCKETBASE_URL  (default: https://prizefordice.com)
 *   POCKETBASE_ADMIN_TOKEN                (optional pre-issued PocketBase JWT)
 *   PB_SUPERUSER_EMAIL / PB_SUPERUSER_PASSWORD
 *   PB_ADMIN_EMAIL / PB_ADMIN_PASSWORD
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import PocketBase from 'pocketbase';

const IMAGE_EXTENSIONS = new Set(['.webp', '.png', '.jpg', '.jpeg', '.gif', '.avif', '.svg']);
const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    input: 'data/cms-state.json',
    uploads: 'public/uploads',
    url:
      process.env.POCKETBASE_URL ||
      process.env.VITE_POCKETBASE_URL ||
      'https://prizefordice.com',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--input' && argv[i + 1]) {
      opts.input = argv[++i];
    } else if (arg === '--uploads' && argv[i + 1]) {
      opts.uploads = argv[++i];
    } else if (arg === '--url' && argv[i + 1]) {
      opts.url = argv[++i];
    }
  }

  opts.url = String(opts.url || '').replace(/\/+$/, '');
  return opts;
}

function sanitizeText(value, maxLen = 500) {
  return String(value ?? '')
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeSafeUrl(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('/')) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return '';
}

function walkImageFiles(dirPath, rootPublicDir, results = []) {
  if (!fs.existsSync(dirPath)) return results;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkImageFiles(fullPath, rootPublicDir, results);
      continue;
    }
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!IMAGE_EXTENSIONS.has(ext)) continue;
    const relFromPublic = '/' + path.relative(rootPublicDir, fullPath).replace(/\\/g, '/');
    results.push({
      fullPath,
      fileName: entry.name,
      ext,
      mimeType: MIME_BY_EXT[ext] || 'image/webp',
      legacyUrl: relFromPublic,
    });
  }
  return results;
}

function rewriteLegacyUrls(value, urlMap) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (urlMap.has(trimmed)) return urlMap.get(trimmed);
    const clean = trimmed.split('?')[0].split('#')[0];
    if (urlMap.has(clean)) return urlMap.get(clean);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewriteLegacyUrls(item, urlMap));
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = rewriteLegacyUrls(v, urlMap);
    }
    return out;
  }
  return value;
}

async function authenticatePocketBase(pb) {
  const token = process.env.POCKETBASE_ADMIN_TOKEN?.trim();
  if (token) {
    pb.authStore.save(token, null);
    return 'token';
  }

  const suEmail = process.env.PB_SUPERUSER_EMAIL?.trim();
  const suPass = process.env.PB_SUPERUSER_PASSWORD;
  if (suEmail && suPass) {
    await pb.collection('_superusers').authWithPassword(suEmail, suPass);
    return 'superuser';
  }

  const adminEmail = process.env.PB_ADMIN_EMAIL?.trim();
  const adminPass = process.env.PB_ADMIN_PASSWORD;
  if (adminEmail && adminPass) {
    try {
      await pb.collection('admins').authWithPassword(adminEmail, adminPass);
      return 'admins';
    } catch {
      await pb.collection('_superusers').authWithPassword(adminEmail, adminPass);
      return 'superuser';
    }
  }

  throw new Error(
    'Missing PocketBase credentials. Set POCKETBASE_ADMIN_TOKEN or PB_SUPERUSER_EMAIL/PB_SUPERUSER_PASSWORD or PB_ADMIN_EMAIL/PB_ADMIN_PASSWORD.'
  );
}

async function upsertRecord(pb, collection, uniqueField, uniqueValue, data, stats, dryRun) {
  if (dryRun) {
    stats.dryRunPlanned[collection] = (stats.dryRunPlanned[collection] || 0) + 1;
    return 'planned';
  }
  const cleanVal = String(uniqueValue).replace(/"/g, '');
  try {
    const existing = await pb
      .collection(collection)
      .getFirstListItem(`${uniqueField} = "${cleanVal}"`);
    await pb.collection(collection).update(existing.id, data);
    stats.updated[collection] = (stats.updated[collection] || 0) + 1;
    return 'updated';
  } catch {
    await pb.collection(collection).create({ [uniqueField]: uniqueValue, ...data });
    stats.created[collection] = (stats.created[collection] || 0) + 1;
    return 'created';
  }
}

async function migrate() {
  const opts = parseArgs(process.argv.slice(2));
  const rootDir = process.cwd();
  const inputPath = path.resolve(rootDir, opts.input);
  const uploadsDir = path.resolve(rootDir, opts.uploads);
  const publicDir = path.resolve(rootDir, 'public');

  if (!fs.existsSync(inputPath)) {
    throw new Error(`CMS input file not found: ${inputPath}`);
  }

  const rawCms = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const imageFiles = walkImageFiles(uploadsDir, publicDir);

  const stats = {
    mode: opts.dryRun ? 'dry-run' : 'live',
    pocketbaseUrl: opts.url,
    discoveredImages: imageFiles.length,
    mediaCreated: 0,
    mediaDeduplicated: 0,
    created: {},
    updated: {},
    dryRunPlanned: {},
  };

  const pb = new PocketBase(opts.url);
  pb.autoCancellation(false);

  if (!opts.dryRun) {
    const authMode = await authenticatePocketBase(pb);
    console.log(`[migrate] Authenticated against ${opts.url} via ${authMode}`);
  } else {
    console.log(`[migrate] Dry-run enabled (no remote writes). Target URL: ${opts.url}`);
  }

  // 1. Migrate image files from public/uploads -> PocketBase media_assets
  const legacyUrlToPbUrl = new Map();
  for (const img of imageFiles) {
    const buf = fs.readFileSync(img.fullPath);
    if (!buf.length) continue;
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

    if (opts.dryRun) {
      stats.dryRunPlanned.media_assets = (stats.dryRunPlanned.media_assets || 0) + 1;
      continue;
    }

    let record = null;
    try {
      record = await pb
        .collection('media_assets')
        .getFirstListItem(`sha256 = "${sha256}"`);
      stats.mediaDeduplicated += 1;
    } catch {
      const formData = new FormData();
      const assetKey = `mig-${sha256.slice(0, 14)}`;
      formData.append('assetKey', assetKey);
      formData.append('title', sanitizeText(img.fileName, 200));
      formData.append('alt', sanitizeText(img.fileName.replace(/\.[^.]+$/, ''), 260));
      formData.append('category', 'site');
      formData.append('sha256', sha256);
      formData.append('originalBytes', String(buf.length));
      formData.append('optimizedBytes', String(buf.length));
      formData.append('mimeType', img.mimeType);
      formData.append('qualityMode', 'standard');
      formData.append('legacyUrl', img.legacyUrl);
      formData.append('uploadedBy', 'migration-script');
      formData.append('file', new Blob([buf], { type: img.mimeType }), img.fileName);

      record = await pb.collection('media_assets').create(formData);
      stats.mediaCreated += 1;
    }

    if (record && typeof record.file === 'string' && record.file) {
      const pbUrl = pb.files.getURL(record, record.file);
      legacyUrlToPbUrl.set(img.legacyUrl, pbUrl);
    }
  }

  // Rewrite matching /uploads/... paths inside CMS JSON to PocketBase file URLs
  const cms = rewriteLegacyUrls(rawCms, legacyUrlToPbUrl);

  // 2. Migrate site_settings + social_links
  if (cms.siteSettings && typeof cms.siteSettings === 'object') {
    const ss = cms.siteSettings;
    await upsertRecord(
      pb,
      'site_settings',
      'settingKey',
      'main',
      {
        websiteName: sanitizeText(ss.websiteName || 'PRIZE FOR DICE', 180),
        websiteLogo: String(ss.websiteLogo || ''),
        artistLogo: String(ss.artistLogo || ''),
        tagline: sanitizeText(ss.tagline || '', 360),
        description: sanitizeText(ss.description || '', 1800),
        contactEmail: sanitizeText(ss.contactEmail || '', 150),
        maintenanceMode: ss.maintenanceMode || {},
        notificationCenter: cms.notificationCenter || {},
        translations: cms.cmsTranslations || {},
        metaTimestamps: cms._meta || {},
        payload: { siteSettings: ss },
      },
      stats,
      opts.dryRun
    );

    const socials = Array.isArray(ss.socialLinks) ? ss.socialLinks : [];
    for (let i = 0; i < socials.length; i += 1) {
      const s = socials[i];
      const safeUrl = sanitizeSafeUrl(s?.url);
      if (!safeUrl) continue;
      await upsertRecord(
        pb,
        'social_links',
        'linkId',
        `site-soc-${i + 1}`,
        {
          label: sanitizeText(s?.label || 'Social', 110),
          handle: sanitizeText(s?.handle || '', 110),
          url: safeUrl,
          category: 'site',
          order: i + 1,
          isVisible: true,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 3. Migrate homepage_sections
  if (Array.isArray(cms.homepageSections)) {
    for (let i = 0; i < cms.homepageSections.length; i += 1) {
      const sec = cms.homepageSections[i];
      if (!sec?.id) continue;
      await upsertRecord(
        pb,
        'homepage_sections',
        'sectionId',
        String(sec.id),
        {
          title: sanitizeText(sec.title || sec.id, 180),
          description: sanitizeText(sec.description || '', 900),
          visible: sec.visible !== false,
          order: Number(sec.order ?? i + 1),
          payload: sec,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 4. Migrate banners
  if (Array.isArray(cms.banners)) {
    for (let i = 0; i < cms.banners.length; i += 1) {
      const b = cms.banners[i];
      if (!b?.id) continue;
      await upsertRecord(
        pb,
        'banners',
        'bannerId',
        String(b.id),
        {
          image: String(b.image || ''),
          imageAlt: sanitizeText(b.imageAlt || '', 280),
          linkUrl: String(b.linkUrl || ''),
          platformName: sanitizeText(b.platformName || '', 110),
          order: Number(b.order ?? i + 1),
          isActive: b.isActive !== false,
          status: b.isActive === false ? 'hidden' : 'published',
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 5. Migrate announcements (todayUpdates, systemNotices, changelogEntries)
  if (Array.isArray(cms.todayUpdates)) {
    for (let i = 0; i < cms.todayUpdates.length; i += 1) {
      const item = cms.todayUpdates[i];
      if (!item?.id) continue;
      await upsertRecord(
        pb,
        'announcements',
        'itemId',
        String(item.id),
        {
          kind: 'today_update',
          title: sanitizeText(item.title || 'Today Update', 380),
          summary: sanitizeText(item.summary || '', 1800),
          tags: Array.isArray(item.tags) ? item.tags : [],
          publishedDate: sanitizeText(item.publishedDate || '', 60),
          image: String(item.image || ''),
          linkUrl: String(item.linkUrl || ''),
          isPinned: false,
          isVisible: true,
          status: 'published',
          order: i + 1,
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  if (Array.isArray(cms.systemNotices)) {
    for (let i = 0; i < cms.systemNotices.length; i += 1) {
      const item = cms.systemNotices[i];
      if (!item?.id) continue;
      await upsertRecord(
        pb,
        'announcements',
        'itemId',
        String(item.id),
        {
          kind: 'system_notice',
          noticeType: sanitizeText(item.type || 'update', 50),
          severity: sanitizeText(item.severity || 'info', 35),
          title: sanitizeText(item.title || 'Notice', 380),
          titleEn: sanitizeText(item.titleEn || '', 380),
          summary: sanitizeText(item.summary || '', 1800),
          summaryEn: sanitizeText(item.summaryEn || '', 1800),
          publishedDate: sanitizeText(item.date || '', 60),
          isPinned: Boolean(item.isPinned),
          isVisible: item.isVisible !== false,
          status: item.isVisible === false ? 'hidden' : 'published',
          order: i + 1,
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  if (Array.isArray(cms.changelogEntries)) {
    for (let i = 0; i < cms.changelogEntries.length; i += 1) {
      const item = cms.changelogEntries[i];
      if (!item?.id) continue;
      await upsertRecord(
        pb,
        'announcements',
        'itemId',
        String(item.id),
        {
          kind: 'changelog',
          title: sanitizeText(item.title || 'Changelog', 380),
          titleEn: sanitizeText(item.titleEn || '', 380),
          publishedDate: sanitizeText(item.date || '', 60),
          isVisible: item.isVisible !== false,
          status: item.isVisible === false ? 'hidden' : 'published',
          order: i + 1,
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 6. Migrate schedules
  if (Array.isArray(cms.schedules)) {
    for (let i = 0; i < cms.schedules.length; i += 1) {
      const item = cms.schedules[i];
      if (!item?.id) continue;
      await upsertRecord(
        pb,
        'schedules',
        'scheduleId',
        String(item.id),
        {
          title: sanitizeText(item.title || 'Schedule', 380),
          date: sanitizeText(item.date || '2026-01-01', 40),
          endDate: sanitizeText(item.endDate || '', 40),
          startTime: sanitizeText(item.startTime || '', 40),
          endTime: sanitizeText(item.endTime || '', 40),
          timeDisplay: sanitizeText(item.timeDisplay || '', 110),
          location: sanitizeText(item.location || '', 280),
          eventType: sanitizeText(item.eventType || 'event', 90),
          accessType: sanitizeText(item.accessType || 'open', 90),
          description: sanitizeText(item.description || '', 3800),
          relatedArtist: sanitizeText(item.relatedArtist || 'DICE', 180),
          posterImage: String(item.posterImage || ''),
          status: item.status === 'draft' || item.status === 'hidden' ? item.status : 'published',
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 7. Migrate news
  if (Array.isArray(cms.news)) {
    for (let i = 0; i < cms.news.length; i += 1) {
      const item = cms.news[i];
      if (!item?.id) continue;
      await upsertRecord(
        pb,
        'news',
        'articleId',
        String(item.id),
        {
          slug: sanitizeText(item.slug || item.id, 170) || String(item.id),
          title: sanitizeText(item.title || 'Story', 380),
          description: sanitizeText(item.description || '', 1900),
          content: Array.isArray(item.content) ? item.content : [],
          category: sanitizeText(item.category || 'Blog', 90),
          status: item.status === 'draft' || item.status === 'hidden' ? item.status : 'published',
          placement: sanitizeText(item.placement || 'auto', 50),
          order: Number(item.order ?? i + 1),
          coverImage: String(item.coverImage || ''),
          author: sanitizeText(item.author || 'PRIZE FOR DICE', 110),
          publishedAt: sanitizeText(item.publishedAt || '', 40),
          displayDate: sanitizeText(item.displayDate || '', 75),
          sourceUrl: String(item.sourceUrl || ''),
          seoTitle: sanitizeText(item.seoTitle || '', 190),
          seoDescription: sanitizeText(item.seoDescription || '', 480),
          likesCount: Number(item.likesCount || 0),
          viewsCount: Number(item.viewsCount || 0),
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 8. Migrate campaigns (dicePicks, works, workCategoryBlocks, artists, artistFacts, diceCategoryBlocks, faqs, charts, liveCounters, prizeGuide)
  const campaignLists = [
    { list: cms.dicePicks, kind: 'dice_pick' },
    { list: cms.works, kind: 'work' },
    { list: cms.workCategoryBlocks, kind: 'work_block' },
    { list: cms.artists, kind: 'artist' },
    { list: cms.artistFacts, kind: 'artist_fact' },
    { list: cms.diceCategoryBlocks, kind: 'dice_block' },
    { list: cms.faqs, kind: 'faq' },
    { list: cms.charts, kind: 'chart' },
    { list: cms.liveCounters, kind: 'live_counter' },
  ];

  for (const group of campaignLists) {
    if (!Array.isArray(group.list)) continue;
    for (let i = 0; i < group.list.length; i += 1) {
      const item = group.list[i];
      if (!item) continue;
      const rawId = item.id ? String(item.id) : `${group.kind}-${i + 1}`;
      const campaignId = rawId.startsWith(`${group.kind}:`)
        ? rawId
        : `${group.kind}:${rawId}`;
      await upsertRecord(
        pb,
        'campaigns',
        'campaignId',
        campaignId,
        {
          kind: group.kind,
          title: sanitizeText(
            item.title || item.name || item.question || item.label || rawId,
            380
          ),
          subtitle: sanitizeText(item.subtitle || item.role || item.englishName || '', 380),
          category: sanitizeText(item.category || '', 110),
          targetPath: String(item.targetPath || item.url || item.href || ''),
          accentImage: String(item.accentImage || item.image || item.coverImage || ''),
          isVisible: item.isVisible !== false,
          status: item.status === 'draft' || item.status === 'hidden' ? item.status : 'published',
          order: Number(item.order ?? i + 1),
          extraJson: item,
        },
        stats,
        opts.dryRun
      );
    }
  }

  if (cms.prizeGuide && typeof cms.prizeGuide === 'object') {
    const guide = cms.prizeGuide;
    await upsertRecord(
      pb,
      'campaigns',
      'campaignId',
      'prize_guide:main',
      {
        kind: 'prize_guide',
        title: sanitizeText(guide.documentaryButtonLabel || 'PRIZE GUIDE', 380),
        subtitle: sanitizeText(guide.heroBannerAlt || '', 380),
        category: 'guide',
        targetPath: String(guide.documentaryUrl || '/guide'),
        accentImage: String(guide.heroBannerImage || ''),
        isVisible: true,
        status: 'published',
        order: 1,
        extraJson: guide,
      },
      stats,
      opts.dryRun
    );
  }

  // 9. Migrate navigation (menus + spotlights)
  if (Array.isArray(cms.menus)) {
    for (let i = 0; i < cms.menus.length; i += 1) {
      const m = cms.menus[i];
      if (!m?.id) continue;
      await upsertRecord(
        pb,
        'navigation',
        'navId',
        String(m.id),
        {
          kind: 'menu',
          label: sanitizeText(m.label || 'Menu', 180),
          href: String(m.href || '/'),
          order: Number(m.order ?? i + 1),
          isVisible: m.isVisible !== false,
          hasMegaMenu: Boolean(m.hasMegaMenu),
          extraJson: m,
        },
        stats,
        opts.dryRun
      );
    }
  }

  if (Array.isArray(cms.spotlights)) {
    for (let i = 0; i < cms.spotlights.length; i += 1) {
      const sp = cms.spotlights[i];
      if (!sp?.id) continue;
      await upsertRecord(
        pb,
        'navigation',
        'navId',
        String(sp.id),
        {
          kind: 'spotlight',
          label: sanitizeText(sp.title || sp.label || 'Spotlight', 180),
          href: String(sp.href || sp.targetPath || '/'),
          order: Number(sp.order ?? i + 1),
          isVisible: sp.isVisible !== false,
          hasMegaMenu: false,
          extraJson: sp,
        },
        stats,
        opts.dryRun
      );
    }
  }

  // 10. Post-migration verification summary
  if (!opts.dryRun) {
    const collections = [
      'site_settings',
      'social_links',
      'homepage_sections',
      'banners',
      'announcements',
      'schedules',
      'news',
      'campaigns',
      'navigation',
      'media_assets',
    ];
    const counts = {};
    for (const col of collections) {
      try {
        const res = await pb.collection(col).getList(1, 1);
        counts[col] = res.totalItems;
      } catch {
        counts[col] = 'error';
      }
    }
    stats.verifiedRemoteCounts = counts;
  }

  console.log(JSON.stringify(stats, null, 2));
}

migrate().catch((err) => {
  console.error('[migrate] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
