export type SeasonalTheme = 'normal' | 'winter' | 'newyear';

export type NewYearMode = 'countdown' | 'celebrating' | 'inactive';

export interface BangkokDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
}

export interface NewYearThemeState {
  season: SeasonalTheme;
  isNormal: boolean;
  isWinter: boolean;
  isNewYear: boolean;
  isPreviewOverride: boolean;
  targetYear: number;
  buddhistYear: number;
  buddhistYearThai: string;
  thaiZodiac: string;
  enZodiac: string;
  mode: NewYearMode;
  days: number;
  hours: number;
  mins: number;
  secs: number;
  windowStartIso: string;
  windowEndIso: string;
}

const THAI_DIGITS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'] as const;

const THAI_ZODIAC_CYCLE: ReadonlyArray<{ th: string; en: string }> = [
  { th: 'ปีวอก', en: 'Year of the Monkey' },   // % 12 === 0 (e.g. 2028)
  { th: 'ปีระกา', en: 'Year of the Rooster' }, // % 12 === 1 (e.g. 2029)
  { th: 'ปีจอ', en: 'Year of the Dog' },       // % 12 === 2 (e.g. 2030)
  { th: 'ปีกุน', en: 'Year of the Pig' },      // % 12 === 3 (e.g. 2031)
  { th: 'ปีชวด', en: 'Year of the Rat' },      // % 12 === 4 (e.g. 2032)
  { th: 'ปีฉลู', en: 'Year of the Ox' },       // % 12 === 5 (e.g. 2033)
  { th: 'ปีขาล', en: 'Year of the Tiger' },    // % 12 === 6 (e.g. 2034)
  { th: 'ปีเถาะ', en: 'Year of the Rabbit' },  // % 12 === 7 (e.g. 2035)
  { th: 'ปีมะโรง', en: 'Year of the Dragon' }, // % 12 === 8 (e.g. 2024)
  { th: 'ปีมะเส็ง', en: 'Year of the Snake' }, // % 12 === 9 (e.g. 2025)
  { th: 'ปีมะเมีย', en: 'Year of the Horse' }, // % 12 === 10 (e.g. 2026)
  { th: 'ปีมะแม', en: 'Year of the Goat' },    // % 12 === 11 (e.g. 2027)
];

/** Converts Arabic digits in a number or string into traditional Thai numerals (๐-๙). */
export function toThaiNumerals(value: number | string): string {
  return String(value).replace(/\d/g, (d) => THAI_DIGITS[Number(d)] ?? d);
}

/** Returns the traditional Thai zodiac year name (ปีนักษัตร) for a Gregorian year. */
export function getThaiZodiac(gregorianYear: number): { th: string; en: string } {
  const idx = ((Math.trunc(gregorianYear) % 12) + 12) % 12;
  return THAI_ZODIAC_CYCLE[idx] ?? THAI_ZODIAC_CYCLE[11];
}

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

/**
 * Extracts wall-clock date/time parts in Thailand time (ICT, UTC+7)
 * without relying on the browser's or server's local timezone.
 */
export function getBangkokDateParts(now: Date = new Date()): BangkokDateParts {
  const shifted = new Date(now.getTime() + BANGKOK_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

function getPreviewOverride(search?: string): SeasonalTheme | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    const raw = (params.get('season') || params.get('theme') || '').trim().toLowerCase();
    if (raw === 'normal' || raw === 'default' || raw === 'standard' || raw === 'none') {
      return 'normal';
    }
    if (raw === 'newyear' || raw === 'new-year' || raw === 'ny') {
      return 'newyear';
    }
    if (raw === 'winter' || raw === 'xmas' || raw === 'christmas') {
      return 'winter';
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Annual recurring New Year window helper in Thailand time (ICT, UTC+7):
 * Starts Dec 28 at 18:00:00 +07:00
 * Ends   Jan 3  at 00:00:00 +07:00 (exclusive)
 */
export function isWithinNewYearWindow(now: Date = new Date()): boolean {
  const { month, day, hour } = getBangkokDateParts(now);
  if (month === 12 && ((day === 28 && hour >= 18) || day >= 29)) return true;
  if (month === 1 && (day === 1 || day === 2)) return true;
  return false;
}

/**
 * Determines the celebrated New Year target year for any given instant in ICT.
 */
export function getNewYearTargetYear(now: Date = new Date()): number {
  const { year, month } = getBangkokDateParts(now);
  if (month === 1 && isWithinNewYearWindow(now)) {
    return year;
  }
  return year + 1;
}

/** Website defaults to clean normal theme unless explicitly overridden via ?season=. */
export const AUTO_SEASONAL_THEMES_ENABLED = false;

export function getSeasonalTheme(now: Date = new Date(), search?: string): SeasonalTheme {
  const override = getPreviewOverride(search);
  if (override) return override;
  if (!AUTO_SEASONAL_THEMES_ENABLED) return 'normal';
  return isWithinNewYearWindow(now) ? 'newyear' : 'normal';
}

export function getNewYearThemeState(
  now: Date = new Date(),
  search?: string,
): NewYearThemeState {
  const override = getPreviewOverride(search);
  const inWindow = isWithinNewYearWindow(now);
  const season: SeasonalTheme =
    override ?? (AUTO_SEASONAL_THEMES_ENABLED && inWindow ? 'newyear' : 'normal');
  const isNewYear = season === 'newyear';
  const isWinter = season === 'winter';
  const isNormal = season === 'normal';

  const parts = getBangkokDateParts(now);
  const targetYear = getNewYearTargetYear(now);
  const startYear = targetYear - 1;
  const windowStartIso = `${startYear}-12-28T18:00:00+07:00`;
  const windowEndIso = `${targetYear}-01-03T00:00:00+07:00`;

  const midnightTargetMs = Date.parse(`${targetYear}-01-01T00:00:00+07:00`);
  const diffMs = midnightTargetMs - now.getTime();

  let mode: NewYearMode = 'inactive';
  if (isNewYear) {
    if (parts.month === 1 && (parts.day === 1 || parts.day === 2)) {
      mode = 'celebrating';
    } else if (diffMs > 0) {
      mode = 'countdown';
    } else {
      mode = 'celebrating';
    }
  }

  const safeDiff = Math.max(0, diffMs);
  const days = Math.floor(safeDiff / DAY_MS);
  const hours = Math.floor((safeDiff % DAY_MS) / HOUR_MS);
  const mins = Math.floor((safeDiff % HOUR_MS) / MIN_MS);
  const secs = Math.floor((safeDiff % MIN_MS) / 1000);

  const buddhistYear = targetYear + 543;
  const buddhistYearThai = toThaiNumerals(buddhistYear);
  const zodiac = getThaiZodiac(targetYear);

  return {
    season,
    isNormal,
    isWinter,
    isNewYear,
    isPreviewOverride: override !== null,
    targetYear,
    buddhistYear,
    buddhistYearThai,
    thaiZodiac: zodiac.th,
    enZodiac: zodiac.en,
    mode,
    days,
    hours,
    mins,
    secs,
    windowStartIso,
    windowEndIso,
  };
}
