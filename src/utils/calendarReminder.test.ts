import assert from 'node:assert/strict';
import test from 'node:test';
import type { ScheduleEvent } from '../types/cms';
import {
  buildGoogleCalendarUrl,
  getEventWorldTimes,
  isScheduleEventTimeTba,
  resolveEventTimeZone,
} from './calendarReminder';

const mexicoTbaEvent: ScheduleEvent = {
  id: 'sch-mx-test',
  title: 'DICERED NA LATAM 2027 IN MÉXICO.',
  date: '2027-02-17',
  dayOfMonth: 17,
  dayNumber: '17',
  monthShort: 'ก.พ.',
  weekdayShort: 'WED',
  startTime: '18:00', // Legacy CMS default that must be ignored when status/timeDisplay is TBA
  timeDisplay: 'TBA',
  timezone: 'ICT',
  location: 'Foro La Paz – Ciudad de México',
  eventType: 'Concert',
  accessType: 'Ticket / Closed',
  description: 'DICERED NA LATAM 2027 IN MÉXICO.',
  relatedArtist: 'DICERED',
  artistTokens: ['DICERED'],
  timeBucket: 'upcoming',
  status: 'TBA',
};

const taipeiConfirmedEvent: ScheduleEvent = {
  id: 'sch-tw-test',
  title: 'DICE FANCON: The DICEcovery in Taipei',
  date: '2026-11-21',
  dayOfMonth: 21,
  dayNumber: '21',
  monthShort: 'พ.ย.',
  weekdayShort: 'SAT',
  startTime: '16:00',
  endTime: '18:00',
  timeDisplay: '16:00–18:00',
  timezone: 'ICT',
  location: 'HANA SPACE, Taipei',
  eventType: 'Concert',
  accessType: 'Ticket / Closed',
  description: 'Taipei fancon',
  relatedArtist: 'DICE',
  artistTokens: ['DICE'],
  timeBucket: 'upcoming',
  status: 'Confirmed',
};

test('treats TBA event with leftover default startTime as all-day in Google Calendar', () => {
  assert.equal(isScheduleEventTimeTba(mexicoTbaEvent), true);
  assert.equal(resolveEventTimeZone(mexicoTbaEvent).iana, 'America/Mexico_City');

  const url = new URL(buildGoogleCalendarUrl(mexicoTbaEvent, false));
  assert.equal(url.searchParams.get('dates'), '20270217/20270218');
  assert.equal(url.searchParams.get('ctz'), null);
  assert.match(url.searchParams.get('details') || '', /Mexico City|เม็กซิโกซิตี/);
});

test('exports confirmed overseas event using venue timezone and computes world times', () => {
  assert.equal(isScheduleEventTimeTba(taipeiConfirmedEvent), false);
  assert.equal(resolveEventTimeZone(taipeiConfirmedEvent).iana, 'Asia/Taipei');

  const url = new URL(buildGoogleCalendarUrl(taipeiConfirmedEvent, true));
  assert.equal(url.searchParams.get('dates'), '20261121T160000/20261121T180000');
  assert.equal(url.searchParams.get('ctz'), 'Asia/Taipei');

  const world = getEventWorldTimes(taipeiConfirmedEvent, true);
  assert.equal(world.isAllDay, false);
  const ict = world.items.find((i) => i.iana === 'Asia/Bangkok');
  assert.ok(ict?.formatted.includes('15:00'));
});
