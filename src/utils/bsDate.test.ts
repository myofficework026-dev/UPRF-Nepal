import test from 'node:test';
import assert from 'node:assert/strict';
import { adToBs, bsToAd, formatDisplayDate, toDevanagariDigits } from './bsDate';

test('AD to BS and BS to AD round-trip accurately', () => {
  const anchorAd = bsToAd(2070, 1, 1);
  assert.equal(anchorAd, '2013-04-14');

  const roundTripBs = adToBs(anchorAd);
  assert.deepEqual(roundTripBs, { year: 2070, month: 1, day: 1 });

  // Test current year 2083 BS
  const sampleAd = '2026-11-17';
  const bs = adToBs(sampleAd);
  assert.equal(bsToAd(bs.year, bs.month, bs.day), sampleAd);
  assert.equal(bs.year, 2083);
  assert.equal(bs.month, 8); // Mangsir
});

test('toDevanagariDigits converts Western numerals accurately', () => {
  assert.equal(toDevanagariDigits('2083-08-02'), '२०८३-०८-०२');
});

test('formatDisplayDate switches cleanly between BS/AD and EN/NE', () => {
  const ad = '2026-11-17';
  const bsEn = formatDisplayDate(ad, 'BS', 'en');
  const adEn = formatDisplayDate(ad, 'AD', 'en');
  const bsNe = formatDisplayDate(ad, 'BS', 'ne');

  assert.ok(bsEn.includes('2083'));
  assert.ok(bsEn.includes('Mangsir'));
  assert.ok(adEn.includes('2026 Nov 17 AD'));
  assert.ok(bsNe.includes('२०८३'));
  assert.ok(bsNe.includes('मंसिर'));
});
