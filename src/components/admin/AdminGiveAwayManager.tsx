import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderPlus,
  Gift,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { notifyGiveAwayChanged, subscribeGiveAwaySync } from '../../utils/giveawaySync';

interface AdminGiveawayFile {
  name: string;
  ext: string;
  category: 'image' | 'calendar' | 'document' | 'archive' | 'other';
  sizeBytes: number;
  modifiedAt: string;
  isPreviewableImage: boolean;
  previewUrl: string;
  downloadUrl: string;
}

interface AdminGiveawayFolder {
  id: string;
  slug: string;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  descriptionEn: string;
  badgeTh?: string;
  badgeEn?: string;
  accent?: 'blue' | 'forest' | 'crimson' | 'slate' | 'gold';
  order: number;
  isVisible: boolean;
  updatedAt?: string;
  totalFiles: number;
  totalSizeBytes: number;
  files: AdminGiveawayFile[];
}

interface FolderDraft {
  id?: string;
  slug: string;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  descriptionEn: string;
  badgeTh: string;
  badgeEn: string;
  accent: NonNullable<AdminGiveawayFolder['accent']>;
  order: number;
  isVisible: boolean;
}

const EMPTY_DRAFT: FolderDraft = {
  slug: '',
  titleTh: '',
  titleEn: '',
  descriptionTh: '',
  descriptionEn: '',
  badgeTh: '',
  badgeEn: '',
  accent: 'blue',
  order: 1,
  isVisible: true,
};

const UPLOAD_CHUNK_BYTES = 8 * 1024 * 1024; // 8 MB chunks bypass proxy body caps & avoid RAM spikes

interface UploadProgressState {
  fileName: string;
  fileIndex: number;
  fileCount: number;
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
}

function createUploadId(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(mb >= 100 ? 0 : 2)} MB`;
  const gb = mb / 1024;
  if (gb < 1024) return `${gb.toFixed(gb >= 100 ? 1 : 2)} GB`;
  const tb = gb / 1024;
  return `${tb.toFixed(2)} TB`;
}

export function AdminGiveAwayManager() {
  const { accessToken } = useAdminAuth();
  const [folders, setFolders] = useState<AdminGiveawayFolder[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [confirmDeleteFileName, setConfirmDeleteFileName] = useState<string | null>(null);

  const [draft, setDraft] = useState<FolderDraft | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  const authHeaders = useCallback(
    (): Record<string, string> =>
      accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    [accessToken]
  );

  const loadFolders = useCallback(async (options?: { silent?: boolean; forceSync?: boolean }) => {
    const silent = options?.silent === true;
    const url = options?.forceSync
      ? '/backend/admin/giveaways?sync=1'
      : '/backend/admin/giveaways';
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch(url, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { folders?: AdminGiveawayFolder[] };
      const list = Array.isArray(data.folders) ? data.folders : [];
      setFolders(list);
      setSelectedId((prev) =>
        prev && list.some((f) => f.id === prev) ? prev : list[0]?.id ?? null
      );
    } catch {
      if (!silent) {
        setStatusMessage({
          type: 'err',
          text: 'ไม่สามารถโหลดรายการโฟลเดอร์ GiveAway ได้',
        });
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    return subscribeGiveAwaySync(() => {
      void loadFolders({ silent: true });
    });
  }, [loadFolders]);

  const activeFolder = folders.find((f) => f.id === selectedId) ?? null;

  const openCreateForm = () => {
    setDraft({
      ...EMPTY_DRAFT,
      order: folders.length + 1,
    });
    setStatusMessage(null);
  };

  const openEditForm = (folder: AdminGiveawayFolder) => {
    setDraft({
      id: folder.id,
      slug: folder.slug,
      titleTh: folder.titleTh,
      titleEn: folder.titleEn,
      descriptionTh: folder.descriptionTh,
      descriptionEn: folder.descriptionEn,
      badgeTh: folder.badgeTh ?? '',
      badgeEn: folder.badgeEn ?? '',
      accent: folder.accent ?? 'blue',
      order: folder.order,
      isVisible: folder.isVisible,
    });
    setStatusMessage(null);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.titleTh.trim() && !draft.titleEn.trim()) {
      setStatusMessage({ type: 'err', text: 'กรุณากรอกชื่อโฟลเดอร์อย่างน้อย 1 ภาษา' });
      return;
    }
    const cleanSlug = draft.slug.trim().replace(/[\s-]+/g, '');
    if (!draft.id && !/^[A-Za-z0-9_]{2,64}$/.test(cleanSlug)) {
      setStatusMessage({
        type: 'err',
        text: 'Slug ต้องเป็นภาษาอังกฤษ ตัวเลข หรือขีดล่าง แบบไม่เว้นวรรคและไม่ใช้เครื่องหมาย - (ความยาว 2–64 ตัวอักษร)',
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);
    try {
      const url = draft.id
        ? `/backend/admin/giveaways/${encodeURIComponent(draft.id)}`
        : '/backend/admin/giveaways';
      const method = draft.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          slug: cleanSlug,
          titleTh: draft.titleTh.trim() || draft.titleEn.trim(),
          titleEn: draft.titleEn.trim() || draft.titleTh.trim(),
          descriptionTh: draft.descriptionTh.trim(),
          descriptionEn: draft.descriptionEn.trim(),
          badgeTh: draft.badgeTh.trim(),
          badgeEn: draft.badgeEn.trim(),
          accent: draft.accent,
          order: Number(draft.order) || 1,
          isVisible: draft.isVisible,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        message?: string;
        folder?: AdminGiveawayFolder;
      };
      if (!res.ok) {
        throw new Error(payload.message || 'บันทึกโฟลเดอร์ไม่สำเร็จ');
      }
      setDraft(null);
      setStatusMessage({
        type: 'ok',
        text: draft.id ? 'บันทึกการแก้ไขโฟลเดอร์เรียบร้อย' : 'สร้างโฟลเดอร์ GiveAway ใหม่แล้ว',
      });
      notifyGiveAwayChanged({ action: draft.id ? 'update' : 'create', slug: payload.folder?.slug || cleanSlug });
      await loadFolders({ silent: true });
      if (payload.folder?.id) setSelectedId(payload.folder.id);
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึก',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (folder: AdminGiveawayFolder) => {
    try {
      const res = await fetch(`/backend/admin/giveaways/${encodeURIComponent(folder.id)}`, {
        method: 'PUT',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isVisible: !folder.isVisible }),
      });
      if (!res.ok) throw new Error('อัปเดตสถานะไม่สำเร็จ');
      setStatusMessage({
        type: 'ok',
        text: folder.isVisible ? `ซ่อนโฟลเดอร์ ${folder.titleTh} แล้ว` : `เปิดแสดง ${folder.titleTh} แล้ว`,
      });
      notifyGiveAwayChanged({ action: 'visibility', slug: folder.slug });
      await loadFolders({ silent: true });
    } catch {
      setStatusMessage({ type: 'err', text: 'ไม่สามารถเปลี่ยนสถานะการแสดงผลได้' });
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      const res = await fetch(
        `/backend/admin/giveaways/${encodeURIComponent(folderId)}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        }
      );
      if (!res.ok) throw new Error('ลบโฟลเดอร์ไม่สำเร็จ');
      setConfirmDeleteFolderId(null);
      setStatusMessage({ type: 'ok', text: 'ลบโฟลเดอร์ออกจาก GiveAway แล้ว' });
      notifyGiveAwayChanged({ action: 'delete', slug: folderId });
      await loadFolders({ silent: true });
    } catch {
      setStatusMessage({ type: 'err', text: 'ไม่สามารถลบโฟลเดอร์ได้' });
    }
  };

  const handleCancelUpload = () => {
    uploadAbortRef.current?.abort();
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!activeFolder) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setIsUploading(true);
    setStatusMessage(null);
    let uploaded = 0;
    let cancelled = false;
    const errors: string[] = [];

    for (let fileIdx = 0; fileIdx < files.length; fileIdx += 1) {
      if (controller.signal.aborted) {
        cancelled = true;
        break;
      }
      const file = files[fileIdx];
      const totalBytes = file.size;
      const totalChunks = Math.max(1, Math.ceil(totalBytes / UPLOAD_CHUNK_BYTES));
      const uploadId = createUploadId();
      setUploadProgress({
        fileName: file.name,
        fileIndex: fileIdx + 1,
        fileCount: files.length,
        uploadedBytes: 0,
        totalBytes,
        percent: 0,
      });

      try {
        let fileFailed = false;
        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
          if (controller.signal.aborted) {
            cancelled = true;
            void fetch(
              `/backend/admin/giveaways/${encodeURIComponent(activeFolder.slug)}/upload-chunk/${encodeURIComponent(uploadId)}`,
              { method: 'DELETE', headers: authHeaders() }
            ).catch(() => {});
            break;
          }
          const start = chunkIndex * UPLOAD_CHUNK_BYTES;
          const end = Math.min(totalBytes, start + UPLOAD_CHUNK_BYTES);
          const chunkBlob = file.slice(start, end);

          const res = await fetch(
            `/backend/admin/giveaways/${encodeURIComponent(activeFolder.slug)}/upload-chunk`,
            {
              method: 'POST',
              headers: {
                ...authHeaders(),
                'Content-Type': 'application/octet-stream',
                'X-File-Name': encodeURIComponent(file.name),
                'X-Upload-Id': uploadId,
                'X-Chunk-Index': String(chunkIndex),
                'X-Chunk-Total': String(totalChunks),
                'X-Chunk-Offset': String(start),
                'X-File-Size': String(totalBytes),
              },
              body: chunkBlob,
              signal: controller.signal,
            }
          );
          const payload = (await res.json().catch(() => ({}))) as { message?: string };
          if (!res.ok) {
            errors.push(`${file.name}: ${payload.message || 'อัปโหลดไม่สำเร็จ'}`);
            fileFailed = true;
            break;
          }
          const pct = totalBytes > 0 ? Math.min(100, Math.round((end / totalBytes) * 100)) : 100;
          setUploadProgress({
            fileName: file.name,
            fileIndex: fileIdx + 1,
            fileCount: files.length,
            uploadedBytes: end,
            totalBytes,
            percent: pct,
          });
        }
        if (cancelled) break;
        if (!fileFailed) uploaded += 1;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          cancelled = true;
          void fetch(
            `/backend/admin/giveaways/${encodeURIComponent(activeFolder.slug)}/upload-chunk/${encodeURIComponent(uploadId)}`,
            { method: 'DELETE', headers: authHeaders() }
          ).catch(() => {});
          break;
        }
        errors.push(`${file.name}: อัปโหลดไม่สำเร็จ`);
      }
    }

    uploadAbortRef.current = null;
    setIsUploading(false);
    setUploadProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cancelled) {
      setStatusMessage({
        type: 'err',
        text: `ยกเลิกการอัปโหลดแล้ว (อัปโหลดสำเร็จก่อนยกเลิก ${uploaded} ไฟล์)`,
      });
    } else if (errors.length > 0) {
      setStatusMessage({
        type: 'err',
        text: `อัปโหลดสำเร็จ ${uploaded} ไฟล์ · ผิดพลาด: ${errors.join(', ')}`,
      });
    } else {
      setStatusMessage({
        type: 'ok',
        text: `อัปโหลดไฟล์เข้าโฟลเดอร์ ${activeFolder.slug} เรียบร้อย (${uploaded} ไฟล์)`,
      });
    }
    if (uploaded > 0) {
      notifyGiveAwayChanged({ action: 'upload', slug: activeFolder.slug });
    }
    await loadFolders({ silent: true });
  };

  const handleDeleteFile = async (slug: string, filename: string) => {
    try {
      const res = await fetch(
        `/backend/admin/giveaways/${encodeURIComponent(slug)}/files/${encodeURIComponent(filename)}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        }
      );
      if (!res.ok) throw new Error('ลบไฟล์ไม่สำเร็จ');
      setConfirmDeleteFileName(null);
      setStatusMessage({ type: 'ok', text: `ลบไฟล์ ${filename} เรียบร้อย` });
      notifyGiveAwayChanged({ action: 'delete_file', slug });
      await loadFolders({ silent: true });
    } catch {
      setStatusMessage({ type: 'err', text: 'ไม่สามารถลบไฟล์ได้' });
    }
  };

  const handleCopyUrl = async (slug: string) => {
    const compact = slug.trim().replace(/[\s-]+/g, '');
    const url = `https://prizefordice.com/GiveAway/${compact}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      window.setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#241C18] dark:text-[#F7F1E7] flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#A52B35] dark:text-[#DEC084]" />
            <span>จัดการ GiveAway & โฟลเดอร์ดาวน์โหลด</span>
          </h2>
          <p className="text-xs text-[#6E6053] dark:text-[#B4A897]">
            สร้างโฟลเดอร์แจกไฟล์และอัปโหลดไฟล์ได้โดยตรง แสดงผลที่หน้า /GiveAway และ /GiveAway/&lt;slug&gt;
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/GiveAway"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-white dark:bg-[#131F1A] text-xs font-semibold text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>เปิดหน้า /GiveAway</span>
          </a>
          <button
            type="button"
            onClick={() => void loadFolders({ forceSync: true })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-white dark:bg-[#131F1A] text-xs font-semibold text-[#4F433B] dark:text-[#D5CABB] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#A52B35] hover:bg-[#8B212A] text-white text-xs font-semibold cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>เพิ่มโฟลเดอร์ใหม่</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            statusMessage.type === 'ok'
              ? 'bg-[#EDF7F1] border-[#B7DFC7] text-[#1F4234] dark:bg-[#11241B] dark:border-[#28543F] dark:text-[#9FD3B6]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] dark:bg-[#2A1416] dark:border-[#5C2328] dark:text-[#FCA5A5]'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Create / Edit Folder Form */}
      {draft && (
        <form
          onSubmit={handleSaveDraft}
          className="rounded-2xl border border-[#DFD0BC] dark:border-[#2B4439] bg-white dark:bg-[#131F1A] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#241C18] dark:text-[#F7F1E7]">
              {draft.id ? `แก้ไขโฟลเดอร์: ${draft.slug}` : 'สร้างโฟลเดอร์ GiveAway ใหม่'}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="p-1.5 rounded-lg hover:bg-[#F3ECE1] dark:hover:bg-[#1D2F27] text-[#6E6053] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                URL Slug (/GiveAway/...)
              </span>
              <input
                type="text"
                required
                disabled={Boolean(draft.id)}
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="เช่น Wallpaper2027 (ไม่เว้นวรรค ไม่ใช้ -)"
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7] disabled:opacity-60"
              />
              <span className="block text-[11px] text-[#6E6053] dark:text-[#B4A897] truncate">
                ลิงก์: https://prizefordice.com/GiveAway/{draft.slug.trim().replace(/[\s-]+/g, '') || '...'}
              </span>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                สีธีมการ์ด
              </span>
              <select
                value={draft.accent}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    accent: e.target.value as FolderDraft['accent'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              >
                <option value="blue">Blue (Google Drive Blue)</option>
                <option value="forest">Forest (เขียวเข้ม–ทอง)</option>
                <option value="crimson">Crimson (แดงเข้ม–ทอง)</option>
                <option value="gold">Gold (ทอง)</option>
                <option value="slate">Slate (เทาเข้ม)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                ชื่อโฟลเดอร์ (ไทย)
              </span>
              <input
                type="text"
                required
                value={draft.titleTh}
                onChange={(e) => setDraft({ ...draft, titleTh: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                ชื่อโฟลเดอร์ (English)
              </span>
              <input
                type="text"
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                คำอธิบาย (ไทย)
              </span>
              <textarea
                rows={2}
                value={draft.descriptionTh}
                onChange={(e) => setDraft({ ...draft, descriptionTh: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                คำอธิบาย (English)
              </span>
              <textarea
                rows={2}
                value={draft.descriptionEn}
                onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                ป้ายสั้น (ไทย)
              </span>
              <input
                type="text"
                value={draft.badgeTh}
                onChange={(e) => setDraft({ ...draft, badgeTh: e.target.value })}
                placeholder="เช่น แจกฟรี 2027"
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-[#4F433B] dark:text-[#D5CABB]">
                ป้ายสั้น (English)
              </span>
              <input
                type="text"
                value={draft.badgeEn}
                onChange={(e) => setDraft({ ...draft, badgeEn: e.target.value })}
                placeholder="e.g. Free 2027"
                className="w-full px-3 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] bg-[#FCFBF8] dark:bg-[#0D1713] text-[#241C18] dark:text-[#F7F1E7]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4F433B] dark:text-[#D5CABB] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isVisible}
                onChange={(e) => setDraft({ ...draft, isVisible: e.target.checked })}
                className="rounded"
              />
              <span>เปิดแสดงบนหน้า /GiveAway</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="px-4 py-2 rounded-xl border border-[#DFD0BC] dark:border-[#2B4439] text-xs font-semibold text-[#4F433B] dark:text-[#D5CABB] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl bg-[#1F4234] hover:bg-[#173328] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {isSaving ? 'กำลังบันทึก...' : 'บันทึกโฟลเดอร์'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Split Workspace: Folder List + File Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Folders List */}
        <div className="lg:col-span-5 space-y-3">
          {isLoading ? (
            <div className="p-8 rounded-2xl border border-[#DFD0BC] dark:border-[#2B4439] bg-white dark:bg-[#131F1A] text-center text-xs text-[#6E6053]">
              กำลังโหลด...
            </div>
          ) : folders.length === 0 ? (
            <div className="p-8 rounded-2xl border border-[#DFD0BC] dark:border-[#2B4439] bg-white dark:bg-[#131F1A] text-center text-xs text-[#6E6053]">
              ยังไม่มีโฟลเดอร์ กด “เพิ่มโฟลเดอร์ใหม่” เพื่อเริ่มต้น
            </div>
          ) : (
            folders.map((folder) => {
              const isSelected = folder.id === selectedId;
              return (
                <div
                  key={folder.id}
                  onClick={() => setSelectedId(folder.id)}
                  className={`rounded-2xl border p-4 space-y-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#A52B35] bg-[#FFF8F6] dark:border-[#DEC084] dark:bg-[#1A241E]'
                      : 'border-[#DFD0BC] bg-white hover:bg-[#FBF7F0] dark:border-[#263B32] dark:bg-[#131F1A] dark:hover:bg-[#192822]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#241C18] dark:text-[#F7F1E7] truncate">
                        {folder.titleTh}
                      </h3>
                      <p className="text-[11px] font-mono text-[#6E6053] dark:text-[#B4A897] truncate">
                        /GiveAway/{folder.slug}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6E6053] dark:text-[#B4A897] tabular-nums shrink-0">
                      {folder.totalFiles} ไฟล์ · {formatFileSize(folder.totalSizeBytes)}
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditForm(folder)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD0BC] dark:border-[#2B4439] text-[11px] font-medium text-[#241C18] dark:text-[#F7F1E7] hover:bg-white dark:hover:bg-[#0D1713] cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>แก้ไข</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(folder)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD0BC] dark:border-[#2B4439] text-[11px] font-medium text-[#241C18] dark:text-[#F7F1E7] cursor-pointer"
                    >
                      {folder.isVisible ? (
                        <>
                          <Eye className="w-3 h-3 text-[#1F4234] dark:text-[#86EFAC]" />
                          <span>แสดงอยู่</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3 h-3 text-[#9CA3AF]" />
                          <span>ซ่อนอยู่</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(folder.slug)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD0BC] dark:border-[#2B4439] text-[11px] font-medium text-[#241C18] dark:text-[#F7F1E7] cursor-pointer"
                    >
                      {copiedSlug === folder.slug ? (
                        <Check className="w-3 h-3 text-[#16A34A]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedSlug === folder.slug ? 'คัดลอกแล้ว' : 'ลิงก์'}</span>
                    </button>
                    <a
                      href={`/GiveAway/${folder.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DFD0BC] dark:border-[#2B4439] text-[11px] font-medium text-[#0B57D0] dark:text-[#8AB4F8]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>เปิดดู</span>
                    </a>
                    {confirmDeleteFolderId === folder.id ? (
                      <div className="inline-flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          onClick={() => void handleDeleteFolder(folder.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          ยืนยันลบ
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFolderId(null)}
                          className="px-2 py-1.5 rounded-lg text-[11px] text-[#6E6053] cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFolderId(folder.id)}
                        className="ml-auto p-1.5 rounded-lg text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B191C] cursor-pointer"
                        title="นำโฟลเดอร์ออก"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Active Folder File Uploader & File Table */}
        <div className="lg:col-span-7 rounded-2xl border border-[#DFD0BC] dark:border-[#263B32] bg-white dark:bg-[#131F1A] p-5 space-y-5">
          {!activeFolder ? (
            <p className="py-12 text-center text-xs text-[#6E6053]">
              เลือกโฟลเดอร์ทางซ้ายเพื่อจัดการไฟล์
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#241C18] dark:text-[#F7F1E7]">
                    ไฟล์ใน {activeFolder.titleTh}
                  </h3>
                  <p className="text-xs text-[#6E6053] dark:text-[#B4A897]">
                    public/GiveAway/{activeFolder.slug}/ · {activeFolder.totalFiles} ไฟล์ ({formatFileSize(activeFolder.totalSizeBytes)})
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) void handleUploadFiles(e.target.files);
                  }}
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>{isUploading ? 'กำลังอัปโหลด...' : 'อัปโหลดไฟล์'}</span>
                </button>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    void handleUploadFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-xl border border-dashed p-5 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-[#0B57D0] bg-[#EFF6FF] dark:bg-[#10233B]'
                    : 'border-[#CFC1AE] dark:border-[#2E463C] bg-[#FCFBF8] dark:bg-[#0D1713] hover:border-[#0B57D0]'
                }`}
              >
                <p className="text-xs font-medium text-[#4F433B] dark:text-[#D5CABB]">
                  ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์ (รองรับไฟล์ไม่จำกัดขนาด · แบ่งส่งอัตโนมัติ · PDF, JPG, PNG, WEBP, GIF, ZIP, ICS, TXT ฯลฯ)
                </p>
              </div>

              {uploadProgress && (
                <div className="rounded-xl border border-[#BFDBFE] dark:border-[#1E3A5F] bg-[#EFF6FF] dark:bg-[#0E2036] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E3A8A] dark:text-[#BFDBFE] truncate">
                      กำลังอัปโหลด ({uploadProgress.fileIndex}/{uploadProgress.fileCount}): {uploadProgress.fileName}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="tabular-nums font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                        {formatFileSize(uploadProgress.uploadedBytes)} / {formatFileSize(uploadProgress.totalBytes)} ({uploadProgress.percent}%)
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelUpload}
                        className="px-2 py-0.5 rounded-md border border-[#93C5FD] dark:border-[#3B82F6]/50 text-[11px] font-semibold text-[#1E3A8A] dark:text-[#DBEAFE] hover:bg-white/70 dark:hover:bg-white/10 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-white/80 dark:bg-black/30 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B57D0] dark:bg-[#60A5FA] transition-[width] duration-150"
                      style={{ width: `${uploadProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Files List */}
              {activeFolder.files.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#6E6053]">
                  โฟลเดอร์นี้ยังไม่มีไฟล์
                </p>
              ) : (
                <div className="divide-y divide-[#EFE7DB] dark:divide-[#24382F]">
                  {activeFolder.files.map((file) => (
                    <div
                      key={file.name}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-[#0B57D0] dark:text-[#8AB4F8] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#241C18] dark:text-[#F7F1E7] truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-[#6E6053] dark:text-[#B4A897] tabular-nums">
                            {file.ext.toUpperCase()} · {formatFileSize(file.sizeBytes)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={file.downloadUrl}
                          download={file.name}
                          className="px-2.5 py-1.5 rounded-lg border border-[#DFD0BC] dark:border-[#2B4439] text-[11px] font-medium text-[#1F4234] dark:text-[#EBD5A7]"
                        >
                          ดาวน์โหลด
                        </a>
                        {confirmDeleteFileName === file.name ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteFile(activeFolder.slug, file.name)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteFileName(null)}
                              className="px-2 py-1.5 text-[11px] text-[#6E6053] cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteFileName(file.name)}
                            className="p-1.5 rounded-lg text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#FEE2E2] dark:hover:bg-[#3B191C] cursor-pointer"
                            title="ลบไฟล์"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
