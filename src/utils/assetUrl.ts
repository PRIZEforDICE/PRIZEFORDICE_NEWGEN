export const UNIFIED_BRAND_IMAGE =
  '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';

/**
 * Resolves root-relative public or bundled asset URLs against Vite's BASE_URL
 * so images/videos work both at root `/` (Node/Vercel/Cloud Run) and subpath
 * deployments like GitHub Pages (`/PRIZE_FORDICE/`).
 */
export function resolveAppAssetUrl(src?: string | null): string {
  if (!src) return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('//')
  ) {
    return trimmed;
  }

  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
  if (!normalizedBase) return trimmed;

  if (trimmed === normalizedBase || trimmed.startsWith(`${normalizedBase}/`)) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${normalizedBase}${trimmed}`;
  }
  return `${normalizedBase}/${trimmed}`;
}

const OPTIMIZABLE_BUCKETS = [160, 480, 800, 1280, 1600] as const;

function snapWidthBucket(targetWidth: number): number {
  for (const bucket of OPTIMIZABLE_BUCKETS) {
    if (targetWidth <= bucket) return bucket;
  }
  return 1600;
}

export function isOptimizableLocalImage(src?: string | null): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('//')
  ) {
    return false;
  }
  const clean = trimmed.split('?')[0].split('#')[0].toLowerCase();
  const isLocalAsset =
    clean.startsWith('/assets/aistudio/') ||
    clean.startsWith('/uploads/') ||
    clean.startsWith('/src/assets/images/');
  if (!isLocalAsset) return false;
  return (
    clean.endsWith('.png') ||
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg') ||
    clean.endsWith('.webp')
  );
}

/**
 * Resolves a fast resized WebP/AVIF proxy URL (`/backend/media/opt`) for local
 * assets when running on our Node backend (`BASE_URL === '/'`).
 * For the unified brand asset, locks to a single pre-warmed 800px URL so
 * every image across the site shares one instant browser cache entry.
 */
export function resolveOptimizedImageUrl(src?: string | null, maxWidth = 800): string {
  const direct = resolveAppAssetUrl(src);
  if (!direct) return '';
  const rawBase = import.meta.env.BASE_URL || '/';
  if (rawBase !== '/') return direct;
  if (!isOptimizableLocalImage(src)) return direct;
  const cleanPath = src!.trim().split('?')[0].split('#')[0];
  const bucket = cleanPath === UNIFIED_BRAND_IMAGE ? 800 : snapWidthBucket(maxWidth);
  return `/backend/media/opt?src=${encodeURIComponent(cleanPath)}&w=${bucket}`;
}

export function resolveOptimizedImageSrcSet(
  src?: string | null,
  maxWidth = 800
): string | undefined {
  const rawBase = import.meta.env.BASE_URL || '/';
  if (rawBase !== '/') return undefined;
  if (!isOptimizableLocalImage(src)) return undefined;
  const cleanPath = src!.trim().split('?')[0].split('#')[0];
  if (cleanPath === UNIFIED_BRAND_IMAGE) return undefined;
  const ceiling = snapWidthBucket(maxWidth);
  const candidateWidths = OPTIMIZABLE_BUCKETS.filter((w) => w <= ceiling);
  if (candidateWidths.length <= 1) return undefined;
  return candidateWidths
    .map((w) => `/backend/media/opt?src=${encodeURIComponent(cleanPath)}&w=${w} ${w}w`)
    .join(', ');
}

/**
 * Resolves a logo URL through the server's auto-trim endpoint (`/backend/media/logo`)
 * so logos with excessive transparent canvas padding render tightly framed and
 * optically proportional across headers, footers, badges, and buttons.
 */
export function resolveTrimmedLogoUrl(src?: string | null, maxWidth = 800): string {
  const direct = resolveAppAssetUrl(src);
  if (!direct) return '';
  const rawBase = import.meta.env.BASE_URL || '/';
  if (rawBase !== '/') return direct;

  const trimmed = src!.trim();
  const bucket = snapWidthBucket(maxWidth);
  if (isOptimizableLocalImage(trimmed)) {
    const cleanPath = trimmed.split('?')[0].split('#')[0];
    return `/backend/media/logo?src=${encodeURIComponent(cleanPath)}&w=${bucket}`;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === 'https:' &&
      (host === 'prizefordice.com' || host === 'www.prizefordice.com') &&
      parsed.pathname.startsWith('/api/files/')
    ) {
      return `/backend/media/logo?src=${encodeURIComponent(trimmed)}&w=${bucket}`;
    }
  } catch {
    // Non-URL string
  }
  return resolveOptimizedImageUrl(src, maxWidth);
}

/**
 * Returns Tailwind classes so DICE / PRIZE FOR DICE wordmarks always appear
 * crisp pure white in dark mode and high-contrast dark in light mode:
 * - For white-on-solid-black assets (e.g. DICE_26f69836.png), blends black out
 *   with mix-blend-screen in dark mode and inverts cleanly in light mode.
 * - For dark/black transparent assets, forces pure white in dark mode.
 */
export function getAdaptiveLogoClass(src?: string | null): string {
  const val = (src || '').trim();
  if (/DICE_26f69836\.png/i.test(val)) {
    return 'invert mix-blend-multiply dark:invert-0 dark:mix-blend-screen';
  }
  return 'dark:brightness-0 dark:invert';
}


