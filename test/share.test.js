import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import en from '../i18n/en.js';
import ar from '../i18n/ar.js';
import ml from '../i18n/ml.js';

test('social preview metadata points to an absolute, correctly sized PNG', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const match = html.match(/<meta property="og:image" content="([^"]+)">/);
  assert.ok(match);
  const url = new URL(match[1]);
  assert.equal(url.protocol, 'https:');
  assert.equal(url.href, 'https://itsmefaijas.github.io/oman-fawtara-readiness-checker/og-image.png');
  const png = await readFile(new URL('../og-image.png', import.meta.url));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.toString('ascii', 12, 16), 'IHDR');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.ok(png.length < 300 * 1024);
});

test('share messages are present in each language', () => {
  for (const translation of [en, ar, ml]) {
    for (const key of ['shareCaption', 'shareButton', 'shareWhatsapp', 'shareCopy', 'shareCopied', 'shareTitle', 'shareText']) {
      assert.ok(translation[key]?.trim(), key);
    }
  }
});
