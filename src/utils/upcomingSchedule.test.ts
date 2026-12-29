import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ScheduleEvent } from '../types/cms';
import { getUpcomingScheduleEvents, isScheduleEventToday } from './upcomingSchedule.ts';

function makeEvent(overrides: Partial<ScheduleEvent> & { id: string; title: string; date: string }): ScheduleEvent {
  return {
    id: overrides.id,
    title: overrides.title,
    date: overrides.date,
    dayOfMonth: Number(overrides.date.slice(8, 10)) || 1,
    monthShort: 'DEC',
    dayNumber: overrides.date.slice(8, 10) || '01',
    weekdayShort: 'TUE',
    startTime: overrides.startTime ?? '18:00',
    timeDisplay: overrides.timeDisplay ?? '18:00',
    timezone: 'Asia/Bangkok',
    location: overrides.location ?? 'Bangkok',
    eventType: overrides.eventType ?? 'Onsite',
    accessType: overrides.accessType ?? 'Open Event',
    description: overrides.description ?? '',
    relatedArtist: overrides.relatedArtist ?? 'DICE',
    artistTokens: overrides.artistTokens ?? ['DICE'],
    status: overrides.status ?? 'Upcoming',
    timeBucket: overrides.timeBucket ?? 'upcoming',
  };
}

describe('getUpcomingScheduleEvents', () => {
  it('returns strictly at most 2 upcoming events excluding past, completed, and cancelled', () => {
    const events: ScheduleEvent[] = [
      makeEvent({ id: 'past', title: 'Past Event', date: '2026-12-20', status: 'Upcoming' }),
      makeEvent({ id: 'done', title: 'Done Today', date: '2026-12-29', status: 'Completed' }),
      makeEvent({ id: 'cancel', title: 'Cancelled Soon', date: '2026-12-30', status: 'Cancelled' }),
      makeEvent({ id: 'ev3', title: 'Third Event', date: '2027-01-03', timeDisplay: '15:00' }),
      makeEvent({ id: 'ev1', title: 'Today Event', date: '2026-12-29', timeDisplay: '20:00' }),
      makeEvent({ id: 'ev2', title: 'NYE Countdown', date: '2026-12-31', timeDisplay: '22:00' }),
    ];

    const result = getUpcomingScheduleEvents(events, '2026-12-29');
    assert.deepEqual(
      result.map((e) => e.id),
      ['ev1', 'ev2']
    );
  });

  it('sorts same-day events by earliest start time with TBA last', () => {
    const events: ScheduleEvent[] = [
      makeEvent({ id: 'tba', title: 'TBA Slot', date: '2026-12-30', timeDisplay: 'TBA' }),
      makeEvent({ id: 'late', title: 'Evening Show', date: '2026-12-30', timeDisplay: '19:30' }),
      makeEvent({ id: 'early', title: 'Morning Live', date: '2026-12-30', timeDisplay: '10:00 - 11:00' }),
    ];

    const result = getUpcomingScheduleEvents(events, '2026-12-29', { limit: 2 });
    assert.deepEqual(
      result.map((e) => e.id),
      ['early', 'late']
    );
  });

  it('returns empty array when only past or completed events exist', () => {
    const events: ScheduleEvent[] = [
      makeEvent({ id: 'old1', title: 'Old Show', date: '2026-11-10', status: 'Completed' }),
      makeEvent({ id: 'old2', title: 'Yesterday', date: '2026-12-28', status: 'Upcoming' }),
    ];

    const result = getUpcomingScheduleEvents(events, '2026-12-29');
    assert.equal(result.length, 0);
  });

  it('detects today events accurately', () => {
    const ev = makeEvent({ id: 'today', title: 'Today Live', date: '2026-12-29' });
    assert.equal(isScheduleEventToday(ev, '2026-12-29'), true);
    assert.equal(isScheduleEventToday(ev, '2026-12-30'), false);
  });
});
