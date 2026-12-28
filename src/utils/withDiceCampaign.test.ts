import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WITH_DICE_REVEAL_MS,
  formatTwoDigits,
  getWithDiceCampaignCountdown,
  getWithDiceCampaignStatus,
  isWithDiceCampaignRevealed,
} from './withDiceCampaign';

test('stays locked before 2026-12-28 22:00:00 ICT', () => {
  const before = Date.parse('2026-12-28T21:59:59+07:00');
  assert.equal(isWithDiceCampaignRevealed(before), false);
  const cd = getWithDiceCampaignCountdown(before);
  assert.equal(cd.unlocked, false);
  assert.equal(cd.hours, 0);
  assert.equal(cd.minutes, 0);
  assert.equal(cd.seconds, 1);
});

test('computes multi-hour countdown accurately in ICT', () => {
  const now = Date.parse('2026-12-28T16:34:30+07:00');
  const cd = getWithDiceCampaignCountdown(now);
  assert.equal(cd.unlocked, false);
  assert.equal(cd.hours, 5);
  assert.equal(cd.minutes, 25);
  assert.equal(cd.seconds, 30);
});

test('unlocks exactly at 2026-12-28 22:00:00 ICT and stays unlocked after', () => {
  assert.equal(isWithDiceCampaignRevealed(WITH_DICE_REVEAL_MS), true);
  assert.deepEqual(getWithDiceCampaignCountdown(WITH_DICE_REVEAL_MS), {
    unlocked: true,
    totalMs: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const later = Date.parse('2026-12-29T09:00:00+07:00');
  assert.equal(isWithDiceCampaignRevealed(later), true);
});

test('computes live campaign status automatically from Thailand dates', () => {
  const beforeStart = Date.parse('2026-12-28T23:59:59+07:00');
  assert.equal(getWithDiceCampaignStatus(beforeStart).phase, 'upcoming');
  assert.equal(getWithDiceCampaignStatus(beforeStart).statusTh, 'เร็วๆ นี้');

  const openingDay = Date.parse('2026-12-29T00:00:00+07:00');
  assert.equal(getWithDiceCampaignStatus(openingDay).phase, 'open');
  assert.equal(getWithDiceCampaignStatus(openingDay).statusTh, 'กำลังเปิดให้ร่วมกิจกรรม');
  assert.equal(getWithDiceCampaignStatus(openingDay).statusEn, 'Open Now');

  const closingDay = Date.parse('2027-01-03T23:59:59+07:00');
  assert.equal(getWithDiceCampaignStatus(closingDay).phase, 'open');

  const afterEnd = Date.parse('2027-01-04T00:00:00+07:00');
  assert.equal(getWithDiceCampaignStatus(afterEnd).phase, 'ended');
  assert.equal(getWithDiceCampaignStatus(afterEnd).statusTh, 'จบกิจกรรมแล้ว');
});

test('formats digits cleanly with leading zeros', () => {
  assert.equal(formatTwoDigits(0), '00');
  assert.equal(formatTwoDigits(7), '07');
  assert.equal(formatTwoDigits(23), '23');
});
