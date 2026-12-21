import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Mail,
  Megaphone,
  Music,
  PlayCircle,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { artistMembers as defaultArtistMembers } from '../data/artists';
import { workItems as defaultWorkItems } from '../data/works';
import { cmsStore } from '../services/cmsStore';
import { ArtistMember, WorkItem } from '../types/cms';

interface FanchantPageProps {
  onNavigate: (path: string) => void;
}

type FilterKey = 'all' | 'dice' | 'possibilities' | 'single2' | 'diceblue' | 'dicered';
type CallMode = 'th' | 'en' | 'both';
type FontSizeKey = 'sm' | 'md' | 'lg';

interface SavedChantState {
  notes: Record<string, string>;
  practiced: Record<string, boolean>;
}

const STORAGE_KEY = 'pfd_fanchant_practice_v1';

const THAI_NICKNAMES: Record<string, string> = {
  'mem-min': 'มิน',
  'mem-alex': 'อเล็กซ์',
  'mem-jay': 'เจย์',
  'mem-apo': 'อาโป',
  'mem-jisang': 'จีซัง',
  'mem-obo': 'โอโบ',
  'mem-cheese': 'ชีส',
  'mem-maddoc': 'แมดดอค',
  'mem-otto': 'อ๊อตโต้',
  'mem-frame': 'เฟรม',
};

const EN_STAGE_NAMES: Record<string, string> = {
  'mem-min': 'MIN',
  'mem-alex': 'ALEX',
  'mem-jay': 'JAY',
  'mem-apo': 'APO',
  'mem-jisang': 'JISANG',
  'mem-obo': 'OBO',
  'mem-cheese': 'CHEESE',
  'mem-maddoc': 'MADDOC',
  'mem-otto': 'OTTO',
  'mem-frame': 'FRAME',
};

function readSavedState(): SavedChantState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { notes: {}, practiced: {} };
    const parsed = JSON.parse(raw) as Partial<SavedChantState>;
    return {
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      practiced: parsed.practiced && typeof parsed.practiced === 'object' ? parsed.practiced : {},
    };
  } catch {
    return { notes: {}, practiced: {} };
  }
}

function getSongUnit(song: WorkItem): 'DICE' | 'DICEBLUE' | 'DICERED' {
  const hay = `${song.relatedArtist || ''} ${song.subtitle || ''}`.toUpperCase();
  if (hay.includes('DICEBLUE')) return 'DICEBLUE';
  if (hay.includes('DICERED')) return 'DICERED';
  return 'DICE';
}

function getSongGroup(song: WorkItem): Exclude<FilterKey, 'all'> {
  const unit = getSongUnit(song);
  if (unit === 'DICEBLUE') return 'diceblue';
  if (unit === 'DICERED') return 'dicered';
  const sub = `${song.subtitle || ''} ${(song.credits || []).join(' ')}`.toUpperCase();
  if (sub.includes('SINGLE ALBUM 2')) return 'single2';
  if (sub.includes('POSSIBILITIES')) return 'possibilities';
  return 'dice';
}

function getSongAlbumLabel(song: WorkItem): string {
  const group = getSongGroup(song);
  if (group === 'possibilities') return 'POSSIBILITIES';
  if (group === 'single2') return '1st Single Album 2';
  if (group === 'diceblue') return 'DICEBLUE Unit';
  if (group === 'dicered') return 'DICERED Unit';
  return 'DICE';
}

function formatMemberLabel(member: ArtistMember, mode: CallMode): string {
  const th = THAI_NICKNAMES[member.id] || member.stageName;
  const en = EN_STAGE_NAMES[member.id] || member.stageName.replace(/\s*\(.*\)\s*/, '');
  if (mode === 'th') return th;
  if (mode === 'en') return en;
  return `${en} (${th})`;
}

export function FanchantPage({ onNavigate }: FanchantPageProps) {
  const { isEn } = useLanguage();
  const [works, setWorks] = useState<WorkItem[]>(() => {
    const loaded = cmsStore.getWorks();
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : defaultWorkItems;
  });
  const [members, setMembers] = useState<ArtistMember[]>(() => {
    const loaded = cmsStore.getArtists();
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : defaultArtistMembers;
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [callMode, setCallMode] = useState<CallMode>(isEn ? 'en' : 'th');
  const [fontSize, setFontSize] = useState<FontSizeKey>('md');
  const [expandedId, setExpandedId] = useState<string | null>('work-song-1');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedChantState>(() =>
    typeof window !== 'undefined' ? readSavedState() : { notes: {}, practiced: {} }
  );

  useEffect(() => {
    const sync = () => {
      const loadedWorks = cmsStore.getWorks();
      if (Array.isArray(loadedWorks) && loadedWorks.length > 0) setWorks(loadedWorks);
      const loadedMembers = cmsStore.getArtists();
      if (Array.isArray(loadedMembers) && loadedMembers.length > 0) setMembers(loadedMembers);
    };
    window.addEventListener('pfd-cms-updated', sync);
    return () => window.removeEventListener('pfd-cms-updated', sync);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Ignore storage quota errors
    }
  }, [saved]);

  useEffect(() => {
    if (!copiedKey) return;
    const t = window.setTimeout(() => setCopiedKey(null), 1800);
    return () => window.clearTimeout(t);
  }, [copiedKey]);

  const orderedMembers = useMemo(() => {
    return [...members].sort((a, b) => (a.signatureNumber ?? 99) - (b.signatureNumber ?? 99));
  }, [members]);

  const diceblueMembers = useMemo(
    () => orderedMembers.filter((m) => m.unit === 'DICEBLUE'),
    [orderedMembers]
  );

  const diceredMembers = useMemo(
    () => orderedMembers.filter((m) => m.unit === 'DICERED'),
    [orderedMembers]
  );

  const songs = useMemo(() => {
    return works.filter((item) => item.categorySlug === 'music');
  }, [works]);

  const filteredSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return songs.filter((song) => {
      const unit = getSongUnit(song);
      const group = getSongGroup(song);
      if (filter === 'dice' && unit !== 'DICE') return false;
      if (filter === 'possibilities' && group !== 'possibilities') return false;
      if (filter === 'single2' && group !== 'single2') return false;
      if (filter === 'diceblue' && group !== 'diceblue') return false;
      if (filter === 'dicered' && group !== 'dicered') return false;
      if (!q) return true;
      const hay = `${song.title} ${song.subtitle} ${song.relatedArtist} ${getSongAlbumLabel(song)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [songs, query, filter]);

  const practicedCount = useMemo(
    () => songs.filter((s) => Boolean(saved.practiced[s.id])).length,
    [songs, saved.practiced]
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedKey(key);
    }
  };

  const buildCallOrderText = (list: ArtistMember[], prefix?: string) => {
    const names = list.map((m) => formatMemberLabel(m, callMode)).join(' · ');
    return prefix ? `${prefix}: ${names}` : names;
  };

  const updateNote = (songId: string, value: string) => {
    setSaved((prev) => ({
      ...prev,
      notes: { ...prev.notes, [songId]: value },
    }));
  };

  const togglePracticed = (songId: string) => {
    setSaved((prev) => ({
      ...prev,
      practiced: { ...prev.practiced, [songId]: !prev.practiced[songId] },
    }));
  };

  const clearNote = (songId: string) => {
    setSaved((prev) => {
      const nextNotes = { ...prev.notes };
      delete nextNotes[songId];
      return { ...prev, notes: nextNotes };
    });
  };

  const filterTabs: { key: FilterKey; label: string }[] = [
    { key: 'all', label: isEn ? `All (${songs.length})` : `ทั้งหมด (${songs.length})` },
    { key: 'dice', label: isEn ? 'DICE (10 Members)' : 'DICE (10 คน)' },
    { key: 'possibilities', label: 'POSSIBILITIES' },
    { key: 'single2', label: 'Single Album 2' },
    { key: 'diceblue', label: 'DICEBLUE' },
    { key: 'dicered', label: 'DICERED' },
  ];

  const noteTextSizeClass =
    fontSize === 'lg' ? 'text-base sm:text-lg leading-[1.85]' : fontSize === 'sm' ? 'text-xs sm:text-sm leading-[1.65]' : 'text-sm sm:text-[15px] leading-[1.75]';

  return (
    <div className="w-full min-h-screen bg-transparent text-[#1D1B24] dark:text-[#F4F3F8]">
      {/* Page Header */}
      <header className="pt-20 sm:pt-28 pb-7 sm:pb-9 bg-white/64 dark:bg-[#12101A]/68 backdrop-blur-xl backdrop-saturate-150 border-b border-white/65 dark:border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B3DF5] dark:text-[#B9A7FF]">
            <Megaphone className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'PRIZE SPACE · CHEERING GUIDE' : 'พื้นที่พี่ไพรซ์ · คู่มือส่งเสียงเชียร์'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#181620] dark:text-[#F4F3F8] [text-wrap:balance]">
            {isEn ? 'DICE Fanchant Guide' : 'แฟนชานท์ DICE'}
          </h1>
          <p className="text-sm sm:text-base text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
            {isEn
              ? 'Reference the official 10-member and unit call order, jump to cheering guide videos, and save your own chant practice notes per song right on your device.'
              : 'รวมลำดับการเรียกชื่อสมาชิกทั้ง 10 คนและยูนิต DICEBLUE / DICERED พร้อมทางลัดค้นหาคลิปซ้อมและพื้นที่จดโน้ตฝึกแฟนชานท์รายเพลงที่เก็บไว้บนเครื่องของคุณ'}
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-11 space-y-8 sm:space-y-10">
        {/* Member Call-Order Card */}
        <section className="rounded-3xl bg-white/72 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 shadow-[0_16px_38px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_16px_38px_-18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#181620] dark:text-[#F4F3F8]">
                <Users className="w-5 h-5 text-[#5B3DF5] dark:text-[#B9A7FF] shrink-0" />
                <h2 className="text-lg sm:text-xl font-bold">
                  {isEn ? 'Member Call Order (10 Members)' : 'ลำดับการเรียกชื่อสมาชิก (10 คน)'}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn
                  ? 'Standard chant roll-call order across DICE stages and fan concerts.'
                  : 'ลำดับชื่อสมาชิกทั้ง 10 คนสำหรับฝึกท่องและเรียกชื่อเชียร์บนสเตจ'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex rounded-xl bg-[#F4F1FC] dark:bg-[#1F1A33] p-1 border border-[#E7E3F0] dark:border-[#2F2947]">
                {([
                  { key: 'th', label: 'ไทย' },
                  { key: 'en', label: 'EN' },
                  { key: 'both', label: isEn ? 'Both' : 'คู่' },
                ] as { key: CallMode; label: string }[]).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCallMode(opt.key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      callMode === opt.key
                        ? 'bg-white dark:bg-[#2E2747] text-[#5B3DF5] dark:text-[#CFC2FF] shadow-xs'
                        : 'text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#181620] dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy('call-all', buildCallOrderText(orderedMembers, 'DICE'))}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4930A8] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedKey === 'call-all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'call-all' ? (isEn ? 'Copied' : 'คัดลอกแล้ว') : isEn ? 'Copy All' : 'คัดลอกทั้ง 10 คน'}</span>
              </button>
            </div>
          </div>

          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {orderedMembers.map((member, idx) => {
              const isRed = member.unit === 'DICERED';
              return (
                <li
                  key={member.id}
                  className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 bg-white/80 dark:bg-[#1C182B]/80 border border-[#E7E3F0] dark:border-[#2F2947]"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#5B3DF5]/10 dark:bg-[#6D4AFF]/20 text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#181620] dark:text-[#F4F3F8] truncate">
                      {formatMemberLabel(member, callMode)}
                    </p>
                    <p
                      className={`text-[11px] font-semibold ${
                        isRed ? 'text-rose-600 dark:text-rose-300' : 'text-sky-600 dark:text-sky-300'
                      }`}
                    >
                      {member.unit || 'DICE'}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="rounded-2xl bg-sky-50/75 dark:bg-sky-950/25 border border-sky-200/70 dark:border-sky-800/40 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-sky-700 dark:text-sky-300">DICEBLUE (5)</p>
                <p className="text-xs sm:text-sm font-medium text-[#1D1B24] dark:text-[#E9E6F5] truncate mt-0.5">
                  {buildCallOrderText(diceblueMembers)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('call-blue', buildCallOrderText(diceblueMembers, 'DICEBLUE'))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-[#182230] border border-sky-200 dark:border-sky-700/50 text-xs font-semibold text-sky-700 dark:text-sky-300 shrink-0 cursor-pointer hover:bg-white"
              >
                {copiedKey === 'call-blue' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'call-blue' ? (isEn ? 'Copied' : 'แล้ว') : isEn ? 'Copy' : 'คัดลอก'}</span>
              </button>
            </div>

            <div className="rounded-2xl bg-rose-50/75 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-800/40 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-rose-700 dark:text-rose-300">DICERED (5)</p>
                <p className="text-xs sm:text-sm font-medium text-[#1D1B24] dark:text-[#E9E6F5] truncate mt-0.5">
                  {buildCallOrderText(diceredMembers)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('call-red', buildCallOrderText(diceredMembers, 'DICERED'))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-[#2C171E] border border-rose-200 dark:border-rose-700/50 text-xs font-semibold text-rose-700 dark:text-rose-300 shrink-0 cursor-pointer hover:bg-white"
              >
                {copiedKey === 'call-red' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'call-red' ? (isEn ? 'Copied' : 'แล้ว') : isEn ? 'Copy' : 'คัดลอก'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Songs & Practice Workspace */}
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#181620] dark:text-[#F4F3F8]">
                {isEn ? 'Songs & Fanchant Practice Notes' : 'รายชื่อเพลงและโน้ตฝึกแฟนชานท์'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn
                  ? `Practiced ${practicedCount} / ${songs.length} songs · Notes are saved privately in your browser.`
                  : `ฝึกแล้ว ${practicedCount} / ${songs.length} เพลง · โน้ตของคุณจะถูกบันทึกไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[#5B576C] dark:text-[#B4AFC9] whitespace-nowrap">
                {isEn ? 'Note size' : 'ขนาดตัวโน้ต'}
              </span>
              <div className="inline-flex rounded-xl bg-white/75 dark:bg-[#1A1628] p-1 border border-[#E7E3F0] dark:border-[#2F2947]">
                {(['sm', 'md', 'lg'] as FontSizeKey[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setFontSize(sz)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold uppercase transition-colors cursor-pointer ${
                      fontSize === sz
                        ? 'bg-[#5B3DF5] text-white'
                        : 'text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#181620] dark:hover:text-white'
                    }`}
                  >
                    {sz === 'sm' ? 'S' : sz === 'md' ? 'M' : 'L'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#77718C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isEn ? 'Search song title, album, or unit…' : 'ค้นหาชื่อเพลง อัลบั้ม หรือยูนิต…'}
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white/80 dark:bg-[#15131E]/80 border border-[#E4DFF2] dark:border-[#2F2947] text-sm text-[#181620] dark:text-[#F4F3F8] placeholder:text-[#8E88A3] focus:outline-none focus:border-[#6D4AFF]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isEn ? 'Clear search' : 'ล้างคำค้นหา'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#77718C] hover:text-[#181620] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white shadow-[0_8px_20px_-10px_rgba(91,61,245,0.65)]'
                      : 'bg-white/75 dark:bg-[#15131E]/75 border-[#E4DFF2] dark:border-[#2F2947] text-[#454156] dark:text-[#CFCBE0] hover:border-[#6D4AFF]/50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Transparency notice */}
          <div className="rounded-2xl bg-[#F5F1FF]/85 dark:bg-[#1D1831]/80 border border-[#DDD4FF] dark:border-[#3A2F63] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#433A68] dark:text-[#D5CCFA] leading-[1.65]">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#5B3DF5] dark:text-[#B9A7FF]" />
            <p>
              {isEn
                ? 'To avoid inaccurate chant lyrics, official syllable-by-syllable scripts are not hardcoded here yet. Use the official search links below to check @DICE_SONRAY / fanbases, and save your own chant script in each song card.'
                : 'เพื่อไม่ให้ข้อมูลจังหวะชานท์คลาดเคลื่อน หน้านี้ยังไม่ใส่สคริปต์แฟนชานท์รายท่อนแบบอัตโนมัติ พี่ไพรซ์สามารถกดเปิดค้นหาคลิปแฟนชานท์ของแต่ละเพลง และบันทึกสคริปต์ซ้อมของตัวเองเก็บไว้ในการ์ดเพลงได้เลยครับ'}
            </p>
          </div>

          {/* Song Accordion List */}
          {filteredSongs.length === 0 ? (
            <div className="rounded-2xl bg-white/72 dark:bg-[#15131E]/72 border border-[#E7E3F0] dark:border-[#2F2947] p-8 text-center space-y-2">
              <Music className="w-7 h-7 mx-auto text-[#8A83A3]" />
              <p className="text-sm font-semibold text-[#181620] dark:text-[#F4F3F8]">
                {isEn ? 'No matching songs found' : 'ไม่พบเพลงที่ตรงกับคำค้นหา'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="text-xs font-semibold text-[#5B3DF5] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                {isEn ? 'Show all songs' : 'แสดงเพลงทั้งหมด'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSongs.map((song) => {
                const unit = getSongUnit(song);
                const albumLabel = getSongAlbumLabel(song);
                const isOpen = expandedId === song.id;
                const isDone = Boolean(saved.practiced[song.id]);
                const noteValue = saved.notes[song.id] || '';
                const relevantMembers =
                  unit === 'DICEBLUE' ? diceblueMembers : unit === 'DICERED' ? diceredMembers : orderedMembers;
                const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
                  `DICE ${song.title} fanchant`
                )}`;
                const unitBadgeClass =
                  unit === 'DICEBLUE'
                    ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-400/25'
                    : unit === 'DICERED'
                      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-400/25'
                      : 'bg-[#6D4AFF]/10 text-[#5B3DF5] dark:text-[#C4B5FD] border-[#6D4AFF]/20';

                return (
                  <article
                    key={song.id}
                    className={`rounded-2xl bg-white/75 dark:bg-[#15131E]/75 backdrop-blur-lg border transition-colors ${
                      isOpen
                        ? 'border-[#6D4AFF]/45 shadow-[0_14px_34px_-18px_rgba(91,61,245,0.28)]'
                        : 'border-white/75 dark:border-white/12 hover:border-[#6D4AFF]/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : song.id)}
                      aria-expanded={isOpen}
                      className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold border ${unitBadgeClass}`}
                        >
                          {song.accentNumber || '01'}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm sm:text-base font-bold text-[#181620] dark:text-[#F4F3F8] truncate">
                              {song.title}
                            </h3>
                            {isDone && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isEn ? 'Practiced' : 'ฝึกแล้ว'}</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9] truncate mt-0.5">
                            {albumLabel} · {unit}
                            {noteValue.trim() ? (isEn ? ' · Has note' : ' · มีโน้ตซ้อมแล้ว') : ''}
                          </p>
                        </div>
                      </div>

                      <ChevronDown
                        className={`w-5 h-5 text-[#77718C] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#5B3DF5] dark:text-[#B9A7FF]' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#ECE8F4] dark:border-[#262138] space-y-4">
                        {/* Call order quick box */}
                        <div className="rounded-2xl bg-[#F8F6FF] dark:bg-[#1C182B] border border-[#E7E3F0] dark:border-[#2F2947] p-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#5B3DF5] dark:text-[#C4B5FD]">
                              {isEn
                                ? `Call Order · ${unit} (${relevantMembers.length})`
                                : `ลำดับเรียกชื่อสมาชิก · ${unit} (${relevantMembers.length} คน)`}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  `order-${song.id}`,
                                  `${song.title} — ${buildCallOrderText(relevantMembers, unit)}`
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B3DF5] dark:text-[#B9A7FF] hover:underline cursor-pointer"
                            >
                              {copiedKey === `order-${song.id}` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedKey === `order-${song.id}`
                                  ? isEn
                                    ? 'Copied'
                                    : 'คัดลอกแล้ว'
                                  : isEn
                                    ? 'Copy order'
                                    : 'คัดลอกลำดับ'}
                              </span>
                            </button>
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-[#1D1B24] dark:text-[#EFEBF9] leading-[1.7]">
                            {buildCallOrderText(relevantMembers)}
                          </p>
                        </div>

                        {/* Personal chant note editor */}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor={`note-${song.id}`}
                              className="text-xs font-bold text-[#3B3849] dark:text-[#E5E2F2]"
                            >
                              {isEn ? 'Your Fanchant Practice Note' : 'โน้ตฝึกแฟนชานท์ของคุณ (บันทึกในเครื่อง)'}
                            </label>
                            <div className="flex items-center gap-3">
                              {noteValue && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(`note-${song.id}`, noteValue)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9] hover:text-[#5B3DF5] cursor-pointer"
                                  >
                                    {copiedKey === `note-${song.id}` ? (
                                      <Check className="w-3.5 h-3.5" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                    <span>{copiedKey === `note-${song.id}` ? (isEn ? 'Copied' : 'คัดลอกแล้ว') : isEn ? 'Copy' : 'คัดลอก'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => clearNote(song.id)}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:underline cursor-pointer"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>{isEn ? 'Clear' : 'ล้าง'}</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          <textarea
                            id={`note-${song.id}`}
                            rows={4}
                            value={noteValue}
                            onChange={(e) => updateNote(song.id, e.target.value)}
                            placeholder={
                              isEn
                                ? 'Paste or write chant cues, timestamps, or bold lyrics to shout here…'
                                : 'วางหรือจดท่อนแฟนชานท์ จังหวะเรียกชื่อสมาชิก หรือท่อนฮุคที่ต้องตะโกนเชียร์ไว้ซ้อมที่นี่ได้เลย…'
                            }
                            className={`w-full rounded-2xl bg-white dark:bg-[#110E19] border border-[#E2DDF0] dark:border-[#322B4E] p-3.5 text-[#181620] dark:text-[#F4F3F8] placeholder:text-[#8E88A3] focus:outline-none focus:border-[#6D4AFF] resize-y ${noteTextSizeClass}`}
                          />
                        </div>

                        {/* Actions */}
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => togglePracticed(song.id)}
                            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                              isDone
                                ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                : 'bg-white dark:bg-[#1A1628] border-[#E2DDF0] dark:border-[#322B4E] text-[#3B3849] dark:text-[#E5E2F2] hover:border-emerald-500/50'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {isDone
                                ? isEn
                                  ? 'Marked as practiced'
                                  : 'ทำเครื่องหมายว่าฝึกแล้ว'
                                : isEn
                                  ? 'Mark as practiced'
                                  : 'ติ๊กว่าฝึกแล้ว'}
                            </span>
                          </button>

                          <a
                            href={ytSearchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF0033]/10 hover:bg-[#FF0033]/15 border border-[#FF0033]/25 text-[#D1002A] dark:text-[#FF7A94] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                            <span>{isEn ? 'Find Fanchant Video' : 'ค้นหาคลิปแฟนชานท์'}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
                          </a>

                          <button
                            type="button"
                            onClick={() => onNavigate('/dicetube')}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-[#1A1628] border border-[#E2DDF0] dark:border-[#322B4E] hover:border-[#6D4AFF] text-xs font-semibold text-[#3B3849] dark:text-[#E5E2F2] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Music className="w-3.5 h-3.5 text-[#5B3DF5] dark:text-[#B9A7FF]" />
                            <span>DICETUBE</span>
                          </button>

                          {song.externalUrl && (
                            <a
                              href={song.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-[#1A1628] border border-[#E2DDF0] dark:border-[#322B4E] hover:border-[#6D4AFF] text-xs font-semibold text-[#3B3849] dark:text-[#E5E2F2] transition-colors whitespace-nowrap"
                            >
                              <span>{isEn ? 'Stream Song' : 'ฟังเพลง Official'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 opacity-70" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Concert Cheering Tips */}
        <section className="rounded-3xl bg-white/66 dark:bg-[#15131E]/66 backdrop-blur-xl border border-white/75 dark:border-white/12 p-5 sm:p-6 space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#181620] dark:text-[#F4F3F8]">
            {isEn ? 'Quick Cheering Tips for Events' : 'ทริคเล็ก ๆ ก่อนไปงานจริง'}
          </h2>
          <ul className="space-y-2 text-xs sm:text-sm text-[#4D4861] dark:text-[#C5C0D8] leading-[1.7] list-disc pl-5">
            <li>
              {isEn
                ? 'Practice the 10-member call order out loud at normal speed first, then along with the chorus.'
                : 'เริ่มฝึกท่องลำดับชื่อสมาชิกทั้ง 10 คนแบบไม่ดูโพย แล้วค่อยลองเรียกตามจังหวะเพลงจริง'}
            </li>
            <li>
              {isEn
                ? 'Check official updates from @DICE_SONRAY and member fanbases for event-specific chant projects.'
                : 'เช็กประกาศเพิ่มเติมจาก @DICE_SONRAY และบ้านแฟนเบสก่อนวันงาน เผื่อมีโปรเจกต์ชานท์พิเศษเฉพาะเวที'}
            </li>
            <li>
              {isEn
                ? 'Cheer loudly and enjoy the stage without blocking the view or audio for fans around you.'
                : 'ส่งเสียงเชียร์ให้เต็มที่โดยไม่ชูอุปกรณ์บังสายตาพี่ไพรซ์ด้านหลัง และดูแลเสียงตัวเองหลังจบงานด้วยนะค้าบ'}
            </li>
          </ul>
        </section>

        {/* Footer Actions */}
        <section className="pt-4 border-t border-[#ECE8F4] dark:border-[#241F36] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.7] max-w-[65ch]">
            {isEn
              ? 'Have verified official fanchant scripts to share with PRIZE? Send them to our team anytime.'
              : 'มีข้อมูลแฟนชานท์ Official หรือลิงก์ไกด์ที่อยากให้ทีมงานนำขึ้นหน้านี้ สามารถส่งมาได้เลยครับ'}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4930A8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{isEn ? 'Send Fanchant Info' : 'ส่งข้อมูลแฟนชานท์'}</span>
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
    </div>
  );
}
