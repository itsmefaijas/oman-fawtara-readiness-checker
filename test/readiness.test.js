import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessReadiness, calculateProgress, monthsRemaining } from '../readiness.js';
import en from '../i18n/en.js';
import ar from '../i18n/ar.js';
import ml from '../i18n/ml.js';

const base = { vat: 'yes', actual: '0', projected: '0', system: 'erp' };
const bands = [
  { amount: '38499.999', high: false, registration: false },
  { amount: '100000', high: false, registration: true },
  { amount: '5000000.001', high: true, registration: true },
];
for (const vat of ['yes', 'no']) {
  for (const band of bands) {
    for (const system of ['erp', 'manual', 'pos']) {
      test(`items: ${vat}, ${band.amount}, ${system}`, () => {
        const result = assessReadiness({ vat, actual: band.amount, projected: band.amount, system });
        const expected = vat === 'yes'
          ? ['A1', 'A2', 'A4', 'B1', 'B2', `C1_${system.toUpperCase()}`, 'C2',
            ...(band.high ? ['C3'] : []), 'D1', 'D2', 'D3', 'D4', 'E1', 'E2', 'E3', 'E4']
          : [...(band.registration ? ['A3'] : []), 'A4'];
        assert.deepEqual(result.errors, {});
        assert.deepEqual(result.items, expected);
        assert.equal(result.deadline, vat === 'no' ? null : band.high ? '2027-04-01' : '2027-10-01');
      });
    }
  }
}

test('thresholds are exact in either supplies period', () => {
  for (const field of ['actual', 'projected']) {
    for (const [amount, warning] of [['38499.999', false], ['38500', true], ['38500.001', true]]) {
      assert.equal(assessReadiness({ ...base, vat: 'no', [field]: amount }).registrationReview, warning);
    }
    for (const [amount, status] of [['4999999.999', 'standard'], ['5000000', 'standard'], ['5000000.001', 'early']]) {
      assert.equal(assessReadiness({ ...base, [field]: amount }).status, status);
    }
  }
});

test('voluntary VAT registration below threshold still receives registered checklist', () => {
  const result = assessReadiness({ ...base, actual: '1000', projected: '1000' });
  assert.equal(result.status, 'standard');
  assert.ok(result.items.includes('B1'));
  assert.ok(!result.items.includes('A3'));
});

test('missing and unknown selections fail closed', () => {
  for (const value of ['', 'unknown', undefined, null]) {
    const result = assessReadiness({ ...base, vat: value, system: value });
    assert.ok(result.errors.vat);
    assert.ok(result.errors.system);
    assert.equal(result.items, undefined);
  }
});

test('invalid amounts fail closed', () => {
  for (const value of ['', ' ', 'abc', '1e6', '1,000', '-1', '+1', '.5', '1.', '1.0001', 'Infinity', '9007199254740.992', '9'.repeat(1000), undefined, null, 123]) {
    for (const field of ['actual', 'projected']) {
      assert.ok(assessReadiness({ ...base, [field]: value }).errors[field], `${field}: ${value}`);
    }
  }
  assert.deepEqual(assessReadiness({ ...base, actual: ' 0.001 ', projected: '9007199254740.991' }).errors, {});
});

test('progress counts only current items and preserves checklist order', () => {
  const items = ['A1', 'A2', 'A4', 'B1', 'C1_ERP'];
  assert.deepEqual(calculateProgress(items, ['C1_ERP', 'A2', 'A2', 'stale']), {
    done: 2, total: 5, pending: ['A1', 'A4', 'B1'], percentage: 40,
  });
  assert.deepEqual(calculateProgress(items, items).pending, []);
});

test('months remaining uses complete months and handles deadline day and overdue', () => {
  assert.deepEqual(monthsRemaining('2027-04-01', new Date(2027, 0, 1)), { months: 3, overdue: false });
  assert.deepEqual(monthsRemaining('2027-04-01', new Date(2027, 0, 2)), { months: 2, overdue: false });
  assert.deepEqual(monthsRemaining('2027-04-01', new Date(2027, 3, 1, 23)), { months: 0, overdue: false });
  assert.deepEqual(monthsRemaining('2027-04-01', new Date(2027, 3, 2)), { months: 0, overdue: true });
});

test('translations provide the same nonempty keys, items and placeholders', () => {
  function verify(reference, candidate, path = '') {
    assert.deepEqual(Object.keys(candidate).sort(), Object.keys(reference).sort(), path);
    for (const key of Object.keys(reference)) {
      const currentPath = `${path}.${key}`;
      if (typeof reference[key] === 'string') {
        assert.equal(typeof candidate[key], 'string', currentPath);
        assert.ok(candidate[key].trim(), currentPath);
        assert.deepEqual((candidate[key].match(/\{\w+\}/g) || []).sort(), (reference[key].match(/\{\w+\}/g) || []).sort(), currentPath);
      } else {
        verify(reference[key], candidate[key], currentPath);
      }
    }
  }
  verify(en, ar, 'ar');
  verify(en, ml, 'ml');
});
