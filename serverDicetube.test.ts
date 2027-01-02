import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyVideoCategory, classifyVideoType } from './serverDicetube.ts';

test('classifyVideoCategory places Dance Practice (Dance Studio Version) in dance, not studio', () => {
  const cat = classifyVideoCategory({
    title: "DICERED feat. GALCHANIE 'สอนที (Teach Me)' DANCE PRACTICE (Dance Studio Version)",
    description: '',
    type: 'video',
  });
  assert.equal(cat, 'dance');
});

test('classifyVideoCategory keeps Studio Recording in studio', () => {
  const cat = classifyVideoCategory({
    title: "DICERED feat. GALCHANIE 'สอนที (Teach Me)' (Studio Recording)",
    description: '',
    type: 'video',
  });
  assert.equal(cat, 'studio');
});

test('classifyVideoCategory strictly maps short -> shorts and live -> live', () => {
  assert.equal(
    classifyVideoCategory({
      title: '[VLOG] DICE trip',
      description: '',
      type: 'short',
    }),
    'shorts'
  );
  assert.equal(
    classifyVideoCategory({
      title: '[LIVE] #DICERED_สอนที_MV',
      description: '',
      type: 'live',
    }),
    'live'
  );
});

test('classifyVideoType honors forcedType from authoritative YouTube tabs', () => {
  // Horizontal teaser <= 60s from /videos tab must stay video, not short
  assert.equal(
    classifyVideoType({
      title: 'DICE TO MEET YOU | ตัวอย่าง EP.1 | 15 ก.ค. 68',
      description: '',
      durationSec: 43,
      forcedType: 'video',
    }),
    'video'
  );
  // 2-minute Short from /shorts tab without #shorts tag must stay short
  assert.equal(
    classifyVideoType({
      title: 'DICE SaWaDiKa',
      description: '',
      durationSec: 120,
      forcedType: 'short',
    }),
    'short'
  );
  // Live stream from /streams tab must stay live
  assert.equal(
    classifyVideoType({
      title: '[LIVE] #DICE_TRAPU_MV',
      description: '',
      durationSec: 3714,
      forcedType: 'live',
    }),
    'live'
  );
});
