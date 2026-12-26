'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');

let base;
let server;
test.before(async () => {
  const { app } = createApp({ quiet: true, rateLimit: false, today: () => '2026-12-26' });
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

async function get(url, from = base) {
  const res = await fetch(from + url, { headers: { Accept: 'application/json' } });
  return { status: res.status, headers: res.headers, body: await res.json() };
}
async function ok(url) {
  const r = await get(url);
  assert.equal(r.status, 200, `${url}: ${JSON.stringify(r.body.error)}`);
  assert.equal(r.body.success, true);
  assert.match(r.headers.get('cache-control'), /s-maxage=86400/, url);
  assert.match(r.body.meta.disclaimer, /Not tax advice/);
  return r.body;
}
async function bad(url, status, code) {
  const r = await get(url);
  assert.equal(r.status, status, url);
  assert.equal(r.body.success, false, url);
  if (code) assert.equal(r.body.error.code, code, url);
  assert.equal(r.headers.get('cache-control'), 'no-store', url);
  return r.body.error;
}

test('/ and /health answer 200 with open CORS; /health is not cached', async () => {
  for (const p of ['/', '/health']) {
    const r = await get(p);
    assert.equal(r.status, 200);
    assert.equal(r.body.data.status, 'operational');
    assert.equal(r.body.data.counts.tds_rate_rows, 48);
    assert.equal(r.headers.get('access-control-allow-origin'), '*');
  }
  assert.equal((await get('/health')).headers.get('cache-control'), 'no-store');
});

test('/ and /health need only meta.json', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tds-'));
  fs.copyFileSync(path.join(__dirname, '..', '..', 'data', 'meta.json'), path.join(dir, 'meta.json'));
  const { app } = createApp({ quiet: true, dataDir: dir });
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const at = `http://127.0.0.1:${srv.address().port}`;
  try {
    assert.equal((await get('/', at)).status, 200);
    assert.equal((await get('/health', at)).status, 200);
    const broken = await get('/v1/tds', at);
    assert.equal(broken.status, 500);
    assert.equal(broken.headers.get('cache-control'), 'no-store');
  } finally {
    srv.close();
    fs.rmSync(dir, { recursive: true });
  }
});

test('/v1/tds lists and filters', async () => {
  assert.equal((await ok('/v1/tds')).meta.total, 48);
  assert.equal((await ok('/v1/tds?section=393(1)')).data.length, 24);
  assert.equal((await ok('/v1/tds?section=393-4')).data.length, 19);
  assert.equal((await ok('/v1/tds?payee=%20Non-Resident%20')).data.length, 17);
  assert.match((await ok('/v1/tds?payee=resident')).meta.also_check, /393\(3\)/);
  const page = await ok('/v1/tds?limit=2&offset=47');
  assert.deepEqual(page.data.map((r) => r.id), ['393-3-7']);
  assert.deepEqual((await ok('/v1/tds?offset=500')).data, []);
});

test('/v1/tds/{id} gives the whole row and accepts Gazette style', async () => {
  const { data } = await ok('/v1/tds/393-1-8-iv');
  assert.equal(data.rates[0].percent, 10);
  assert.equal(data.thresholds[0].amount_inr, 20000);
  assert.equal(data.definitions[0].term, 'specified_person');
  assert.equal(data.notes.length, 2);
  for (const id of ['393-1-8-IV', '393(1)-8(iv)', '393(1)%20Sl.%20No.%208(iv)', '%20393-1-8-iv%20']) assert.equal((await ok(`/v1/tds/${id}`)).data.id, '393-1-8-iv');
  const contractor = (await ok('/v1/tds/393-1-6-i')).data;
  assert.equal(contractor.old_section.section, '194C');
  assert.deepEqual(contractor.no_deduction_cases.map((c) => c.id), ['393-4-8']);
  assert.ok(contractor.changes.some((c) => c.id === 'fa2026-90-b'));
  assert.equal((await ok('/v1/tds/393-4-7')).data.applies_to.length, 2);
});

test('"rates in force" is said, not guessed', async () => {
  const { data } = await ok('/v1/tds/393-1-5-ii');
  assert.equal(data.rates[0].type, 'rates_in_force');
  assert.equal(data.rates[0].percent, null);
  assert.match(data.rate_note, /prints no percentage/);
});

test('/v1/tcs shows amended rates and the first printed ones', async () => {
  const body = await ok('/v1/tcs');
  assert.equal(body.data.length, 9);
  assert.ok(body.meta.general_rules.some((r) => r.section === '397(2)(b)'));
  const [tour] = (await ok('/v1/tcs?serial=8')).data;
  assert.deepEqual(tour.rates.map((r) => r.percent), [2]);
  assert.deepEqual(tour.rates_as_first_enacted.map((r) => r.percent), [5, 20]);
  assert.equal(tour.changes[0].id, 'fa2026-85-f');
});

test('/v1/search finds rows by everyday words', async () => {
  const first = async (q) => (await ok(`/v1/search?q=${encodeURIComponent(q)}`)).data[0]?.id;
  assert.equal(await first('contractor'), '393-1-6-i');
  assert.equal(await first('CRYPTO'), '393-1-8-vi');
  assert.equal(await first('  office   rent '), '393-1-2-ii');
  assert.equal(await first('scrap'), '394-1-4');
  assert.equal(await first('194C'), '393-1-6-i');
  assert.equal(await first('393-3-5'), '393-3-5');
  assert.equal(await first('professional fees'), '393-1-6-iii');
});

test('an empty search never reads as "no tax"', async () => {
  for (const q of ['zzzz', 'किराया', '194J', '%', 'tds']) {
    const body = await ok(`/v1/search?q=${encodeURIComponent(q)}`);
    assert.equal(body.data.length, 0, q);
    assert.match(body.meta.note, /does not mean no tax is due/);
  }
  assert.match((await ok('/v1/search?q=194J')).meta.old_section_note, /Only 194C/);
});

test('/v1/changes dates each change', async () => {
  const body = await ok('/v1/changes');
  assert.equal(body.data.length, 17);
  assert.deepEqual(body.data.filter((c) => c.status === 'not_yet_in_force').map((c) => c.id), ['fa2026-84-c']);
  assert.deepEqual((await ok('/v1/changes?id=394-1-2')).data.map((c) => c.id), ['fa2026-85-b']);
  assert.deepEqual((await ok('/v1/changes?id=394-1-3')).data, []);
});

test('/v1/meta names sources and gaps', async () => {
  const { data } = await ok('/v1/meta');
  assert.equal(data.sources.length, 3);
  assert.ok(data.not_provided.length >= 5);
});

test('bad input: 400 for malformed, 404 with valid values for unknown', async () => {
  await bad('/v1/search', 400, 'MISSING_PARAM');
  await bad('/v1/search?q=', 400, 'INVALID_PARAM');
  await bad('/v1/search?q=%20%20', 400, 'INVALID_PARAM');
  await bad(`/v1/search?q=${'a'.repeat(5000)}`, 400, 'INVALID_PARAM');
  await bad('/v1/search?q=rent&q=scrap', 400, 'INVALID_PARAM');
  await bad('/v1/search?q[a]=rent', 400);
  await bad('/v1/search?q=%E0%A4%A', 400);
  for (const limit of ['0', '-1', '101', 'abc', '1.5', '']) await bad(`/v1/tds?limit=${limit}`, 400, 'INVALID_PARAM');
  await bad('/v1/search?q=rent&limit=51', 400, 'INVALID_PARAM');
  await bad('/v1/tds?offset=-1', 400, 'INVALID_PARAM');
  assert.deepEqual((await bad('/v1/tds?section=194C', 404, 'UNKNOWN_SECTION')).valid_values, ['393(1)', '393(2)', '393(3)', '393(4)']);
  assert.deepEqual((await bad('/v1/tds?payee=martian', 404, 'UNKNOWN_PAYEE')).valid_values, ['resident', 'non-resident', 'any']);
  await bad('/v1/tds?payee=constructor', 404, 'UNKNOWN_PAYEE');
  assert.ok((await bad('/v1/tds/393-1-8-vii', 404, 'UNKNOWN_ID')).closest.includes('393-1-8-vi'));
  assert.match((await bad('/v1/tds/194J', 404, 'UNKNOWN_ID')).message, /except 194C/);
  assert.equal((await bad('/v1/tds/394-1-8', 404, 'UNKNOWN_ID')).see, '/v1/tcs');
  await bad(`/v1/tds/${encodeURIComponent('किराया')}`, 404, 'UNKNOWN_ID');
  await bad('/v1/tds/%E0%A4%A', 400, 'INVALID_PARAM');
  assert.equal((await bad('/v1/tcs?serial=10', 404, 'UNKNOWN_SERIAL')).valid_values.length, 9);
  await bad('/v1/changes?id=nope', 404, 'UNKNOWN_ID');
  await bad('/v1/nope', 404, 'NOT_FOUND');
  await bad('/nope', 404, 'NOT_FOUND');
});

test('an unknown or misspelt parameter is a 400 that names the valid ones, on every route', async () => {
  const valid = {
    '/v1/tds': ['section', 'payee', 'limit', 'offset'], '/v1/tds/393-1-6-i': [], '/v1/tcs': ['serial'],
    '/v1/search': ['q', 'limit'], '/v1/changes': ['id'], '/v1/meta': [],
  };
  for (const [route, names] of Object.entries(valid)) {
    for (const query of ['Section=393(2)', 'section[x]=1', 'nope=', '__proto__=1']) {
      const error = await bad(`${route}?${query}`, 400, 'UNKNOWN_PARAM');
      assert.deepEqual(error.valid_parameters, names, route);
    }
  }
  assert.match((await bad('/v1/tds?Section=393(2)', 400)).message, /section, payee, limit, offset/);
  await bad('/v1/search?q=rent&Limit=5', 400, 'UNKNOWN_PARAM');
});

test('194C as an id points to its new row, as search does', async () => {
  for (const id of ['194C', '194c', 'Section%20194C']) {
    const error = await bad(`/v1/tds/${id}`, 404, 'UNKNOWN_ID');
    assert.deepEqual(error.closest, ['393-1-6-i']);
    assert.equal(error.see, '/v1/tds/393-1-6-i');
    assert.doesNotMatch(error.message, /not mapped/);
  }
});

test('the declaration rule is attached only to the rows section 393(6) lists', async () => {
  const has = async (id) => (await ok(`/v1/tds/${id}`)).data.general_rules.some((r) => r.section === '393(6)');
  for (const id of ['393-1-1-i', '393-1-2-ii', '393-1-4-i', '393-1-5-i', '393-1-5-ii', '393-1-5-iii', '393-1-7', '393-1-8-i']) assert.equal(await has(id), true, id);
  for (const id of ['393-1-6-i', '393-1-2-i', '393-2-17', '393-3-1']) assert.equal(await has(id), false, id);
});

test('the 101st request is refused and not cached', async () => {
  const { app } = createApp({ quiet: true });
  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const at = `http://127.0.0.1:${srv.address().port}`;
  try {
    for (let i = 0; i < 100; i += 1) assert.equal((await get('/v1/meta', at)).status, 200);
    const limited = await get('/v1/meta', at);
    assert.equal(limited.status, 429);
    assert.equal(limited.body.error.code, 'RATE_LIMITED');
    assert.equal(limited.headers.get('cache-control'), 'no-store');
  } finally {
    srv.close();
  }
});

test('vercel.json leaves /v1 caching to the API, so errors stay uncached', () => {
  const { headers } = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'vercel.json'), 'utf8'));
  assert.equal(headers.some((h) => h.source.startsWith('/v1') && h.headers.some((x) => x.key === 'Cache-Control')), false);
  assert.equal(headers.find((h) => h.source === '/health').headers[0].value, 'no-store');
});
