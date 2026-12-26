import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');

test('built dist emits all prerendered pages, 404.html, and GEO files without linking specs', () => {
  const required = [
    'index.html',
    'docs/index.html',
    'playground/index.html',
    'guides/index.html',
    'status/index.html',
    'about/index.html',
    '404.html',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'llms-full.txt',
    'openapi.json',
    'og-image.png',
  ];
  for (const rel of required) {
    assert.ok(existsSync(join(DIST, rel)), `missing ${rel}`);
  }

  const notFound = readFileSync(join(DIST, '404.html'), 'utf8');
  assert.ok(notFound.includes('noindex'));
  assert.ok(!notFound.includes('rel="canonical"'));

  const sitemap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  assert.ok(!sitemap.includes('404'));
  assert.ok(!sitemap.includes('localhost'));

  for (const htmlRel of ['index.html', 'docs/index.html', 'about/index.html']) {
    const html = readFileSync(join(DIST, htmlRel), 'utf8');
    assert.ok(!html.includes('href="/openapi.json"'), `${htmlRel} must not link openapi.json`);
    assert.ok(!html.includes('href="/llms.txt"'), `${htmlRel} must not link llms.txt`);
  }
});
