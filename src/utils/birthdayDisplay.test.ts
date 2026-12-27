import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractBirthdayMonogram,
  formatBirthdayHeadline,
  formatHappyMemberDay,
  getBirthdayUnitTone,
} from './birthdayDisplay';

test('formatHappyMemberDay creates HAPPY <NAME> DAY format', () => {
  assert.equal(formatHappyMemberDay('FRAME (เฟรม)'), 'HAPPY FRAME DAY');
  assert.equal(formatHappyMemberDay('min'), 'HAPPY MIN DAY');
  assert.equal(formatHappyMemberDay('  Maddoc (แมดดอค)  '), 'HAPPY MADDOC DAY');
  assert.equal(formatHappyMemberDay(''), 'HAPPY DICE DAY');
});

test('formatBirthdayHeadline handles single and shared birthdays', () => {
  assert.equal(formatBirthdayHeadline(['FRAME']), 'HAPPY FRAME DAY');
  assert.equal(formatBirthdayHeadline(['OTTO', 'FRAME']), 'HAPPY OTTO & FRAME DAY');
  assert.equal(formatBirthdayHeadline(['MIN', 'JAY', 'APO']), 'HAPPY MIN, JAY & APO DAY');
  assert.equal(formatBirthdayHeadline([]), 'HAPPY DICE DAY');
});

test('extractBirthdayMonogram returns uppercase initial', () => {
  assert.equal(extractBirthdayMonogram('FRAME'), 'F');
  assert.equal(extractBirthdayMonogram('alex'), 'A');
  assert.equal(extractBirthdayMonogram(''), 'D');
});

test('getBirthdayUnitTone returns distinct tones for each unit', () => {
  assert.equal(getBirthdayUnitTone('DICERED').label, 'DICERED');
  assert.equal(getBirthdayUnitTone('DICEBLUE').label, 'DICEBLUE');
  assert.equal(getBirthdayUnitTone('DICE').label, 'DICE');
});
