import type { ScheduleEvent } from '../types/cms';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const START_TIME_RE = /(\d{1,2}):(\d{2})/;

export function getTodayIsoBkk(now: Date = new Date()): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function resolveScheduleEventIsoDate(ev: ScheduleEvent, fallbackYm?: string): string | null {
  if (typeof ev.date === 'string' && ISO_DATE_RE.test(ev.date.trim())) {
    return ev.date.trim();
  }
  if (fallbackYm && /^\d{4}-\d{2}$/.test(fallbackYm) && Number.isFinite(ev.dayOfMonth) && ev.dayOfMonth >= 1 && ev.dayOfMonth <= 31) {
    return `${fallbackYm}-${String(Math.floor(ev.dayOfMonth)).padStart(2, '0')}`;
  }
  return null;
}

function parseStartTimeMinutes(timeDisplay: string | undefined): number {
  if (!timeDisplay) return 9999;
  const match = START_TIME_RE.exec(timeDisplay);
  if (!match) return 9999;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return 9999;
  }
  return hours * 60 + minutes;
}

export function isScheduleEventToday(ev: ScheduleEvent, todayIso: string, fallbackYm?: string): boolean {
  const iso = resolveScheduleEventIsoDate(ev, fallbackYm);
  return iso === todayIso;
}

export function getUpcomingScheduleEvents(
  events: readonly ScheduleEvent[],
  todayIso: string,
  options?: { limit?: number; fallbackYm?: string }
): ScheduleEvent[] {
  const limit = Math.max(0, Math.floor(options?.limit ?? 2));
  if (limit === 0) return [];

  const fallbackYm = options?.fallbackYm;
  const candidates: Array<{ ev: ScheduleEvent; iso: string; mins: number }> = [];

  for (const ev of events) {
    if (!ev || ev.status === 'Cancelled' || ev.status === 'Completed') continue;
    const iso = resolveScheduleEventIsoDate(ev, fallbackYm);
    if (!iso || iso < todayIso) continue;
    candidates.push({
      ev,
      iso,
      mins: parseStartTimeMinutes(ev.timeDisplay),
    });
  }

  candidates.sort((a, b) => {
    const dateDiff = a.iso.localeCompare(b.iso);
    if (dateDiff !== 0) return dateDiff;
    if (a.mins !== b.mins) return a.mins - b.mins;
    const titleDiff = (a.ev.title || '').localeCompare(b.ev.title || '');
    if (titleDiff !== 0) return titleDiff;
    return (a.ev.id || '').localeCompare(b.ev.id || '');
  });

  return candidates.slice(0, limit).map((item) => item.ev);
}
