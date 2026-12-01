import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeLifeCityFields } from './campusDataStore';

test('merges Life City objects recursively and lets incoming arrays stay authoritative', () => {
  const base = {
    revision: 2,
    bankSavings: 200,
    bag: { herbal_coffee: 1, flower_bouquet: 2 },
    loans: [{ id: 'loan-a', remainingDue: 400 }],
  };
  const incoming = {
    revision: 3,
    bankSavings: 250,
    bag: { herbal_coffee: 2 },
    loans: [{ id: 'loan-a', remainingDue: 100 }],
  };

  const merged = mergeLifeCityFields(base, incoming);
  assert.equal(merged.revision, 3);
  assert.equal(merged.bankSavings, 250);
  assert.deepEqual(merged.bag, { herbal_coffee: 2, flower_bouquet: 2 });
  assert.deepEqual(merged.loans, incoming.loans);
});
