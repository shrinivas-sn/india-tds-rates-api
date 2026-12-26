import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');

test('SSR renders key routes with real content and compact footer', async () => {
  const { render } = await import(pathToFileURL(join(FRONTEND, 'dist-ssr', 'entry-server.js')).href);
  const home = render('/', 'https://india-tds-rates-api.vercel.app');
  assert.ok(home.includes('Payments to contractors'));
  assert.ok(home.includes('1% / 2%'));
  assert.ok(home.includes('Above Rs 30,000 / Rs 1,00,000'));
  assert.ok(!home.includes('/openapi.json'));
  assert.ok(!home.includes('/llms.txt'));

  const about = render('/about', 'https://india-tds-rates-api.vercel.app');
  assert.ok(about.includes('Shrinivas Nemagoudar'));
  assert.ok(about.includes('contact@shrinivasn.com'));

  const status = render('/status', 'https://india-tds-rates-api.vercel.app');
  assert.ok(status.includes('1 April 2027'));
  assert.ok(status.includes('7acfb16f'));
});

test('about.json summary obeys length rules', () => {
  const about = JSON.parse(readFileSync(join(FRONTEND, 'src', 'content', 'about.json'), 'utf8'));
  assert.ok(about.summary.length >= 50 && about.summary.length <= 160);
});
