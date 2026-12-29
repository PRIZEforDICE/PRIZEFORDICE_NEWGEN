import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearGiveawayFileDeleted,
  createEmptyGiveawayCatalogState,
  makeGiveawayFileTombstoneKey,
  markGiveawayFileDeleted,
  markGiveawayFolderDeleted,
  mergeGiveawayCatalogStates,
  parseGiveawayCatalogState,
  upsertGiveawayFolder,
} from './giveawayCatalogSync';

test('parseGiveawayCatalogState returns empty state with no auto-seeded folders', () => {
  const fromNull = parseGiveawayCatalogState(null);
  const fromEmptyObj = parseGiveawayCatalogState({});
  const fromEmptyArr = parseGiveawayCatalogState([]);
  assert.deepEqual(fromNull.folders, []);
  assert.deepEqual(fromEmptyObj.folders, []);
  assert.deepEqual(fromEmptyArr.folders, []);
  assert.equal(fromNull.updatedAt, 0);
});

test('parseGiveawayCatalogState parses legacy plain array without dropping valid entries', () => {
  const parsed = parseGiveawayCatalogState([
    {
      id: 'wallpapers',
      slug: 'Wallpapers',
      titleTh: 'วอลเปเปอร์',
      titleEn: 'Wallpapers',
      descriptionTh: 'แจกฟรี',
      descriptionEn: 'Free',
      order: 2,
      isVisible: true,
      updatedAt: '2026-12-28T12:00:00.000Z',
    },
    { slug: '../bad' },
  ]);
  assert.equal(parsed.version, 2);
  assert.equal(parsed.folders.length, 1);
  assert.equal(parsed.folders[0].slug, 'Wallpapers');
  assert.equal(parsed.folders[0].updatedAtMs, Date.parse('2026-12-28T12:00:00.000Z'));
});

test('mergeGiveawayCatalogStates keeps newest edits per folder across both sides', () => {
  let local = createEmptyGiveawayCatalogState();
  local = upsertGiveawayFolder(
    local,
    {
      id: 'a',
      slug: 'FolderA',
      titleTh: 'A v2 (local)',
      titleEn: 'A v2',
      descriptionTh: '',
      descriptionEn: '',
      order: 1,
      isVisible: true,
    },
    2000
  ).state;
  local = upsertGiveawayFolder(
    local,
    {
      id: 'b',
      slug: 'FolderB',
      titleTh: 'B v1 (local)',
      titleEn: 'B v1',
      descriptionTh: '',
      descriptionEn: '',
      order: 2,
      isVisible: true,
    },
    1000
  ).state;

  let peer = createEmptyGiveawayCatalogState();
  peer = upsertGiveawayFolder(
    peer,
    {
      id: 'a',
      slug: 'FolderA',
      titleTh: 'A v1 (peer)',
      titleEn: 'A v1',
      descriptionTh: '',
      descriptionEn: '',
      order: 1,
      isVisible: true,
    },
    1000
  ).state;
  peer = upsertGiveawayFolder(
    peer,
    {
      id: 'b',
      slug: 'FolderB',
      titleTh: 'B v2 (peer)',
      titleEn: 'B v2',
      descriptionTh: '',
      descriptionEn: '',
      order: 2,
      isVisible: false,
    },
    3000
  ).state;

  const merged = mergeGiveawayCatalogStates(local, peer);
  assert.equal(merged.changed, true);
  assert.equal(merged.localWins, true);
  const a = merged.state.folders.find((f) => f.slug === 'FolderA');
  const b = merged.state.folders.find((f) => f.slug === 'FolderB');
  assert.equal(a?.titleTh, 'A v2 (local)');
  assert.equal(b?.titleTh, 'B v2 (peer)');
  assert.equal(b?.isVisible, false);
});

test('mergeGiveawayCatalogStates prevents deleted folders from resurrecting and allows newer recreate', () => {
  const created = upsertGiveawayFolder(
    createEmptyGiveawayCatalogState(),
    {
      id: 'set1',
      slug: 'SetOne',
      titleTh: 'Set 1',
      titleEn: 'Set 1',
      descriptionTh: '',
      descriptionEn: '',
      order: 1,
      isVisible: true,
    },
    1000
  ).state;

  const deleted = markGiveawayFolderDeleted(created, 'SetOne', 2000).state;
  const mergedDelete = mergeGiveawayCatalogStates(created, deleted);
  assert.equal(mergedDelete.state.folders.length, 0);
  assert.equal(mergedDelete.foldersToDelete.includes('setone'), true);
  assert.equal(mergedDelete.changed, true);

  const recreated = upsertGiveawayFolder(deleted, {
    id: 'set1',
    slug: 'SetOne',
    titleTh: 'Set 1 Reborn',
    titleEn: 'Set 1 Reborn',
    descriptionTh: '',
    descriptionEn: '',
    order: 1,
    isVisible: true,
  }, 5000).state;

  const mergedRecreate = mergeGiveawayCatalogStates(deleted, recreated);
  assert.equal(mergedRecreate.state.folders.length, 1);
  assert.equal(mergedRecreate.state.folders[0].titleTh, 'Set 1 Reborn');
  assert.equal(mergedRecreate.state.deletedFolders.setone, undefined);
});

test('file deletion tombstone merges cleanly and clears on newer re-upload', () => {
  const base = upsertGiveawayFolder(
    createEmptyGiveawayCatalogState(),
    {
      id: 'set1',
      slug: 'SetOne',
      titleTh: 'Set 1',
      titleEn: 'Set 1',
      descriptionTh: '',
      descriptionEn: '',
      order: 1,
      isVisible: true,
    },
    1000
  ).state;

  const fileKey = makeGiveawayFileTombstoneKey('SetOne', 'poster.png');
  const afterDelete = markGiveawayFileDeleted(base, 'SetOne', 'poster.png', 2500).state;
  assert.equal(afterDelete.deletedFiles[fileKey], 2500);

  const merged = mergeGiveawayCatalogStates(base, afterDelete);
  assert.equal(merged.state.deletedFiles[fileKey], 2500);
  assert.equal(merged.filesToDelete.length, 1);
  assert.deepEqual(merged.filesToDelete[0], {
    slugKey: 'setone',
    filename: 'poster.png',
    deletedAtMs: 2500,
  });

  const reuploaded = clearGiveawayFileDeleted(afterDelete, 'SetOne', 'poster.png', 4000);
  assert.equal(reuploaded.deletedFiles[fileKey], undefined);
});
