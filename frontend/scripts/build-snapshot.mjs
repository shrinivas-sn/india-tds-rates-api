import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = join(ROOT, 'frontend', 'src', 'generated');
const read = (name) => JSON.parse(readFileSync(join(ROOT, 'data', `${name}.json`), 'utf8'));

const inr = (n) => `Rs ${n.toLocaleString('en-IN')}`;
const list = (values) => [...new Set(values)].join(' / ');

function rateLabel(rates) {
  return list(rates.map((r) => (r.type === 'rates_in_force' ? 'See Finance Act' : `${r.percent}%`)));
}
function limitLabel(row) {
  if (row.threshold_rule === 'not_specified') return 'No limit in this table';
  if (row.threshold_rule === 'none') return 'From the first rupee';
  if (row.threshold_rule === 'none_printed') return 'No limit printed';
  if (row.threshold_rule === 'as_applicable') return 'As applicable';
  if (row.threshold_rule === 'see_note') return 'See Note 1';
  const amounts = list(row.thresholds.filter((t) => t.amount_inr).map((t) => inr(t.amount_inr)));
  const monthly = row.thresholds.every((t) => t.applies_to.includes('month')) ? ' a month' : '';
  const exception = row.thresholds.some((t) => t.amount_inr === 0) ? ', with an exception' : '';
  return `${row.threshold_rule === 'equal_or_exceeds' ? 'From' : 'Above'} ${amounts}${monthly}${exception}`;
}

const entry = (row, path, words) => ({
  id: row.id,
  title: row.title,
  who: row.payer ?? row.collector,
  rate: rateLabel(row.rates),
  before: row.changed_by ? rateLabel(row.rates_as_first_enacted) : null,
  limit: limitLabel(row),
  rates: row.rates.map((r) => ({ label: r.type === 'rates_in_force' ? 'Rates in force' : `${r.percent}%`, on: r.applies_to })),
  note: row.plain_note,
  text: row.nature,
  ref: `Section ${row.section}, Sl. No. ${row.serial}, Gazette page ${row.source.gazette_page}`,
  path,
  words: `${row.title} ${row.keywords} ${words}`.toLowerCase(),
});

const tds = read('tds');
const register = [
  { key: 'resident', label: 'TDS: resident', rows: tds.filter((r) => r.section === '393(1)') },
  { key: 'non-resident', label: 'TDS: non-resident', rows: tds.filter((r) => r.section === '393(2)') },
  { key: 'any', label: 'TDS: any payee', rows: tds.filter((r) => r.section === '393(3)') },
].map((t) => ({ ...t, rows: t.rows.map((r) => entry(r, `/v1/tds/${r.id}`, r.group ?? '')) }));
register.push({ key: 'tcs', label: 'TCS', rows: read('tcs').map((r) => entry(r, `/v1/tcs?serial=${r.serial}`, '')) });

const changes = read('changes').map(({ id, amended_by, amends, effective_from, plain_note }) => ({ id, amended_by, amends, effective_from, plain_note }));

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'snapshot.json'), `${JSON.stringify({ meta: read('meta'), register, changes }, null, 1)}\n`, 'utf8');
console.log(`[snapshot] wrote ${register.map((t) => `${t.key} ${t.rows.length}`).join(', ')}, changes ${changes.length}`);
