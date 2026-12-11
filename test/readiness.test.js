import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessReadiness } from '../readiness.js';

const systems = {
  erp: /accounting software provider/i,
  manual: /replace manual/i,
  pos: /POS or custom software/i,
};
const bands = [
  { name: 'below VAT threshold', amount: '38499.999' },
  { name: 'between thresholds', amount: '100000' },
  { name: 'above phase threshold', amount: '5000000.001' },
];

for (const vat of ['yes', 'no']) {
  for (const band of bands) {
    for (const [system, expectedTask] of Object.entries(systems)) {
      test(`${vat}, ${band.name}, ${system}`, () => {
        const result = assessReadiness({ vat, actual: band.amount, projected: band.amount, system });
        assert.deepEqual(result.errors, {});
        assert.equal(result.status, vat === 'no' ? 'verify' : band.name === 'above phase threshold' ? 'early' : 'standard');
        assert.match(result.tasks.at(-1), expectedTask);
        assert.equal(Boolean(result.warning), vat === 'no' && band.name !== 'below VAT threshold');
        assert.equal(new Set(result.tasks).size, result.tasks.length);
      });
    }
  }
}

const base = { vat: 'yes', actual: '0', projected: '0', system: 'erp' };

test('VAT threshold warns from exactly OMR 38,500 for either period', () => {
  for (const field of ['actual', 'projected']) {
    for (const [amount, warns] of [['38499.999', false], ['38500', true], ['38500.001', true]]) {
      const result = assessReadiness({ ...base, vat: 'no', [field]: amount });
      assert.equal(Boolean(result.warning), warns, `${field}: ${amount}`);
      assert.equal(result.status, 'verify');
    }
  }
});

test('phase threshold is strictly greater than OMR 5 million in either period', () => {
  for (const field of ['actual', 'projected']) {
    for (const [amount, status] of [['4999999.999', 'standard'], ['5000000', 'standard'], ['5000000.001', 'early']]) {
      assert.equal(assessReadiness({ ...base, [field]: amount }).status, status, `${field}: ${amount}`);
    }
  }
});

test('registered businesses below the VAT threshold are not treated as inconsistent', () => {
  const result = assessReadiness({ ...base, actual: '1000', projected: '1000' });
  assert.equal(result.status, 'standard');
  assert.equal(result.warning, '');
});

test('both registered rollout results explain continuing obligations', () => {
  for (const actual of ['0', '5000000.001']) {
    const result = assessReadiness({ ...base, actual });
    assert.match(result.description, /obligation continues even if annual supplies later fall below OMR 5 million/);
  }
  const unregistered = assessReadiness({ ...base, vat: 'no' });
  assert.doesNotMatch(unregistered.description, /obligation continues/);
});

test('missing and unknown selections fail closed', () => {
  for (const value of ['', 'unknown', undefined, null]) {
    const result = assessReadiness({ ...base, vat: value, system: value });
    assert.ok(result.errors.vat);
    assert.ok(result.errors.system);
    assert.equal(result.tasks, undefined);
  }
});

test('amounts reject missing, malformed, negative, over-precision and excessive values', () => {
  for (const value of ['', ' ', 'abc', '1e6', '1,000', '-1', '+1', '.5', '1.', '1.0001', 'Infinity', '9007199254740.992', '9'.repeat(1000), undefined, null, 123]) {
    for (const field of ['actual', 'projected']) {
      const result = assessReadiness({ ...base, [field]: value });
      assert.ok(result.errors[field], `${field}: ${value}`);
      assert.equal(result.tasks, undefined);
    }
  }
  assert.deepEqual(assessReadiness({ ...base, actual: ' 0.001 ', projected: '9007199254740.991' }).errors, {});
});
