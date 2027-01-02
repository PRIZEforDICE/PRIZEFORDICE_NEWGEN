import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  FolderOpen,
  Gift,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { subscribeGiveAwaySync } from '../utils/giveawaySync';

export interface GiveawayFolderSummary {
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
  totalFiles: number;
  totalSizeBytes: number;
  updatedAt: string | null;
}

interface GiveAwayHubPageProps {
  onNavigate: (path: string) => void;
}

const ACCENT_STYLES: Record<
  NonNullable<GiveawayFolderSummary['accent']>,
  {
    topRule: string;
    iconBox: string;
    surface: string;
    text: string;
    cta: string;
  }
> = {
  blue: {
    topRule: 'bg-gradient-to-r from-[#0B57D0] via-[#1A73E8] to-[#7CACF8]',
    iconBox: 'bg-[#0B57D0] text-white dark:bg-[#7CACF8] dark:text-[#0B192C]',
    surface:
      'bg-[#FAFCFF] dark:bg-[#0F1926] border-[#CFE0F5] dark:border-[#243954] group-hover:border-[#0B57D0]/55 dark:group-hover:border-[#7CACF8]/55',
    text: 'text-[#0B57D0] dark:text-[#8AB4F8]',
    cta: 'bg-[#0B57D0] hover:bg-[#0842A0] text-white dark:bg-[#7CACF8] dark:hover:bg-[#97C0FA] dark:text-[#0B192C]',
  },
  forest: {
    topRule: 'bg-gradient-to-r from-[#4930A8] via-[#2F614D] to-[#C6A45C]',
    iconBox: 'bg-[#4930A8] text-[#F5EFE2] dark:bg-[#B9A7FF] dark:text-[#161322]',
    surface:
      'bg-[#FAFDFB] dark:bg-[#101C17] border-[#CFDCD4] dark:border-[#243C32] group-hover:border-[#4930A8]/55 dark:group-hover:border-[#B9A7FF]/55',
    text: 'text-[#4930A8] dark:text-[#B9A7FF]',
    cta: 'bg-[#4930A8] hover:bg-[#241E3B] text-[#FAF5EB] dark:bg-[#B9A7FF] dark:hover:bg-[#E8D09E] dark:text-[#161322]',
  },
  crimson: {
    topRule: 'bg-gradient-to-r from-[#6D4AFF] via-[#C44550] to-[#B9A7FF]',
    iconBox: 'bg-[#6D4AFF] text-white dark:bg-[#C94853] dark:text-white',
    surface:
      'bg-[#FFFCFB] dark:bg-[#1C1213] border-[#E8D5D2] dark:border-[#3F2629] group-hover:border-[#6D4AFF]/55 dark:group-hover:border-[#E5989B]/55',
    text: 'text-[#6D4AFF] dark:text-[#E8A0A6]',
    cta: 'bg-[#6D4AFF] hover:bg-[#5734E6] text-white dark:bg-[#C94853] dark:hover:bg-[#B43C46] dark:text-white',
  },
  gold: {
    topRule: 'bg-gradient-to-r from-[#9E782D] via-[#C6A45C] to-[#E9D199]',
    iconBox: 'bg-[#9E782D] text-white dark:bg-[#B9A7FF] dark:text-[#231B0E]',
    surface:
      'bg-[#FFFDF7] dark:bg-[#1A1610] border-[#E6DAC0] dark:border-[#3E3321] group-hover:border-[#9E782D]/55 dark:group-hover:border-[#B9A7FF]/55',
    text: 'text-[#8C6923] dark:text-[#B9A7FF]',
    cta: 'bg-[#8C6923] hover:bg-[#73551B] text-white dark:bg-[#B9A7FF] dark:hover:bg-[#E8D09E] dark:text-[#231B0E]',
  },
  slate: {
    topRule: 'bg-gradient-to-r from-[#334155] via-[#475569] to-[#94A3B8]',
    iconBox: 'bg-[#334155] text-white dark:bg-[#CBD5E1] dark:text-[#0F172A]',
    surface:
      'bg-[#F9FAFB] dark:bg-[#12161D] border-[#D7DDE6] dark:border-[#2A3342] group-hover:border-[#334155]/55 dark:group-hover:border-[#CBD5E1]/55',
    text: 'text-[#334155] dark:text-[#CBD5E1]',
    cta: 'bg-[#334155] hover:bg-[#1E293B] text-white dark:bg-[#CBD5E1] dark:hover:bg-[#E2E8F0] dark:text-[#0F172A]',
  },
};

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb >= 100 ? 0 : 2)} MB`;
}

function formatDate(iso: string | null, isEn: boolean): string {
  if (!iso) return isEn ? 'No files yet' : 'ยังไม่มีไฟล์';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function GiveAwayHubPage({ onNavigate }: GiveAwayHubPageProps) {
  const { isEn } = useLanguage();
  const [folders, setFolders] = useState<GiveawayFolderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadFolders = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent === true;
    if (!silent) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const res = await fetch('/backend/giveaways', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { folders?: GiveawayFolderSummary[] };
      setError(null);
      setFolders(Array.isArray(data.folders) ? data.folders : []);
    } catch {
      if (!silent) {
        setError(
          isEn
            ? 'Could not load the GiveAway folders right now.'
            : 'ไม่สามารถโหลดรายการโฟลเดอร์ GiveAway ได้ในขณะนี้'
        );
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadFolders();
  }, [loadFolders]);

  useEffect(() => {
    return subscribeGiveAwaySync(() => {
      void loadFolders({ silent: true });
    });
  }, [loadFolders]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter(
      (f) =>
        f.titleTh.toLowerCase().includes(q) ||
        f.titleEn.toLowerCase().includes(q) ||
        f.descriptionTh.toLowerCase().includes(q) ||
        f.descriptionEn.toLowerCase().includes(q) ||
        f.slug.toLowerCase().includes(q)
    );
  }, [folders, searchQuery]);

  const totalFiles = useMemo(
    () => folders.reduce((sum, f) => sum + (f.totalFiles || 0), 0),
    [folders]
  );

  return (
    <section className="pt-28 sm:pt-36 pb-20 sm:pb-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Clean Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
              <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'PRIZE SPACE · GIVEAWAY' : 'พื้นที่พี่ไพรซ์ · GIVEAWAY'}</span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
              {isEn ? 'GiveAway Downloads' : 'คลังแจกไฟล์ GiveAway'}
            </h1>
            <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#CFC4B4] leading-[1.7] max-w-[60ch]">
              {isEn
                ? 'Choose a folder below to browse previews and download files prepared for P’PRIZE.'
                : 'เลือกหมวดหรือโฟลเดอร์ที่ต้องการดาวน์โหลดด้านล่าง แต่ละโฟลเดอร์จะเปิดเป็นหน้ารวมไฟล์แบบ Drive ให้ดูตัวอย่างและโหลดได้สะดวก'}
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6E6053] dark:text-[#B4A897] tabular-nums">
            <span>
              {folders.length} {isEn ? 'folders' : 'โฟลเดอร์'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalFiles} {isEn ? 'files' : 'ไฟล์'}
            </span>
            <button
              type="button"
              onClick={() => void loadFolders()}
              disabled={isLoading}
              aria-label={isEn ? 'Refresh' : 'รีเฟรช'}
              className="p-2 rounded-xl border border-[#CEC9DE] dark:border-[#322952] hover:border-[#6D4AFF] dark:hover:border-[#B9A7FF] text-[#22212A] dark:text-[#F4F3F8] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        {/* Search bar when there are multiple folders */}
        {folders.length > 2 && (
          <label className="relative block max-w-md">
            <span className="sr-only">
              {isEn ? 'Search giveaway folders' : 'ค้นหาโฟลเดอร์ GiveAway'}
            </span>
            <Search
              className="w-4 h-4 text-[#7A6B5C] dark:text-[#B4A897] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn ? 'Search giveaway folders...' : 'ค้นหาชื่อชุดไฟล์หรือโฟลเดอร์...'
              }
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#131F1A] border border-[#CEC9DE] dark:border-[#282438] focus:border-[#6D4AFF] dark:focus:border-[#B9A7FF] focus:outline-none text-sm text-[#22212A] dark:text-[#F4F3F8] placeholder:text-[#8E7F70]"
            />
          </label>
        )}

        {/* Content States */}
        {isLoading ? (
          <div className="py-16 text-center text-sm text-[#6E6053] dark:text-[#B4A897]">
            {isEn ? 'Loading folders...' : 'กำลังโหลดรายการโฟลเดอร์...'}
          </div>
        ) : error ? (
          <div className="py-12 px-6 rounded-2xl border border-[#E8D5D2] dark:border-[#3F2629] bg-[#FFFCFB] dark:bg-[#1C1213] text-center space-y-3">
            <p className="text-sm text-[#6D4AFF] dark:text-[#E8A0A6]">{error}</p>
            <button
              type="button"
              onClick={() => void loadFolders()}
              className="px-5 py-2 min-h-[40px] rounded-xl bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
            >
              {isEn ? 'Try again' : 'ลองใหม่'}
            </button>
          </div>
        ) : filteredFolders.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl border border-[#E6E3EF] dark:border-[#282438] bg-[#FFFFFF] dark:bg-[#131F1A] text-center space-y-2">
            <FolderOpen
              className="w-10 h-10 mx-auto text-[#8A7A6B] dark:text-[#A99E8E]"
              aria-hidden="true"
            />
            <p className="text-base font-semibold text-[#22212A] dark:text-[#F4F3F8]">
              {searchQuery
                ? isEn
                  ? 'No matching folders'
                  : 'ไม่พบโฟลเดอร์ที่ตรงกับคำค้นหา'
                : isEn
                  ? 'No giveaways available yet'
                  : 'ยังไม่มีรายการแจกไฟล์ในตอนนี้'}
            </p>
            <p className="text-xs sm:text-sm text-[#6E6053] dark:text-[#B4A897]">
              {isEn
                ? 'Please check back soon for new fan-made downloads.'
                : 'โปรดกลับมาติดตามรายการแจกไฟล์ใหม่ ๆ เร็ว ๆ นี้ครับ'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7 items-stretch">
            {filteredFolders.map((folder, idx) => {
              const accent = ACCENT_STYLES[folder.accent ?? 'blue'] ?? ACCENT_STYLES.blue;
              const title = isEn ? folder.titleEn || folder.titleTh : folder.titleTh || folder.titleEn;
              const desc = isEn
                ? folder.descriptionEn || folder.descriptionTh
                : folder.descriptionTh || folder.descriptionEn;
              const badge = isEn ? folder.badgeEn || folder.badgeTh : folder.badgeTh || folder.badgeEn;
              const href = `/GiveAway/${folder.slug}`;
              const isCalendar = folder.slug.toLowerCase().includes('calendar');
              const Icon = isCalendar ? Calendar : FolderOpen;

              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onNavigate(href)}
                  className="group block w-full h-full text-left rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D4AFF] dark:focus-visible:outline-[#B9A7FF]"
                >
                  <article
                    className={`h-full flex flex-col overflow-hidden rounded-2xl border transition-[transform,border-color,box-shadow] duration-200 group-hover:-translate-y-0.5 shadow-[0_12px_30px_-20px_rgba(36,28,24,0.22)] dark:shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] ${accent.surface}`}
                  >
                    <div aria-hidden="true" className={`h-1 w-full shrink-0 ${accent.topRule}`} />

                    <div className="flex-1 flex flex-col p-6 sm:p-7 gap-5">
                      <div className="flex items-start justify-between gap-4">
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${accent.iconBox}`}
                        >
                          <Icon className="w-6 h-6" aria-hidden="true" />
                        </div>

                        <p
                          className={`text-xs font-semibold tabular-nums ${accent.text}`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                          {badge ? ` · ${badge}` : ''}
                        </p>
                      </div>

                      <div className="space-y-2 flex-1">
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
                          {title}
                        </h2>
                        <p className="text-sm text-[#4F433B] dark:text-[#D5CABB] leading-[1.7] max-w-[54ch]">
                          {desc}
                        </p>
                      </div>

                      <div className="pt-4 mt-auto border-t border-[#22212A]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-[#6E6053] dark:text-[#B4A897] tabular-nums flex items-center gap-2">
                          <span>
                            {folder.totalFiles} {isEn ? 'files' : 'ไฟล์'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatFileSize(folder.totalSizeBytes)}</span>
                          <span aria-hidden="true" className="hidden sm:inline">
                            ·
                          </span>
                          <span className="hidden sm:inline">
                            {formatDate(folder.updatedAt, isEn)}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${accent.cta}`}
                        >
                          <span>{isEn ? 'Open folder' : 'เปิดโฟลเดอร์'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </article>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
