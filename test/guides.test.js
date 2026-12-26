'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../backend/src/app');

const AsyncFunction = (async () => {}).constructor;

test('every guide sample runs against the API and prints what the guide shows', async () => {
  const { GUIDES } = await import('../frontend/src/content/guidesData.js');
  const { API_ENDPOINTS } = await import('../frontend/src/content/apiReference.js');
  const { app } = createApp({ quiet: true, rateLimit: false });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal(GUIDES.length, 3);
    for (const path of [...GUIDES.map((g) => g.sample), ...API_ENDPOINTS.map((e) => e.example)]) {
      const res = await fetch(origin + path);
      assert.equal(res.status, 200, path);
    }
    for (const guide of GUIDES) {
      const samples = guide.sections.filter((s) => s.code);
      assert.ok(samples.length, guide.id);
      for (const { code } of samples) {
        const lines = [];
        await new AsyncFunction('console', code.text.replaceAll('{origin}', origin))({ log: (...args) => lines.push(args.join(' ')) });
        assert.equal(lines.join('\n'), code.output, guide.id);
      }
    }
  } finally {
    server.close();
  }
});
