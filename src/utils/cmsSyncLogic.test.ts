import test from 'node:test';
import assert from 'node:assert/strict';
import {
  maxRecordUpdatedTimestamp,
  partitionAnnouncementsByKind,
  selectStaleRecordIds,
  shouldAcceptServerSnapshot,
  shouldEmitManagedList,
} from './cmsSyncLogic';

test('shouldAcceptServerSnapshot ignores older in-flight responses', () => {
  assert.equal(shouldAcceptServerSnapshot(true, false, 1000, 2000), false);
  assert.equal(shouldAcceptServerSnapshot(true, false, 2000, 2000), false);
  assert.equal(shouldAcceptServerSnapshot(true, false, 2500, 2000), true);
  assert.equal(shouldAcceptServerSnapshot(true, false, 0, 2000), false);
  assert.equal(shouldAcceptServerSnapshot(true, false, 1000, 0), true);
  assert.equal(shouldAcceptServerSnapshot(false, false, 0, 2000), true);
  assert.equal(shouldAcceptServerSnapshot(true, true, 1000, 2000), true);
});

test('selectStaleRecordIds prunes only matching kind and supports deleting final item', () => {
  const rows = [
    { id: 'pb-1', itemId: 'tu-1', kind: 'today_update' },
    { id: 'pb-2', itemId: 'tu-2', kind: 'today_update' },
    { id: 'pb-3', itemId: 'sn-1', kind: 'system_notice' },
    { id: 'pb-4', itemId: 'cl-1', kind: 'changelog' },
  ];

  // Deleting tu-2 keeps tu-1 and never touches system_notice or changelog
  assert.deepEqual(
    selectStaleRecordIds(rows, 'itemId', new Set(['tu-1']), {
      matchField: 'kind',
      matchValue: 'today_update',
      allowEmpty: true,
    }),
    ['pb-2']
  );

  // Deleting all today_update items prunes pb-1 and pb-2 when allowEmpty is true
  assert.deepEqual(
    selectStaleRecordIds(rows, 'itemId', new Set(), {
      matchField: 'kind',
      matchValue: 'today_update',
      allowEmpty: true,
    }),
    ['pb-1', 'pb-2']
  );

  // Without allowEmpty, empty keepKeys stays a no-op (legacy safety default)
  assert.deepEqual(
    selectStaleRecordIds(rows, 'itemId', new Set(), {
      matchField: 'kind',
      matchValue: 'today_update',
    }),
    []
  );
});

test('partitionAnnouncementsByKind isolates timestamps per kind', () => {
  const rows = [
    { id: '1', kind: 'today_update', updated: '2026-01-01T10:00:00.000Z' },
    { id: '2', kind: 'system_notice', updated: '2026-12-27T12:00:00.000Z' },
    { id: '3', kind: 'changelog', updated: '2026-12-27T15:00:00.000Z' },
  ];
  const { todayRows, noticeRows, changelogRows } = partitionAnnouncementsByKind(rows);
  assert.equal(todayRows.length, 1);
  assert.equal(noticeRows.length, 1);
  assert.equal(changelogRows.length, 1);
  assert.equal(maxRecordUpdatedTimestamp(todayRows), Date.parse('2026-01-01T10:00:00.000Z'));
  assert.equal(maxRecordUpdatedTimestamp(noticeRows), Date.parse('2026-12-27T12:00:00.000Z'));
  assert.equal(maxRecordUpdatedTimestamp(changelogRows), Date.parse('2026-12-27T15:00:00.000Z'));
});

test('shouldEmitManagedList allows empty array once explicitly managed', () => {
  assert.equal(shouldEmitManagedList(0, undefined), false);
  assert.equal(shouldEmitManagedList(0, 0), false);
  assert.equal(shouldEmitManagedList(0, 1700000000000), true);
  assert.equal(shouldEmitManagedList(2, undefined), true);
});
