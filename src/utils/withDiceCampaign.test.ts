import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WITH_DICE_REVEAL_MS,
  formatTwoDigits,
  getWithDiceCampaignCountdown,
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

test('formats digits cleanly with leading zeros', () => {
  assert.equal(formatTwoDigits(0), '00');
  assert.equal(formatTwoDigits(7), '07');
  assert.equal(formatTwoDigits(23), '23');
});
