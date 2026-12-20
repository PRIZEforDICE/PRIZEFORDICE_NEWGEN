import { Check, FolderOpen, Link2, Loader2, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, DragEvent, useId, useRef, useState } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  isPocketBaseAdminAuthenticated,
  isPocketBaseEnvConfigured,
} from '../../lib/pocketbaseClient';
import {
  deletePocketBaseMediaAsset,
  findMediaAssetReferences,
  listPocketBaseMediaAssets,
  uploadOptimizedImageToPocketBase,
} from '../../lib/pocketbaseCms';
import { cmsStore } from '../../services/cmsStore';
import {
  formatByteSize,
  ImageQualityMode,
  optimizeImageBeforeUpload,
  validateImageFileCandidate,
} from '../../utils/imageOptimizer';
import { isAnyVideoUrl, SmartMedia } from '../SmartMedia';

interface AdminMediaUploaderProps {
  label?: string;
  value?: string;
  onChange: (nextUrl: string) => void;
  accept?: string;
  compact?: boolean;
  helperText?: string;
  preserveOriginal?: boolean;
  category?: 'admin' | 'banner' | 'schedule' | 'news' | 'artist' | 'work' | 'site';
}

interface UploadedAssetItem {
  label: string;
  url: string;
  thumbUrl?: string;
  key?: string;
  pbRecordId?: string;
  type: 'image';
  storage?: 'pocketbase' | 'repo';
  optimizedBytes?: number;
}

const PRESET_MEDIA_ASSETS: UploadedAssetItem[] = [
  {
    label: 'PRIZE FOR DICE Official Logo',
    url: '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png',
    type: 'image',
  },
];

function sendXhrWithProgress(opts: {
  method: 'PUT' | 'POST';
  url: string;
  headers: Record<string, string>;
  body: File;
  onProgress: (pct: number) => void;
}): Promise<{ status: number; responseText: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(opts.method, opts.url, true);
    for (const [key, val] of Object.entries(opts.headers)) {
      xhr.setRequestHeader(key, val);
    }
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        opts.onProgress(Math.min(98, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      resolve({ status: xhr.status, responseText: xhr.responseText || '' });
    };
    xhr.onerror = () => {
      reject(new Error('NETWORK_ERROR'));
    };
    xhr.onabort = () => {
      reject(new Error('UPLOAD_ABORTED'));
    };
    xhr.send(opts.body);
  });
}

function isManagedMediaUrl(url: string): boolean {
  return url.startsWith('/uploads/') || url.includes('/api/files/');
}

function collectSerializedCmsState(): string {
  try {
    return JSON.stringify({
      banners: cmsStore.getHeroBanners(),
      todayUpdates: cmsStore.getTodayUpdates(),
      news: cmsStore.getNews(),
      schedules: cmsStore.getSchedules(),
      works: cmsStore.getWorks(),
      workCategoryBlocks: cmsStore.getWorkCategoryBlocks(),
      artists: cmsStore.getArtists(),
      diceCategoryBlocks: cmsStore.getDiceCategoryBlocks(),
      menus: cmsStore.getMenus(),
      spotlights: cmsStore.getSpotlights(),
      siteSettings: cmsStore.getSiteSettings(),
      prizeGuide: cmsStore.getPrizeGuideConfig(),
      dicePicks: cmsStore.getDicePicks(),
    });
  } catch {
    return '';
  }
}

export function AdminMediaUploader({
  label,
  value = '',
  onChange,
  accept = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml',
  compact = false,
  preserveOriginal = false,
  category,
  helperText,
}: AdminMediaUploaderProps) {
  const { accessToken, adminUser } = useAdminAuth();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveHelperText =
    helperText ||
    (preserveOriginal
      ? 'รองรับเฉพาะไฟล์รูปภาพ (PNG, JPG, WebP, GIF, AVIF, SVG) — อัปโหลดไฟล์ต้นฉบับไม่ลดขนาด (สูงสุด 10 MB)'
      : 'รองรับเฉพาะไฟล์รูปภาพ (PNG, JPG, WebP, GIF, AVIF, SVG) บีบอัด WebP อัตโนมัติ ไม่รองรับวิดีโอ');
  const effectiveCategory = category || (preserveOriginal ? 'banner' : 'admin');

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [qualityMode, setQualityMode] = useState<ImageQualityMode>(
    preserveOriginal ? 'original' : 'standard'
  );
  const [optimizationNote, setOptimizationNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedAssets, setUploadedAssets] = useState<UploadedAssetItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [deletingUrl, setDeletingUrl] = useState<string | null>(null);

  const loadLibraryAssets = async () => {
    setLoadingLibrary(true);
    const merged: UploadedAssetItem[] = [];
    const seenUrls = new Set<string>();

    if (isPocketBaseEnvConfigured()) {
      try {
        const pbList = await listPocketBaseMediaAssets(1, 60);
        for (const rec of pbList.items) {
          if (!rec.url || seenUrls.has(rec.url)) continue;
          seenUrls.add(rec.url);
          merged.push({
            label: rec.title,
            url: rec.url,
            thumbUrl: rec.thumbUrl,
            pbRecordId: rec.id,
            key: rec.assetKey,
            type: 'image',
            storage: 'pocketbase',
            optimizedBytes: rec.optimizedBytes,
          });
        }
      } catch {
        // Fallback silently to Express uploads list
      }
    }

    if (accessToken) {
      try {
        const res = await fetch('/backend/admin/uploads', {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: 'no-store',
        });
        if (res.ok) {
          const data = (await res.json()) as {
            files?: Array<{ label: string; url: string; key?: string; type?: string; size?: number }>;
          };
          if (Array.isArray(data.files)) {
            for (const f of data.files) {
              if (f.type && f.type !== 'image') continue;
              if (!f.url || isAnyVideoUrl(f.url) || seenUrls.has(f.url)) continue;
              seenUrls.add(f.url);
              merged.push({
                label: f.label,
                url: f.url,
                key: f.key,
                type: 'image',
                storage: 'repo',
                optimizedBytes: f.size,
              });
            }
          }
        }
      } catch {
        // Fallback silently to preset list
      }
    }

    setUploadedAssets(merged);
    setLoadingLibrary(false);
  };

  const toggleLibrary = async () => {
    const nextOpen = !showLibrary;
    setShowLibrary(nextOpen);
    if (nextOpen) {
      await loadLibraryAssets();
    }
  };

  const handleDeleteUploadedAsset = async (asset: UploadedAssetItem) => {
    if (deletingUrl) return;
    setError(null);
    setOptimizationNote(null);
    setDeletingUrl(asset.url);
    try {
      const localCmsJson = collectSerializedCmsState();

      if (asset.storage === 'pocketbase' && asset.pbRecordId) {
        const result = await deletePocketBaseMediaAsset(
          asset.pbRecordId,
          asset.url,
          localCmsJson
        );
        if (!result.ok) {
          setError(result.error || 'ลบไฟล์ไม่สำเร็จ');
          return;
        }
      } else {
        const refs = await findMediaAssetReferences(asset.url, localCmsJson);
        if (refs.length > 0) {
          setError(`ไม่สามารถลบไฟล์ได้ เนื่องจากถูกใช้งานอยู่ใน: ${refs.join(', ')}`);
          return;
        }
        if (!accessToken) {
          setError('ไม่พบสิทธิ์ Admin สำหรับลบไฟล์');
          return;
        }
        const res = await fetch('/backend/admin/uploads', {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ key: asset.key, url: asset.url }),
        });
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { message?: string };
          setError(errPayload.message || 'ลบไฟล์ไม่สำเร็จ');
          return;
        }
      }

      setUploadedAssets((prev) => prev.filter((item) => item.url !== asset.url));
      if (value === asset.url) {
        onChange('');
      }
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อลบไฟล์ได้');
    } finally {
      setDeletingUrl(null);
    }
  };

  const uploadFile = async (file: File) => {
    setError(null);
    setOptimizationNote(null);

    const check = validateImageFileCandidate(file);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    if (qualityMode === 'original' && file.size > 10 * 1024 * 1024) {
      setError('ไฟล์รูปต้นฉบับต้องไม่เกิน 10 MB (ข้อจำกัดเซิร์ฟเวอร์และ PocketBase)');
      return;
    }

    if (!accessToken && !isPocketBaseAdminAuthenticated()) {
      setError('ไม่พบสิทธิ์ Admin สำหรับอัปโหลด กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
      return;
    }

    setUploading(true);
    setUploadProgress(8);
    try {
      const optimized = await optimizeImageBeforeUpload(file, { qualityMode });
      setUploadProgress(32);

      // Prefer Hostinger Managed PocketBase File Storage when authenticated with PocketBase
      let pbUploadError: string | null = null;
      if (isPocketBaseEnvConfigured() && isPocketBaseAdminAuthenticated()) {
        try {
          const pbUpload = await uploadOptimizedImageToPocketBase(optimized, {
            title: optimized.file.name,
            category: effectiveCategory,
            uploadedBy: adminUser?.email || adminUser?.displayName || 'admin',
          });
          if (pbUpload.ok && pbUpload.record?.url) {
            setUploadProgress(100);
            onChange(pbUpload.record.url);
            setOptimizationNote(
              pbUpload.deduplicated
                ? `พบรูปภาพซ้ำใน PocketBase ใช้ไฟล์เดิม (${formatByteSize(pbUpload.record.optimizedBytes)}) — กรุณากดปุ่ม “กดเซฟยืนยันบันทึกลงเว็บไซต์” เพื่อบันทึกถาวร`
                : optimized.qualityMode === 'original'
                  ? `อัปโหลดไฟล์ต้นฉบับลง PocketBase สำเร็จ (${formatByteSize(optimized.originalBytes)}) — กรุณากดปุ่ม “กดเซฟยืนยันบันทึกลงเว็บไซต์” เพื่อบันทึกถาวร`
                  : `อัปโหลดลง PocketBase สำเร็จ (${formatByteSize(optimized.originalBytes)} → ${formatByteSize(optimized.optimizedBytes)}) — กรุณากดปุ่ม “กดเซฟยืนยันบันทึกลงเว็บไซต์” เพื่อบันทึกถาวร`
            );
            if (showLibrary) void loadLibraryAssets();
            return;
          }
          pbUploadError = pbUpload.error || 'POCKETBASE_UPLOAD_FAILED';
        } catch (pbErr) {
          pbUploadError = pbErr instanceof Error ? pbErr.message : 'POCKETBASE_UPLOAD_FAILED';
        }
      }

      if (!accessToken) {
        setError(
          pbUploadError
            ? `อัปโหลดลง PocketBase ไม่สำเร็จ (${pbUploadError}) กรุณาตรวจสอบคอลเลกชัน media_assets บน PocketBase`
            : 'กรุณาเข้าสู่ระบบแอดมินก่อนอัปโหลดรูปภาพ'
        );
        return;
      }

      const fallbackOut = await sendXhrWithProgress({
        method: 'POST',
        url: '/backend/admin/upload',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': optimized.mimeType || 'image/webp',
          'x-file-name': encodeURIComponent(optimized.file.name),
        },
        body: optimized.file,
        onProgress: (pct) => setUploadProgress(Math.max(35, pct)),
      });

      let payload: { url?: string; message?: string } = {};
      try {
        payload = JSON.parse(fallbackOut.responseText || '{}') as { url?: string; message?: string };
      } catch {
        payload = {};
      }
      if (fallbackOut.status < 200 || fallbackOut.status >= 300 || !payload.url) {
        setError(payload.message || 'อัปโหลดรูปภาพไม่สำเร็จ');
        return;
      }

      setUploadProgress(100);
      onChange(payload.url);
      setOptimizationNote(
        optimized.qualityMode === 'original'
          ? `อัปโหลดไฟล์ต้นฉบับสำเร็จ (${formatByteSize(optimized.originalBytes)}) — กรุณากดปุ่ม “กดเซฟยืนยันบันทึกลงเว็บไซต์” เพื่อบันทึกถาวร`
          : `อัปโหลดและบีบอัด WebP สำเร็จ (${formatByteSize(optimized.originalBytes)} → ${formatByteSize(optimized.optimizedBytes)}) — กรุณากดปุ่ม “กดเซฟยืนยันบันทึกลงเว็บไซต์” เพื่อบันทึกถาวร`
      );
      if (showLibrary) void loadLibraryAssets();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'ไม่สามารถประมวลผลหรืออัปโหลดรูปภาพได้'
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  };

  return (
    <div className="space-y-2">
      {label && <p className="text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8]">{label}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed transition-colors ${
          isDragging
            ? 'border-[#6D4AFF] bg-[#F1ECFF]/70 dark:bg-[#221B3A]'
            : 'border-[#D5CFE6] dark:border-[#342C54] bg-[#F7F7FA] dark:bg-[#0D0C12]'
        } ${compact ? 'p-2.5' : 'p-3.5'}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Preview Box */}
          <div
            className={`${
              compact ? 'w-14 h-10' : 'w-20 h-14'
            } rounded-lg overflow-hidden bg-white dark:bg-[#171326] border border-[#E6E3EF] dark:border-[#282438] shrink-0 flex items-center justify-center relative`}
          >
            {value ? (
              <SmartMedia src={value} alt={label || 'Image preview'} className="w-full h-full object-contain" />
            ) : (
              <Upload className="w-4 h-4 text-[#A19DB2]" />
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex-1 min-w-[180px] space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept={accept}
                onChange={handleFileChange}
                className="sr-only"
              />
              <label
                htmlFor={inputId}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6D4AFF] hover:bg-[#4930A8] text-white text-xs font-semibold transition-colors cursor-pointer ${
                  uploading ? 'opacity-65 pointer-events-none' : ''
                }`}
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>
                  {uploading
                    ? qualityMode === 'original'
                      ? `กำลังอัปโหลดต้นฉบับ${uploadProgress > 0 ? ` ${uploadProgress}%` : '...'}`
                      : `กำลังบีบอัด / อัปโหลด${uploadProgress > 0 ? ` ${uploadProgress}%` : '...'}`
                    : qualityMode === 'original'
                      ? 'อัปโหลดรูปต้นฉบับ'
                      : 'อัปโหลดรูปภาพ (WebP)'}
                </span>
              </label>

              <button
                type="button"
                onClick={() =>
                  setQualityMode((prev) =>
                    prev === 'original'
                      ? 'standard'
                      : prev === 'standard'
                        ? 'typography'
                        : 'original'
                  )
                }
                title="สลับโหมดไฟล์: ต้นฉบับไม่ลดขนาด / ประหยัดพื้นที่ / คมชัดสูง"
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                  qualityMode === 'original' || qualityMode === 'typography'
                    ? 'border-[#6D4AFF] bg-[#EFEAFF] dark:bg-[#2A214B] text-[#4930A8] dark:text-[#D5C9FF]'
                    : 'border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] text-[#5B576C] dark:text-[#B4AFC9]'
                }`}
              >
                <Sparkles className="w-3 h-3 text-[#6D4AFF]" />
                <span>
                  {qualityMode === 'original'
                    ? 'ต้นฉบับ (ไม่ลดขนาด)'
                    : qualityMode === 'typography'
                      ? 'คมชัดสูง (ข้อความ)'
                      : 'ประหยัดพื้นที่ (WebP)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void toggleLibrary()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] text-xs font-medium hover:border-[#6D4AFF] cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#6D4AFF]" />
                <span>คลังรูปเว็บ</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUrlInput((v) => !v)}
                aria-label="กรอกลิงก์เอง"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] text-xs text-[#777584] dark:text-[#A19DB2] hover:border-[#6D4AFF] cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>URL</span>
              </button>

              {value && (
                <button
                  type="button"
                  onClick={() => onChange('')}
                  aria-label="ล้างรูปภาพ"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#777584] hover:text-red-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {uploading && (
              <div className="w-full h-1.5 rounded-full bg-[#E6E3EF] dark:bg-[#282438] overflow-hidden">
                <div
                  className="h-full bg-[#6D4AFF] transition-all duration-150"
                  style={{ width: `${Math.max(8, uploadProgress)}%` }}
                />
              </div>
            )}

            {optimizationNote && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                {optimizationNote}
              </p>
            )}

            {!compact && (
              <p className="text-[11px] text-[#777584] dark:text-[#A19DB2]">{effectiveHelperText}</p>
            )}
            {isManagedMediaUrl(value) && !optimizationNote && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                บันทึกรูปภาพแล้ว — กด “บันทึก” ด้านล่างเพื่อเผยแพร่ขึ้นเว็บไซต์
              </p>
            )}
          </div>
        </div>

        {/* Optional URL fallback input */}
        {showUrlInput && (
          <div className="mt-2.5 pt-2.5 border-t border-[#E6E3EF] dark:border-[#282438]">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="วาง URL รูปภาพ (เช่น /api/files/... หรือ /assets/aistudio/...)"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#15131E] border border-[#E6E3EF] dark:border-[#282438] text-xs w-full focus:outline-none focus:border-[#6D4AFF]"
            />
          </div>
        )}

        {/* Built-in + PocketBase + Repo Image Library Picker */}
        {showLibrary && (
          <div className="mt-2.5 pt-2.5 border-t border-[#E6E3EF] dark:border-[#282438] space-y-2">
            {loadingLibrary && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#777584] dark:text-[#A19DB2]">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>กำลังโหลดคลังรูปภาพ...</span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto">
              {[
                ...uploadedAssets,
                ...PRESET_MEDIA_ASSETS.filter(
                  (preset) => !uploadedAssets.some((u) => u.url === preset.url)
                ),
              ].map((asset) => {
                const selected = value === asset.url;
                const isUploadedItem = uploadedAssets.some((u) => u.url === asset.url);
                const isDeletingThis = deletingUrl === asset.url;
                return (
                  <div
                    key={asset.url}
                    className={`group relative text-left rounded-lg border p-1.5 transition-colors ${
                      selected
                        ? 'border-[#6D4AFF] bg-[#F1ECFF] dark:bg-[#221B3A]'
                        : 'border-[#E6E3EF] dark:border-[#282438] bg-white dark:bg-[#15131E] hover:border-[#6D4AFF]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(asset.url);
                        setShowLibrary(false);
                      }}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="aspect-[16/10] rounded overflow-hidden bg-[#171326] mb-1 relative">
                        <SmartMedia
                          src={asset.thumbUrl || asset.url}
                          alt={asset.label}
                          className="w-full h-full object-cover"
                        />
                        {selected && (
                          <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#6D4AFF] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-medium truncate pr-5">{asset.label}</p>
                    </button>

                    {isUploadedItem && (
                      <button
                        type="button"
                        disabled={Boolean(deletingUrl)}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDeleteUploadedAsset(asset);
                        }}
                        aria-label={`ลบไฟล์ ${asset.label}`}
                        title="ลบไฟล์ออกจากคลัง (ตรวจสอบการใช้งานก่อนลบ)"
                        className="absolute bottom-1 right-1 w-5 h-5 rounded flex items-center justify-center text-[#777584] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-40"
                      >
                        {isDeletingThis ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>}
      </div>
    </div>
  );
}
