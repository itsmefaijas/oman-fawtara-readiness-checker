import { assessReadiness } from './readiness.js';

const form = document.getElementById('readiness-form');
const result = document.getElementById('result');
const fields = {
  vat: document.getElementById('vat-status'),
  actual: document.getElementById('actual-supplies'),
  projected: document.getElementById('projected-supplies'),
  system: document.getElementById('system'),
};

form.addEventListener('input', () => {
  result.hidden = true;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
  const assessment = assessReadiness(input);
  let firstInvalid;

  for (const [name, field] of Object.entries(fields)) {
    const error = assessment.errors[name];
    document.getElementById(`${name}-error`).textContent = error || '';
    if (error) {
      field.setAttribute('aria-invalid', 'true');
      firstInvalid ||= field;
    } else {
      field.removeAttribute('aria-invalid');
    }
  }

  if (firstInvalid) {
    result.hidden = true;
    firstInvalid.focus();
    return;
  }

  const badge = document.getElementById('result-badge');
  badge.textContent = assessment.badge;
  badge.dataset.status = assessment.status;
  document.getElementById('result-title').textContent = assessment.title;
  document.getElementById('result-description').textContent = assessment.description;
  const warning = document.getElementById('result-warning');
  warning.textContent = assessment.warning;
  warning.hidden = !assessment.warning;
  const list = document.getElementById('checklist');
  list.replaceChildren(...assessment.tasks.map((task) => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    const text = document.createElement('span');
    text.textContent = task;
    label.append(checkbox, text);
    item.append(label);
    return item;
  }));
  result.hidden = false;
});
