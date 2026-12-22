import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Globe,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { cmsStore } from '../services/cmsStore';
import { FanbaseChannelKind, FanbaseEntry } from '../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl } from '../utils/assetUrl';

interface FanbasePageProps {
  onNavigate: (path: string) => void;
}

function ChannelIcon({ kind }: { kind: FanbaseChannelKind }) {
  if (kind === 'line') return <MessageCircle className="w-4 h-4 shrink-0" />;
  if (kind === 'hub') return <Globe className="w-3.5 h-3.5 shrink-0" />;
  return <ExternalLink className="w-3.5 h-3.5 shrink-0" />;
}

export function FanbasePage({ onNavigate }: FanbasePageProps) {
  const { isEn } = useLanguage();
  const [fanbases, setFanbases] = useState<FanbaseEntry[]>(() => cmsStore.getFanbases());
  const [selectedEntry, setSelectedEntry] = useState<FanbaseEntry | null>(null);

  useEffect(() => {
    const sync = () => setFanbases(cmsStore.getFanbases());
    window.addEventListener('pfd-cms-updated', sync);
    return () => window.removeEventListener('pfd-cms-updated', sync);
  }, []);

  useEffect(() => {
    if (!selectedEntry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEntry(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEntry]);

  const { memberFanbases, supportThFanbases, internationalFanbases } = useMemo(() => {
    const visible = fanbases
      .filter((entry) => entry.isVisible !== false)
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    return {
      memberFanbases: visible.filter((e) => e.group === 'member'),
      supportThFanbases: visible.filter((e) => e.group === 'support_th'),
      internationalFanbases: visible.filter((e) => e.group === 'international'),
    };
  }, [fanbases]);

  const renderCard = (entry: FanbaseEntry) => {
    const optimizedLogo = resolveOptimizedImageUrl(entry.fanbaseImage, 400);
    const directLogo = resolveAppAssetUrl(entry.fanbaseImage);
    const fallbackMember = entry.memberFallbackPhoto
      ? resolveAppAssetUrl(entry.memberFallbackPhoto)
      : '';
    const imgScale = Math.max(0.6, Math.min(1.8, (entry.imageScale ?? 100) / 100));

    return (
      <article
        key={entry.id}
        className="min-w-0 rounded-2xl bg-white/72 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_16px_38px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-2.5 sm:p-5 flex flex-col justify-between gap-2.5 sm:gap-3.5 transition-[transform,border-color,box-shadow] duration-300 ease-[var(--pfd-ease)] hover:-translate-y-0.5 hover:border-[#6D4AFF]/35"
      >
        {/* Photo + Name */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => setSelectedEntry(entry)}
            aria-label={`${isEn ? 'View image' : 'ดูรูป'} ${entry.fanbaseName}`}
            className="w-12 h-12 sm:w-[72px] sm:h-[72px] rounded-xl sm:rounded-2xl overflow-hidden bg-[#F5F3FA] dark:bg-[#1E1A2E] border border-[#E7E3F0] dark:border-[#2F2947] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D4AFF]"
          >
            <img
              src={optimizedLogo}
              alt={entry.fanbaseName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              style={imgScale !== 1 ? { transform: `scale(${imgScale})` } : undefined}
              onError={(e) => {
                const img = e.currentTarget;
                if (img.dataset.step === undefined && directLogo && img.src !== directLogo) {
                  img.dataset.step = '1';
                  img.src = directLogo;
                } else if (img.dataset.step !== '2' && fallbackMember) {
                  img.dataset.step = '2';
                  img.src = fallbackMember;
                }
              }}
              className={`w-full h-full transition-transform duration-300 ${
                entry.fanbaseImage.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png')
                  ? 'object-contain p-1 sm:p-1.5 dark:invert'
                  : 'object-cover'
              }`}
            />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-xs text-[#5B576C] dark:text-[#B4AFC9]">
              <span className="font-medium truncate">{isEn ? entry.subtitleEn : entry.subtitleTh}</span>
              {entry.unit && (
                <>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      entry.unit === 'DICERED'
                        ? 'font-semibold text-rose-600 dark:text-rose-300'
                        : 'font-semibold text-sky-600 dark:text-sky-300'
                    }
                  >
                    {entry.unit}
                  </span>
                </>
              )}
            </div>
            <h3 className="text-xs sm:text-lg font-bold text-[#181620] dark:text-[#F4F3F8] leading-snug break-words line-clamp-2 mt-0.5">
              {entry.fanbaseName}
            </h3>
          </div>
        </div>

        {/* Primary Links */}
        <div className={`grid gap-1.5 sm:gap-2 ${entry.lineLink ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          <a
            href={entry.xLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 sm:h-10 px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-[#181620] hover:bg-[#2C293B] dark:bg-[#EFEAFF] dark:hover:bg-white text-white dark:text-[#16141F] flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap min-w-0"
          >
            <span className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="font-bold shrink-0">𝕏</span>
              <span className="truncate">{entry.xLink.handle}</span>
            </span>
            <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 opacity-75" />
          </a>

          {entry.lineLink && (
            <a
              href={entry.lineLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-8 sm:h-10 px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-[#EFFCF3] hover:bg-[#E1F9E9] dark:bg-[#112B1C] dark:hover:bg-[#163825] border border-[#BBEFD0] dark:border-[#1E5635] text-[#057A3B] dark:text-[#7EF0AE] flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap min-w-0"
            >
              <span className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">OpenChat</span>
              </span>
              <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 opacity-75" />
            </a>
          )}
        </div>

        {/* Extra Links (only shown when present) */}
        {entry.extraLinks && entry.extraLinks.length > 0 && (
          <div className="pt-2 sm:pt-2.5 border-t border-[#F0EDF6] dark:border-[#242034] flex flex-wrap gap-x-2.5 sm:gap-x-4 gap-y-1 sm:gap-y-1.5">
            {entry.extraLinks.map((link, idx) => (
              <a
                key={`${link.url}-${idx}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 sm:gap-1.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium text-[#55506A] dark:text-[#C4BFD6] hover:text-[#5B3DF5] dark:hover:text-[#B9A7FF] transition-colors min-w-0"
              >
                <ChannelIcon kind={link.kind} />
                <span className="truncate">{link.label}</span>
                <ArrowUpRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 opacity-60 shrink-0" />
              </a>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="w-full min-h-screen bg-transparent text-[#1D1B24] dark:text-[#F4F3F8]">
      {/* Simple Header */}
      <header className="pt-20 sm:pt-28 pb-7 sm:pb-9 bg-white/64 dark:bg-[#12101A]/68 backdrop-blur-xl backdrop-saturate-150 border-b border-white/65 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-2">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#181620] dark:text-[#F4F3F8] [text-wrap:balance]">
            {isEn ? 'DICE Fanbase Directory' : 'ทำเนียบบ้านแฟนเบส DICE'}
          </h1>
          <p className="text-sm sm:text-base text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
            {isEn
              ? 'Official fanbases for all 10 DICE members, Thai fan support teams, and international fanbases.'
              : 'รวมช่องทางติดตามบ้านแฟนเบสสมาชิกทั้ง 10 คน ทีมซัพพอร์ตในไทย และบ้านแฟนเบสต่างประเทศ'}
          </p>
        </div>
      </header>

      {/* Clean Single-Flow Directory */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-11 space-y-12">
        {memberFanbases.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#181620] dark:text-[#F4F3F8] pb-2 border-b border-[#ECE8F4] dark:border-[#241F36]">
              {isEn ? 'DICE Member Fanbases' : 'บ้านแฟนเบสสมาชิกทั้ง 10 คน'}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {memberFanbases.map(renderCard)}
            </div>
          </section>
        )}

        {supportThFanbases.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#181620] dark:text-[#F4F3F8] pb-2 border-b border-[#ECE8F4] dark:border-[#241F36]">
              Other DICE FAN SUPPORT TH
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
              {supportThFanbases.map(renderCard)}
            </div>
          </section>
        )}

        {internationalFanbases.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#181620] dark:text-[#F4F3F8] pb-2 border-b border-[#ECE8F4] dark:border-[#241F36]">
              DICE FANBASE INTERNATIONAL
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {internationalFanbases.map(renderCard)}
            </div>
          </section>
        )}

        {/* Simple Footer Actions */}
        <section className="pt-4 border-t border-[#ECE8F4] dark:border-[#241F36] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
            {isEn
              ? 'Want to add or update a fanbase link? Contact our team anytime.'
              : 'ต้องการเพิ่มหรืออัปเดตข้อมูลบ้านแฟนเบส สามารถแจ้งทีมงานได้เลยครับ'}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4930A8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Contact Team' : 'ติดต่อส่งข้อมูล'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/prize-guide')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#1A1628] border border-[#E2DDF0] dark:border-[#322B4E] text-xs sm:text-sm font-semibold text-[#3B3849] dark:text-[#E5E2F2] hover:border-[#6D4AFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{isEn ? "Back to P'PRIZE Guide" : 'กลับไปคู่มือพี่ไพรซ์'}</span>
            </button>
          </div>
        </section>
      </main>

      {/* Clean Image Lightbox Preview */}
      {selectedEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedEntry.fanbaseName}
          onClick={() => setSelectedEntry(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white/84 dark:bg-[#15131E]/86 backdrop-blur-2xl backdrop-saturate-150 border border-white/75 dark:border-white/15 overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#ECE8F4] dark:border-[#242034]">
              <div className="min-w-0 pr-3">
                <p className="text-sm font-bold text-[#181620] dark:text-[#F4F3F8] truncate">
                  {selectedEntry.fanbaseName}
                </p>
                <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9]">
                  {isEn ? selectedEntry.subtitleEn : selectedEntry.subtitleTh}
                  {selectedEntry.unit ? ` · ${selectedEntry.unit}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                aria-label={isEn ? 'Close preview' : 'ปิดหน้าต่าง'}
                className="p-2 rounded-lg text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#181620] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-square w-full bg-[#F4F1FC] dark:bg-[#1F1A33] p-6 flex items-center justify-center">
              <img
                src={resolveOptimizedImageUrl(selectedEntry.fanbaseImage, 800)}
                alt={selectedEntry.fanbaseName}
                referrerPolicy="no-referrer"
                style={
                  selectedEntry.imageScale && selectedEntry.imageScale !== 100
                    ? { transform: `scale(${Math.max(0.6, Math.min(1.8, selectedEntry.imageScale / 100))})` }
                    : undefined
                }
                className="w-full h-full object-contain dark:invert"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
