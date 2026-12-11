const VAT_THRESHOLD = 38_500_000n;
const PHASE_THRESHOLD = 5_000_000_000n;
const MAX_AMOUNT = BigInt(Number.MAX_SAFE_INTEGER);

function parseAmount(value) {
  if (typeof value !== 'string' || value.trim().length > 32 || !/^\d+(?:\.\d{1,3})?$/.test(value.trim())) return null;
  const [whole, fraction = ''] = value.trim().split('.');
  const amount = BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
  return amount <= MAX_AMOUNT ? amount : null;
}

export function assessReadiness(input) {
  const errors = {};
  if (!['yes', 'no'].includes(input.vat)) errors.vat = 'errorVat';
  if (!['erp', 'manual', 'pos'].includes(input.system)) errors.system = 'errorSystem';
  const actual = parseAmount(input.actual);
  const projected = parseAmount(input.projected);
  if (actual === null) errors.actual = 'errorAmount';
  if (projected === null) errors.projected = 'errorAmount';
  if (Object.keys(errors).length) return { errors };

  const registered = input.vat === 'yes';
  const abovePhase = actual > PHASE_THRESHOLD || projected > PHASE_THRESHOLD;
  const registrationReview = !registered && (actual >= VAT_THRESHOLD || projected >= VAT_THRESHOLD);
  const items = registered
    ? ['A1', 'A2', 'A4', 'B1', 'B2', `C1_${input.system.toUpperCase()}`, 'C2',
      ...(abovePhase ? ['C3'] : []), 'D1', 'D2', 'D3', 'D4', 'E1', 'E2', 'E3', 'E4']
    : [...(registrationReview ? ['A3'] : []), 'A4'];
  return {
    errors,
    status: registered ? (abovePhase ? 'early' : 'standard') : 'verify',
    registrationReview,
    deadline: registered ? (abovePhase ? '2027-04-01' : '2027-10-01') : null,
    items,
  };
}

export function calculateProgress(items, completed) {
  const selected = new Set(completed);
  const pending = items.filter((id) => !selected.has(id));
  const done = items.length - pending.length;
  return { done, total: items.length, pending, percentage: items.length ? Math.round(done * 100 / items.length) : 0 };
}

export function monthsRemaining(deadline, now = new Date()) {
  const [year, month, day] = deadline.split('-').map(Number);
  const end = new Date(year, month - 1, day + 1);
  if (now >= end) return { overdue: true, months: 0 };
  let months = (year - now.getFullYear()) * 12 + month - 1 - now.getMonth();
  if (now.getDate() > day) months--;
  return { overdue: false, months: Math.max(0, months) };
}
