import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Download,
  Eye,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  List,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { subscribeGiveAwaySync } from '../utils/giveawaySync';

type FolderFileCategory = 'all' | 'image' | 'calendar' | 'document' | 'archive' | 'other';
type SortKey = 'name' | 'modifiedAt' | 'sizeBytes';
type SortDir = 'asc' | 'desc';

interface GiveawayFolderFile {
  name: string;
  ext: string;
  category: Exclude<FolderFileCategory, 'all'>;
  sizeBytes: number;
  modifiedAt: string;
  isPreviewableImage: boolean;
  previewUrl: string;
  downloadUrl: string;
}

interface GiveawayFolderResponse {
  folderPath: string;
  slug: string;
  displayName: string;
  displayNameTh?: string;
  displayNameEn?: string;
  totalFiles: number;
  totalSizeBytes: number;
  updatedAt: string | null;
  files: GiveawayFolderFile[];
}

interface GiveAwayCalendarJournal2027PageProps {
  slug?: string;
  onNavigateHub: () => void;
  onNavigateHome: () => void;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 100 ? 0 : 2)} MB`;
}

function formatDriveDate(iso: string | null, isEn: boolean): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function getCategoryLabel(cat: FolderFileCategory, isEn: boolean): string {
  switch (cat) {
    case 'all':
      return isEn ? 'All files' : 'ไฟล์ทั้งหมด';
    case 'image':
      return isEn ? 'Images' : 'รูปภาพ';
    case 'calendar':
      return isEn ? 'Calendar' : 'ปฏิทิน';
    case 'document':
      return isEn ? 'Documents' : 'เอกสาร';
    case 'archive':
      return isEn ? 'Archives' : 'ไฟล์บีบอัด';
    default:
      return isEn ? 'Other' : 'อื่น ๆ';
  }
}

function getFileTypeMeta(
  category: Exclude<FolderFileCategory, 'all'>,
  ext: string
): {
  Icon: typeof FileText;
  iconColor: string;
  tileBg: string;
  label: string;
} {
  const upper = ext.toUpperCase();
  if (category === 'image') {
    return {
      Icon: ImageIcon,
      iconColor: 'text-[#D93025]',
      tileBg: 'bg-[#FCE8E6]',
      label: upper || 'IMG',
    };
  }
  if (category === 'calendar') {
    return {
      Icon: Calendar,
      iconColor: 'text-[#1A73E8]',
      tileBg: 'bg-[#E8F0FE]',
      label: upper || 'ICS',
    };
  }
  if (category === 'archive') {
    return {
      Icon: Archive,
      iconColor: 'text-[#B06000]',
      tileBg: 'bg-[#FEF7E0]',
      label: upper || 'ZIP',
    };
  }
  if (upper === 'PDF') {
    return {
      Icon: FileText,
      iconColor: 'text-[#C5221F]',
      tileBg: 'bg-[#FCE8E6]',
      label: 'PDF',
    };
  }
  return {
    Icon: FileText,
    iconColor: 'text-[#188038]',
    tileBg: 'bg-[#E6F4EA]',
    label: upper || 'FILE',
  };
}

const GIVEAWAY_LOGO_SRC = '/assets/aistudio/giveaway-logo-trimmed.png';
const GIVEAWAY_PUBLIC_ORIGIN = 'https://prizefordice.com';

function formatCompactGiveAwaySlug(value: string): string {
  return value.trim().replace(/[\s-]+/g, '');
}

function buildGiveAwayPublicUrl(slug: string): string {
  return `${GIVEAWAY_PUBLIC_ORIGIN}/GiveAway/${formatCompactGiveAwaySlug(slug)}`;
}

export function GiveAwayCalendarJournal2027Page({
  slug = '',
  onNavigateHub,
  onNavigateHome,
}: GiveAwayCalendarJournal2027PageProps) {
  const [lang, setLang] = useState<'th' | 'en'>(() => {
    if (typeof window === 'undefined') return 'th';
    try {
      const saved = window.localStorage.getItem('pfd_lang');
      return saved && saved !== 'th' ? 'en' : 'th';
    } catch {
      return 'th';
    }
  });
  const isEn = lang === 'en';

  const [folderData, setFolderData] = useState<GiveawayFolderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<FolderFileCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<GiveawayFolderFile | null>(null);
  const [isTermsOpen, setIsTermsOpen] = useState(true);
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = 'pfd-drive-sans-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!previewFile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewFile(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewFile]);

  const fetchFolder = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) {
      setIsLoading(true);
      setLoadError(null);
      setNotFound(false);
    }
    try {
      const res = await fetch(`/backend/giveaway/${encodeURIComponent(slug)}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (res.status === 404) {
        setNotFound(true);
        setFolderData(null);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as GiveawayFolderResponse;
      setNotFound(false);
      setLoadError(null);
      setFolderData(data);
    } catch {
      if (!silent) {
        setLoadError(
          isEn
            ? 'Unable to load files from this folder. Please try again.'
            : 'ไม่สามารถโหลดรายการไฟล์ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง'
        );
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [slug, isEn]);

  useEffect(() => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedName(null);
    setIsTermsOpen(true);
    void fetchFolder();
  }, [fetchFolder]);

  useEffect(() => {
    return subscribeGiveAwaySync(() => {
      void fetchFolder({ silent: true });
    });
  }, [fetchFolder]);

  const categoryCounts = useMemo(() => {
    const counts: Record<FolderFileCategory, number> = {
      all: 0,
      image: 0,
      calendar: 0,
      document: 0,
      archive: 0,
      other: 0,
    };
    for (const f of folderData?.files ?? []) {
      counts.all += 1;
      counts[f.category] += 1;
    }
    return counts;
  }, [folderData]);

  const visibleFiles = useMemo(() => {
    const list = folderData?.files ?? [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = list.filter((f) => {
      if (selectedCategory !== 'all' && f.category !== selectedCategory) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.ext.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.name.localeCompare(b.name, 'en', { numeric: true });
      } else if (sortKey === 'sizeBytes') {
        cmp = a.sizeBytes - b.sizeBytes;
      } else {
        cmp = new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [folderData, selectedCategory, searchQuery, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3.5 h-3.5 opacity-45" aria-hidden="true" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#0B57D0]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#0B57D0]" aria-hidden="true" />
    );
  };

  const handleCopy = async (key: string, relativeOrFullUrl: string) => {
    const fullUrl =
      relativeOrFullUrl.startsWith('http') || typeof window === 'undefined'
        ? relativeOrFullUrl
        : `${window.location.origin}${relativeOrFullUrl}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedTarget(key);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  const sidebarCategories: { key: FolderFileCategory; Icon: typeof Folder }[] = [
    { key: 'all', Icon: Folder },
    { key: 'image', Icon: ImageIcon },
    { key: 'calendar', Icon: Calendar },
    { key: 'document', Icon: FileText },
    { key: 'archive', Icon: Archive },
  ];

  const activeSlug = folderData?.slug || slug;
  const folderLabel = isEn
    ? folderData?.displayNameEn || folderData?.displayName || activeSlug
    : folderData?.displayNameTh || folderData?.displayName || activeSlug;
  const folderShareUrl = buildGiveAwayPublicUrl(activeSlug);

  return (
    <div
      className="min-h-screen bg-[#F8FAFD] text-[#1F1F1F] flex flex-col"
      style={{
        fontFamily: "'Plus Jakarta Sans', 'Noto Sans Thai', system-ui, sans-serif",
      }}
    >
      {/* Top Google Drive Header */}
      <header className="sticky top-0 z-30 h-[72px] sm:h-[84px] bg-[#F8FAFD] px-3 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
        <a
          href="/GiveAway"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHub();
          }}
          aria-label="PRIZE FOR DICE | GiveAway"
          className="flex items-center min-w-0 shrink-0 py-1"
        >
          <img
            src={GIVEAWAY_LOGO_SRC}
            alt="PRIZE FOR DICE | GiveAway"
            className="h-8 sm:h-10 md:h-11 w-auto max-w-[175px] sm:max-w-[235px] md:max-w-[270px] object-contain mix-blend-multiply select-none"
          />
        </a>

        {/* Centered Pill Search Bar */}
        <label className="hidden sm:flex items-center flex-1 max-w-[640px] h-11 px-4 rounded-full bg-[#E9EEF6] focus-within:bg-white focus-within:shadow-[0_1px_4px_rgba(0,0,0,0.18)] transition-all gap-3">
          <Search className="w-4 h-4 text-[#444746] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn ? `Search in ${folderLabel}` : `ค้นหาไฟล์ใน ${folderLabel}`
            }
            className="w-full bg-transparent text-sm text-[#1F1F1F] placeholder:text-[#5E5E5E] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isEn ? 'Clear search' : 'ล้างคำค้นหา'}
              className="p-1 rounded-full hover:bg-[#DFE5EE] text-[#444746] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </label>

        {/* Right Compact Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLang(isEn ? 'th' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full hover:bg-[#E1E5EA] text-xs font-medium text-[#444746] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isEn ? 'TH' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-[#C2E7FF] hover:bg-[#AEDBFF] text-[#001D35] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isEn ? 'Main Site' : 'กลับหน้าหลัก'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace: Sidebar + Rounded White File Sheet */}
      <div className="flex-1 flex min-h-0 px-2 sm:px-4 pb-4 gap-2 sm:gap-4">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden md:flex flex-col w-56 shrink-0 pt-2 gap-4">
          <button
            type="button"
            onClick={() => void handleCopy('folder', folderShareUrl)}
            className="w-fit inline-flex items-center gap-2.5 h-12 px-5 rounded-2xl bg-white hover:bg-[#EDF2FC] text-[#1F1F1F] text-sm font-medium shadow-[0_1px_3px_rgba(0,0,0,0.16),0_4px_8px_rgba(0,0,0,0.06)] transition-colors cursor-pointer"
          >
            {copiedTarget === 'folder' ? (
              <Check className="w-4 h-4 text-[#188038] shrink-0" aria-hidden="true" />
            ) : (
              <Link2 className="w-4 h-4 text-[#1F1F1F] shrink-0" aria-hidden="true" />
            )}
            <span className="whitespace-nowrap">
              {copiedTarget === 'folder'
                ? isEn
                  ? 'Link copied'
                  : 'คัดลอกลิงก์แล้ว'
                : isEn
                  ? 'Copy link'
                  : 'คัดลอกลิงก์'}
            </span>
          </button>

          <nav aria-label={isEn ? 'Folder filter' : 'กรองประเภทไฟล์'} className="space-y-0.5">
            {sidebarCategories.map(({ key, Icon }) => {
              const active = selectedCategory === key;
              const count = categoryCounts[key];
              if (key !== 'all' && count === 0) return null;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 h-9 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C2E7FF] text-[#001D35]'
                      : 'text-[#444746] hover:bg-[#E8EDF3]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{getCategoryLabel(key, isEn)}</span>
                  </span>
                  <span className="text-xs tabular-nums opacity-75">{count}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Folder Info Summary */}
          <div className="mt-auto px-3.5 py-3 text-xs text-[#5E5E5E] space-y-2 border-t border-[#E1E5EA]">
            <div className="flex items-center gap-2 font-medium text-[#444746]">
              <HardDrive className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Folder size' : 'ขนาดโฟลเดอร์'}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#DCE1E7] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0B57D0]"
                style={{
                  width: folderData && folderData.totalFiles > 0 ? '32%' : '0%',
                }}
              />
            </div>
            <p className="tabular-nums">
              {folderData
                ? `${formatFileSize(folderData.totalSizeBytes)} · ${folderData.totalFiles} ${
                    isEn ? 'items' : 'ไฟล์'
                  }`
                : '—'}
            </p>
          </div>
        </aside>

        {/* Rounded White Drive Content Sheet */}
        <main className="flex-1 min-w-0 bg-white rounded-2xl border border-[#E1E5EA] flex flex-col overflow-hidden">
          {/* Breadcrumb + View Mode Toolbar */}
          <div className="px-4 sm:px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF0F4]">
            <div className="flex items-center gap-1 min-w-0 flex-wrap">
              <button
                type="button"
                onClick={onNavigateHub}
                className="px-2 py-1 rounded-full hover:bg-[#F0F4F9] text-sm sm:text-[18px] text-[#5E5E5E] hover:text-[#1F1F1F] font-normal whitespace-nowrap transition-colors cursor-pointer"
              >
                GiveAway
              </button>
              <ChevronRight className="w-4 h-4 text-[#5E5E5E] shrink-0" aria-hidden="true" />
              <h1 className="text-base sm:text-[20px] font-medium text-[#1F1F1F] truncate px-1">
                {folderLabel}
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void fetchFolder()}
                disabled={isLoading}
                aria-label={isEn ? 'Refresh folder' : 'รีเฟรชรายการ'}
                title={isEn ? 'Refresh folder' : 'รีเฟรชรายการ'}
                className="w-9 h-9 rounded-full hover:bg-[#F0F4F9] text-[#444746] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => void handleCopy('toolbar-folder', folderShareUrl)}
                aria-label={isEn ? 'Copy folder link' : 'คัดลอกลิงก์โฟลเดอร์'}
                title={isEn ? 'Copy folder link' : 'คัดลอกลิงก์โฟลเดอร์'}
                className="md:hidden w-9 h-9 rounded-full hover:bg-[#F0F4F9] text-[#444746] flex items-center justify-center transition-colors cursor-pointer"
              >
                {copiedTarget === 'toolbar-folder' ? (
                  <Check className="w-4 h-4 text-[#188038]" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              {/* Drive List/Grid Segmented Toggle */}
              <div className="inline-flex items-center h-8 rounded-full border border-[#747775]/55 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label={isEn ? 'List layout' : 'มุมมองรายการ'}
                  aria-pressed={viewMode === 'list'}
                  className={`w-10 h-full flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#C2E7FF] text-[#001D35]'
                      : 'bg-white text-[#444746] hover:bg-[#F0F4F9]'
                  }`}
                >
                  <List className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label={isEn ? 'Grid layout' : 'มุมมองตาราง'}
                  aria-pressed={viewMode === 'grid'}
                  className={`w-10 h-full flex items-center justify-center border-l border-[#747775]/45 transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#C2E7FF] text-[#001D35]'
                      : 'bg-white text-[#444746] hover:bg-[#F0F4F9]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Search + Category Filter Strip */}
          <div className="px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#F1F3F4]">
            <label className="sm:hidden flex items-center h-10 px-3.5 rounded-full bg-[#E9EEF6] gap-2.5">
              <Search className="w-4 h-4 text-[#444746] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isEn ? 'Search files...' : 'ค้นหาชื่อไฟล์...'}
                className="w-full bg-transparent text-sm text-[#1F1F1F] placeholder:text-[#5E5E5E] focus:outline-none"
              />
            </label>

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {sidebarCategories.map(({ key }) => {
                const count = categoryCounts[key];
                if (key !== 'all' && count === 0) return null;
                const active = selectedCategory === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedCategory(key)}
                    className={`px-3 h-8 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#C2E7FF] border-[#C2E7FF] text-[#001D35]'
                        : 'bg-white border-[#C4C7C5] text-[#444746] hover:bg-[#F0F4F9]'
                    }`}
                  >
                    {getCategoryLabel(key, isEn)} ({count})
                  </button>
                );
              })}
            </div>

            <p className="hidden sm:block text-xs text-[#5E5E5E] tabular-nums whitespace-nowrap">
              {folderData
                ? `${visibleFiles.length} / ${folderData.totalFiles} ${
                    isEn ? 'items' : 'ไฟล์'
                  }`
                : ''}
            </p>
          </div>

          {/* File Area */}
          <div className="flex-1 px-2 sm:px-4 py-2 overflow-auto">
            {isLoading ? (
              <div className="py-20 text-center text-sm text-[#5E5E5E]">
                {isEn ? 'Loading folder...' : 'กำลังโหลดรายการไฟล์...'}
              </div>
            ) : notFound ? (
              <div className="py-20 px-4 text-center space-y-3">
                <Folder className="w-12 h-12 mx-auto text-[#C4C7C5]" aria-hidden="true" />
                <p className="text-base font-medium text-[#1F1F1F]">
                  {isEn ? 'Folder not found' : 'ไม่พบโฟลเดอร์ GiveAway นี้'}
                </p>
                <button
                  type="button"
                  onClick={onNavigateHub}
                  className="px-5 h-9 rounded-full bg-[#0B57D0] text-white text-xs font-medium cursor-pointer"
                >
                  {isEn ? 'Back to GiveAway' : 'กลับไปหน้ารวม GiveAway'}
                </button>
              </div>
            ) : loadError ? (
              <div className="py-16 px-4 text-center space-y-3">
                <p className="text-sm text-[#B3261E]">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void fetchFolder()}
                  className="px-5 h-9 rounded-full bg-[#0B57D0] text-white text-xs font-medium cursor-pointer"
                >
                  {isEn ? 'Retry' : 'ลองใหม่'}
                </button>
              </div>
            ) : visibleFiles.length === 0 ? (
              <div className="py-20 px-4 text-center space-y-2">
                <Folder className="w-12 h-12 mx-auto text-[#C4C7C5]" aria-hidden="true" />
                <p className="text-base font-medium text-[#444746]">
                  {searchQuery || selectedCategory !== 'all'
                    ? isEn
                      ? 'No matching files'
                      : 'ไม่พบไฟล์ที่ตรงกับการค้นหา'
                    : isEn
                      ? 'This folder is empty'
                      : 'ยังไม่มีไฟล์ในโฟลเดอร์นี้'}
                </p>
                <p className="text-xs text-[#747775]">
                  {searchQuery || selectedCategory !== 'all'
                    ? isEn
                      ? 'Try clearing your search or selecting All files.'
                      : 'ลองล้างคำค้นหาหรือเลือกดูไฟล์ทั้งหมด'
                    : isEn
                      ? 'Upload files from the GiveAway admin panel to publish them here.'
                      : 'ผู้ดูแลระบบสามารถอัปโหลดไฟล์ผ่านเมนูแอดมิน GiveAway ได้ทันที'}
                </p>
              </div>
            ) : viewMode === 'list' ? (
              <>
                {/* Mobile List View — never overflows horizontally; Download button always visible */}
                <div className="sm:hidden">
                  <div className="px-2 py-2 border-b border-[#E1E5EA] flex items-center justify-between gap-2 text-xs font-medium text-[#444746]">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1.5 py-1 hover:text-[#1F1F1F] cursor-pointer"
                    >
                      <span>{isEn ? 'Name' : 'ชื่อ'}</span>
                      {renderSortIcon('name')}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSort('sizeBytes')}
                      className="inline-flex items-center gap-1.5 py-1 hover:text-[#1F1F1F] cursor-pointer"
                    >
                      <span>{isEn ? 'File size' : 'ขนาดไฟล์'}</span>
                      {renderSortIcon('sizeBytes')}
                    </button>
                  </div>
                  <ul className="divide-y divide-[#EEF1F4]">
                    {visibleFiles.map((file) => {
                      const meta = getFileTypeMeta(file.category, file.ext);
                      const isSelected = selectedName === file.name;
                      const Icon = meta.Icon;

                      return (
                        <li
                          key={file.name}
                          onClick={() => setSelectedName(file.name)}
                          className={`px-2 py-3 transition-colors space-y-2.5 ${
                            isSelected ? 'bg-[#C2E7FF]/35' : 'active:bg-[#F0F4F9]'
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.tileBg}`}
                            >
                              <Icon
                                className={`w-5 h-5 ${meta.iconColor}`}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[14px] font-medium text-[#1F1F1F] leading-snug break-words">
                                {file.name}
                              </p>
                              <p className="text-[12px] text-[#5E5E5E] mt-0.5 tabular-nums">
                                {meta.label} · {formatFileSize(file.sizeBytes)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleCopy(`file-${file.name}`, folderShareUrl);
                              }}
                              title={isEn ? 'Copy link' : 'คัดลอกลิงก์ไฟล์'}
                              aria-label={`${isEn ? 'Copy link' : 'คัดลอกลิงก์'} ${file.name}`}
                              className="w-9 h-9 rounded-full hover:bg-[#DFE5EE] active:bg-[#D0D9E6] text-[#444746] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                            >
                              {copiedTarget === `file-${file.name}` ? (
                                <Check className="w-4 h-4 text-[#188038]" aria-hidden="true" />
                              ) : (
                                <Copy className="w-4 h-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>

                          <div className="flex items-center gap-2 pl-12">
                            <a
                              href={file.downloadUrl}
                              download={file.name}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`${isEn ? 'Download' : 'ดาวน์โหลด'} ${file.name}`}
                              className="inline-flex items-center justify-center gap-1.5 px-4 h-9 rounded-full bg-[#0B57D0] active:bg-[#0842A0] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{isEn ? 'Download' : 'ดาวน์โหลด'}</span>
                            </a>

                            {file.isPreviewableImage && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPreviewFile(file);
                                }}
                                aria-label={`${isEn ? 'Preview' : 'ดูตัวอย่าง'} ${file.name}`}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-full border border-[#C4C7C5] bg-white active:bg-[#F0F4F9] text-[#444746] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{isEn ? 'Preview' : 'ดูตัวอย่าง'}</span>
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Tablet / Desktop Drive Table */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full table-fixed text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E1E5EA] text-xs font-medium text-[#444746]">
                        <th className="py-2.5 pl-3 pr-3">
                          <button
                            type="button"
                            onClick={() => toggleSort('name')}
                            className="inline-flex items-center gap-1.5 hover:text-[#1F1F1F] cursor-pointer"
                          >
                            <span>{isEn ? 'Name' : 'ชื่อ'}</span>
                            {renderSortIcon('name')}
                          </button>
                        </th>
                        <th className="py-2.5 px-3 font-medium w-20">
                          {isEn ? 'Type' : 'ประเภท'}
                        </th>
                        <th className="py-2.5 px-3 hidden md:table-cell w-32">
                          <button
                            type="button"
                            onClick={() => toggleSort('modifiedAt')}
                            className="inline-flex items-center gap-1.5 hover:text-[#1F1F1F] cursor-pointer"
                          >
                            <span>{isEn ? 'Last modified' : 'แก้ไขล่าสุด'}</span>
                            {renderSortIcon('modifiedAt')}
                          </button>
                        </th>
                        <th className="py-2.5 px-3 w-24">
                          <button
                            type="button"
                            onClick={() => toggleSort('sizeBytes')}
                            className="inline-flex items-center gap-1.5 hover:text-[#1F1F1F] cursor-pointer"
                          >
                            <span>{isEn ? 'File size' : 'ขนาดไฟล์'}</span>
                            {renderSortIcon('sizeBytes')}
                          </button>
                        </th>
                        <th className="py-2.5 pl-3 pr-3 text-right font-medium w-32 lg:w-44">
                          <span className="sr-only">
                            {isEn ? 'Actions' : 'การทำงาน'}
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF1F4]">
                      {visibleFiles.map((file) => {
                        const meta = getFileTypeMeta(file.category, file.ext);
                        const isSelected = selectedName === file.name;
                        const Icon = meta.Icon;

                        return (
                          <tr
                            key={file.name}
                            onClick={() => setSelectedName(file.name)}
                            onDoubleClick={() => {
                              if (file.isPreviewableImage) setPreviewFile(file);
                            }}
                            className={`group transition-colors cursor-default ${
                              isSelected ? 'bg-[#C2E7FF]/45' : 'hover:bg-[#F0F4F9]'
                            }`}
                          >
                            <td className="py-2.5 pl-3 pr-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <Icon
                                  className={`w-5 h-5 shrink-0 ${meta.iconColor}`}
                                  aria-hidden="true"
                                />
                                <p
                                  title={file.name}
                                  className="text-[13.5px] font-medium text-[#1F1F1F] truncate min-w-0"
                                >
                                  {file.name}
                                </p>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-[13px] text-[#5E5E5E] whitespace-nowrap">
                              {meta.label}
                            </td>
                            <td className="py-2.5 px-3 text-[13px] text-[#5E5E5E] hidden md:table-cell tabular-nums whitespace-nowrap">
                              {formatDriveDate(file.modifiedAt, isEn)}
                            </td>
                            <td className="py-2.5 px-3 text-[13px] text-[#5E5E5E] tabular-nums whitespace-nowrap">
                              {formatFileSize(file.sizeBytes)}
                            </td>
                            <td className="py-2.5 pl-3 pr-2 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                {file.isPreviewableImage && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPreviewFile(file);
                                    }}
                                    title={isEn ? 'Preview' : 'ดูตัวอย่าง'}
                                    aria-label={`${isEn ? 'Preview' : 'ดูตัวอย่าง'} ${file.name}`}
                                    className="w-8 h-8 rounded-full hover:bg-[#DFE5EE] text-[#444746] flex items-center justify-center transition-colors cursor-pointer"
                                  >
                                    <Eye className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleCopy(`file-${file.name}`, folderShareUrl);
                                  }}
                                  title={isEn ? 'Copy link' : 'คัดลอกลิงก์ไฟล์'}
                                  aria-label={`${isEn ? 'Copy link' : 'คัดลอกลิงก์'} ${file.name}`}
                                  className="w-8 h-8 rounded-full hover:bg-[#DFE5EE] text-[#444746] flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  {copiedTarget === `file-${file.name}` ? (
                                    <Check className="w-4 h-4 text-[#188038]" aria-hidden="true" />
                                  ) : (
                                    <Copy className="w-4 h-4" aria-hidden="true" />
                                  )}
                                </button>
                                <a
                                  href={file.downloadUrl}
                                  download={file.name}
                                  onClick={(e) => e.stopPropagation()}
                                  title={isEn ? 'Download' : 'ดาวน์โหลด'}
                                  aria-label={`${isEn ? 'Download' : 'ดาวน์โหลด'} ${file.name}`}
                                  className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full hover:bg-[#D3E3FD] text-[#0B57D0] text-xs font-medium transition-colors"
                                >
                                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span className="hidden lg:inline">
                                    {isEn ? 'Download' : 'ดาวน์โหลด'}
                                  </span>
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {visibleFiles.map((file) => {
                  const meta = getFileTypeMeta(file.category, file.ext);
                  const isSelected = selectedName === file.name;
                  const Icon = meta.Icon;

                  return (
                    <article
                      key={file.name}
                      onClick={() => setSelectedName(file.name)}
                      onDoubleClick={() => {
                        if (file.isPreviewableImage) setPreviewFile(file);
                      }}
                      className={`rounded-xl p-2.5 flex flex-col gap-2 transition-colors ${
                        isSelected
                          ? 'bg-[#C2E7FF]/55 ring-1 ring-[#0B57D0]/30'
                          : 'bg-[#F0F4F9] hover:bg-[#E7EEF7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${meta.iconColor}`}
                            aria-hidden="true"
                          />
                          <p
                            title={file.name}
                            className="text-[13px] font-medium text-[#1F1F1F] truncate"
                          >
                            {file.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopy(`file-${file.name}`, folderShareUrl);
                            }}
                            title={isEn ? 'Copy link' : 'คัดลอกลิงก์'}
                            aria-label={`${isEn ? 'Copy link' : 'คัดลอกลิงก์'} ${file.name}`}
                            className="w-8 h-8 rounded-full hover:bg-white/80 text-[#444746] hover:text-[#0B57D0] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          >
                            {copiedTarget === `file-${file.name}` ? (
                              <Check className="w-4 h-4 text-[#188038]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                          <a
                            href={file.downloadUrl}
                            download={file.name}
                            onClick={(e) => e.stopPropagation()}
                            title={isEn ? 'Download' : 'ดาวน์โหลด'}
                            aria-label={`${isEn ? 'Download' : 'ดาวน์โหลด'} ${file.name}`}
                            className="w-8 h-8 rounded-full bg-[#D3E3FD]/70 hover:bg-[#D3E3FD] text-[#0B57D0] flex items-center justify-center shrink-0 transition-colors"
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                          </a>
                        </div>
                      </div>

                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-white border border-[#E1E5EA] flex items-center justify-center">
                        {file.isPreviewableImage ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewFile(file);
                            }}
                            className="w-full h-full cursor-pointer"
                          >
                            <img
                              src={file.previewUrl}
                              alt={file.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div
                            className={`w-full h-full flex flex-col items-center justify-center gap-2 ${meta.tileBg}`}
                          >
                            <Icon className={`w-10 h-10 ${meta.iconColor}`} aria-hidden="true" />
                            <span className="text-xs font-semibold tracking-wider text-[#444746]">
                              {meta.label}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="px-1 flex items-center justify-between text-[11px] text-[#5E5E5E] tabular-nums">
                        <span>{formatFileSize(file.sizeBytes)}</span>
                        <span>{formatDriveDate(file.modifiedAt, isEn)}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <footer className="px-4 sm:px-6 py-2.5 border-t border-[#EDF0F4] bg-[#FAFBFC] flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5E5E5E]">
            <span className="truncate min-w-0 max-w-full">
              {folderShareUrl} ·{' '}
              {isEn ? 'Free for personal fan use only' : 'แจกฟรีสำหรับพี่ๆ PRIZE เท่านั้น ห้ามจำหน่าย'}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsTermsOpen(true)}
                className="text-[#444746] hover:text-[#0B57D0] hover:underline font-medium cursor-pointer"
              >
                {isEn ? 'Terms & Conditions' : 'ข้อตกลงและเงื่อนไข'}
              </button>
              <button
                type="button"
                onClick={onNavigateHub}
                className="text-[#0B57D0] hover:underline font-medium cursor-pointer"
              >
                {isEn ? 'All GiveAway Folders' : 'ดูโฟลเดอร์ GiveAway ทั้งหมด'}
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Google Drive Style Preview Lightbox */}
      {previewFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewFile.name}
          onClick={() => setPreviewFile(null)}
          className="fixed inset-0 z-50 bg-[#111317]/92 flex flex-col"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4 text-white bg-gradient-to-b from-black/60 to-transparent"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ImageIcon className="w-5 h-5 text-[#F28B82] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{previewFile.name}</p>
                <p className="text-[11px] text-white/70 tabular-nums">
                  {previewFile.ext.toUpperCase()} · {formatFileSize(previewFile.sizeBytes)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={previewFile.downloadUrl}
                download={previewFile.name}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{isEn ? 'Download' : 'ดาวน์โหลด'}</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                aria-label={isEn ? 'Close preview' : 'ปิดหน้าต่างตัวอย่าง'}
                className="w-9 h-9 rounded-full hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center"
          >
            <img
              src={previewFile.previewUrl}
              alt={previewFile.name}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded shadow-2xl"
            />
          </div>
        </div>
      )}
      {/* Terms & Conditions Modal (shown on entering any GiveAway folder) */}
      {isTermsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="giveaway-terms-title"
          className="fixed inset-0 z-50 bg-[#111317]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-[#E1E5EA] shadow-[0_24px_60px_-16px_rgba(0,0,0,0.35)] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 pt-6 pb-4 border-b border-[#EDF0F4] flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#E8F0FE] text-[#0B57D0] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2
                    id="giveaway-terms-title"
                    className="text-lg font-semibold text-[#1F1F1F] leading-snug"
                  >
                    {isEn ? 'Terms & Conditions' : 'ข้อตกลงและเงื่อนไขการใช้งาน'}
                  </h2>
                  <p className="text-xs text-[#5E5E5E] mt-0.5 truncate">
                    PRIZE FOR DICE | GiveAway · {folderLabel}
                  </p>
                </div>
              </div>
              <img
                src={GIVEAWAY_LOGO_SRC}
                alt="PRIZE FOR DICE | GiveAway"
                className="hidden sm:block h-7 md:h-8 w-auto object-contain mix-blend-multiply opacity-85 shrink-0 mt-1"
              />
            </div>

            <div className="px-6 py-5 overflow-y-auto space-y-4 text-sm text-[#3C4043] leading-relaxed">
              <div className="rounded-xl bg-[#F0F4F9] border border-[#DCE5F0] px-4 py-3 text-[13.5px] font-medium text-[#1F1F1F]">
                {isEn
                  ? 'All giveaways are created and collected free of charge for PRIZE as a way to support DICE.'
                  : 'ของแจกทั้งหมดจัดทำและรวบรวมขึ้นเพื่อมอบให้พี่ๆ PRIZE โดยไม่มีค่าใช้จ่าย เพื่อเป็นส่วนหนึ่งในการสนับสนุนน้อง DICE'}
              </div>

              <ul className="space-y-2.5 text-[13.5px]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0B57D0] shrink-0" aria-hidden="true" />
                  <span>
                    {isEn ? (
                      <>
                        <strong className="text-[#1F1F1F]">Strictly no selling or commercial use:</strong> Do not sell, resell, auction, or use any file for commercial profit under any circumstances.
                      </>
                    ) : (
                      <>
                        <strong className="text-[#1F1F1F]">ห้ามจำหน่ายหรือใช้ในเชิงพาณิชย์:</strong> ไม่อนุญาตให้นำไฟล์ไปจำหน่าย ขายต่อ หรือแสวงหาผลกำไรในทุกกรณี
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0B57D0] shrink-0" aria-hidden="true" />
                  <span>
                    {isEn ? (
                      <>
                        <strong className="text-[#1F1F1F]">Personal use only:</strong> You are welcome to download, print, save, and share these files freely with fellow PRIZE.
                      </>
                    ) : (
                      <>
                        <strong className="text-[#1F1F1F]">สำหรับใช้งานส่วนตัวเท่านั้น:</strong> สามารถดาวน์โหลด บันทึก พิมพ์เก็บไว้ใช้เอง หรือส่งต่อให้พี่ๆ PRIZE ด้วยกันได้โดยไม่มีค่าใช้จ่าย
                      </>
                    )}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0B57D0] shrink-0" aria-hidden="true" />
                  <span>
                    {isEn ? (
                      <>
                        <strong className="text-[#1F1F1F]">Keep credits intact:</strong> Please do not remove, crop out, or alter creator credits when sharing.
                      </>
                    ) : (
                      <>
                        <strong className="text-[#1F1F1F]">กรุณาไม่ลบหรือตัดเครดิต:</strong> หากนำไปแชร์ต่อ โปรดคงเครดิตผู้จัดทำและแหล่งที่มาไว้ครบถ้วน
                      </>
                    )}
                  </span>
                </li>
              </ul>

              <p className="text-xs text-[#5E5E5E]">
                {isEn
                  ? 'By entering this folder, you agree to respect these terms and help keep our fan space warm and respectful for everyone.'
                  : 'เมื่อกดเข้าใช้งาน ถือว่ายอมรับข้อตกลงดังกล่าว เพื่อให้พื้นที่แบ่งปันของพี่ๆ PRIZE น่าอยู่ไปด้วยกัน'}
              </p>
            </div>

            <div className="px-6 py-4 bg-[#FAFBFC] border-t border-[#EDF0F4] flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onNavigateHub}
                className="px-4 h-10 rounded-full hover:bg-[#E8EDF3] text-[#444746] text-xs font-medium transition-colors cursor-pointer"
              >
                {isEn ? 'Back to GiveAway' : 'กลับหน้า GiveAway'}
              </button>
              <button
                type="button"
                onClick={() => setIsTermsOpen(false)}
                className="px-6 h-10 rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {isEn ? 'I Understand & Continue' : 'รับทราบและเข้าใช้งาน'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
