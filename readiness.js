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
  if (!['yes', 'no'].includes(input.vat)) errors.vat = 'Select your VAT registration status.';
  if (!['erp', 'manual', 'pos'].includes(input.system)) errors.system = 'Select your invoicing system.';

  const actual = parseAmount(input.actual);
  const projected = parseAmount(input.projected);
  const amountError = 'Enter a non-negative amount within the supported range, without commas, with up to three decimal places.';
  if (actual === null) errors.actual = amountError;
  if (projected === null) errors.projected = amountError;
  if (Object.keys(errors).length) return { errors };

  const tasks = [
    'Verify your commercial registration details and, if registered, your VAT identification number.',
    'Review customer data and invoice fields against the latest Oman Tax Authority requirements.',
  ];
  let status;
  let badge;
  let title;
  let description;
  let warning = '';

  if (input.vat === 'no') {
    status = 'verify';
    badge = 'Needs verification';
    title = 'Confirm your VAT and e-invoicing obligations';
    description = 'An unregistered business cannot be assigned a reliable rollout phase from these answers alone.';
    if (actual >= VAT_THRESHOLD || projected >= VAT_THRESHOLD) {
      warning = 'Your reported supplies reach or exceed OMR 38,500. This may indicate a VAT registration obligation; registration rules, qualifying supplies and assessment periods can differ. Check your circumstances with the Oman Tax Authority or an adviser.';
      tasks.unshift('Review whether VAT registration is required and confirm the applicable assessment periods.');
    } else {
      tasks.unshift('Check whether VAT registration or e-invoicing obligations apply to your circumstances.');
    }
  } else if (actual > PHASE_THRESHOLD || projected > PHASE_THRESHOLD) {
    status = 'early';
    badge = 'Potential earlier rollout';
    title = 'Plan for the April 2027 phase';
    description = 'A reported annual supplies amount exceeds OMR 5 million. Confirm your phase, qualifying supplies and dates with the Oman Tax Authority.';
    tasks.unshift('Discuss the applicable e-invoicing integration and onboarding requirements with your software provider.');
  } else {
    status = 'standard';
    badge = 'Potential later rollout';
    title = 'Plan for the October 2027 phase';
    description = 'Neither reported annual supplies amount exceeds OMR 5 million. Confirm your phase and dates with the Oman Tax Authority.';
  }

  if (input.vat === 'yes') {
    description += ' Once your business is in scope, the e-invoicing obligation continues even if annual supplies later fall below OMR 5 million.';
  }

  const systemTasks = {
    erp: 'Ask your accounting software provider about Oman Fawtara support and its implementation roadmap.',
    manual: 'Evaluate e-invoicing-ready software to replace manual invoicing.',
    pos: 'Ask your POS or custom software provider about Oman Fawtara support and integration.',
  };
  tasks.push(systemTasks[input.system]);
  return { errors, status, badge, title, description, warning, tasks };
}
