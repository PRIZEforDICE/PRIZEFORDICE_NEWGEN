/**
 * Client-side Canvas WebP optimizer & SHA-256 deduplication utility.
 * Supports raster images (optimized to WebP, alpha preserved, aspect ratio kept)
 * and sanitized SVGs. Videos and executables are explicitly rejected.
 */

export type ImageQualityMode = 'standard' | 'typography' | 'original';

export interface OptimizedImageResult {
  file: File;
  originalBytes: number;
  optimizedBytes: number;
  width: number;
  height: number;
  sha256: string;
  mimeType: string;
  qualityMode: ImageQualityMode;
  wasConverted: boolean;
}

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg']);
const DISALLOWED_MEDIA_EXTENSIONS = new Set([
  'mp4',
  'webm',
  'mov',
  'm4v',
  'ogv',
  'avi',
  'mkv',
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'aac',
]);

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function validateImageFileCandidate(file: File): { ok: true; ext: string } | { ok: false; error: string } {
  const mime = (file.type || '').toLowerCase().trim();
  const ext = file.name.split('.').pop()?.toLowerCase().trim() || '';

  if (mime.startsWith('video/') || mime.startsWith('audio/') || DISALLOWED_MEDIA_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'ไม่รองรับการอัปโหลดไฟล์วิดีโอหรือเสียง กรุณาอัปโหลดเฉพาะไฟล์รูปภาพ (PNG, JPG, WEBP, GIF, AVIF, SVG)',
    };
  }

  if (file.size <= 0) {
    return { ok: false, error: 'ไฟล์รูปภาพว่างเปล่า กรุณาเลือกไฟล์ใหม่อีกครั้ง' };
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'ขนาดไฟล์ต้นฉบับต้องไม่เกิน 20 MB' };
  }

  const isAllowedMime =
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/webp' ||
    mime === 'image/avif' ||
    mime === 'image/gif' ||
    mime === 'image/svg+xml';

  if (!isAllowedMime && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'ประเภทไฟล์ไม่รองรับ รองรับเฉพาะรูปภาพ (.png, .jpg, .webp, .avif, .gif, .svg)',
    };
  }

  return { ok: true, ext: ext || 'webp' };
}

export async function computeFileSha256Hex(file: Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
    const bytes = new Uint8Array(hashBuffer);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic fingerprint if subtle crypto is unavailable in an insecure context
  const view = new Uint8Array(buf);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < view.length; i += 1) {
    h1 = Math.imul(h1 ^ view[i], 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (view[i] + (i & 255)), 0x85ebca6b) >>> 0;
  }
  return `fallback-${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}-${view.length}`;
}

export function sanitizeSvgMarkup(rawSvg: string): string | null {
  const trimmed = rawSvg.trim();
  if (!trimmed || !/<svg[\s>]/i.test(trimmed)) return null;
  if (typeof DOMParser === 'undefined') return null;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;

    const blockedTags = ['script', 'foreignObject', 'iframe', 'object', 'embed', 'link', 'meta'];
    for (const tag of blockedTags) {
      doc.querySelectorAll(tag).forEach((el) => el.remove());
    }

    doc.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if ((name === 'href' || name === 'xlink:href' || name === 'src') && !val.startsWith('#')) {
          if (val.startsWith('javascript:') || val.startsWith('data:text/html')) {
            el.removeAttribute(attr.name);
          }
        }
      }
    });

    const serializer = new XMLSerializer();
    return serializer.serializeToString(doc.documentElement);
  } catch {
    return null;
  }
}

function loadBitmapOrImage(file: Blob): Promise<{
  width: number;
  height: number;
  drawToCanvas: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('INVALID_IMAGE_DIMENSIONS'));
        return;
      }
      resolve({
        width,
        height,
        drawToCanvas: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('IMAGE_DECODE_FAILED'));
    };
    img.src = objectUrl;
  });
}

function canvasToWebpBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/webp', quality);
  });
}

function replaceExtensionWithWebp(filename: string): string {
  const base = filename.replace(/\.[^/.]+$/, '') || 'image';
  return `${base.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(0, 72)}.webp`;
}

export async function optimizeImageBeforeUpload(
  file: File,
  options?: { qualityMode?: ImageQualityMode; maxDimension?: number }
): Promise<OptimizedImageResult> {
  const check = validateImageFileCandidate(file);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const qualityMode: ImageQualityMode = options?.qualityMode || 'standard';
  const originalBytes = file.size;

  // Preserve sanitized SVG without rasterizing
  if (file.type === 'image/svg+xml' || check.ext === 'svg') {
    const text = await file.text();
    const cleaned = sanitizeSvgMarkup(text);
    if (!cleaned) {
      throw new Error('ไฟล์ SVG ไม่ถูกต้องหรือมีเนื้อหาที่ไม่ปลอดภัย');
    }
    const cleanBlob = new Blob([cleaned], { type: 'image/svg+xml' });
    const cleanFile = new File([cleanBlob], file.name.replace(/[^a-zA-Z0-9._-]+/g, '-'), {
      type: 'image/svg+xml',
    });
    const sha256 = await computeFileSha256Hex(cleanFile);
    return {
      file: cleanFile,
      originalBytes,
      optimizedBytes: cleanFile.size,
      width: 0,
      height: 0,
      sha256,
      mimeType: 'image/svg+xml',
      qualityMode,
      wasConverted: false,
    };
  }

  // Keep animated or tiny GIFs intact if user uploads .gif directly to preserve motion frames
  if (file.type === 'image/gif' || check.ext === 'gif') {
    if (file.size <= 3 * 1024 * 1024) {
      const sha256 = await computeFileSha256Hex(file);
      return {
        file,
        originalBytes,
        optimizedBytes: file.size,
        width: 0,
        height: 0,
        sha256,
        mimeType: 'image/gif',
        qualityMode,
        wasConverted: false,
      };
    }
  }

  // Keep original file untouched without resizing or re-encoding (used for Banners)
  if (qualityMode === 'original') {
    let width = 0;
    let height = 0;
    try {
      const dims = await loadBitmapOrImage(file);
      width = dims.width;
      height = dims.height;
      dims.cleanup();
    } catch {
      // Allow storing valid image even if browser cannot decode dimensions
    }
    const sha256 = await computeFileSha256Hex(file);
    return {
      file,
      originalBytes,
      optimizedBytes: file.size,
      width,
      height,
      sha256,
      mimeType: file.type || 'image/png',
      qualityMode: 'original',
      wasConverted: false,
    };
  }

  const loaded = await loadBitmapOrImage(file);
  try {
    const maxDim = options?.maxDimension ?? (qualityMode === 'typography' ? 1920 : 1920);
    const scale = Math.min(1, maxDim / Math.max(loaded.width, loaded.height));
    const targetW = Math.max(1, Math.round(loaded.width * scale));
    const targetH = Math.max(1, Math.round(loaded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      const sha256 = await computeFileSha256Hex(file);
      return {
        file,
        originalBytes,
        optimizedBytes: file.size,
        width: loaded.width,
        height: loaded.height,
        sha256,
        mimeType: file.type || 'image/webp',
        qualityMode,
        wasConverted: false,
      };
    }

    // Preserve alpha transparency & crisp scaling
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    loaded.drawToCanvas(ctx, targetW, targetH);

    // Target 100-250 KB in standard mode; higher clarity for crisp typography/artwork mode
    const targetMaxBytes = qualityMode === 'typography' ? 460 * 1024 : 250 * 1024;
    const qualitySteps =
      qualityMode === 'typography'
        ? [0.94, 0.9, 0.85, 0.78]
        : [0.86, 0.8, 0.74, 0.68, 0.6];

    let bestBlob: Blob | null = null;
    for (const q of qualitySteps) {
      const candidate = await canvasToWebpBlob(canvas, q);
      if (!candidate) continue;
      bestBlob = candidate;
      if (candidate.size <= targetMaxBytes) {
        break;
      }
    }

    // If WebP encoding isn't supported or somehow blew up larger than an already-small PNG/WebP without resize
    if (!bestBlob || (scale === 1 && file.type === 'image/webp' && bestBlob.size >= file.size)) {
      const sha256 = await computeFileSha256Hex(file);
      return {
        file,
        originalBytes,
        optimizedBytes: file.size,
        width: targetW,
        height: targetH,
        sha256,
        mimeType: file.type || 'image/webp',
        qualityMode,
        wasConverted: false,
      };
    }

    const optimizedFile = new File([bestBlob], replaceExtensionWithWebp(file.name), {
      type: 'image/webp',
      lastModified: Date.now(),
    });
    const sha256 = await computeFileSha256Hex(optimizedFile);

    return {
      file: optimizedFile,
      originalBytes,
      optimizedBytes: optimizedFile.size,
      width: targetW,
      height: targetH,
      sha256,
      mimeType: 'image/webp',
      qualityMode,
      wasConverted: true,
    };
  } finally {
    loaded.cleanup();
  }
}
