// Light/dark switch. The choice is kept in its own storage key, apart from the assessment.
const key = 'fawtara-theme';
const root = document.documentElement;
const button = document.getElementById('theme-toggle');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function current() {
  return root.dataset.theme || (systemDark.matches ? 'dark' : 'light');
}

function sync() {
  button.setAttribute('aria-pressed', String(current() === 'dark'));
}

button.addEventListener('click', () => {
  const next = current() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem(key, next); } catch { /* storage blocked: the switch still works for this visit */ }
  sync();
});
systemDark.addEventListener?.('change', sync);
sync();
