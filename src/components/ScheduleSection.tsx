import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArrowRight,
  Bell,
  BellRing,
  Cake,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Gift,
  List,
  MapPin,
  Search,
  Smartphone,
  Sparkles,
  Ticket,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLanguageOption, useLanguage } from '../context/LanguageContext';
import { artistMembers as defaultArtistMembers } from '../data/artists';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';
import { cmsStore } from '../services/cmsStore';
import { ArtistMember, normalizeScheduleMode, ScheduleEvent } from '../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl } from '../utils/assetUrl';
import {
  buildGoogleCalendarUrl,
  downloadScheduleIcs,
  readSavedScheduleReminderIds,
  REMINDER_LEAD_OPTIONS,
  ReminderLeadOption,
  writeSavedScheduleReminderIds,
} from '../utils/calendarReminder';
import { DiceMark } from './DiceMark';
import { EventPosterCard } from './EventPosterCard';
import { ModalPortal } from './ModalPortal';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface ScheduleSectionProps {
  events: ScheduleEvent[];
  members?: ArtistMember[];
  selectedEvent: ScheduleEvent | null;
  onSelectEvent: (event: ScheduleEvent | null) => void;
  isFullPage?: boolean;
  onOpenFullPage?: () => void;
}

interface MemberBirthdayEntry {
  member: ArtistMember;
  shortName: string;
  unit: ScheduleUnitKey;
  monthIndex: number; // 0-11
  day: number; // 1-31
  birthYear: number | null;
}

function extractShortMemberName(stageName: string): string {
  const clean = (stageName || '').trim();
  const parenIdx = clean.indexOf('(');
  return (parenIdx > 0 ? clean.slice(0, parenIdx) : clean).trim().toUpperCase();
}

function normalizeMemberUnit(raw?: string): ScheduleUnitKey {
  const u = (raw || '').toUpperCase();
  if (u.includes('DICERED')) return 'DICERED';
  if (u.includes('DICEBLUE')) return 'DICEBLUE';
  return 'DICE';
}

function parseBirthdayFallback(
  member: ArtistMember
): { monthIndex: number; day: number; birthYear: number | null } | null {
  const iso = (member.birthDateIso || '').trim();
  const isoMatch = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const birthYear = Number(isoMatch[1]);
    const monthIndex = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    if (monthIndex >= 0 && monthIndex <= 11 && day >= 1 && day <= 31) {
      return { monthIndex, day, birthYear: Number.isFinite(birthYear) ? birthYear : null };
    }
  }

  const rawYear = (member.birthYear || '').trim();
  const parsedYearMatch = rawYear.match(/\d{4}/);
  const parsedYearNum = parsedYearMatch ? Number(parsedYearMatch[0]) : null;
  const birthYear =
    parsedYearNum && Number.isFinite(parsedYearNum)
      ? parsedYearNum > 2400
        ? parsedYearNum - 543
        : parsedYearNum
      : null;

  const text = (member.birthday || '').trim();
  if (text) {
    const dayMatch = text.match(/(\d{1,2})/);
    const day = dayMatch ? Number(dayMatch[1]) : 0;
    if (day >= 1 && day <= 31) {
      const lower = text.toLowerCase();
      let monthIndex = THAI_MONTHS.findIndex((m) => text.includes(m));
      if (monthIndex < 0) {
        monthIndex = SHORT_MONTHS_TH.findIndex((m) => text.includes(m));
      }
      if (monthIndex < 0) {
        monthIndex = EN_MONTHS.findIndex((m) => lower.includes(m.toLowerCase()));
      }
      if (monthIndex < 0) {
        monthIndex = SHORT_MONTHS_EN.findIndex((m) => lower.includes(m.toLowerCase()));
      }
      if (monthIndex >= 0) {
        return { monthIndex, day, birthYear };
      }
    }
  }

  const shortName = extractShortMemberName(member.stageName);
  const def = defaultArtistMembers.find(
    (d) => d.id === member.id || extractShortMemberName(d.stageName) === shortName
  );
  if (def?.birthDateIso) {
    const defMatch = def.birthDateIso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (defMatch) {
      return {
        birthYear: Number(defMatch[1]),
        monthIndex: Number(defMatch[2]) - 1,
        day: Number(defMatch[3]),
      };
    }
  }
  return null;
}

function buildMemberBirthdays(members: ArtistMember[]): MemberBirthdayEntry[] {
  const sourceMembers = members && members.length > 0 ? members : defaultArtistMembers;
  const entries: MemberBirthdayEntry[] = [];
  for (const member of sourceMembers) {
    const parsed = parseBirthdayFallback(member);
    if (!parsed) continue;
    entries.push({
      member,
      shortName: extractShortMemberName(member.stageName),
      unit: normalizeMemberUnit(member.unit),
      monthIndex: parsed.monthIndex,
      day: parsed.day,
      birthYear: parsed.birthYear,
    });
  }
  return entries.sort((a, b) => a.monthIndex - b.monthIndex || a.day - b.day);
}

function isUnifiedBrandPlaceholder(photo?: string): boolean {
  const raw = (photo || '').trim();
  return !raw || raw.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png');
}

function resolveNextBirthdayYearMonth(
  monthIndex: number,
  _day: number,
  todayYear: number,
  todayMonthIndex: number,
  _todayDay: number,
  minScheduleTotal: number
): { year: number; monthIndex: number } {
  const minTotal = minScheduleTotal;
  const candidateThisYear = todayYear * 12 + monthIndex;
  const isPastThisYear = monthIndex < todayMonthIndex;
  let targetTotal = isPastThisYear ? (todayYear + 1) * 12 + monthIndex : candidateThisYear;
  if (targetTotal < minTotal) {
    while (targetTotal < minTotal) targetTotal += 12;
  }
  return {
    year: Math.floor(targetTotal / 12),
    monthIndex: targetTotal % 12,
  };
}

type ScheduleUnitKey = 'DICE' | 'DICERED' | 'DICEBLUE';

function resolveScheduleUnit(ev: ScheduleEvent): ScheduleUnitKey {
  const tokens = (ev.artistTokens || []).map((t) => t.toUpperCase());
  const rel = (ev.relatedArtist || '').toUpperCase();
  const title = (ev.title || '').toUpperCase();
  if (tokens.includes('DICERED') || rel.includes('DICERED') || title.includes('DICERED')) {
    return 'DICERED';
  }
  if (tokens.includes('DICEBLUE') || rel.includes('DICEBLUE') || title.includes('DICEBLUE')) {
    return 'DICEBLUE';
  }
  return 'DICE';
}

const UNIT_STYLE: Record<
  ScheduleUnitKey,
  {
    label: string;
    dotClass: string;
    tileClass: string;
    selectedTileClass: string;
    badgeClass: string;
    textClass: string;
    miniBoxClass: string;
  }
> = {
  DICERED: {
    label: 'DICERED',
    dotClass: 'bg-rose-500',
    tileClass:
      'bg-rose-500/12 dark:bg-rose-500/18 border-rose-400/50 dark:border-rose-500/45 text-rose-900 dark:text-rose-100 hover:border-rose-500',
    selectedTileClass:
      'bg-rose-500/90 border-rose-500 text-white shadow-[0_8px_18px_-6px_rgba(165,43,53,0.6)]',
    badgeClass:
      'bg-rose-500/14 border border-rose-400/45 text-rose-700 dark:text-rose-300',
    textClass: 'text-rose-600 dark:text-rose-400',
    miniBoxClass:
      'bg-rose-500/14 border border-rose-400/40 text-rose-700 dark:text-rose-300',
  },
  DICEBLUE: {
    label: 'DICEBLUE',
    dotClass: 'bg-sky-500',
    tileClass:
      'bg-sky-500/12 dark:bg-sky-500/18 border-sky-400/50 dark:border-sky-500/45 text-sky-950 dark:text-sky-100 hover:border-sky-500',
    selectedTileClass:
      'bg-sky-500/90 border-sky-500 text-white shadow-[0_8px_18px_-6px_rgba(14,165,233,0.6)]',
    badgeClass:
      'bg-sky-500/14 border border-sky-400/45 text-sky-700 dark:text-sky-300',
    textClass: 'text-sky-600 dark:text-sky-400',
    miniBoxClass:
      'bg-sky-500/14 border border-sky-400/40 text-sky-700 dark:text-sky-300',
  },
  DICE: {
    label: 'DICE',
    dotClass: 'bg-[#A52B35]',
    tileClass:
      'bg-[#A52B35]/12 dark:bg-[#A52B35]/20 border-[#A52B35]/45 dark:border-[#DEC084]/45 text-[#1F4234] dark:text-[#F5EAE4] hover:border-[#A52B35]',
    selectedTileClass:
      'bg-[#A52B35]/90 border-[#A52B35] text-white shadow-[0_8px_18px_-6px_rgba(165,43,53,0.65)]',
    badgeClass:
      'bg-[#A52B35]/14 border border-[#A52B35]/40 text-[#1F4234] dark:text-[#EBD5A7]',
    textClass: 'text-[#A52B35] dark:text-[#DEC084]',
    miniBoxClass:
      'bg-[#A52B35]/14 border border-[#A52B35]/35 text-[#1F4234] dark:text-[#EBD5A7]',
  },
};

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const ARTIST_FILTERS = [
  'ALL',
  'DICE',
  'DICERED',
  'DICEBLUE',
  'MIN',
  'ALEX',
  'JAY',
  'APO',
  'JISANG',
  'OBO',
  'CHEESE',
  'MADDOC',
  'OTTO',
  'FRAME',
];

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS_TH = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const SHORT_MONTHS_EN = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const DEFAULT_MIN_SCHEDULE_YEAR = 2026;
const DEFAULT_MIN_SCHEDULE_MONTH_INDEX = 10; // November 2026 (พฤศจิกายน 2569)

function clampScheduleMonth(
  year: number,
  monthIndex: number,
  minTotalOverride = DEFAULT_MIN_SCHEDULE_YEAR * 12 + DEFAULT_MIN_SCHEDULE_MONTH_INDEX
) {
  const targetTotal = Math.max(minTotalOverride, year * 12 + monthIndex);
  return {
    year: Math.floor(targetTotal / 12),
    monthIndex: targetTotal % 12,
  };
}

function parseYmToYearMonth(
  ym: string,
  minTotalOverride = DEFAULT_MIN_SCHEDULE_YEAR * 12 + DEFAULT_MIN_SCHEDULE_MONTH_INDEX
): { year: number; monthIndex: number } | null {
  if (!/^\d{4}-\d{2}$/.test(ym)) return null;
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr);
  const m = Number(mStr) - 1;
  if (Number.isNaN(y) || Number.isNaN(m)) return null;
  return clampScheduleMonth(y, m, minTotalOverride);
}

function getMonthMetaByYearMonth(
  rawYear: number,
  rawMonthIndex: number,
  isEn: boolean,
  minTotalOverride = DEFAULT_MIN_SCHEDULE_YEAR * 12 + DEFAULT_MIN_SCHEDULE_MONTH_INDEX
) {
  const { year, monthIndex } = clampScheduleMonth(rawYear, rawMonthIndex, minTotalOverride);
  const target = new Date(year, monthIndex, 1);
  const ymKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const startWeekday = target.getDay(); // 0 (SUN) - 6 (SAT)
  const thaiYear = year + 543;
  const label = isEn
    ? `${EN_MONTHS[monthIndex]} ${year}`
    : `${THAI_MONTHS[monthIndex]} ${thaiYear}`;
  const shortLabel = isEn
    ? `${SHORT_MONTHS_EN[monthIndex]} ${year}`
    : `${SHORT_MONTHS_TH[monthIndex]} ${thaiYear}`;

  return {
    year,
    thaiYear,
    monthIndex,
    ymKey,
    daysInMonth,
    startWeekday,
    label,
    shortLabel,
  };
}

function resolveEventYearMonth(ev: ScheduleEvent, fallbackYm: string): string {
  if (typeof ev.date === 'string' && /^\d{4}-\d{2}/.test(ev.date)) {
    return ev.date.slice(0, 7);
  }
  return fallbackYm;
}

function getTodayInfo(locale: string) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const isoDate = `${yyyy}-${mm}-${dd}`;
  const ymKey = `${yyyy}-${mm}`;
  const label = now.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return {
    now,
    isoDate,
    ymKey,
    dayOfMonth: now.getDate(),
    label,
  };
}

export function ScheduleSection({
  events,
  members = defaultArtistMembers,
  selectedEvent,
  onSelectEvent,
  isFullPage = false,
  onOpenFullPage,
}: ScheduleSectionProps) {
  const { lang, isEn } = useLanguage();
  const locale = getLanguageOption(lang).locale;
  const today = useMemo(() => getTodayInfo(locale), [locale]);
  const allBirthdays = useMemo(() => buildMemberBirthdays(members), [members]);
  const pageContent = usePageContent('schedule', {
    eyebrow: isEn ? 'DICE SCHEDULE' : 'ตารางงาน DICE',
    heading: isEn ? "DICE Schedule — P'PRIZE Calendar" : 'ตารางงานของน้องไดซ์',
    subtitle: isFullPage
      ? isEn
        ? 'Hey P’PRIZE! Check all DICE events, shows, and locations right here in one calendar.'
        : 'สวัสดีพี่ไพรซ์ค้าบ น้องเว็บไพรซ์รวบรวมตารางงาน เวลา และสถานที่ของน้องไดซ์มาให้เช็กครบในปฏิทินเดียวเลยค้าบ'
      : isEn
        ? 'Hey P’PRIZE! Here is today’s official DICE schedule. Open the full calendar to check the whole month.'
        : 'สวัสดีพี่ไพรซ์ค้าบ น้องเว็บไพรซ์สรุปตารางงานประจำวันนี้ของน้องไดซ์มาให้แล้ว กดดูปฏิทินเต็มได้เลยนะค้าบ',
  });

  const [viewMode, setViewMode] = useState<'calendar' | 'list' | 'archive'>('calendar');
  const [artistFilter, setArtistFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeYearMonth, setActiveYearMonth] = useState<{ year: number; monthIndex: number }>(() =>
    clampScheduleMonth(today.now.getFullYear(), today.now.getMonth())
  );
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Online' | 'Onsite'>('ALL');
  const [overviewPosterUrl, setOverviewPosterUrl] = useState<string | null>(null);
  const { isArmed, handleBlockAction } = useTouchBlockPreview(`${viewMode}-${isFullPage ? 'full' : 'home'}`);

  const minScheduleTotal = useMemo(() => {
    const defaultMin = DEFAULT_MIN_SCHEDULE_YEAR * 12 + DEFAULT_MIN_SCHEDULE_MONTH_INDEX;
    return events.reduce((acc, ev) => {
      if (!ev.date || !/^\d{4}-\d{2}/.test(ev.date)) return acc;
      const [yStr, mStr] = ev.date.slice(0, 7).split('-');
      const total = Number(yStr) * 12 + (Number(mStr) - 1);
      return Number.isFinite(total) ? Math.min(acc, total) : acc;
    }, defaultMin);
  }, [events]);

  const activeMonth = useMemo(
    () =>
      getMonthMetaByYearMonth(
        activeYearMonth.year,
        activeYearMonth.monthIndex,
        isEn,
        minScheduleTotal
      ),
    [activeYearMonth.year, activeYearMonth.monthIndex, isEn, minScheduleTotal]
  );

  const selectableMonths = useMemo(() => {
    const startTotal = minScheduleTotal;
    const maxEventTotal = events.reduce((acc, ev) => {
      const parsed = ev.date ? parseYmToYearMonth(ev.date.slice(0, 7), minScheduleTotal) : null;
      if (!parsed) return acc;
      return Math.max(acc, parsed.year * 12 + parsed.monthIndex);
    }, startTotal);
    const activeTotal = activeMonth.year * 12 + activeMonth.monthIndex;
    const defaultMaxTotal = Math.max(today.now.getFullYear() + 2, 2028) * 12 + 11;
    const endTotal = Math.max(defaultMaxTotal, maxEventTotal, activeTotal + 2);
    const list = [];
    for (let total = startTotal; total <= endTotal; total += 1) {
      list.push(
        getMonthMetaByYearMonth(Math.floor(total / 12), total % 12, isEn, minScheduleTotal)
      );
    }
    return list;
  }, [events, activeMonth.year, activeMonth.monthIndex, today.now, isEn, minScheduleTotal]);

  const isAtMinMonth = activeMonth.year * 12 + activeMonth.monthIndex <= minScheduleTotal;
  const baseYm = today.ymKey >= '2026-11' ? today.ymKey : '2026-11';

  // Events occurring strictly TODAY (Homepage)
  const todayEvents = useMemo(() => {
    return events.filter((ev) => {
      if (ev.date === today.isoDate) return true;
      return resolveEventYearMonth(ev, baseYm) === today.ymKey && ev.dayOfMonth === today.dayOfMonth;
    });
  }, [events, today, baseYm]);

  const currentMonthEventsCount = useMemo(
    () => events.filter((ev) => resolveEventYearMonth(ev, baseYm) === today.ymKey).length,
    [events, today.ymKey, baseYm]
  );

  // Personal Fan Phone Calendar Reminders (stored privately in user's browser/device)
  const [savedReminders, setSavedReminders] = useState<Record<string, ReminderLeadOption>>(() =>
    readSavedScheduleReminderIds()
  );
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState<ReminderLeadOption>(60);
  const [onlyMyAppointments, setOnlyMyAppointments] = useState(false);
  const [reminderToast, setReminderToast] = useState<string | null>(null);

  const savedReminderCount = useMemo(
    () =>
      events.filter(
        (ev) =>
          Boolean(savedReminders[ev.id]) &&
          resolveEventYearMonth(ev, baseYm) === activeMonth.ymKey
      ).length,
    [events, savedReminders, activeMonth.ymKey, baseYm]
  );

  // Filter by artist + Online/Onsite mode + Personal Reminders + Keyword Search for /schedule
  const filteredByMemberAndType = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const matchArtist =
        artistFilter === 'ALL'
          ? true
          : artistFilter === 'DICE'
            ? resolveScheduleUnit(ev) === 'DICE' || ev.artistTokens.includes('DICE')
            : ev.artistTokens.includes(artistFilter);
      const mode = normalizeScheduleMode(ev.eventType);
      const matchType = typeFilter === 'ALL' || mode === typeFilter;
      const matchReminder = !onlyMyAppointments || Boolean(savedReminders[ev.id]);
      const matchSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.relatedArtist.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.eventType.toLowerCase().includes(q);
      return matchArtist && matchType && matchReminder && matchSearch;
    });
  }, [events, artistFilter, typeFilter, onlyMyAppointments, savedReminders, searchQuery]);

  // Past Events Archive (events strictly before Today or marked Completed, sorted newest first)
  const pastArchiveEvents = useMemo(() => {
    return filteredByMemberAndType
      .filter((ev) => {
        if (ev.status === 'Completed') return true;
        if (typeof ev.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ev.date)) {
          return ev.date < today.isoDate;
        }
        return false;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [filteredByMemberAndType, today.isoDate]);

  // Filter DICE member birthdays with active artist & search filters
  const filteredBirthdays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBirthdays.filter((b) => {
      const matchArtist =
        artistFilter === 'ALL' || artistFilter === 'DICE'
          ? true
          : artistFilter === 'DICERED' || artistFilter === 'DICEBLUE'
            ? b.unit === artistFilter
            : b.shortName === artistFilter;
      const matchSearch =
        !q ||
        'birthday'.includes(q) ||
        'วันเกิด'.includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.member.stageName.toLowerCase().includes(q) ||
        b.member.thaiName.toLowerCase().includes(q) ||
        b.member.fullName.toLowerCase().includes(q) ||
        b.member.birthday.toLowerCase().includes(q);
      return matchArtist && matchSearch;
    });
  }, [allBirthdays, artistFilter, searchQuery]);

  // Birthdays strictly TODAY (Homepage)
  const todayBirthdays = useMemo(
    () =>
      allBirthdays.filter(
        (b) => b.monthIndex === today.now.getMonth() && b.day === today.dayOfMonth
      ),
    [allBirthdays, today]
  );

  // Events in active month (Nov 2026 onward)
  const monthEvents = useMemo(() => {
    return filteredByMemberAndType
      .filter((ev) => resolveEventYearMonth(ev, baseYm) === activeMonth.ymKey)
      .sort((a, b) => a.dayOfMonth - b.dayOfMonth);
  }, [filteredByMemberAndType, activeMonth.ymKey, baseYm]);

  // Birthdays in active month
  const monthBirthdays = useMemo(() => {
    return filteredBirthdays
      .filter((b) => b.monthIndex === activeMonth.monthIndex)
      .sort((a, b) => a.day - b.day);
  }, [filteredBirthdays, activeMonth.monthIndex]);

  // Selected Day inside Full Page Calendar — strictly anchored to Today initially
  const [selectedDay, setSelectedDay] = useState<number>(() => today.dayOfMonth);
  const [focusedDetailEvent, setFocusedDetailEvent] = useState<ScheduleEvent | null>(() => {
    const tMatches = events.filter(
      (ev) => ev.date === today.isoDate || (resolveEventYearMonth(ev, baseYm) === today.ymKey && ev.dayOfMonth === today.dayOfMonth)
    );
    return tMatches[0] ?? null;
  });

  const detailsPanelRef = useRef<HTMLDivElement | null>(null);
  const reminderTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (reminderTimerRef.current !== null) {
        window.clearTimeout(reminderTimerRef.current);
      }
    };
  }, []);

  const showReminderBanner = (msg: string) => {
    setReminderToast(msg);
    if (reminderTimerRef.current !== null) {
      window.clearTimeout(reminderTimerRef.current);
    }
    reminderTimerRef.current = window.setTimeout(() => {
      reminderTimerRef.current = null;
      setReminderToast((prev) => (prev === msg ? null : prev));
    }, 5500);
  };

  const persistReminderForEvent = (eventId: string, minutes: ReminderLeadOption) => {
    setSavedReminders((prev) => {
      const next = { ...prev, [eventId]: minutes };
      writeSavedScheduleReminderIds(next);
      return next;
    });
  };

  const handleTogglePersonalReminder = (ev: ScheduleEvent) => {
    const isCurrentlySaved = Boolean(savedReminders[ev.id]);
    setSavedReminders((prev) => {
      const next = { ...prev };
      if (isCurrentlySaved) {
        delete next[ev.id];
      } else {
        next[ev.id] = reminderLeadMinutes;
      }
      writeSavedScheduleReminderIds(next);
      return next;
    });
    showReminderBanner(
      isCurrentlySaved
        ? isEn
          ? `Removed "${ev.title}" from your personal appointment pins.`
          : `นำนัด "${ev.title}" ออกจากรายการนัดส่วนตัวของคุณแล้ว`
        : isEn
          ? `Pinned "${ev.title}" to your personal appointments on this device.`
          : `ปักหมุดนัด "${ev.title}" ไว้ในรายการเตือนความจำส่วนตัวของคุณแล้ว (บันทึกเฉพาะเครื่องของคุณ)`
    );
  };

  const handleDownloadPhoneCalendar = (ev: ScheduleEvent) => {
    downloadScheduleIcs(ev, reminderLeadMinutes, isEn);
    persistReminderForEvent(ev.id, reminderLeadMinutes);
    showReminderBanner(
      isEn
        ? `Calendar reminder (.ics) downloaded for "${ev.title}". Open the file on your phone to add the alert.`
        : `ดาวน์โหลดไฟล์ปฏิทิน (.ics) สำหรับ "${ev.title}" แล้ว เปิดไฟล์บนมือถือเพื่อเพิ่มแจ้งเตือนลงแอปปฏิทินได้เลย`
    );
  };

  const handleGoogleCalendarClick = (ev: ScheduleEvent) => {
    persistReminderForEvent(ev.id, reminderLeadMinutes);
    showReminderBanner(
      isEn
        ? `Pinned "${ev.title}" and opened Google Calendar in a new tab.`
        : `เปิดหน้าตั้งเตือนลง Google Calendar และปักหมุดนัด "${ev.title}" ไว้บนเครื่องของคุณแล้ว`
    );
  };

  const renderEventMetaList = (ev: ScheduleEvent) => (
    <dl className="border-y border-[#E3D7C7]/85 dark:border-[#263B32] divide-y divide-[#E3D7C7]/65 dark:divide-[#263B32]/75 text-xs">
      <div className="py-3 flex items-start gap-3">
        <div className="w-7 h-7 rounded-lg pfd-glass-subtle flex items-center justify-center shrink-0 mt-0.5">
          <Clock className="w-3.5 h-3.5 text-[#A52B35]" />
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-medium text-[#62544A] dark:text-[#BEB3A2]">
            {isEn ? 'Date & Time' : 'วันและเวลา'}
          </dt>
          <dd className="font-semibold text-[#241C18] dark:text-[#F4F3F8] mt-0.5 tabular-nums">
            {ev.dayNumber} {ev.monthShort} ({ev.weekdayShort}) · {ev.timeDisplay}
            {ev.isUpdate ? ' (UPDATE)' : ''}
          </dd>
        </div>
      </div>

      <div className="py-3 flex items-start gap-3">
        <div className="w-7 h-7 rounded-lg pfd-glass-subtle flex items-center justify-center shrink-0 mt-0.5">
          <MapPin className="w-3.5 h-3.5 text-[#A52B35]" />
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-medium text-[#62544A] dark:text-[#BEB3A2]">
            {isEn ? 'Venue / Channel' : 'สถานที่ / ช่องทางรับชม'}
          </dt>
          <dd className="font-semibold text-[#241C18] dark:text-[#F4F3F8] mt-0.5 break-words">
            {ev.location === '-'
              ? isEn
                ? 'Online / Broadcast Channel'
                : 'ติดตามผ่านช่องทางออนไลน์ / ออกอากาศ'
              : ev.location}
          </dd>
        </div>
      </div>

      <div className="py-3 flex items-start gap-3">
        <div className="w-7 h-7 rounded-lg pfd-glass-subtle flex items-center justify-center shrink-0 mt-0.5">
          <Users className="w-3.5 h-3.5 text-[#A52B35]" />
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-medium text-[#62544A] dark:text-[#BEB3A2]">
            {isEn ? 'Participating Artist / Members' : 'ศิลปินที่เข้าร่วม'}
          </dt>
          <dd className="font-semibold text-[#1F4234] dark:text-[#EBD5A7] mt-0.5 break-words">
            {ev.relatedArtist}
          </dd>
        </div>
      </div>
    </dl>
  );

  const renderCalendarReminderCard = (ev: ScheduleEvent) => {
    const isPinned = Boolean(savedReminders[ev.id]);
    const gcalUrl = buildGoogleCalendarUrl(ev, isEn);

    return (
      <div className="rounded-2xl pfd-glass-subtle p-3.5 sm:p-4 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F4234] dark:text-[#EBD5A7]">
              <Smartphone className="w-3.5 h-3.5 text-[#A52B35] shrink-0" />
              <span>
                {isEn
                  ? 'Add Reminder to Your Phone Calendar'
                  : 'ตั้งปฏิทินเตือนความจำในโทรศัพท์'}
              </span>
            </p>
            <p className="text-[11px] text-[#62544A] dark:text-[#BEB3A2] leading-[1.7]">
              {isEn
                ? 'Save this DICE date directly to Apple Calendar or Google Calendar on your device.'
                : 'บันทึกนัดงานนี้ลงแอปปฏิทินบนมือถือ (iPhone / Android / Google Calendar) เฉพาะเครื่องของคุณ'}
            </p>
          </div>
          {isPinned && (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold shrink-0">
              <BellRing className="w-3.5 h-3.5" />
              <span>{isEn ? 'Pinned' : 'นัดไว้แล้ว'}</span>
            </span>
          )}
        </div>

        {/* Reminder Lead Time Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="text-[11px] font-medium text-[#62544A] dark:text-[#BEB3A2] shrink-0 mr-1">
            {isEn ? 'Alert:' : 'แจ้งเตือน:'}
          </span>
          {REMINDER_LEAD_OPTIONS.map((opt) => {
            const active = reminderLeadMinutes === opt.minutes;
            return (
              <button
                key={opt.minutes}
                type="button"
                onClick={() => setReminderLeadMinutes(opt.minutes)}
                className={`min-h-[34px] px-3 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#A52B35] border-[#A52B35] text-white shadow-xs'
                    : 'pfd-glass-btn text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35]'
                }`}
              >
                {isEn ? opt.labelEn : opt.labelTh}
              </button>
            );
          })}
        </div>

        {/* Phone Calendar Actions — >=44px touch targets on mobile */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownloadPhoneCalendar(ev)}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl sm:rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-white text-xs font-semibold shadow-[0_10px_22px_-10px_rgba(165,43,53,0.65)] transition-colors cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span>
              {isEn ? 'Apple / Phone Calendar (.ics)' : 'เพิ่มลงปฏิทินมือถือ (.ics)'}
            </span>
          </button>

          <div className="grid grid-cols-2 sm:contents gap-2">
            <a
              href={gcalUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => handleGoogleCalendarClick(ev)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl sm:rounded-full pfd-glass-btn hover:border-[#A52B35] text-[#1F4234] dark:text-[#F5EAE4] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#A52B35] shrink-0" />
              <span>Google Calendar</span>
            </a>

            <button
              type="button"
              onClick={() => handleTogglePersonalReminder(ev)}
              aria-pressed={isPinned}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl sm:rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isPinned
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                  : 'pfd-glass-btn text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35]'
              }`}
            >
              {isPinned ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Bell className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {isPinned
                  ? isEn
                    ? 'Saved'
                    : 'ปักหมุดแล้ว'
                  : isEn
                    ? 'Pin Event'
                    : 'ปักหมุดนัด'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderExternalLinks = (ev: ScheduleEvent, includeTickets = false) => {
    const hasLinks =
      Boolean(ev.officialLink) ||
      Boolean(ev.streamingLink) ||
      (includeTickets && Boolean(ev.ticketLink));
    if (!hasLinks) return null;

    return (
      <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
        {ev.officialLink && (
          <a
            href={ev.officialLink}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl sm:rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Official Link' : 'ลิงก์ประกาศทางการ'}</span>
          </a>
        )}
        {ev.streamingLink && (
          <a
            href={ev.streamingLink}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl sm:rounded-full pfd-glass-btn text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] hover:border-[#A52B35] transition-colors"
          >
            <Video className="w-3.5 h-3.5 text-[#A52B35] shrink-0" />
            <span>{isEn ? 'Watch Online' : 'ช่องทางรับชมออนไลน์'}</span>
          </a>
        )}
        {includeTickets && ev.ticketLink && (
          <a
            href={ev.ticketLink}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 rounded-xl sm:rounded-full pfd-glass-btn text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] hover:border-[#A52B35] transition-colors"
          >
            <Ticket className="w-3.5 h-3.5 text-[#A52B35] shrink-0" />
            <span>{isEn ? 'Tickets / Registration' : 'จองบัตร / ลงทะเบียนร่วมงาน'}</span>
          </a>
        )}
      </div>
    );
  };

  // Sync when selectedEvent arrives from Search or Spotlight navigation
  useEffect(() => {
    if (!isFullPage || !selectedEvent) return;
    const evYm = resolveEventYearMonth(selectedEvent, baseYm);
    const parsed = parseYmToYearMonth(evYm, minScheduleTotal);
    if (parsed) {
      setActiveYearMonth((prev) =>
        prev.year === parsed.year && prev.monthIndex === parsed.monthIndex ? prev : parsed
      );
    }
    setSelectedDay((prev) =>
      prev === selectedEvent.dayOfMonth ? prev : selectedEvent.dayOfMonth
    );
    setFocusedDetailEvent((prev) =>
      prev?.id === selectedEvent.id ? prev : selectedEvent
    );
  }, [isFullPage, selectedEvent, baseYm, minScheduleTotal]);

  // Keep focusedDetailEvent aligned strictly with selectedDay without auto-jumping away from Today
  useEffect(() => {
    if (!isFullPage) return;
    const onDay = monthEvents.filter((ev) => ev.dayOfMonth === selectedDay);
    if (onDay.length > 0) {
      if (!focusedDetailEvent || !onDay.some((e) => e.id === focusedDetailEvent.id)) {
        setFocusedDetailEvent(onDay[0]);
      }
    } else if (focusedDetailEvent) {
      setFocusedDetailEvent(null);
    }
  }, [isFullPage, monthEvents, selectedDay, focusedDetailEvent]);

  const calendarDays = useMemo(() => {
    const days: {
      day: number;
      events: ScheduleEvent[];
      birthdays: MemberBirthdayEntry[];
    }[] = [];
    for (let d = 1; d <= activeMonth.daysInMonth; d += 1) {
      days.push({
        day: d,
        events: monthEvents.filter((ev) => ev.dayOfMonth === d),
        birthdays: monthBirthdays.filter((b) => b.day === d),
      });
    }
    return days;
  }, [activeMonth.daysInMonth, monthEvents, monthBirthdays]);

  const trailingBlankCount = useMemo(() => {
    const totalUsed = activeMonth.startWeekday + activeMonth.daysInMonth;
    const rem = totalUsed % 7;
    return rem === 0 ? 0 : 7 - rem;
  }, [activeMonth.startWeekday, activeMonth.daysInMonth]);

  const selectedDayEvents = useMemo(
    () => monthEvents.filter((ev) => ev.dayOfMonth === selectedDay),
    [monthEvents, selectedDay]
  );

  const selectedDayBirthdays = useMemo(
    () => monthBirthdays.filter((b) => b.day === selectedDay),
    [monthBirthdays, selectedDay]
  );

  const activeRightEvent =
    selectedDayEvents.find((ev) => ev.id === focusedDetailEvent?.id) ??
    selectedDayEvents[0] ??
    null;

  const isViewingToday =
    activeMonth.ymKey === today.ymKey && selectedDay === today.dayOfMonth;

  const agendaItems = useMemo(() => {
    type AgendaEntry =
      | { kind: 'birthday'; day: number; key: string; entry: MemberBirthdayEntry }
      | { kind: 'event'; day: number; key: string; event: ScheduleEvent };
    const list: AgendaEntry[] = [];
    for (const entry of monthBirthdays) {
      list.push({ kind: 'birthday', day: entry.day, key: `bday-${entry.member.id}`, entry });
    }
    for (const event of monthEvents) {
      list.push({ kind: 'event', day: event.dayOfMonth, key: `ev-${event.id}`, event });
    }
    return list.sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      if (a.kind !== b.kind) return a.kind === 'birthday' ? -1 : 1;
      return 0;
    });
  }, [monthBirthdays, monthEvents]);

  const handleSelectCalendarDay = (day: number, dayEvents: ScheduleEvent[]) => {
    setSelectedDay(day);
    if (dayEvents.length > 0) {
      setFocusedDetailEvent(dayEvents[0]);
    } else {
      setFocusedDetailEvent(null);
    }

    // On mobile viewports, gently bring the Selected Day Details header into view only if it's below the fold
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        const panel = detailsPanelRef.current;
        if (!panel) return;
        const rect = panel.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.72) {
          panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  };

  const handleMonthSwitch = (nextYear: number, nextMonthIndex: number) => {
    const clamped = clampScheduleMonth(nextYear, nextMonthIndex, minScheduleTotal);
    setActiveYearMonth(clamped);
    const nextYm = `${clamped.year}-${String(clamped.monthIndex + 1).padStart(2, '0')}`;
    const nextMonthEvs = filteredByMemberAndType
      .filter((ev) => resolveEventYearMonth(ev, baseYm) === nextYm)
      .sort((a, b) => a.dayOfMonth - b.dayOfMonth);
    if (today.ymKey === nextYm) {
      const todayMatch = nextMonthEvs.filter((ev) => ev.dayOfMonth === today.dayOfMonth);
      setSelectedDay(today.dayOfMonth);
      setFocusedDetailEvent(todayMatch[0] ?? null);
      return;
    }
    if (nextMonthEvs.length > 0) {
      setSelectedDay(nextMonthEvs[0].dayOfMonth);
      setFocusedDetailEvent(nextMonthEvs[0]);
    } else {
      const nextMonthBday = filteredBirthdays.find((b) => b.monthIndex === clamped.monthIndex);
      setSelectedDay(nextMonthBday ? nextMonthBday.day : 1);
      setFocusedDetailEvent(null);
    }
  };

  const handleJumpToBirthday = (entry: MemberBirthdayEntry) => {
    const targetYm = resolveNextBirthdayYearMonth(
      entry.monthIndex,
      entry.day,
      today.now.getFullYear(),
      today.now.getMonth(),
      today.dayOfMonth,
      minScheduleTotal
    );
    setActiveYearMonth(targetYm);
    setSelectedDay(entry.day);
    const ymStr = `${targetYm.year}-${String(targetYm.monthIndex + 1).padStart(2, '0')}`;
    const evsOnDay = filteredByMemberAndType.filter(
      (ev) => resolveEventYearMonth(ev, baseYm) === ymStr && ev.dayOfMonth === entry.day
    );
    setFocusedDetailEvent(evsOnDay[0] ?? null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        detailsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleJumpToToday = () => {
    const clamped = clampScheduleMonth(
      today.now.getFullYear(),
      today.now.getMonth(),
      minScheduleTotal
    );
    const targetYm = `${clamped.year}-${String(clamped.monthIndex + 1).padStart(2, '0')}`;
    setActiveYearMonth(clamped);
    const targetDay = targetYm === today.ymKey ? today.dayOfMonth : 1;
    setSelectedDay(targetDay);
    const matches = filteredByMemberAndType.filter(
      (ev) => resolveEventYearMonth(ev, baseYm) === targetYm && ev.dayOfMonth === targetDay
    );
    setFocusedDetailEvent(matches[0] ?? null);
  };

  return (
    <section
      id="schedule"
      className={`relative ${
        isFullPage
          ? 'pt-20 sm:pt-28 pb-12 sm:pb-16'
          : 'pfd-cv-section py-8 sm:py-11 border-t border-white/55 dark:border-white/10'
      } bg-white/15 dark:bg-[#0F1A16]/20`}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.3 }}
        className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-5"
      >
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-2 font-semibold tracking-wider text-rose-600 dark:text-rose-400">
                <DiceMark className="w-4 h-4" pips={3} colorful />
                <span>
                  {isFullPage
                    ? activeMonth.label.toUpperCase()
                    : isEn
                      ? 'TODAY'
                      : 'ตารางงานวันนี้'}
                </span>
              </span>
              <span aria-hidden="true" className="text-[#62544A] dark:text-[#BEB3A2]">
                ·
              </span>
              <span className="font-semibold text-[#241C18] dark:text-[#F4F3F8] tabular-nums">
                {isEn ? `Today: ${today.label}` : `วันปัจจุบัน: ${today.label}`}
              </span>
            </div>
            {isFullPage ? (
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#241C18] dark:text-[#F4F3F8]">
                {pageContent.heading}
              </h1>
            ) : (
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#241C18] dark:text-[#F4F3F8]">
                {pageContent.heading}
              </h2>
            )}
            {pageContent.subtitle &&
              !pageContent.subtitle.includes('เลือกเดือนและคลิกวันที่') && (
                <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.75] max-w-[65ch]">
                  {pageContent.subtitle}
                </p>
              )}
          </div>

          {isFullPage ? (
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
              {/* Row 1 on mobile: Calendar / List / Past Archive switcher + My Appointments pin filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="grid grid-cols-3 sm:inline-flex flex-1 sm:flex-none items-center gap-1 p-1 rounded-2xl sm:rounded-full pfd-glass-subtle shadow-xs">
                  <button
                    type="button"
                    onClick={() => setViewMode('calendar')}
                    className={`min-h-[38px] sm:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl sm:rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'calendar'
                        ? 'bg-[#A52B35] text-white shadow-xs'
                        : 'text-[#1F4234] dark:text-[#EBD5A7] hover:bg-white/60 dark:hover:bg-[#21362D]'
                    }`}
                  >
                    <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? 'Calendar' : 'ปฏิทิน'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`min-h-[38px] sm:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl sm:rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'list'
                        ? 'bg-[#A52B35] text-white shadow-xs'
                        : 'text-[#1F4234] dark:text-[#EBD5A7] hover:bg-white/60 dark:hover:bg-[#21362D]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? 'List' : 'รายการ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('archive')}
                    className={`min-h-[38px] sm:min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl sm:rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      viewMode === 'archive'
                        ? 'bg-[#A52B35] text-white shadow-xs'
                        : 'text-[#1F4234] dark:text-[#EBD5A7] hover:bg-white/60 dark:hover:bg-[#21362D]'
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? 'Archive' : 'ประวัติงาน'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyMyAppointments((prev) => !prev)}
                  className={`min-h-[46px] sm:min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 rounded-2xl sm:rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    onlyMyAppointments
                      ? 'bg-emerald-600 border-emerald-500 text-white shadow-[0_10px_24px_-10px_rgba(16,185,129,0.55)]'
                      : 'pfd-glass-btn text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35]'
                  }`}
                >
                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {isEn
                      ? `Saved (${savedReminderCount})`
                      : `นัดของฉัน (${savedReminderCount})`}
                  </span>
                </button>
              </div>

              {/* Row 2 on mobile: Online / Onsite Segmented Filter */}
              <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-2xl sm:rounded-full pfd-glass-subtle shadow-xs">
                {(['ALL', 'Online', 'Onsite'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTypeFilter(mode)}
                    className={`min-h-[38px] sm:min-h-[34px] px-3.5 rounded-xl sm:rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center ${
                      typeFilter === mode
                        ? 'bg-[#A52B35] text-white shadow-xs'
                        : 'text-[#1F4234] dark:text-[#EBD5A7] hover:bg-white/60 dark:hover:bg-[#21362D]'
                    }`}
                  >
                    {mode === 'ALL' ? (isEn ? 'All Types' : 'ทั้งหมด') : mode}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            onOpenFullPage && (
              <a
                href="/schedule"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onOpenFullPage();
                  }
                }}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl sm:rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-white text-xs sm:text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(165,43,53,0.55)] transition-colors cursor-pointer self-stretch lg:self-end whitespace-nowrap"
              >
                <CalendarIcon className="w-4 h-4 shrink-0" />
                <span>
                  {isEn
                    ? `Open Full Calendar (${currentMonthEventsCount} This Month)`
                    : `ดูปฏิทินตารางงานเต็ม (${currentMonthEventsCount} งานเดือนนี้)`}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </a>
            )
          )}
        </div>

        {/* HOMEPAGE VIEW — COMPACT TODAY ONLY */}
        {!isFullPage ? (
          <div className="relative overflow-hidden rounded-3xl pfd-xmas-card p-4 sm:p-6 space-y-4">
            <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-[3px] pfd-candy-stripe" />
            <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-[#E6D8C6] dark:border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex flex-col items-center justify-center shrink-0 shadow-xs">
                  <span className="text-[8px] font-bold uppercase tracking-wider leading-none">
                    TODAY
                  </span>
                  <span className="text-base font-bold tabular-nums leading-tight">
                    {String(today.dayOfMonth).padStart(2, '0')}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                    {today.label}
                  </p>
                  <h3 className="text-sm sm:text-base font-bold text-[#241C18] dark:text-[#F4F3F8] truncate">
                    {isEn ? "Today's DICE Schedule" : 'ตารางงานวันนี้ (Today)'}
                  </h3>
                </div>
              </div>

              <span className="text-xs font-medium text-[#62544A] dark:text-[#BEB3A2] tabular-nums">
                {todayEvents.length > 0
                  ? isEn
                    ? `${todayEvents.length} scheduled today`
                    : `มี ${todayEvents.length} งานในวันนี้`
                  : isEn
                    ? '0 events today'
                    : 'ไม่มีตารางงานวันนี้'}
              </span>
            </div>

            {todayBirthdays.length > 0 && (
              <div className="rounded-2xl border-2 border-[#C8941A] dark:border-[#F6D365] bg-[linear-gradient(135deg,#FFF6D6_0%,#FDE89B_55%,#F6CC5B_100%)] dark:bg-[linear-gradient(135deg,#5A3F0A_0%,#7A5612_55%,#4B3308_100%)] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-[0_10px_26px_-10px_rgba(180,122,16,0.5)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#A52B35] text-[#FFF4CC] flex items-center justify-center shrink-0 shadow-xs">
                    <Cake className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#8A222B] dark:text-[#FCE394]">
                      HAPPY BIRTHDAY
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#3E2504] dark:text-[#FFF8DF] truncate">
                      {todayBirthdays.map((b) => b.member.stageName).join(', ')}
                    </p>
                  </div>
                </div>
                {onOpenFullPage && (
                  <button
                    type="button"
                    onClick={onOpenFullPage}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-[#FFF8E1] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Celebrate on Calendar' : 'ดูการ์ดวันเกิดในปฏิทิน'}</span>
                  </button>
                )}
              </div>
            )}

            {todayEvents.length === 0 ? (
              <div className="py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#241C18] dark:text-[#F4F3F8]">
                    {isEn ? 'No events scheduled for today' : 'วันนี้ยังไม่มีตารางงาน'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.7] max-w-[65ch]">
                    {isEn
                      ? 'Open the full monthly calendar to check upcoming schedules for this month and next month.'
                      : 'กดเข้าไปที่หน้าปฏิทินเต็มเพื่อดูตารางงานทั้งหมดของเดือนนี้และเดือนถัดไปได้เลย'}
                  </p>
                </div>
                {onOpenFullPage && (
                  <a
                    href="/schedule"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onOpenFullPage();
                      }
                    }}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl sm:rounded-full pfd-glass-btn hover:bg-[#A52B35] text-[#1F4234] dark:text-[#EBD5A7] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <span>{isEn ? 'Browse Full Calendar' : 'เปิดปฏิทินตารางงานทั้งหมด'}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {todayEvents.map((ev) => {
                  const mode = normalizeScheduleMode(ev.eventType);
                  const unitStyle = UNIT_STYLE[resolveScheduleUnit(ev)];
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      data-pfd-block={`sched-home-${ev.id}`}
                      data-touch-armed={isArmed(`sched-home-${ev.id}`) ? 'true' : undefined}
                      onClick={(e) =>
                        handleBlockAction(`sched-home-${ev.id}`, () => onSelectEvent(ev), e)
                      }
                      className="group min-h-[76px] text-left p-3 sm:p-4 rounded-2xl pfd-glass-subtle hover:border-[#A52B35] transition-colors flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3.5 cursor-pointer min-w-0"
                    >
                      <div className="flex items-center justify-between sm:justify-center w-full sm:w-auto shrink-0">
                        <div
                          className={`w-10 h-10 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center shrink-0 ${unitStyle.selectedTileClass}`}
                        >
                          <span className="text-[8px] sm:text-[9px] font-bold tracking-wider text-white/90">
                            TODAY
                          </span>
                          <span className="text-sm sm:text-lg font-bold tabular-nums leading-tight">
                            {ev.dayNumber}
                          </span>
                        </div>
                        <ArrowRight className="sm:hidden w-3.5 h-3.5 text-[#6C5E53] group-hover:text-[#A52B35] shrink-0" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5 w-full">
                        <p className={`text-[10px] sm:text-[11px] font-semibold tabular-nums truncate ${unitStyle.textClass}`}>
                          {ev.timeDisplay}
                          <span className="hidden sm:inline"> · {mode} · {resolveScheduleUnit(ev)}</span>
                        </p>
                        <h4 className="text-xs sm:text-sm font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#EBD5A7] line-clamp-2">
                          <span className="pfd-card-title">{ev.title}</span>
                        </h4>
                        <p className="text-[10px] sm:text-xs text-[#6C5E53] dark:text-[#AFA392] truncate">
                          {ev.location !== '-' ? `${ev.location} · ` : ''}
                          {ev.relatedArtist}
                        </p>
                      </div>
                      <ArrowRight className="hidden sm:block w-4 h-4 text-[#6C5E53] group-hover:text-[#A52B35] shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* FULL CALENDAR PAGE (/schedule) — MOBILE-FIRST FLOW + DESKTOP 2-COLUMN SPLIT */
          <>
            <AnimatePresence>
              {reminderToast && (
                <motion.div
                  key="schedule-reminder-toast"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="rounded-2xl border border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/95 dark:bg-emerald-950/70 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-3"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span className="leading-relaxed">{reminderToast}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReminderToast(null)}
                    aria-label={isEn ? 'Dismiss notice' : 'ปิดข้อความแจ้งเตือน'}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-xl cursor-pointer hover:opacity-75 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Artist Filter Strip + Quick Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full min-w-0">
              <div className="relative min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto md:overflow-visible md:flex-wrap pb-1 md:pb-0 snap-x touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {ARTIST_FILTERS.map((token) => {
                    const isSelected = artistFilter === token;
                    const unitDotClass =
                      token === 'DICE'
                        ? 'bg-[#A52B35]'
                        : token === 'DICERED'
                          ? 'bg-rose-500'
                          : token === 'DICEBLUE'
                            ? 'bg-sky-500'
                            : null;

                    const chipColorClass = isSelected
                      ? token === 'DICERED'
                        ? 'bg-rose-500 border-rose-500 text-white shadow-xs'
                        : token === 'DICEBLUE'
                          ? 'bg-sky-500 border-sky-500 text-white shadow-xs'
                          : 'bg-[#A52B35] border-[#A52B35] text-white shadow-xs'
                      : token === 'DICE'
                        ? 'bg-[#F5EAE4] dark:bg-[#231B3E] border-[#C9B8FF] dark:border-[#4D3B94] text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35]'
                        : token === 'DICERED'
                          ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 hover:border-rose-500'
                          : token === 'DICEBLUE'
                            ? 'bg-sky-50 dark:bg-sky-950/35 border-sky-200 dark:border-sky-800/70 text-sky-700 dark:text-sky-300 hover:border-sky-500'
                            : 'pfd-glass-btn text-[#1F4234] dark:text-[#EBD5A7] hover:border-[#A52B35]';

                    return (
                      <button
                        key={token}
                        type="button"
                        onClick={() => setArtistFilter(token)}
                        className={`h-9 px-3 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 snap-start inline-flex items-center gap-1.5 cursor-pointer ${chipColorClass}`}
                      >
                        {unitDotClass && (
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSelected ? 'bg-white' : unitDotClass
                            }`}
                          />
                        )}
                        <span>
                          {token === 'ALL'
                            ? isEn
                              ? `All (${viewMode === 'archive' ? pastArchiveEvents.length : monthEvents.length})`
                              : `ทั้งหมด (${viewMode === 'archive' ? pastArchiveEvents.length : monthEvents.length})`
                            : token}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="relative w-full lg:w-64 xl:w-72 shrink-0">
                <Search className="w-3.5 h-3.5 text-[#A52B35] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isEn ? 'Search title or location...' : 'ค้นหางาน / สถานที่...'}
                  aria-label={isEn ? 'Search schedule events' : 'ค้นหาตารางงาน'}
                  className="w-full h-9 pl-9 pr-3.5 rounded-full pfd-glass-input text-xs focus:outline-none focus:border-[#A52B35]"
                />
              </div>
            </div>

            {viewMode === 'archive' ? (
              <div className="space-y-4">
                <div className="rounded-3xl pfd-glass-surface p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#241C18] dark:text-[#F4F3F8] flex items-center gap-2">
                      <Archive className="w-4 h-4 text-[#A52B35]" />
                      <span>
                        {isEn
                          ? 'DICE Past Events Archive'
                          : 'คลังประวัติตารางงานที่ผ่านมา'}
                      </span>
                    </h3>
                    <p className="text-xs text-[#62544A] dark:text-[#BEB3A2] mt-0.5">
                      {isEn
                        ? 'Browse completed events and past appearances sorted newest-first.'
                        : 'รวมงานที่ผ่านมาของ DICE เรียงตามวันที่ล่าสุด กดที่งานเพื่อดูรายละเอียดและโปสเตอร์'}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1F4234] dark:text-[#EBD5A7] tabular-nums">
                    {pastArchiveEvents.length} {isEn ? 'archived events' : 'งานที่ผ่านมา'}
                  </span>
                </div>

                {pastArchiveEvents.length === 0 ? (
                  <div className="rounded-3xl pfd-glass-surface p-10 text-center space-y-3 text-sm text-[#62544A] dark:text-[#BEB3A2]">
                    <p>
                      {isEn
                        ? 'No past events match your current filters.'
                        : 'ไม่พบประวัติงานที่ผ่านมาที่ตรงกับตัวกรอง'}
                    </p>
                    {(searchQuery || artistFilter !== 'ALL' || typeFilter !== 'ALL' || onlyMyAppointments) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setArtistFilter('ALL');
                          setTypeFilter('ALL');
                          setOnlyMyAppointments(false);
                        }}
                        className="px-4 py-1.5 rounded-full pfd-glass-btn text-[#1F4234] dark:text-[#EBD5A7] text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Reset Filters' : 'ล้างตัวกรอง'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-3xl pfd-glass-surface divide-y divide-[#E3D7C7]/60 dark:divide-white/10 overflow-hidden">
                    {pastArchiveEvents.map((ev) => {
                      const mode = normalizeScheduleMode(ev.eventType);
                      const unitKey = resolveScheduleUnit(ev);
                      const unitStyle = UNIT_STYLE[unitKey];
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          data-pfd-block={`sched-archive-${ev.id}`}
                          data-touch-armed={isArmed(`sched-archive-${ev.id}`) ? 'true' : undefined}
                          onClick={(e) =>
                            handleBlockAction(
                              `sched-archive-${ev.id}`,
                              () => onSelectEvent(ev),
                              e
                            )
                          }
                          className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-[#FBF5EE]/75 dark:hover:bg-[#15241E]/75 transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 ${unitStyle.miniBoxClass}`}
                            >
                              <span className="text-[10px] font-semibold uppercase">{ev.monthShort}</span>
                              <span className="text-lg font-bold tabular-nums leading-tight">{ev.dayNumber}</span>
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className={`font-bold ${unitStyle.textClass}`}>{unitKey}</span>
                                <span className="text-[#6C5E53]">·</span>
                                <span className="tabular-nums text-[#5D596C] dark:text-[#C5C1D6]">
                                  {ev.date} · {ev.timeDisplay}
                                </span>
                                <span className="text-[#6C5E53]">·</span>
                                <span className="text-[#5D596C] dark:text-[#C5C1D6]">{mode}</span>
                              </div>
                              <h4 className="text-sm sm:text-base font-bold leading-[1.45] pb-[2px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] line-clamp-2">
                                <span className="pfd-card-title">{ev.title}</span>
                              </h4>
                              <p className="text-xs text-[#62544A] dark:text-[#BEB3A2] line-clamp-1">
                                {ev.location !== '-' ? `${ev.location} · ` : ''}
                                {ev.relatedArtist}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#6C5E53] group-hover:text-[#A52B35] shrink-0 transition-transform group-hover:translate-x-0.5" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : viewMode === 'calendar' ? (
              <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start">
                {/*
                  Desktop: Left 5-col rail holds Calendar + Month Quick Jump + Dec Overview Posters.
                  Mobile (<lg): `contents` dissolves this wrapper so Order 1 = Calendar, Order 2 = Selected Day Details, Order 3 = Month Index & Posters!
                */}
                <div className="contents lg:block lg:col-span-5 lg:space-y-4">
                  {/* 1. COMPACT FROSTED CALENDAR */}
                  <div className="order-1 lg:order-none rounded-3xl pfd-glass-surface overflow-hidden">
                    {/* Compact Month Header */}
                    <div className="px-3.5 sm:px-4 py-3 border-b border-white/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/45 dark:bg-white/[0.04]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={resolveOptimizedImageUrl('/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png', 800)}
                          alt="PRIZE FOR DICE"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            const el = e.currentTarget;
                            const direct = resolveAppAssetUrl('/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png');
                            if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                              el.dataset.fb = '1';
                              el.src = direct;
                            }
                          }}
                          className="w-10 h-8 rounded-xl object-contain p-1 bg-white/80 dark:bg-white/10 dark:invert shrink-0"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#241C18] dark:text-[#F4F3F8] leading-tight truncate">
                            {activeMonth.label}
                          </h3>
                          <p className="text-[11px] text-[#62544A] dark:text-[#BEB3A2] tabular-nums">
                            {isEn ? `${monthEvents.length} events` : `${monthEvents.length} งานในเดือนนี้`}
                            {monthBirthdays.length > 0 && (
                              <span className="font-bold text-[#9E6B09] dark:text-[#FAD770]">
                                {' '}· {isEn ? `${monthBirthdays.length} birthday` : `วันเกิด ${monthBirthdays.length} คน`}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isViewingToday && (
                          <button
                            type="button"
                            onClick={handleJumpToToday}
                            className="h-9 px-2.5 rounded-full border border-amber-400/85 dark:border-amber-500/55 bg-amber-50 dark:bg-amber-950/40 hover:border-amber-500 text-[11px] font-semibold text-amber-800 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                          >
                            {isEn ? 'Today' : 'วันนี้'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex - 1)}
                          disabled={isAtMinMonth}
                          aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
                          className={`w-9 h-9 rounded-full pfd-glass-btn inline-flex items-center justify-center transition-colors ${
                            isAtMinMonth
                              ? 'opacity-35 cursor-not-allowed'
                              : 'hover:border-[#A52B35] text-[#1F4234] dark:text-[#F5EAE4] cursor-pointer'
                          }`}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <select
                          aria-label={isEn ? 'Select month' : 'เลือกเดือน'}
                          value={activeMonth.ymKey}
                          onChange={(e) => {
                            const parsed = parseYmToYearMonth(e.target.value, minScheduleTotal);
                            if (parsed) handleMonthSwitch(parsed.year, parsed.monthIndex);
                          }}
                          className="h-9 px-3 rounded-full pfd-glass-input text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] cursor-pointer"
                        >
                          {selectableMonths.map((m) => (
                            <option key={m.ymKey} value={m.ymKey}>
                              {m.shortLabel}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex + 1)}
                          aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
                          className="w-9 h-9 rounded-full pfd-glass-btn inline-flex items-center justify-center transition-colors hover:border-[#A52B35] text-[#1F4234] dark:text-[#F5EAE4] cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Weekday Headers */}
                    <div className="grid grid-cols-7 border-b border-white/55 dark:border-white/10 bg-white/45 dark:bg-white/[0.03]">
                      {WEEKDAYS.map((day, idx) => (
                        <div
                          key={day}
                          className={`py-2 text-center text-[10px] font-semibold tracking-wide ${
                            idx === 0 || idx === 6
                              ? 'text-[#A52B35]/80 dark:text-[#DEC084]/80'
                              : 'text-[#62544A] dark:text-[#BEB3A2]'
                          }`}
                        >
                          {day}
                        </div>
                      ))}
                    </div>

                    {/* Rounded-Square 7-Column Date Grid */}
                    <div className="grid grid-cols-7 p-2 sm:p-3 gap-1 sm:gap-1.5">
                      {Array.from({ length: activeMonth.startWeekday }).map((_, i) => (
                        <div
                          key={`lead-${i}`}
                          className="min-h-[46px] sm:min-h-[52px] rounded-xl sm:rounded-2xl bg-white/40 dark:bg-white/[0.025]"
                        />
                      ))}

                      {calendarDays.map(({ day, events: dayEvents, birthdays: dayBirthdays }) => {
                        const isToday =
                          activeMonth.ymKey === today.ymKey && today.dayOfMonth === day;
                        const isSelected = selectedDay === day;
                        const hasEvents = dayEvents.length > 0;
                        const hasBirthday = dayBirthdays.length > 0;
                        const dayUnits = Array.from(
                          new Set(dayEvents.map((ev) => resolveScheduleUnit(ev)))
                        );
                        const primaryUnit: ScheduleUnitKey = dayUnits[0] || 'DICE';
                        const primaryStyle = UNIT_STYLE[primaryUnit];
                        const dayHasPinnedReminder = dayEvents.some((ev) => Boolean(savedReminders[ev.id]));
                        const bdayTooltip = hasBirthday
                          ? isEn
                            ? `Birthday: ${dayBirthdays.map((b) => b.member.stageName).join(', ')}`
                            : `วันเกิด ${dayBirthdays.map((b) => b.member.stageName).join(', ')}`
                          : undefined;

                        return (
                          <button
                            key={day}
                            type="button"
                            title={bdayTooltip}
                            onClick={() => handleSelectCalendarDay(day, dayEvents)}
                            aria-label={`${day} ${activeMonth.shortLabel}${
                              hasBirthday
                                ? ` - ${bdayTooltip}`
                                : ''
                            }${hasEvents ? ` (${dayEvents.length})` : ''}`}
                            aria-pressed={isSelected}
                            className={`relative min-h-[54px] sm:min-h-[60px] rounded-xl sm:rounded-2xl p-1 sm:p-1.5 flex flex-col items-center justify-between transition-[transform,background-color,border-color,color,box-shadow] cursor-pointer ${
                              hasBirthday
                                ? isSelected
                                  ? 'z-10 border-2 bg-[linear-gradient(145deg,#A52B35_0%,#8E202A_55%,#66151C_100%)] border-[#FAD770] text-[#FFF8E1] ring-2 ring-[#F5C542] ring-offset-2 dark:ring-offset-[#0E1A15] shadow-[0_14px_30px_-8px_rgba(165,43,53,0.78)] scale-[1.03]'
                                  : 'z-10 border-2 bg-[linear-gradient(145deg,#FFF6D1_0%,#FDE182_55%,#EAB844_100%)] dark:bg-[linear-gradient(145deg,#6F4C0B_0%,#926612_55%,#533807_100%)] border-[#A66F08] dark:border-[#FAD770] text-[#3F2503] dark:text-[#FFF8DC] ring-2 ring-[#EAB844]/60 dark:ring-[#FAD770]/45 shadow-[0_10px_22px_-6px_rgba(180,122,16,0.62)] hover:scale-[1.04]'
                                : isSelected
                                  ? hasEvents
                                    ? `border ${primaryStyle.selectedTileClass}${
                                        isToday
                                          ? ' ring-2 ring-amber-400 ring-offset-1 dark:ring-offset-[#13201B]'
                                          : ''
                                      }`
                                    : isToday
                                      ? 'border bg-amber-500 border-amber-500 text-white shadow-[0_8px_18px_-6px_rgba(245,158,11,0.55)]'
                                      : 'border bg-[#A52B35] border-[#A52B35] text-white shadow-[0_8px_18px_-6px_rgba(165,43,53,0.6)]'
                                  : isToday
                                    ? hasEvents
                                      ? `border ${primaryStyle.tileClass} border-amber-500 dark:border-amber-400 ring-2 ring-amber-400/75 dark:ring-amber-400/60`
                                      : 'border bg-amber-50/95 dark:bg-amber-950/40 border-amber-500 dark:border-amber-400 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/65'
                                    : hasEvents
                                      ? `border ${primaryStyle.tileClass}`
                                      : 'border pfd-glass-subtle text-[#62544A] dark:text-[#BEB3A2] hover:border-[#A52B35]/45'
                            }`}
                          >
                            {hasBirthday && (
                              <span
                                aria-hidden="true"
                                className={`absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow-sm border ${
                                  isSelected
                                    ? 'bg-[#FAD770] border-[#8E202A] text-[#66151C]'
                                    : 'bg-[#A52B35] border-[#FFF6D1] text-[#FFF6D1]'
                                }`}
                              >
                                <Cake className="w-2.5 h-2.5" />
                              </span>
                            )}
                            {!hasBirthday && dayHasPinnedReminder && (
                              <span
                                title={isEn ? 'You have a reminder set on this day' : 'คุณมีนัดงานศิลปินในวันนี้'}
                                className={`absolute top-1 right-1 w-2 h-2 rounded-full ring-1 ring-white dark:ring-[#13201B] ${
                                  isSelected ? 'bg-emerald-300' : 'bg-emerald-500'
                                }`}
                              />
                            )}
                            <span
                              className={`tabular-nums leading-none mt-0.5 ${
                                hasBirthday ? 'text-[13px] sm:text-[14px] font-black' : 'text-xs font-bold'
                              }`}
                            >
                              {day}
                            </span>

                            <div className="flex flex-col items-center justify-center gap-0.5 min-h-[14px] w-full">
                              {hasBirthday ? (
                                <>
                                  <span
                                    className={`text-[7.5px] sm:text-[8.5px] font-extrabold tracking-wide uppercase leading-none truncate max-w-full px-0.5 ${
                                      isSelected
                                        ? 'text-[#FCE69B]'
                                        : 'text-[#8C2028] dark:text-[#FDE49B]'
                                    }`}
                                  >
                                    {dayBirthdays.length > 1
                                      ? `${dayBirthdays.length} BDAY`
                                      : dayBirthdays[0].shortName}
                                  </span>
                                  {hasEvents && (
                                    <div className="flex items-center justify-center gap-0.5">
                                      {dayUnits.slice(0, 2).map((unitKey) => (
                                        <span
                                          key={unitKey}
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            isSelected ? 'bg-[#FFF8E1]' : UNIT_STYLE[unitKey].dotClass
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </>
                              ) : hasEvents ? (
                                <div className="flex items-center justify-center gap-0.5">
                                  {dayUnits.slice(0, 2).map((unitKey) => (
                                    <span
                                      key={unitKey}
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isSelected ? 'bg-white' : UNIT_STYLE[unitKey].dotClass
                                      }`}
                                    />
                                  ))}
                                  {dayEvents.length > 1 && (
                                    <span
                                      className={`text-[9px] font-bold tabular-nums leading-none ml-0.5 ${
                                        isSelected ? 'text-white' : primaryStyle.textClass
                                      }`}
                                    >
                                      ×{dayEvents.length}
                                    </span>
                                  )}
                                </div>
                              ) : isToday && !isSelected ? (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                              ) : (
                                <span className="h-1.5" />
                              )}
                            </div>
                          </button>
                        );
                      })}

                      {Array.from({ length: trailingBlankCount }).map((_, i) => (
                        <div
                          key={`trail-${i}`}
                          className="min-h-[54px] sm:min-h-[60px] rounded-xl sm:rounded-2xl bg-white/40 dark:bg-white/[0.025]"
                        />
                      ))}
                    </div>

                    {/* Unit & Birthday Color Legend */}
                    <div className="px-4 py-2.5 border-t border-white/55 dark:border-white/10 bg-white/45 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62544A] dark:text-[#BEB3A2]">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#8A5A06] dark:text-[#FAD770]">
                          <span className="w-4 h-4 rounded-[5px] border-2 border-[#A66F08] dark:border-[#FAD770] bg-[linear-gradient(145deg,#FFF4CC,#EAB844)] dark:bg-[linear-gradient(145deg,#6F4C0B,#926612)] inline-flex items-center justify-center">
                            <Cake className="w-2.5 h-2.5 text-[#8E202A] dark:text-[#FFF8DC]" />
                          </span>
                          <span>{isEn ? 'DICE Birthday' : 'วันเกิด DICE'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-300">
                          <span className="w-2.5 h-2.5 rounded-[4px] border-2 border-amber-500 bg-amber-100 dark:bg-amber-950/60" />
                          <span>{isEn ? 'Today' : 'วันนี้'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span className="w-2 h-2 rounded-full bg-[#A52B35]" />
                          <span>DICE</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span className="w-2 h-2 rounded-full bg-rose-500" />
                          <span>DICERED</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span className="w-2 h-2 rounded-full bg-sky-500" />
                          <span>DICEBLUE</span>
                        </span>
                      </div>
                      <span className="text-[10px]">
                        {isEn ? 'Tap a date to inspect' : 'แตะวันที่เพื่อดูรายละเอียด'}
                      </span>
                    </div>
                  </div>

                  {/* 3. MONTH QUICK-JUMP INDEX & ALL 10 BIRTHDAYS DIRECTORY */}
                  <div className="order-3 lg:order-none space-y-4">
                    {(monthEvents.length > 0 || monthBirthdays.length > 0) && (
                      <div className="rounded-3xl pfd-glass-surface p-4 space-y-2.5">
                        <p className="text-xs font-bold text-[#241C18] dark:text-[#F4F3F8]">
                          {isEn
                            ? `Summary for ${activeMonth.label}`
                            : `สรุปประจำเดือน ${activeMonth.label}`}
                        </p>

                        {/* Highlighted birthdays in this month pinned right at the top */}
                        {monthBirthdays.length > 0 && (
                          <div className="space-y-1.5">
                            {monthBirthdays.map((b) => {
                              const isSelectedBday = selectedDay === b.day;
                              return (
                                <button
                                  key={`bday-jump-${b.member.id}`}
                                  type="button"
                                  onClick={() => handleSelectCalendarDay(b.day, monthEvents.filter((e) => e.dayOfMonth === b.day))}
                                  className={`w-full text-left p-2.5 rounded-2xl border-2 flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                                    isSelectedBday
                                      ? 'bg-[linear-gradient(135deg,#A52B35_0%,#7C1B24_100%)] border-[#FAD770] text-[#FFF8E1] shadow-[0_8px_20px_-8px_rgba(165,43,53,0.6)]'
                                      : 'bg-[linear-gradient(135deg,#FFF5D2_0%,#FCE084_100%)] dark:bg-[linear-gradient(135deg,#5D3F09_0%,#7E5810_100%)] border-[#B47A10] dark:border-[#FAD770] text-[#402603] dark:text-[#FFF7D6] hover:brightness-[1.03]'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                                        isSelectedBday
                                          ? 'bg-[#FAD770] border-[#FFF8E1] text-[#6A161E]'
                                          : 'bg-[#A52B35] border-[#FFF4CC] text-[#FFF4CC]'
                                      }`}
                                    >
                                      <Cake className="w-3.5 h-3.5" />
                                      <span className="text-[9px] font-black leading-none tabular-nums">
                                        {b.day}
                                      </span>
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-extrabold leading-snug truncate">
                                        {isEn ? `Birthday: ${b.member.stageName}` : `วันเกิด ${b.member.stageName}`}
                                      </p>
                                      <p
                                        className={`text-[10.5px] font-medium truncate ${
                                          isSelectedBday
                                            ? 'text-[#FCE59A]'
                                            : 'text-[#6B4608] dark:text-[#FDE49B]'
                                        }`}
                                      >
                                        {b.member.birthday} · {b.unit}
                                      </p>
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[10px] font-black tracking-wider uppercase shrink-0 ${
                                      isSelectedBday ? 'text-[#FAD770]' : 'text-[#8E202A] dark:text-[#FCE59A]'
                                    }`}
                                  >
                                    BDAY
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {monthEvents.length > 0 && (
                          <div className="max-h-60 overflow-y-auto divide-y divide-[#EFEBF7]/85 dark:divide-[#242034] pr-0.5">
                            {monthEvents.map((ev) => {
                              const unitKey = resolveScheduleUnit(ev);
                              const unitStyle = UNIT_STYLE[unitKey];
                              const isCurrent = activeRightEvent?.id === ev.id;
                              return (
                                <button
                                  key={ev.id}
                                  type="button"
                                  data-pfd-block={`sched-cal-jump-${ev.id}`}
                                  data-touch-armed={isArmed(`sched-cal-jump-${ev.id}`) ? 'true' : undefined}
                                  onClick={(e) =>
                                    handleBlockAction(
                                      `sched-cal-jump-${ev.id}`,
                                      () => handleSelectCalendarDay(ev.dayOfMonth, [ev]),
                                      e
                                    )
                                  }
                                  className={`group w-full min-h-[52px] text-left py-2 px-2.5 rounded-2xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                    isCurrent
                                      ? 'bg-[#F5EAE4] dark:bg-[#231B3E] text-[#1F4234] dark:text-white'
                                      : 'hover:bg-[#FAF9FC] dark:hover:bg-[#13201B]/75'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-8 h-8 rounded-xl text-xs font-bold tabular-nums inline-flex items-center justify-center shrink-0 ${unitStyle.miniBoxClass}`}
                                    >
                                      {ev.dayNumber}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold leading-[1.45] pb-[1px] line-clamp-2">
                                        <span className="pfd-card-title">{ev.title}</span>
                                      </p>
                                      <p className="text-[11px] text-[#62544A] dark:text-[#BEB3A2] truncate tabular-nums">
                                        {ev.timeDisplay} · {ev.relatedArtist}
                                      </p>
                                    </div>
                                  </div>
                                  <span className={`text-[10px] font-bold shrink-0 ${unitStyle.textClass}`}>
                                    {unitKey}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* All 10 DICE Member Birthdays Quick-Jump Directory */}
                    {allBirthdays.length > 0 && (
                      <div className="rounded-3xl pfd-xmas-card p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F4234] dark:text-[#FAF4EC]">
                            <Cake className="w-3.5 h-3.5 text-[#B47A10] dark:text-[#FAD770]" />
                            <span>{isEn ? 'All 10 DICE Birthdays' : 'วันเกิดน้อง DICE ทั้ง 10 คน'}</span>
                          </p>
                          <span className="text-[10px] font-medium text-[#7C6B5B] dark:text-[#A39887]">
                            {isEn ? 'Tap to jump' : 'กดเพื่อไปเดือนเกิด'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {allBirthdays.map((b) => {
                            const isThisMonth = b.monthIndex === activeMonth.monthIndex;
                            const shortMonth = isEn
                              ? SHORT_MONTHS_EN[b.monthIndex]
                              : SHORT_MONTHS_TH[b.monthIndex];
                            return (
                              <button
                                key={`all-bday-${b.member.id}`}
                                type="button"
                                onClick={() => handleJumpToBirthday(b)}
                                className={`text-left px-2.5 py-2 rounded-xl border flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                                  isThisMonth
                                    ? 'bg-[linear-gradient(135deg,#FFF4CC,#FDE082)] dark:bg-[linear-gradient(135deg,#664509,#8B6111)] border-[#B47A10] dark:border-[#FAD770] text-[#3F2503] dark:text-[#FFF8DC] shadow-xs'
                                    : 'bg-white/65 dark:bg-white/[0.04] border-[#E3D7C7] dark:border-white/10 text-[#241C18] dark:text-[#EDE4D8] hover:border-[#B47A10] dark:hover:border-[#FAD770]/60'
                                }`}
                              >
                                <span className="text-[11px] font-bold truncate">{b.shortName}</span>
                                <span
                                  className={`text-[10px] font-semibold tabular-nums shrink-0 ${
                                    isThisMonth
                                      ? 'text-[#8A222B] dark:text-[#FCE394]'
                                      : 'text-[#756558] dark:text-[#AFA492]'
                                  }`}
                                >
                                  {b.day} {shortMonth}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. SELECTED DAY EVENT DETAILS PANEL (Appears directly below Calendar on mobile, sticky Right Column on desktop) */}
                <div
                  ref={detailsPanelRef}
                  className="order-2 lg:order-none lg:col-span-7 lg:sticky lg:top-24 scroll-mt-20"
                >
                  <div className="rounded-3xl pfd-glass-surface overflow-hidden">
                    {/* Right Panel Top Bar */}
                    <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-white/45 dark:bg-white/[0.04]">
                      <span className="text-xs font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums">
                        {String(selectedDay).padStart(2, '0')} {activeMonth.shortLabel}
                        {activeMonth.ymKey === today.ymKey && selectedDay === today.dayOfMonth && (
                          <span className="ml-1.5 text-amber-700 dark:text-amber-300">
                            {isEn ? '(TODAY)' : '(วันนี้)'}
                          </span>
                        )}
                      </span>
                      {selectedDayEvents.length > 1 ? (
                        <span className="text-xs font-bold text-[#1F4234] dark:text-[#EBD5A7] tabular-nums">
                          {isEn
                            ? `${selectedDayEvents.length} Events`
                            : `${selectedDayEvents.length} งานในวันนี้`}
                        </span>
                      ) : activeRightEvent ? (
                        <span className="text-xs font-semibold tabular-nums">
                          <span className={UNIT_STYLE[resolveScheduleUnit(activeRightEvent)].textClass}>
                            {resolveScheduleUnit(activeRightEvent)}
                          </span>
                          <span className="mx-1.5 text-[#6C5E53]">·</span>
                          <span className="text-[#5D596C] dark:text-[#C5C1D6]">
                            {normalizeScheduleMode(activeRightEvent.eventType)}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    {/* Multi-event jump tabs on the same day */}
                    {selectedDayEvents.length > 1 && (
                      <div className="px-4 sm:px-6 py-2.5 border-b border-white/55 dark:border-white/10 flex items-center gap-1.5 overflow-x-auto bg-white/45 dark:bg-white/[0.03] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {selectedDayEvents.map((ev, idx) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setFocusedDetailEvent(ev);
                              const el = document.getElementById(`schedule-day-event-${ev.id}`);
                              el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }}
                            className={`min-h-[36px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                              activeRightEvent?.id === ev.id
                                ? 'bg-[#A52B35] text-white shadow-xs'
                                : 'pfd-glass-btn text-[#1F4234] dark:text-[#F4F3F8] hover:border-[#A52B35]'
                            }`}
                          >
                            {idx + 1}. {ev.timeDisplay}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Featured Birthday Celebration Card(s) when selected day is a DICE birthday */}
                    {selectedDayBirthdays.length > 0 && (
                      <div className="divide-y divide-[#D4A32A]/40">
                        {selectedDayBirthdays.map((b) => {
                          const ageTurning = b.birthYear ? activeMonth.year - b.birthYear : null;
                          const hasCustomPhoto = !isUnifiedBrandPlaceholder(b.member.photo);
                          return (
                            <article
                              key={`bday-detail-${b.member.id}`}
                              className="relative overflow-hidden bg-[linear-gradient(145deg,#FFF8DE_0%,#FDE89D_52%,#F4CA5E_100%)] dark:bg-[linear-gradient(145deg,#4B3409_0%,#6A490D_55%,#3F2A07_100%)] p-5 sm:p-6 space-y-4 border-b-2 border-[#B47A10]/60 dark:border-[#FAD770]/50"
                            >
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute top-0 inset-x-0 h-[4px] bg-[linear-gradient(90deg,#A52B35_0%,#FAD770_50%,#A52B35_100%)]"
                              />
                              <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 border-2 border-[#A52B35] dark:border-[#FAD770] bg-[#A52B35] shadow-[0_12px_26px_-10px_rgba(165,43,53,0.65)] flex items-center justify-center mx-auto sm:mx-0">
                                  {hasCustomPhoto ? (
                                    <img
                                      src={resolveOptimizedImageUrl(b.member.photo, 260)}
                                      alt={b.member.stageName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover object-top"
                                    />
                                  ) : (
                                    <div className="flex flex-col items-center justify-center text-[#FFF4CC] gap-1">
                                      <Cake className="w-8 h-8" />
                                      <span className="text-[9px] font-black tracking-widest uppercase">
                                        {b.shortName}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
                                  <p className="inline-flex items-center gap-1.5 text-[11px] font-black tracking-[0.14em] uppercase text-[#8E202A] dark:text-[#FCE394]">
                                    <Cake className="w-3.5 h-3.5" />
                                    <span>HAPPY BIRTHDAY · {b.unit}</span>
                                  </p>
                                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#3E2504] dark:text-[#FFF8DF] leading-tight">
                                    {isEn
                                      ? `Happy Birthday, ${b.member.stageName}!`
                                      : `สุขสันต์วันเกิด ${b.member.stageName}!`}
                                  </h3>
                                  <p className="text-xs sm:text-sm font-medium text-[#5C3A06] dark:text-[#FBE8AE] leading-relaxed">
                                    <span>{b.member.thaiName}</span>
                                    <span aria-hidden="true"> · </span>
                                    <span>{b.member.fullName}</span>
                                  </p>
                                  <p className="text-xs font-semibold text-[#7A4E08] dark:text-[#FAD770] tabular-nums">
                                    {b.member.birthday}
                                    {b.birthYear ? ` ${b.birthYear}` : ''}
                                    {ageTurning !== null && ageTurning > 0 && (
                                      <>
                                        <span aria-hidden="true"> · </span>
                                        <span>
                                          {isEn
                                            ? `Turning ${ageTurning} in ${activeMonth.year}`
                                            : `อายุครบ ${ageTurning} ปี ในปี ${activeMonth.year + 543}`}
                                        </span>
                                      </>
                                    )}
                                    {b.member.hashtag && (
                                      <>
                                        <span aria-hidden="true"> · </span>
                                        <span>{b.member.hashtag}</span>
                                      </>
                                    )}
                                  </p>
                                </div>
                              </div>

                              <div className="pt-3 border-t border-[#B47A10]/30 dark:border-[#FAD770]/25 flex flex-wrap items-center justify-center sm:justify-between gap-2.5">
                                <p className="text-xs text-[#593805] dark:text-[#F8E7B2]">
                                  {isEn
                                    ? `Wishing ${b.shortName} a bright, healthy, and joyful year ahead with PRIZE.`
                                    : `ขอให้ ${b.member.stageName} มีความสุข สุขภาพแข็งแรง และเปล่งประกายเคียงข้างพี่ไพรซ์ไปนาน ๆ`}
                                </p>
                                {b.member.officialLinks && b.member.officialLinks.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {b.member.officialLinks.slice(0, 2).map((lnk) => (
                                      <a
                                        key={lnk.url}
                                        href={lnk.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-[#FFF8E1] text-[11px] font-semibold transition-colors"
                                      >
                                        <span>{lnk.label}</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {selectedDayEvents.length > 0 ? (
                      <div className="divide-y divide-[#E3D7C7]/85 dark:divide-[#263B32]">
                        {selectedDayEvents.map((ev, idx) => {
                          const unitKey = resolveScheduleUnit(ev);
                          const unitStyle = UNIT_STYLE[unitKey];
                          const isHighlighted =
                            selectedDayEvents.length > 1 && activeRightEvent?.id === ev.id;
                          return (
                            <article
                              key={ev.id}
                              id={`schedule-day-event-${ev.id}`}
                              className={`p-4 sm:p-6 space-y-5 transition-colors ${
                                isHighlighted ? 'bg-[#FBF9FF]/75 dark:bg-[#1B162C]/45' : ''
                              }`}
                            >
                              {selectedDayEvents.length > 1 && (
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                                  <span className="text-xs font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums">
                                    {isEn ? `Event ${idx + 1}` : `งานที่ ${idx + 1}`} · {ev.timeDisplay}
                                  </span>
                                  <span className="text-xs font-semibold">
                                    <span className={unitStyle.textClass}>{unitKey}</span>
                                    <span className="mx-1.5 text-[#6C5E53]">·</span>
                                    <span className="text-[#5D596C] dark:text-[#C5C1D6]">
                                      {normalizeScheduleMode(ev.eventType)}
                                    </span>
                                  </span>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 sm:gap-5 items-start">
                                <div className="sm:col-span-5 max-w-[260px] mx-auto sm:max-w-none w-full">
                                  <EventPosterCard
                                    event={ev}
                                    onPreviewPoster={(src) => setOverviewPosterUrl(src)}
                                  />
                                </div>

                                <div className="sm:col-span-7 space-y-2.5">
                                  <p className="text-xs font-semibold text-[#1F4234] dark:text-[#EBD5A7]">
                                    {unitKey} · {normalizeScheduleMode(ev.eventType)} · {ev.accessType}
                                  </p>
                                  <h3 className="text-lg sm:text-xl font-bold text-[#241C18] dark:text-[#F4F3F8] leading-snug">
                                    {ev.title}
                                  </h3>
                                  <p className="text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.75] max-w-[65ch]">
                                    {ev.description}
                                  </p>
                                </div>
                              </div>

                              {renderEventMetaList(ev)}
                              {renderCalendarReminderCard(ev)}
                              {renderExternalLinks(ev, true)}
                            </article>
                          );
                        })}
                      </div>
                    ) : selectedDayBirthdays.length === 0 ? (
                      <div className="p-6 sm:p-10 text-center space-y-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#F5EAE4] dark:bg-[#1B3128] flex items-center justify-center mx-auto">
                          <CalendarIcon className="w-6 h-6 text-[#A52B35]" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-[#241C18] dark:text-[#F4F3F8]">
                            {activeMonth.ymKey === today.ymKey && selectedDay === today.dayOfMonth
                              ? isEn
                                ? 'No events scheduled for today'
                                : 'วันนี้ยังไม่มีตารางงาน'
                              : isEn
                                ? `No events on ${String(selectedDay).padStart(2, '0')} ${activeMonth.shortLabel}`
                                : `ไม่มีตารางงานในวันที่ ${selectedDay} ${activeMonth.label}`}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2] max-w-[46ch] mx-auto leading-[1.7]">
                            {onlyMyAppointments
                              ? isEn
                                ? 'You have no pinned appointments on this date. Show all official schedules or pin an event from the calendar.'
                                : 'คุณยังไม่ได้ปักหมุดนัดหมายไว้ในวันนี้ กดดูตารางงานทั้งหมดหรือเลือกวันที่มีงานเพื่อตั้งปฏิทินเตือนความจำ'
                              : isEn
                                ? 'Tap a colored date tile on the calendar or switch to List view to browse all schedules this month.'
                                : 'แตะวันที่มีจุดสีบนปฏิทิน หรือสลับเป็นมุมมองรายการเพื่อดูตารางงานทั้งหมดของเดือนนี้'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {onlyMyAppointments && (
                            <button
                              type="button"
                              onClick={() => setOnlyMyAppointments(false)}
                              className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-full pfd-glass-btn hover:border-[#A52B35] text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] transition-colors cursor-pointer"
                            >
                              <CalendarIcon className="w-3.5 h-3.5 text-[#A52B35]" />
                              <span>{isEn ? 'Show All Schedules' : 'แสดงตารางงานทั้งหมด'}</span>
                            </button>
                          )}
                          {monthEvents.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setViewMode('list')}
                              className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-full bg-[#A52B35] hover:bg-[#8E202A] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <List className="w-3.5 h-3.5" />
                              <span>
                                {isEn
                                  ? `View Month List (${monthEvents.length})`
                                  : `ดูรายการทั้งเดือน (${monthEvents.length})`}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Readable List View — Mobile Agenda Ergonomics + Quick Pin */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isAtMinMonth}
                      onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex - 1)}
                      aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
                      className="h-10 w-10 rounded-full pfd-glass-btn text-[#1F4234] dark:text-[#F5EAE4] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <select
                      aria-label={isEn ? 'Select month' : 'เลือกเดือน'}
                      value={activeMonth.ymKey}
                      onChange={(e) => {
                        const parsed = parseYmToYearMonth(e.target.value, minScheduleTotal);
                        if (parsed) handleMonthSwitch(parsed.year, parsed.monthIndex);
                      }}
                      className="h-10 px-4 rounded-full pfd-glass-input text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] cursor-pointer"
                    >
                      {selectableMonths.map((m) => (
                        <option key={m.ymKey} value={m.ymKey}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMonthSwitch(activeMonth.year, activeMonth.monthIndex + 1)}
                      aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
                      className="h-10 w-10 rounded-full pfd-glass-btn text-[#1F4234] dark:text-[#F5EAE4] inline-flex items-center justify-center hover:border-[#A52B35] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    {!isViewingToday && (
                      <button
                        type="button"
                        onClick={handleJumpToToday}
                        className="h-10 px-3.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-400/85 dark:border-amber-500/55 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:border-amber-500 cursor-pointer whitespace-nowrap"
                      >
                        {isEn ? 'Today' : 'วันนี้'}
                      </button>
                    )}
                  </div>
                  <span className="text-xs font-medium text-[#62544A] dark:text-[#BEB3A2] tabular-nums">
                    {monthEvents.length} {isEn ? 'events' : 'รายการ'}
                    {monthBirthdays.length > 0 && (
                      <span className="font-bold text-[#9E6B09] dark:text-[#FAD770]">
                        {' '}· {isEn ? `${monthBirthdays.length} birthday` : `วันเกิด ${monthBirthdays.length} คน`}
                      </span>
                    )}
                  </span>
                </div>

                {agendaItems.length === 0 ? (
                  <div className="rounded-3xl pfd-glass-surface p-8 sm:p-10 text-center text-sm text-[#62544A] dark:text-[#BEB3A2] space-y-3">
                    <p>
                      {onlyMyAppointments
                        ? isEn
                          ? `No pinned appointments in ${activeMonth.label}.`
                          : `ยังไม่มีนัดหมายที่คุณปักหมุดไว้ในเดือน ${activeMonth.label}`
                        : isEn
                          ? `No events scheduled in ${activeMonth.label} yet.`
                          : `ยังไม่มีตารางงานในเดือน ${activeMonth.label}`}
                    </p>
                    {onlyMyAppointments && (
                      <button
                        type="button"
                        onClick={() => setOnlyMyAppointments(false)}
                        className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-full pfd-glass-btn text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] hover:border-[#A52B35] cursor-pointer"
                      >
                        <CalendarIcon className="w-3.5 h-3.5 text-[#A52B35]" />
                        <span>{isEn ? 'Show All Schedules' : 'แสดงตารางงานทั้งหมด'}</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-3xl pfd-glass-surface divide-y divide-[#E3D7C7]/60 dark:divide-white/10 overflow-hidden">
                    {agendaItems.map((item) => {
                      if (item.kind === 'birthday') {
                        const b = item.entry;
                        const ageTurning = b.birthYear ? activeMonth.year - b.birthYear : null;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setViewMode('calendar');
                              handleSelectCalendarDay(b.day, monthEvents.filter((e) => e.dayOfMonth === b.day));
                            }}
                            className="w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-left bg-[linear-gradient(135deg,#FFF7DC_0%,#FDE593_60%,#F5CB58_100%)] dark:bg-[linear-gradient(135deg,#5B3E0A_0%,#7A5510_60%,#4B3307_100%)] hover:brightness-[1.02] transition-all cursor-pointer border-l-4 border-[#A52B35] dark:border-[#FAD770]"
                          >
                            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                              <div className="w-14 h-14 sm:w-15 sm:h-15 rounded-2xl bg-[#A52B35] border-2 border-[#FFF6D1] dark:border-[#FAD770] text-[#FFF6D1] flex flex-col items-center justify-center shrink-0 shadow-sm">
                                <Cake className="w-4 h-4 mb-0.5" />
                                <span className="text-lg font-black tabular-nums leading-none">
                                  {b.day}
                                </span>
                              </div>
                              <div className="min-w-0 space-y-1 flex-1">
                                <p className="text-[11px] font-black tracking-[0.1em] uppercase text-[#8E202A] dark:text-[#FCE394]">
                                  HAPPY BIRTHDAY · {b.unit}
                                  {ageTurning !== null && ageTurning > 0 && ` · ${isEn ? `TURNING ${ageTurning}` : `ครบ ${ageTurning} ปี`}`}
                                </p>
                                <h3 className="text-sm sm:text-base font-extrabold text-[#3E2504] dark:text-[#FFF8DF] leading-snug">
                                  {isEn ? `Birthday of ${b.member.stageName}` : `วันเกิด ${b.member.stageName}`}
                                </h3>
                                <p className="text-xs font-medium text-[#6B4507] dark:text-[#FBE8AE] truncate">
                                  {b.member.birthday} · {b.member.thaiName} ({b.member.fullName})
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#8E202A] dark:text-[#FAD770] whitespace-nowrap pl-[70px] sm:pl-0">
                              <span>{isEn ? 'View Card' : 'ดูการ์ดวันเกิด'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        );
                      }

                      const ev = item.event;
                      const isToday =
                        activeMonth.ymKey === today.ymKey && today.dayOfMonth === ev.dayOfMonth;
                      const mode = normalizeScheduleMode(ev.eventType);
                      const unitKey = resolveScheduleUnit(ev);
                      const unitStyle = UNIT_STYLE[unitKey];
                      const isPinned = Boolean(savedReminders[ev.id]);

                      return (
                        <div
                          key={ev.id}
                          data-pfd-block={`sched-list-${ev.id}`}
                          data-touch-armed={isArmed(`sched-list-${ev.id}`) ? 'true' : undefined}
                          onClick={(e) =>
                            handleBlockAction(`sched-list-${ev.id}`, () => onSelectEvent(ev), e)
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleBlockAction(`sched-list-${ev.id}`, () => onSelectEvent(ev), e);
                            }
                          }}
                          className={`group p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-[#FBF5EE]/75 dark:hover:bg-[#15241E]/75 transition-colors cursor-pointer ${
                            isToday ? 'bg-amber-50/70 dark:bg-amber-950/25' : ''
                          }`}
                        >
                          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                            <div
                              className={`w-14 h-14 sm:w-15 sm:h-15 rounded-2xl flex flex-col items-center justify-center shrink-0 ${
                                isToday
                                  ? 'bg-amber-500 border border-amber-500 text-white shadow-[0_8px_18px_-6px_rgba(245,158,11,0.45)]'
                                  : unitStyle.miniBoxClass
                              }`}
                            >
                              <span className="text-[10px] font-semibold uppercase">
                                {isToday ? (isEn ? 'TODAY' : 'วันนี้') : ev.weekdayShort}
                              </span>
                              <span className="text-xl font-bold tabular-nums leading-tight">
                                {ev.dayNumber}
                              </span>
                            </div>

                            <div className="min-w-0 space-y-1 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className={`font-bold ${unitStyle.textClass}`}>
                                  {unitKey}
                                </span>
                                <span className="text-[#6C5E53]">·</span>
                                <span className="font-medium tabular-nums text-[#241C18] dark:text-[#E2DFF0]">
                                  {ev.timeDisplay}
                                  {ev.isUpdate ? ' (UPDATE)' : ''}
                                </span>
                                <span className="text-[#6C5E53]">·</span>
                                <span className="text-[#5D596C] dark:text-[#C5C1D6]">{mode}</span>
                                {isPinned && (
                                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                    · <BellRing className="w-3 h-3" /> {isEn ? 'Pinned' : 'นัดแล้ว'}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-sm sm:text-base font-bold leading-[1.45] pb-[2px] text-[#241C18] dark:text-[#F4F3F8] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084]">
                                <span className="pfd-card-title">{ev.title}</span>
                              </h3>
                              <p className="text-xs text-[#62544A] dark:text-[#BEB3A2] line-clamp-1">
                                {ev.location !== '-' ? `${ev.location} · ` : ''}
                                {ev.relatedArtist}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 pl-[70px] sm:pl-0 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTogglePersonalReminder(ev);
                              }}
                              aria-label={
                                isPinned
                                  ? isEn
                                    ? `Unpin ${ev.title}`
                                    : `ยกเลิกปักหมุด ${ev.title}`
                                  : isEn
                                    ? `Pin ${ev.title}`
                                    : `ปักหมุด ${ev.title}`
                              }
                              aria-pressed={isPinned}
                              className={`min-h-[38px] px-3 rounded-xl sm:rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                isPinned
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                  : 'pfd-glass-btn text-[#5D596C] dark:text-[#C5C1D6] hover:border-[#A52B35]'
                              }`}
                            >
                              {isPinned ? (
                                <Check className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Bell className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{isPinned ? (isEn ? 'Saved' : 'นัดแล้ว') : isEn ? 'Pin' : 'ปักหมุด'}</span>
                            </button>

                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#A52B35] dark:text-[#DEC084] whitespace-nowrap">
                              <span>{isEn ? 'Details' : 'ดูรายละเอียด'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* Event Detail + Poster Modal (Bottom Sheet on mobile, Dialog on desktop) */}
      <ModalPortal isLocked={Boolean(selectedEvent)}>
        <AnimatePresence>
          {selectedEvent && (
            <motion.div
              key="schedule-detail-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#241C18]/60 dark:bg-black/75 backdrop-blur-xs"
              onClick={() => onSelectEvent(null)}
              role="dialog"
              aria-modal="true"
              aria-label={selectedEvent.title}
            >
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl pfd-glass-modal"
              >
                <div className="sticky top-0 z-10 bg-white/75 dark:bg-[#13201B]/80 backdrop-blur-xl border-b border-white/60 dark:border-white/10">
                  <div className="sm:hidden w-10 h-1 bg-[#D6D2E3] dark:bg-[#314B40] rounded-full mx-auto mt-2.5" />
                  <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4">
                    <span className="text-xs font-bold text-[#A52B35] dark:text-[#DEC084] tabular-nums">
                      {selectedEvent.dayNumber} {selectedEvent.monthShort} (
                      {selectedEvent.weekdayShort})
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(null)}
                      aria-label={isEn ? 'Close schedule details' : 'ปิดรายละเอียดตารางงาน'}
                      className="w-10 h-10 rounded-xl inline-flex items-center justify-center text-[#6C5E53] hover:text-[#241C18] dark:hover:text-[#F4F3F8] hover:bg-[#F5F3FB] dark:hover:bg-[#231D38] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 sm:p-6 pb-8 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
                  <div className="md:col-span-5 max-w-[240px] mx-auto md:max-w-none w-full">
                    <EventPosterCard
                      event={selectedEvent}
                      onPreviewPoster={(src) => setOverviewPosterUrl(src)}
                    />
                  </div>

                  <div className="md:col-span-7 space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#1F4234] dark:text-[#EBD5A7]">
                        {resolveScheduleUnit(selectedEvent)} ·{' '}
                        {normalizeScheduleMode(selectedEvent.eventType)} · {selectedEvent.accessType}
                      </p>
                      <h3 className="text-xl sm:text-2xl font-bold text-[#241C18] dark:text-[#F4F3F8] leading-snug">
                        {selectedEvent.title}
                      </h3>
                      <p className="text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.75] max-w-[65ch]">
                        {selectedEvent.description}
                      </p>
                    </div>

                    {renderEventMetaList(selectedEvent)}
                    {renderCalendarReminderCard(selectedEvent)}
                    {renderExternalLinks(selectedEvent, true)}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>

      {/* Poster Lightbox */}
      <ModalPortal isLocked={Boolean(overviewPosterUrl)}>
        <AnimatePresence>
          {overviewPosterUrl && (
            <motion.div
              key="schedule-overview-poster"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setOverviewPosterUrl(null)}
              role="dialog"
              aria-modal="true"
              aria-label="Schedule Poster"
              className="fixed inset-0 z-[130] flex items-center justify-center p-4 sm:p-8 bg-black/90 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => setOverviewPosterUrl(null)}
                aria-label={isEn ? 'Close poster' : 'ปิดโปสเตอร์'}
                className="fixed top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <motion.img
                key={overviewPosterUrl}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                src={resolveAppAssetUrl(overviewPosterUrl)}
                alt="Official DICE Schedule Poster"
                decoding="async"
                onError={(e) => {
                  const el = e.currentTarget;
                  const opt = resolveOptimizedImageUrl(overviewPosterUrl, 1600);
                  if (el.dataset.fb !== '1' && opt && el.src !== opt) {
                    el.dataset.fb = '1';
                    el.src = opt;
                  }
                }}
                className="max-h-[88dvh] max-w-[92vw] w-auto h-auto rounded-2xl object-contain shadow-2xl"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <PageCustomBlocks pageKey="schedule" />
      </div>
    </section>
  );
}
