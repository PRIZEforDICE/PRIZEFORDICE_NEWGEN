import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCategoryShelves,
  computeCategoryCounts,
  DICETUBE_CATEGORY_GROUPS,
  DICETUBE_HOME_SHELF_ORDER,
  getCategoryGroupForKey,
  getCategoryKeysForGroup,
  partitionMediaByType,
} from './categoryGroups';
import type { DiceTubeCategoryKey, DiceTubeVideo } from './types';

function makeVideo(
  id: string,
  category: DiceTubeCategoryKey,
  type: DiceTubeVideo['type'] = 'video'
): DiceTubeVideo {
  return {
    id,
    title: `Video ${id}`,
    description: '',
    channelId: 'UCxmo74UP2OUMJehxTkV3Gvw',
    channelTitle: 'DICE',
    channelHandle: '@dice.sonray',
    publishedAt: '2026-01-01T00:00:00Z',
    thumbnail: '',
    thumbnailHigh: '',
    durationSec: 180,
    durationText: '3:00',
    viewCount: 1000,
    likeCount: 100,
    commentCount: 10,
    type,
    category,
    url: `https://www.youtube.com/watch?v=${id}`,
  };
}

test('every non-all category belongs to exactly one thematic group', () => {
  const seen = new Set<DiceTubeCategoryKey>();
  for (const group of DICETUBE_CATEGORY_GROUPS) {
    for (const key of group.keys) {
      assert.equal(seen.has(key), false, `duplicate category ${key}`);
      seen.add(key);
      assert.equal(getCategoryGroupForKey(key), group.id);
    }
  }
  assert.equal(seen.size, 13);
  assert.equal(getCategoryGroupForKey('all'), 'all');
});

test('getCategoryKeysForGroup includes all plus only that group keys', () => {
  assert.deepEqual(getCategoryKeysForGroup('music'), [
    'all',
    'mv_reaction',
    'stage',
    'dance',
    'studio',
    'album_diceary',
  ]);
  assert.equal(getCategoryKeysForGroup('all').length, 14);
});

test('computeCategoryCounts strictly separates video, short, and live counts', () => {
  const sample = [
    makeVideo('1', 'mv_reaction', 'video'),
    makeVideo('2', 'mv_reaction', 'video'),
    makeVideo('3', 'vlog', 'video'),
    makeVideo('4', 'shorts', 'short'),
    makeVideo('5', 'dance', 'short'),
    makeVideo('6', 'live', 'live'),
    makeVideo('7', 'stage', 'live'),
    makeVideo('8', 'shorts', 'video'),
  ];
  const counts = computeCategoryCounts(sample);
  assert.equal(counts.all, 8);
  assert.equal(counts.mv_reaction, 2);
  assert.equal(counts.vlog, 1);
  assert.equal(counts.dance, 0);
  assert.equal(counts.stage, 0);
  assert.equal(counts.shorts, 2);
  assert.equal(counts.live, 2);
  assert.equal(counts.documentary, 0);
});

test('partitionMediaByType splits mixed items into mutually exclusive buckets', () => {
  const sample = [
    makeVideo('v1', 'mv_reaction', 'video'),
    makeVideo('s1', 'shorts', 'short'),
    makeVideo('l1', 'live', 'live'),
    makeVideo('v2', 'vlog', 'video'),
    makeVideo('l2', 'stage', 'live'),
    makeVideo('s2', 'dance', 'short'),
  ];
  const parts = partitionMediaByType(sample);
  assert.deepEqual(parts.videos.map((v) => v.id), ['v1', 'v2']);
  assert.deepEqual(parts.live.map((v) => v.id), ['l1', 'l2']);
  assert.deepEqual(parts.shorts.map((v) => v.id), ['s1', 's2']);
});

test('buildCategoryShelves separates categories in defined order and excludes shorts/live', () => {
  const sample = [
    makeVideo('v1', 'vlog', 'video'),
    makeVideo('v2', 'mv_reaction', 'video'),
    makeVideo('v3', 'mv_reaction', 'video'),
    makeVideo('v4', 'mv_reaction', 'video'),
    makeVideo('v5', 'mv_reaction', 'video'),
    makeVideo('v6', 'mv_reaction', 'video'),
    makeVideo('s1', 'shorts', 'short'),
    makeVideo('l1', 'live', 'live'),
    makeVideo('s2', 'vlog', 'short'),
  ];
  const shelves = buildCategoryShelves(sample, { perShelfLimit: 4 });
  assert.deepEqual(
    shelves.map((s) => s.key),
    ['mv_reaction', 'vlog']
  );
  assert.equal(shelves[0].totalCount, 5);
  assert.equal(shelves[0].videos.length, 4);
  assert.equal(shelves[1].totalCount, 1);
  assert.equal(
    DICETUBE_HOME_SHELF_ORDER.indexOf('mv_reaction') <
      DICETUBE_HOME_SHELF_ORDER.indexOf('vlog'),
    true
  );
});
