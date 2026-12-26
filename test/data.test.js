'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', name), 'utf8'));
const tds = read('tds.json');
const noDeduction = read('no-deduction.json');
const tcs = read('tcs.json');
const changes = read('changes.json');
const definitions = read('definitions.json');
const meta = read('meta.json');
const row = (id) => [...tds, ...noDeduction, ...tcs].find((r) => r.id === id);
const percents = (id) => row(id).rates.map((r) => r.percent);
const limits = (id) => row(id).thresholds.map((t) => t.amount_inr);

test('known values from the plan', () => {
  assert.deepEqual(percents('393-1-8-iv'), [10]);
  assert.deepEqual(limits('393-1-8-iv'), [20000]);
  assert.deepEqual(percents('393-1-8-v'), [0.1]);
  assert.deepEqual(limits('393-1-8-v'), []);
  assert.equal(row('393-1-8-v').threshold_rule, 'none');
  assert.deepEqual(percents('393-1-8-vi'), [1]);
});

test('serial counts are 8, 17, 7, 19 and 9', () => {
  const serials = (rows, section) => new Set(rows.filter((r) => r.section === section).map((r) => r.serial.match(/^\d+/)[0])).size;
  assert.equal(serials(tds, '393(1)'), 8);
  assert.equal(serials(tds, '393(2)'), 17);
  assert.equal(serials(tds, '393(3)'), 7);
  assert.equal(serials(noDeduction, '393(4)'), 19);
  assert.equal(serials(tcs, '394(1)'), 9);
  assert.equal(tds.length, 48);
  assert.deepEqual(meta.counts, { tds_rate_rows: 48, no_deduction_rows: 19, tcs_rows: 9, changes: changes.length });
});

test('Finance Act 2026 rates are applied to the TCS table', () => {
  for (const n of [1, 2, 4, 5, 8]) assert.deepEqual(percents(`394-1-${n}`), [2], `serial ${n}`);
  assert.deepEqual(percents('394-1-7'), [2, 20]);
  assert.deepEqual(percents('394-1-3'), [2]);
  assert.deepEqual(percents('394-1-6'), [1]);
  assert.deepEqual(percents('394-1-9'), [2]);
  assert.deepEqual(row('394-1-8').rates_as_first_enacted.map((r) => r.percent), [5, 20]);
  for (const n of [3, 6, 9]) assert.equal(row(`394-1-${n}`).changed_by, null);
});

test('Finance Act 2026 text changes are applied to section 393', () => {
  const note3 = row('393-1-3-i').notes.find((n) => n.label === 'Table 3 Note 3');
  assert.match(note3.text, /serial number 3\(i\),/);
  assert.match(row('393-4-7').condition, /any banking company or any co-operative society engaged/);
  assert.match(row('393-4-7').condition, /\(A\) to an individual; or/);
  assert.match(definitions.work.text, /supply of manpower/);
  assert.equal(changes.find((c) => c.id === 'fa2026-84-c').effective_from, '2027-04-01');
  assert.equal(changes.find((c) => c.id === 'fa2026-87').effective_from, '2026-10-01');
});

// Second source: https://www.aubsp.com/income-tax-act-2025-section-393/ read on 26/12/2026.
test('facts agree with a second source', () => {
  assert.deepEqual([percents('393-1-2-ii'), limits('393-1-2-ii')], [[2, 10], [50000]]);
  assert.deepEqual([percents('393-1-3-iii'), limits('393-1-3-iii')], [[10], [500000]]);
  assert.deepEqual(limits('393-1-5-ii'), [100000, 50000]);
  assert.deepEqual([percents('393-1-6-i'), limits('393-1-6-i')], [[1, 2], [30000, 100000]]);
  assert.deepEqual(percents('393-2-4'), [4, 9]);
  assert.deepEqual(percents('393-2-12'), [12.5]);
  assert.deepEqual([percents('393-3-5'), limits('393-3-5')], [[2], [30000000, 10000000]]);
  assert.deepEqual([percents('393-3-6'), limits('393-3-6')], [[10], [2500]]);
});

test('"rates in force" never carries a number', () => {
  const force = tds.filter((r) => /Rates in force/.test(r.rate_text));
  assert.deepEqual(force.map((r) => r.id), ['393-1-1-i', '393-1-5-i', '393-1-5-ii', '393-1-5-iii', '393-1-8-iii', '393-2-7', '393-2-8', '393-2-9', '393-2-17', '393-3-1', '393-3-2', '393-3-3']);
  for (const r of force) {
    assert.deepEqual(r.rates.map((x) => [x.type, x.percent]), [['rates_in_force', null]]);
    assert.ok(r.rate_note);
  }
});

test('ids are unique, required text is present, links resolve', () => {
  const all = [...tds, ...noDeduction, ...tcs];
  assert.equal(new Set(all.map((r) => r.id)).size, all.length);
  assert.equal(new Set(all.map((r) => r.plain_note)).size, all.length);
  for (const r of all) {
    for (const key of ['title', 'plain_note', 'section', 'serial', 'effective_from']) assert.ok(r[key], `${r.id} ${key}`);
    assert.ok(r.source.gazette_page >= 398 && r.source.gazette_page <= 418, r.id);
    for (const d of r.definitions ?? []) assert.ok(definitions[d], `${r.id} ${d}`);
    for (const id of [...(r.no_deduction_ids ?? []), ...(r.applies_to_ids ?? [])]) assert.ok(row(id), `${r.id} -> ${id}`);
    assert.doesNotMatch(JSON.stringify(r), /GAZETTE|A B C|undefined|�/, r.id);
  }
  for (const r of [...tds, ...tcs]) { assert.ok(r.nature && r.rates.length, r.id); assert.ok(r.payer || r.collector, r.id); }
  for (const r of noDeduction) assert.ok(r.provision && r.condition, r.id);
  for (const c of changes) for (const id of c.affected_ids) assert.ok(row(id), `${c.id} -> ${id}`);
});

test('only 194C carries an old section number, with its official page', () => {
  const mapped = tds.filter((r) => r.old_section);
  assert.deepEqual(mapped.map((r) => [r.id, r.old_section.section]), [['393-1-6-i', '194C']]);
  assert.match(mapped[0].old_section.url, /^https:\/\/www\.incometax\.gov\.in\//);
});

test('plain notes keep the exceptions the Act prints', () => {
  const rules = read('general-rules.json');
  const says = (text, ...patterns) => patterns.forEach((p) => assert.match(text, p));
  const rule = (section) => rules.find((r) => r.section === section);
  says(rule('393(6)').plain_note, /not a company or firm/, /tax-free limit/, /60 or more/, /dividend/i);
  says(rule('393(8)').plain_note, /not ordinarily resident/);
  says(rule('397(2)(b)').plain_note, /last month/);
  assert.match(rule('397(2)(b)').text, /shall not exceed the amount of rent/);
  says(rule('393(5)').plain_note, /full beneficial interest/);
  says(rule('393(10)').plain_note, /392\(2\)\(a\)/);
  says(row('393-1-2-i').plain_note, /land or buildings/);
  says(row('393-1-6-iii').plain_note, /salary/, /personal/);
  says(row('393-4-7').plain_note, /time deposits/);
  says(row('393-4-6').plain_note, /notif/);
  says(row('393-4-8').plain_note, /report/);
  for (const n of [2, 3, 4]) says(row(`393-2-${n}`).plain_note, /approved rate/);
  for (const n of [1, 2, 3, 4, 5]) says(row(`394-1-${n}`).plain_note, /manufactur/, /trading/);
  for (const n of [7, 8]) says(row(`394-1-${n}`).plain_note, /already deducted/);
});

test('meta names every source with a hash', () => {
  assert.equal(meta.sources.length, 3);
  for (const s of meta.sources) { assert.match(s.sha256, /^[0-9a-f]{64}$/); assert.match(s.url, /^https:\/\/egazette\.gov\.in\//); }
  for (const key of ['attribution', 'source_url', 'license', 'latest_fetched_at', 'disclaimer']) assert.ok(meta[key], key);
});
