import test from 'node:test';
import assert from 'node:assert/strict';
import { findFuzzySuggestions } from '../src/utils/fuzzySuggest.js';

test('findFuzzySuggestions handles empty, short, and exact queries gracefully', () => {
  const items = [
    { label: 'Dinas Komunikasi dan Informatika', query: 'Diskominfo', sub: 'OPD', keywords: ['DISKOMINFO'] },
    { label: 'Kecamatan Purwakarta', query: 'Purwakarta', sub: 'Kecamatan', keywords: ['Purwakarta'] },
  ];

  assert.deepEqual(findFuzzySuggestions('', items), []);
  assert.deepEqual(findFuzzySuggestions('a', items), []);

  const hit = findFuzzySuggestions('diskomfo', items);
  assert.ok(hit.length > 0);
  assert.equal(hit[0].label, 'Dinas Komunikasi dan Informatika');
});
