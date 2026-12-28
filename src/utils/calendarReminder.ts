import { ScheduleEvent } from '../types/cms';

export type ReminderLeadOption = 30 | 60 | 180 | 1440;

export const REMINDER_LEAD_OPTIONS: { minutes: ReminderLeadOption; labelTh: string; labelEn: string }[] = [
  { minutes: 30, labelTh: 'เตือนก่อน 30 นาที', labelEn: '30 mins before' },
  { minutes: 60, labelTh: 'เตือนก่อน 1 ชม.', labelEn: '1 hour before' },
  { minutes: 180, labelTh: 'เตือนก่อน 3 ชม.', labelEn: '3 hours before' },
  { minutes: 1440, labelTh: 'เตือนล่วงหน้า 1 วัน', labelEn: '1 day before' },
];

export interface EventTimeZoneInfo {
  iana: string;
  labelTh: string;
  labelEn: string;
  isThailand: boolean;
}

export interface WorldTimeItem {
  label: string;
  iana: string;
  formatted: string;
}

interface ParsedEventRange {
  allDay: boolean;
  startUtc: Date;
  endUtc: Date;
  ymdStart: string;
  ymdEndExclusive: string;
  tz: EventTimeZoneInfo;
}

const KNOWN_ABBR_TO_IANA: Record<string, { iana: string; labelTh: string; labelEn: string }> = {
  ICT: { iana: 'Asia/Bangkok', labelTh: 'เวลาประเทศไทย (ICT)', labelEn: 'Thailand Time (ICT)' },
  BKK: { iana: 'Asia/Bangkok', labelTh: 'เวลาประเทศไทย (ICT)', labelEn: 'Thailand Time (ICT)' },
  JST: { iana: 'Asia/Tokyo', labelTh: 'เวลาญี่ปุ่น (JST)', labelEn: 'Japan Time (JST)' },
  KST: { iana: 'Asia/Seoul', labelTh: 'เวลาเกาหลี (KST)', labelEn: 'Korea Time (KST)' },
  SGT: { iana: 'Asia/Singapore', labelTh: 'เวลาสิงคโปร์ (SGT)', labelEn: 'Singapore Time (SGT)' },
  PHT: { iana: 'Asia/Manila', labelTh: 'เวลาฟิลิปปินส์ (PHT)', labelEn: 'Philippines Time (PHT)' },
  WIB: { iana: 'Asia/Jakarta', labelTh: 'เวลาอินโดนีเซีย (WIB)', labelEn: 'Indonesia Time (WIB)' },
  HKT: { iana: 'Asia/Hong_Kong', labelTh: 'เวลาฮ่องกง (HKT)', labelEn: 'Hong Kong Time (HKT)' },
  TWT: { iana: 'Asia/Taipei', labelTh: 'เวลาไต้หวัน (CST)', labelEn: 'Taiwan Time (CST)' },
  MYT: { iana: 'Asia/Kuala_Lumpur', labelTh: 'เวลามาเลเซีย (MYT)', labelEn: 'Malaysia Time (MYT)' },
  UTC: { iana: 'UTC', labelTh: 'เวลาสากล (UTC)', labelEn: 'UTC' },
  GMT: { iana: 'UTC', labelTh: 'เวลาสากล (GMT)', labelEn: 'GMT' },
  EST: { iana: 'America/New_York', labelTh: 'นิวยอร์ก (EST/EDT)', labelEn: 'New York (ET)' },
  EDT: { iana: 'America/New_York', labelTh: 'นิวยอร์ก (EST/EDT)', labelEn: 'New York (ET)' },
  PST: { iana: 'America/Los_Angeles', labelTh: 'ลอสแอนเจลิส (PST/PDT)', labelEn: 'Los Angeles (PT)' },
  PDT: { iana: 'America/Los_Angeles', labelTh: 'ลอสแอนเจลิส (PST/PDT)', labelEn: 'Los Angeles (PT)' },
  BRT: { iana: 'America/Sao_Paulo', labelTh: 'บราซิล (BRT)', labelEn: 'São Paulo (BRT)' },
  CLT: { iana: 'America/Santiago', labelTh: 'ชิลี (CLT)', labelEn: 'Santiago (CLT)' },
  PET: { iana: 'America/Lima', labelTh: 'เปรู (PET)', labelEn: 'Lima (PET)' },
  COT: { iana: 'America/Bogota', labelTh: 'โคลอมเบีย (COT)', labelEn: 'Bogotá (COT)' },
  ART: { iana: 'America/Argentina/Buenos_Aires', labelTh: 'อาร์เจนตินา (ART)', labelEn: 'Buenos Aires (ART)' },
  CDMX: { iana: 'America/Mexico_City', labelTh: 'เม็กซิโกซิตี (CST)', labelEn: 'Mexico City (CST)' },
};

const LOCATION_TZ_RULES: Array<{
  pattern: RegExp;
  iana: string;
  labelTh: string;
  labelEn: string;
}> = [
  {
    pattern: /m[eé]xico|ciudad\s+de\s+m[eé]xico|cdmx|foro\s+la\s+paz|guadalajara|monterrey/i,
    iana: 'America/Mexico_City',
    labelTh: 'เม็กซิโกซิตี (CST)',
    labelEn: 'Mexico City (CST)',
  },
  {
    pattern: /s[aã]o\s+paulo|rio\s+de\s+janeiro|brazil|brasil/i,
    iana: 'America/Sao_Paulo',
    labelTh: 'บราซิล (BRT)',
    labelEn: 'São Paulo (BRT)',
  },
  {
    pattern: /santiago|chile/i,
    iana: 'America/Santiago',
    labelTh: 'ชิลี (CLT)',
    labelEn: 'Santiago (CLT)',
  },
  {
    pattern: /bogot[aá]|colombia/i,
    iana: 'America/Bogota',
    labelTh: 'โคลอมเบีย (COT)',
    labelEn: 'Bogotá (COT)',
  },
  {
    pattern: /buenos\s+aires|argentina/i,
    iana: 'America/Argentina/Buenos_Aires',
    labelTh: 'อาร์เจนตินา (ART)',
    labelEn: 'Buenos Aires (ART)',
  },
  {
    pattern: /\blima\b|\bperu\b/i,
    iana: 'America/Lima',
    labelTh: 'เปรู (PET)',
    labelEn: 'Lima (PET)',
  },
  {
    pattern: /los\s+angeles|\bla\b|california/i,
    iana: 'America/Los_Angeles',
    labelTh: 'ลอสแอนเจลิส (PT)',
    labelEn: 'Los Angeles (PT)',
  },
  {
    pattern: /new\s+york|\bnyc\b/i,
    iana: 'America/New_York',
    labelTh: 'นิวยอร์ก (ET)',
    labelEn: 'New York (ET)',
  },
  {
    pattern: /\blondon\b|\buk\b|united\s+kingdom/i,
    iana: 'Europe/London',
    labelTh: 'ลอนดอน (GMT/BST)',
    labelEn: 'London (GMT/BST)',
  },
  {
    pattern: /\btaipei\b|\btaiwan\b|hana\s+space/i,
    iana: 'Asia/Taipei',
    labelTh: 'ไทเป / ไต้หวัน (CST)',
    labelEn: 'Taipei (CST)',
  },
  {
    pattern: /\btokyo\b|\bosaka\b|\bjapan\b/i,
    iana: 'Asia/Tokyo',
    labelTh: 'ญี่ปุ่น (JST)',
    labelEn: 'Tokyo (JST)',
  },
  {
    pattern: /\bseoul\b|\bbusan\b|\bkorea\b/i,
    iana: 'Asia/Seoul',
    labelTh: 'เกาหลีใต้ (KST)',
    labelEn: 'Seoul (KST)',
  },
  {
    pattern: /\bhong\s*kong\b/i,
    iana: 'Asia/Hong_Kong',
    labelTh: 'ฮ่องกง (HKT)',
    labelEn: 'Hong Kong (HKT)',
  },
  {
    pattern: /\bsingapore\b/i,
    iana: 'Asia/Singapore',
    labelTh: 'สิงคโปร์ (SGT)',
    labelEn: 'Singapore (SGT)',
  },
  {
    pattern: /\bmanila\b|philippines/i,
    iana: 'Asia/Manila',
    labelTh: 'ฟิลิปปินส์ (PHT)',
    labelEn: 'Manila (PHT)',
  },
  {
    pattern: /\bjakarta\b|indonesia/i,
    iana: 'Asia/Jakarta',
    labelTh: 'อินโดนีเซีย (WIB)',
    labelEn: 'Jakarta (WIB)',
  },
  {
    pattern: /kuala\s+lumpur|malaysia/i,
    iana: 'Asia/Kuala_Lumpur',
    labelTh: 'มาเลเซีย (MYT)',
    labelEn: 'Kuala Lumpur (MYT)',
  },
];

function isValidIanaTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function resolveEventTimeZone(ev: ScheduleEvent): EventTimeZoneInfo {
  const rawTz = (ev.timezone || '').trim();
  const upperTz = rawTz.toUpperCase();
  const haystack = `${ev.location || ''} ${ev.title || ''}`;

  // If explicit timezone is an IANA string (e.g. America/Mexico_City)
  if (rawTz.includes('/') && isValidIanaTimeZone(rawTz)) {
    const knownMatch = LOCATION_TZ_RULES.find((r) => r.iana === rawTz);
    return {
      iana: rawTz,
      labelTh: knownMatch?.labelTh ?? rawTz,
      labelEn: knownMatch?.labelEn ?? rawTz,
      isThailand: rawTz === 'Asia/Bangkok',
    };
  }

  // If explicit timezone is a known non-Thailand abbreviation (e.g. JST, KST, CDMX)
  if (upperTz && upperTz !== 'ICT' && upperTz !== 'BKK' && KNOWN_ABBR_TO_IANA[upperTz]) {
    const hit = KNOWN_ABBR_TO_IANA[upperTz];
    return {
      ...hit,
      isThailand: hit.iana === 'Asia/Bangkok',
    };
  }

  // Detect venue country timezone from location/title (handles events left at default "ICT")
  for (const rule of LOCATION_TZ_RULES) {
    if (rule.pattern.test(haystack)) {
      return {
        iana: rule.iana,
        labelTh: rule.labelTh,
        labelEn: rule.labelEn,
        isThailand: false,
      };
    }
  }

  return {
    iana: 'Asia/Bangkok',
    labelTh: 'เวลาประเทศไทย (ICT)',
    labelEn: 'Thailand Time (ICT)',
    isThailand: true,
  };
}

function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = Number(p.value);
    }
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return asUtc - utcMs;
}

function zonedWallTimeToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): number {
  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstOffset = getTimeZoneOffsetMs(guessUtc, timeZone);
  const firstPass = guessUtc - firstOffset;
  const secondOffset = getTimeZoneOffsetMs(firstPass, timeZone);
  return guessUtc - secondOffset;
}

function formatInTimeZoneForGCal(utcDate: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(utcDate);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hh = map.hour === '24' ? '00' : map.hour;
  return `${map.year}${map.month}${map.day}T${hh}${map.minute}${map.second}`;
}

function parseTimeToken(token: string): { hour: number; minute: number } | null {
  const cleaned = token.trim().toUpperCase();
  // Match 12-hour format like "7 PM", "8:15 PM", "11:30 AM"
  const match12 = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);
  if (match12) {
    let hour = Number(match12[1]);
    const minute = match12[2] ? Number(match12[2]) : 0;
    const ampm = match12[3];
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }
  // Match 24-hour format like "19:00", "20.15", "09:30"
  const match24 = cleaned.match(/^(\d{1,2})[:.](\d{2})/);
  if (match24) {
    const hour = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return { hour, minute };
    }
  }
  return null;
}

export function isScheduleEventTimeTba(ev: ScheduleEvent): boolean {
  const display = (ev.timeDisplay || '').trim();
  const start = (ev.startTime || '').trim();
  if (ev.status === 'TBA') return true;
  if (/^(tba|tbd|to\s*be\s*announced|all\s*day|รอประกาศ|ทั้งวัน|ไม่ระบุเวลา)$/i.test(display)) {
    return true;
  }
  if (/\btba\b|\btbd\b|รอประกาศ|ทั้งวัน|all\s*day/i.test(display)) {
    return true;
  }
  if (!display && (!start || /\btba\b|\btbd\b|รอประกาศ|ทั้งวัน/i.test(start))) {
    return true;
  }
  if (start && /\btba\b|\btbd\b|รอประกาศ|ทั้งวัน/i.test(start)) {
    return true;
  }
  return false;
}

function parseScheduleEventRange(ev: ScheduleEvent): ParsedEventRange {
  const tz = resolveEventTimeZone(ev);
  const fallbackDate = `2026-12-${String(ev.dayOfMonth || 1).padStart(2, '0')}`;
  const dateStr =
    typeof ev.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ev.date)
      ? ev.date
      : fallbackDate;

  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  const ymdStart = `${yStr}${mStr}${dStr}`;
  const nextDayDate = new Date(Date.UTC(year, month - 1, day + 1));
  const ymdEndExclusive = [
    nextDayDate.getUTCFullYear(),
    String(nextDayDate.getUTCMonth() + 1).padStart(2, '0'),
    String(nextDayDate.getUTCDate()).padStart(2, '0'),
  ].join('');

  if (isScheduleEventTimeTba(ev)) {
    return {
      allDay: true,
      startUtc: new Date(Date.UTC(year, month - 1, day, 0, 0, 0)),
      endUtc: nextDayDate,
      ymdStart,
      ymdEndExclusive,
      tz,
    };
  }

  let startHm = ev.startTime ? parseTimeToken(ev.startTime) : null;
  let endHm = ev.endTime ? parseTimeToken(ev.endTime) : null;

  if (!startHm && ev.timeDisplay) {
    const parts = ev.timeDisplay.split(/[-–~]/);
    if (parts[0]) startHm = parseTimeToken(parts[0]);
    if (parts[1] && !endHm) endHm = parseTimeToken(parts[1]);
  }

  if (!startHm) {
    return {
      allDay: true,
      startUtc: new Date(Date.UTC(year, month - 1, day, 0, 0, 0)),
      endUtc: nextDayDate,
      ymdStart,
      ymdEndExclusive,
      tz,
    };
  }

  const startUtcMs = zonedWallTimeToUtcMs(year, month, day, startHm.hour, startHm.minute, tz.iana);
  let endUtcMs: number;
  if (endHm) {
    endUtcMs = zonedWallTimeToUtcMs(year, month, day, endHm.hour, endHm.minute, tz.iana);
    if (endUtcMs <= startUtcMs) {
      endUtcMs = startUtcMs + 2 * 60 * 60 * 1000;
    }
  } else {
    endUtcMs = startUtcMs + 2 * 60 * 60 * 1000;
  }

  return {
    allDay: false,
    startUtc: new Date(startUtcMs),
    endUtc: new Date(endUtcMs),
    ymdStart,
    ymdEndExclusive,
    tz,
  };
}

export function getEventWorldTimes(ev: ScheduleEvent, isEn: boolean): {
  isAllDay: boolean;
  venueTz: EventTimeZoneInfo;
  items: WorldTimeItem[];
} {
  const range = parseScheduleEventRange(ev);
  if (range.allDay) {
    return { isAllDay: true, venueTz: range.tz, items: [] };
  }

  const zones: Array<{ label: string; iana: string }> = [
    { label: isEn ? 'Venue' : 'ท้องถิ่น', iana: range.tz.iana },
    { label: 'ICT (TH)', iana: 'Asia/Bangkok' },
    { label: 'JST/KST', iana: 'Asia/Tokyo' },
    { label: 'CST (TW/SG)', iana: 'Asia/Taipei' },
    { label: 'MX (CDMX)', iana: 'America/Mexico_City' },
    { label: 'ET (US)', iana: 'America/New_York' },
    { label: 'UTC', iana: 'UTC' },
  ];

  const seen = new Set<string>();
  const items: WorldTimeItem[] = [];
  for (const z of zones) {
    if (seen.has(z.iana)) continue;
    seen.add(z.iana);
    const fmt = new Intl.DateTimeFormat(isEn ? 'en-US' : 'th-TH', {
      timeZone: z.iana,
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(range.startUtc);
    items.push({ label: z.label, iana: z.iana, formatted: fmt });
  }

  return { isAllDay: false, venueTz: range.tz, items };
}

function formatUtcIcs(date: Date): string {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
    'T',
    String(date.getUTCHours()).padStart(2, '0'),
    String(date.getUTCMinutes()).padStart(2, '0'),
    String(date.getUTCSeconds()).padStart(2, '0'),
    'Z',
  ].join('');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildReminderDescription(
  ev: ScheduleEvent,
  range: ParsedEventRange,
  isEn: boolean
): string {
  const lines = [
    isEn ? `DICE Schedule · ${ev.relatedArtist}` : `นัดสำคัญกับ DICE · ${ev.relatedArtist}`,
    range.allDay
      ? isEn
        ? `Time: TBA (${range.tz.labelEn} — all-day placeholder until time is confirmed)`
        : `เวลา: รอประกาศ (TBA · ${range.tz.labelTh} — บันทึกแบบทั้งวันชั่วคราว)`
      : isEn
        ? `Time: ${ev.timeDisplay} (${range.tz.labelEn})`
        : `เวลา: ${ev.timeDisplay} (${range.tz.labelTh})`,
  ];
  if (!range.allDay) {
    const world = getEventWorldTimes(ev, isEn).items;
    if (world.length > 0) {
      lines.push(
        `${isEn ? 'World times' : 'เทียบเวลาโลก'}: ${world
          .slice(0, 5)
          .map((w) => `${w.label} ${w.formatted}`)
          .join(' | ')}`
      );
    }
  }
  if (ev.description) lines.push(ev.description);
  if (ev.officialLink) {
    lines.push(isEn ? `Official link: ${ev.officialLink}` : `ลิงก์ประกาศ: ${ev.officialLink}`);
  }
  if (ev.streamingLink) {
    lines.push(isEn ? `Watch online: ${ev.streamingLink}` : `ช่องทางรับชม: ${ev.streamingLink}`);
  }
  lines.push('PRIZEFORDICE.COM');
  return lines.join('\n');
}

export function buildGoogleCalendarUrl(ev: ScheduleEvent, isEn: boolean): string {
  const range = parseScheduleEventRange(ev);
  const datesParam = range.allDay
    ? `${range.ymdStart}/${range.ymdEndExclusive}`
    : `${formatInTimeZoneForGCal(range.startUtc, range.tz.iana)}/${formatInTimeZoneForGCal(range.endUtc, range.tz.iana)}`;

  const location =
    ev.location && ev.location !== '-'
      ? ev.location
      : isEn
        ? 'Online / Broadcast Channel'
        : 'ติดตามผ่านช่องทางออนไลน์ / ออกอากาศ';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[DICE] ${ev.title}`,
    dates: datesParam,
    details: buildReminderDescription(ev, range, isEn),
    location,
  });

  if (!range.allDay) {
    params.set('ctz', range.tz.iana);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadScheduleIcs(
  ev: ScheduleEvent,
  reminderMinutes: ReminderLeadOption,
  isEn: boolean
): void {
  const range = parseScheduleEventRange(ev);
  const location =
    ev.location && ev.location !== '-'
      ? ev.location
      : isEn
        ? 'Online / Broadcast Channel'
        : 'ติดตามผ่านช่องทางออนไลน์ / ออกอากาศ';
  const description = buildReminderDescription(ev, range, isEn);
  const uid = `${ev.id || 'dice-event'}-${range.ymdStart}@prizefordice.com`;
  const trigger =
    reminderMinutes >= 1440
      ? `-P${Math.round(reminderMinutes / 1440)}D`
      : `-PT${reminderMinutes}M`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PRIZE FOR DICE//DICE Schedule Reminder//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${formatUtcIcs(new Date())}`,
    range.allDay ? `DTSTART;VALUE=DATE:${range.ymdStart}` : `DTSTART:${formatUtcIcs(range.startUtc)}`,
    range.allDay
      ? `DTEND;VALUE=DATE:${range.ymdEndExclusive}`
      : `DTEND:${formatUtcIcs(range.endUtc)}`,
    `SUMMARY:${escapeIcsText(`[DICE] ${ev.title}`)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    ...(ev.officialLink || ev.streamingLink ? [`URL:${ev.officialLink || ev.streamingLink}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(
      isEn ? `Reminder: ${ev.title} (${ev.relatedArtist})` : `เตือนนัดกับ DICE: ${ev.title}`
    )}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const icsContent = `${lines.join('\r\n')}\r\n`;
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = (ev.title || 'dice-schedule')
    .toLowerCase()
    .replace(/[^\w\u0E00-\u0E7F-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);

  link.href = objectUrl;
  link.download = `${safeSlug || 'dice-schedule'}-${range.ymdStart}.ics`;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}

const MY_REMINDERS_STORAGE_KEY = 'pfd_my_schedule_reminders_v1';

export function readSavedScheduleReminderIds(): Record<string, ReminderLeadOption> {
  try {
    const raw = window.localStorage.getItem(MY_REMINDERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      const migrated: Record<string, ReminderLeadOption> = {};
      for (const id of parsed) {
        if (typeof id === 'string') migrated[id] = 60;
      }
      return migrated;
    }
    if (parsed && typeof parsed === 'object') {
      return parsed as Record<string, ReminderLeadOption>;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function writeSavedScheduleReminderIds(map: Record<string, ReminderLeadOption>): void {
  try {
    window.localStorage.setItem(MY_REMINDERS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}
