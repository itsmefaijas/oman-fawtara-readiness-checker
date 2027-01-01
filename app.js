import { assessReadiness, calculateProgress, monthsRemaining } from './readiness.js';
import { WHATSAPP_NUMBER } from './config.js';
import en from './i18n/en.js';
import ar from './i18n/ar.js';
import ml from './i18n/ml.js';

const translations = { en, ar, ml };
const storageKey = 'fawtara-readiness-v2';
const shareUrl = 'https://itsmefaijas.github.io/oman-fawtara-readiness-checker/';
const officialLinks = {
  A1: 'https://tms.taxoman.gov.om/portal/potential-rollout-checking',
  A3: 'https://gov.om/en/w/register-for-vat',
  C2: 'https://fawtara.taxoman.gov.om/accredited-service-providers',
};
const form = document.getElementById('readiness-form');
const result = document.getElementById('result');
const progressResult = document.getElementById('progress-result');
const fields = {
  vat: document.getElementById('vat-status'),
  actual: document.getElementById('actual-supplies'),
  projected: document.getElementById('projected-supplies'),
  system: document.getElementById('system'),
};
let storageBlocked = false;
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
} catch {
  storageBlocked = true;
}
const browserLanguage = (navigator.language || 'en').toLowerCase().split('-')[0];
let language = Object.hasOwn(translations, saved?.language) ? saved.language : (Object.hasOwn(translations, browserLanguage) ? browserLanguage : 'en');
let assessment = null;
let completed = new Set();
let showProgress = false;
let errors = {};
let shareStatus = '';

function text(key, values = {}) {
  return translations[language][key].replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''));
}

function save() {
  const answers = assessment ? Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value])) : null;
  try {
    localStorage.setItem(storageKey, JSON.stringify({ language, answers, completed: [...completed] }));
  } catch {
    storageBlocked = true;
    renderStorageWarning();
  }
}

function renderStorageWarning() {
  const warning = document.getElementById('storage-warning');
  warning.textContent = text('storageWarning');
  warning.hidden = !storageBlocked;
}

function renderErrors() {
  for (const [name, field] of Object.entries(fields)) {
    const error = errors[name];
    document.getElementById(`${name}-error`).textContent = error ? text(error) : '';
    if (error) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
}

function renderAnswered() {
  const count = Object.values(fields).filter((field) => field.value.trim() !== '').length;
  document.getElementById('answered').textContent = text('answered', { count });
  document.getElementById('answered-bar').style.width = `${count * 25}%`;
}

function renderLanguage() {
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.title = text('pageTitle');
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = text(element.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((element) => {
    element.setAttribute('aria-label', text(element.dataset.i18nAriaLabel));
  });
  document.querySelectorAll('[data-language]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  });
  document.getElementById('progress-bar').setAttribute('aria-label', text('progressLabel'));
  document.getElementById('share-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(`${text('shareText')} ${shareUrl}`)}`;
  document.getElementById('share-status').textContent = shareStatus ? text(shareStatus) : '';
  renderStorageWarning();
  renderErrors();
  renderAnswered();
  if (assessment) renderResult();
}

function element(tag, value) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
}

function itemDetails(id) {
  const [title, why, how] = translations[language].items[id];
  const date = text(assessment.status === 'early' ? 'dateEarly' : 'dateStandard');
  const fill = (value) => value.replaceAll('{date}', date);
  const container = element('div');
  const heading = element('strong', text('why'));
  const whyParagraph = element('p');
  whyParagraph.append(heading, document.createTextNode(` ${fill(why)}`));
  const howParagraph = element('p');
  howParagraph.append(element('strong', text('how')), document.createTextNode(` ${fill(how)}`));
  container.append(whyParagraph, howParagraph);
  if (officialLinks[id]) {
    const link = element('a', text('officialLink'));
    link.href = officialLinks[id];
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    container.append(link);
  }
  return { title: fill(title), container };
}

function updateSectionCounts() {
  document.querySelectorAll('#checklist section').forEach((group) => {
    const boxes = group.querySelectorAll('input[type="checkbox"]');
    const done = [...boxes].filter((box) => box.checked).length;
    group.querySelector('.section-count').textContent = `${done}/${boxes.length}`;
    group.classList.toggle('complete', done === boxes.length);
  });
}

function renderResult() {
  const badge = document.getElementById('result-badge');
  badge.textContent = text(`${assessment.status}Badge`);
  badge.dataset.status = assessment.status;
  document.getElementById('result-title').textContent = text(`${assessment.status}Title`);
  document.getElementById('result-description').textContent = assessment.status === 'verify'
    ? text(assessment.registrationReview ? 'unregisteredHigh' : 'unregisteredLow')
    : `${text(`${assessment.status}Description`)} ${text('continuing')}`;
  const warning = document.getElementById('result-warning');
  warning.textContent = assessment.registrationReview ? text('registrationWarning') : '';
  warning.hidden = !assessment.registrationReview;
  const checklist = document.getElementById('checklist');
  const sections = [];
  for (const section of ['A', 'B', 'C', 'D', 'E']) {
    const ids = assessment.items.filter((id) => id.startsWith(section));
    if (!ids.length) continue;
    const group = element('section');
    const heading = element('h4', text(`section${section}`));
    const count = element('span');
    count.className = 'section-count';
    heading.append(' ', count);
    group.append(heading);
    const list = element('ul');
    list.className = 'checklist';
    for (const id of ids) {
      const { title, container } = itemDetails(id);
      const item = element('li');
      item.dataset.item = id;
      const label = element('label');
      const checkbox = element('input');
      checkbox.type = 'checkbox';
      checkbox.checked = completed.has(id);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) completed.add(id);
        else completed.delete(id);
        updateSectionCounts();
        showProgress = false;
        progressResult.hidden = true;
        save();
      });
      label.append(checkbox, element('span', `${id.replace('_', '-')} · ${title}`));
      const details = element('details');
      details.append(element('summary', text('whyHow')), container);
      item.append(label, details);
      list.append(item);
    }
    group.append(list);
    sections.push(group);
  }
  checklist.replaceChildren(...sections);
  updateSectionCounts();
  result.hidden = false;
  if (showProgress) renderProgress();
  else progressResult.hidden = true;
}

function renderProgress() {
  const progress = calculateProgress(assessment.items, completed);
  document.getElementById('progress-score').textContent = text('score', progress);
  document.getElementById('progress-bar').value = progress.percentage;
  const months = document.getElementById('months-left');
  months.hidden = !assessment.deadline;
  if (assessment.deadline) {
    const remaining = monthsRemaining(assessment.deadline);
    const date = text(assessment.status === 'early' ? 'dateEarly' : 'dateStandard');
    months.textContent = text(remaining.overdue ? 'deadlinePassed' : 'monthsLeft', { count: remaining.months, date });
  }
  document.getElementById('pending-title').textContent = text(progress.pending.length ? 'pendingTitle' : 'ready');
  const pending = document.getElementById('pending-items');
  pending.replaceChildren(...progress.pending.map((id) => {
    const { title, container } = itemDetails(id);
    const item = element('article');
    item.dataset.item = id;
    item.append(element('h5', `${id.replace('_', '-')} · ${title}`), container);
    return item;
  }));
  const whatsapp = document.getElementById('whatsapp');
  whatsapp.hidden = progress.pending.length === 0;
  document.getElementById('whatsapp-note').hidden = progress.pending.length === 0;
  if (progress.pending.length) {
    whatsapp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text('whatsappMessage', { count: progress.pending.length }))}`;
  } else {
    whatsapp.removeAttribute('href');
  }
  progressResult.hidden = false;
}

form.addEventListener('change', renderAnswered);
form.addEventListener('input', () => {
  renderAnswered();
  assessment = null;
  completed.clear();
  showProgress = false;
  result.hidden = true;
  progressResult.hidden = true;
  save();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const input = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.value]));
  const next = assessReadiness(input);
  errors = next.errors;
  renderErrors();
  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    result.hidden = true;
    fields[firstInvalid].focus();
    return;
  }
  assessment = next;
  showProgress = false;
  renderResult();
  document.getElementById('result-title').focus();
  save();
});

document.querySelectorAll('[data-language]').forEach((button) => {
  button.addEventListener('click', () => {
    language = button.dataset.language;
    renderLanguage();
    save();
  });
});
document.getElementById('check-progress').addEventListener('click', () => {
  showProgress = true;
  renderProgress();
});
document.getElementById('print').addEventListener('click', () => window.print());
const shareFallback = document.getElementById('share-fallback');
shareFallback.hidden = typeof navigator.share === 'function';
document.getElementById('share-button').addEventListener('click', async () => {
  shareStatus = '';
  document.getElementById('share-status').textContent = '';
  if (typeof navigator.share !== 'function') {
    shareFallback.hidden = false;
    return;
  }
  try {
    await navigator.share({ title: text('shareTitle'), text: text('shareText'), url: shareUrl });
  } catch (error) {
    if (error?.name === 'AbortError') return;
    shareFallback.hidden = false;
    shareStatus = 'shareFailed';
    document.getElementById('share-status').textContent = text(shareStatus);
  }
});
document.getElementById('share-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareUrl);
    shareStatus = 'shareCopied';
  } catch {
    shareStatus = 'shareCopyFailed';
  }
  document.getElementById('share-status').textContent = text(shareStatus);
});

if (saved?.answers && typeof saved.answers === 'object') {
  const restored = assessReadiness(saved.answers);
  if (!Object.keys(restored.errors).length) {
    for (const [name, field] of Object.entries(fields)) field.value = saved.answers[name];
    assessment = restored;
    if (Array.isArray(saved.completed)) completed = new Set(saved.completed.filter((id) => restored.items.includes(id)));
  }
}
renderLanguage();
