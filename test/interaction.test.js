import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const files = {
  '/index.html': ['index.html', 'text/html'],
  '/styles.css': ['styles.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript'],
  '/readiness.js': ['readiness.js', 'text/javascript'],
  '/config.js': ['config.js', 'text/javascript'],
  '/theme.js': ['theme.js', 'text/javascript'],
  '/i18n/en.js': ['i18n/en.js', 'text/javascript'],
  '/i18n/ar.js': ['i18n/ar.js', 'text/javascript'],
  '/i18n/ml.js': ['i18n/ml.js', 'text/javascript'],
  '/test/interaction.html': ['test/interaction.html', 'text/html'],
  '/test/share-interaction.html': ['test/share-interaction.html', 'text/html'],
};

for (const [name, path] of [
  ['browser covers checklist, progress, translations, storage and recalculation', '/test/interaction.html'],
  ['browser covers native sharing, fallbacks and privacy', '/test/share-interaction.html'],
]) test(name, async (t) => {
  const browser = [process.env.CHROME_BIN, 'google-chrome', 'chromium', 'chromium-browser']
    .filter(Boolean).find((candidate) => spawnSync(candidate, ['--version'], { stdio: 'ignore' }).status === 0);
  if (!browser) return t.skip('Chrome or Chromium not found; set CHROME_BIN');

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/share-target.html') {
      const html = await readFile(join(root, 'index.html'), 'utf8');
      const stub = `<script>Object.defineProperty(navigator, 'share', {value: undefined, configurable: true}); Object.defineProperty(navigator, 'clipboard', {value: {writeText: async value => { window.copiedValue = value; }}, configurable: true});</script>`;
      res.writeHead(200, { 'content-type': 'text/html' }).end(html.replace('<script type="module"', `${stub}<script type="module"`));
      return;
    }
    const file = files[path];
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    try {
      const contents = await readFile(join(root, file[0]));
      res.writeHead(200, { 'content-type': file[1] }).end(contents);
    } catch (error) {
      res.writeHead(500).end(error.message);
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const profile = await mkdtemp(join(tmpdir(), 'fawtara-browser-test-'));
  try {
    const args = ['--headless', '--disable-gpu', '--disable-dev-shm-usage', `--user-data-dir=${profile}`, '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${server.address().port}${path}`];
    if (typeof process.getuid === 'function' && process.getuid() === 0) args.unshift('--no-sandbox');
    const { stdout } = await execFileAsync(browser, args, { timeout: 30000, maxBuffer: 1024 * 1024 });
    assert.match(stdout, /data-result="pass"/, stdout);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await rm(profile, { recursive: true, force: true });
  }
});
