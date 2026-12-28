import assert from 'node:assert/strict';
import test from 'node:test';
import {
  maskBrandTermsForTranslation,
  sanitizeTranslatedBrandTerms,
} from './translationGlossary';

test('masks Thai fan terms and member names before machine translation', () => {
  const src = 'สวัสดีพี่ไพรซ์ค้าบ น้องเว็บไพรซ์รวมข้อมูลวง DICE และ MIN ให้แล้ว';
  const { masked, restore } = maskBrandTermsForTranslation(src);
  assert.ok(!masked.includes('พี่ไพรซ์'));
  assert.ok(!masked.includes('น้องเว็บไพรซ์'));
  assert.ok(!masked.includes('DICE'));
  const restored = restore(
    masked
      .replace('สวัสดี', 'Hello ')
      .replace('ค้าบ', '')
      .replace('รวมข้อมูลวง', ' gathered info for')
      .replace('และ', 'and')
      .replace('ให้แล้ว', '')
  );
  assert.ok(restored.includes("P'PRIZE"));
  assert.ok(restored.includes('Nong Web-PRIZE'));
  assert.ok(restored.includes('DICE'));
  assert.ok(restored.includes('MIN'));
});

test('repairs Brother Price and Price Guide mistranslations in English', () => {
  assert.equal(
    sanitizeTranslatedBrandTerms('คู่มือพี่ไพรซ์', 'Brother Price Guide', 'en'),
    "P'PRIZE Guide"
  );
  assert.equal(
    sanitizeTranslatedBrandTerms('สวัสดีพี่ไพรซ์ทุกคน', 'Hello Brother Price everyone', 'en'),
    "Hello P'PRIZE everyone"
  );
  assert.equal(
    sanitizeTranslatedBrandTerms('น้องเว็บไพรซ์', 'Nong Web Price', 'en'),
    'Nong Web-PRIZE'
  );
  assert.equal(
    sanitizeTranslatedBrandTerms('สำหรับพี่ไพรซ์', 'For Price', 'en'),
    'For PRIZE'
  );
  assert.equal(
    sanitizeTranslatedBrandTerms('ราคาบัตรคอนเสิร์ต', 'Concert ticket price', 'en'),
    'Concert ticket price'
  );
});
