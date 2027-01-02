import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getBangkokDateParts,
  getNewYearTargetYear,
  getNewYearThemeState,
  getSeasonalTheme,
  getThaiZodiac,
  isWithinNewYearWindow,
} from './seasonalTheme.ts';

test('getBangkokDateParts converts UTC instants to ICT (+07:00)', () => {
  const parts = getBangkokDateParts(new Date('2026-12-29T17:00:00.000Z'));
  assert.deepEqual(parts, {
    year: 2026,
    month: 12,
    day: 30,
    hour: 0,
    minute: 0,
    second: 0,
  });
});

test('window helper reports winter-ready outside Dec 28 18:00 - Jan 3 00:00 ICT and defaults to normal theme', () => {
  const dt = new Date('2026-12-28T17:59:59+07:00');
  assert.equal(isWithinNewYearWindow(dt), false);
  assert.equal(getSeasonalTheme(dt), 'normal');
  assert.equal(getNewYearThemeState(dt).isNormal, true);
  assert.equal(getNewYearThemeState(dt).mode, 'inactive');
});

test('window helper detects Dec 28 18:00:00 ICT while site stays normal without preview override', () => {
  const dt = new Date('2026-12-28T18:00:00+07:00');
  assert.equal(isWithinNewYearWindow(dt), true);
  assert.equal(getSeasonalTheme(dt), 'normal');

  const preview = getNewYearThemeState(dt, '?season=newyear');
  assert.equal(preview.season, 'newyear');
  assert.equal(preview.isNewYear, true);
  assert.equal(preview.targetYear, 2027);
  assert.equal(preview.mode, 'countdown');
  assert.equal(preview.days, 3);
  assert.equal(preview.hours, 6);
  assert.equal(preview.windowStartIso, '2026-12-28T18:00:00+07:00');
  assert.equal(preview.windowEndIso, '2027-01-03T00:00:00+07:00');
});

test('preview stays countdown at Dec 31 23:59:59 ICT', () => {
  const dt = new Date('2026-12-31T23:59:59+07:00');
  const state = getNewYearThemeState(dt, '?season=newyear');
  assert.equal(state.season, 'newyear');
  assert.equal(state.mode, 'countdown');
  assert.equal(state.days, 0);
  assert.equal(state.hours, 0);
  assert.equal(state.mins, 0);
  assert.equal(state.secs, 1);
});

test('preview switches to celebrating on Jan 1 and Jan 2 ICT', () => {
  const jan1 = new Date('2027-01-01T00:00:00+07:00');
  const state1 = getNewYearThemeState(jan1, '?season=newyear');
  assert.equal(state1.season, 'newyear');
  assert.equal(state1.targetYear, 2027);
  assert.equal(state1.mode, 'celebrating');

  const jan2End = new Date('2027-01-02T23:59:59+07:00');
  const state2 = getNewYearThemeState(jan2End, '?season=newyear');
  assert.equal(state2.season, 'newyear');
  assert.equal(state2.targetYear, 2027);
  assert.equal(state2.mode, 'celebrating');
});

test('window helper ends at exactly Jan 3 00:00:00 ICT', () => {
  const jan3 = new Date('2027-01-03T00:00:00+07:00');
  assert.equal(isWithinNewYearWindow(jan3), false);
  assert.equal(getSeasonalTheme(jan3), 'normal');
  assert.equal(getNewYearThemeState(jan3).mode, 'inactive');
});

test('recurs automatically for New Year 2028 window detection (Dec 28 18:00 2027 -> Jan 3 2028 ICT)', () => {
  const before2028 = new Date('2027-12-28T17:59:59+07:00');
  assert.equal(isWithinNewYearWindow(before2028), false);

  const start2028 = new Date('2027-12-28T18:00:00+07:00');
  assert.equal(isWithinNewYearWindow(start2028), true);
  assert.equal(getNewYearTargetYear(start2028), 2028);

  const end2028 = new Date('2028-01-03T00:00:00+07:00');
  assert.equal(isWithinNewYearWindow(end2028), false);
});

test('URL preview query overrides season cleanly', () => {
  const normalDay = new Date('2026-12-26T12:00:00+07:00');
  assert.equal(getSeasonalTheme(normalDay), 'normal');
  assert.equal(getSeasonalTheme(normalDay, '?season=newyear'), 'newyear');
  assert.equal(getSeasonalTheme(normalDay, '?theme=newyear'), 'newyear');
  assert.equal(getNewYearThemeState(normalDay, '?season=newyear').isPreviewOverride, true);
  assert.equal(getNewYearThemeState(normalDay, '?season=newyear').mode, 'countdown');

  const nyDay = new Date('2027-01-01T12:00:00+07:00');
  assert.equal(getSeasonalTheme(nyDay, '?season=winter'), 'winter');
  assert.equal(getSeasonalTheme(nyDay, '?season=normal'), 'normal');
});

test('computes Buddhist Era Thai numerals and zodiac year accurately', () => {
  const s2027 = getNewYearThemeState(new Date('2026-12-30T10:00:00+07:00'));
  assert.equal(s2027.buddhistYear, 2570);
  assert.equal(s2027.buddhistYearThai, '๒๕๗๐');
  assert.equal(s2027.thaiZodiac, 'ปีมะแม');
  assert.equal(getThaiZodiac(2027).en, 'Year of the Goat');

  const s2028 = getNewYearThemeState(new Date('2027-12-30T10:00:00+07:00'));
  assert.equal(s2028.buddhistYear, 2571);
  assert.equal(s2028.buddhistYearThai, '๒๕๗๑');
  assert.equal(s2028.thaiZodiac, 'ปีวอก');
  assert.equal(getThaiZodiac(2028).en, 'Year of the Monkey');
});
