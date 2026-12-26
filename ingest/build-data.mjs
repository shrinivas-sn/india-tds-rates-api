// Cuts the TDS and TCS tables out of the Gazette PDFs and writes data/*.json.
// Needs pdftotext (Poppler or Xpdf) on PATH and the three Gazette PDFs in ingest/source/ (URLs in SOURCES).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANY_PERSON, NON_RESIDENT, NO_DEDUCTION, RESIDENT, TCS } from './rows.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, 'source');
const OUT = path.join(HERE, '..', 'data');
const GAZETTE = 'https://egazette.gov.in/WriteReadData';

const SOURCES = [
  { id: 'income-tax-act-2025', file: 'income-tax-act-2025_egazette-265620.pdf', title: 'Income-tax Act, 2025 (No. 30 of 2025)', url: `${GAZETTE}/2025/265620.pdf`, date: '2025-08-21' },
  { id: 'finance-act-2026', file: 'finance-act-2026_egazette-271439.pdf', title: 'Finance Act, 2026 (No. 4 of 2026)', url: `${GAZETTE}/2026/271439.pdf`, date: '2026-03-30' },
  { id: 'finance-act-2026-corrigenda', file: 'finance-act-2026_corrigendum_egazette-271980.pdf', title: 'Corrigenda to the Finance Act, 2026 (pages 72 to 76 only; sections 84 to 90 not touched)', url: `${GAZETTE}/2026/271980.pdf`, date: '2026-04-22' },
];

// Words the PDF text layer runs together. Each was read on the page image.
const GLUED = [
  ['serialnumber', 'serial number'], ['Anyincome', 'Any income'], ['incomereferred', 'income referred'], ['theperson', 'the person'],
  ['forpayingor', 'for paying or'], ['ofanyimmovableproperty', 'of any immovable property'], ['toinsection', 'to in section'],
  ['insection', 'in section'], ['taxrequired', 'tax required'], ['toan investor', 'to an investor'], ['Incomefromunitsofa', 'Income from units of a'],
  ['oftheUnitTrustofIndia', 'of the Unit Trust of India'], ['anyarea', 'any area'], ['TransferofUndertakingandRepeal', 'Transfer of Undertaking and Repeal'],
];

const fail = (message) => { throw new Error(message); };

function pageLines(file, first, last) {
  const pages = execFileSync('pdftotext', ['-enc', 'UTF-8', '-raw', '-f', String(first), '-l', String(last), path.join(SRC, file), '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  return pages.split('\f').flatMap((text, i) => text.split(/\r?\n/).map((line) => ({ line: line.trim(), page: first + i })));
}

const FURNITURE = [/THE GAZETTE OF INDIA EXTRAORDINARY/, /^\d{1,3}$/, /^A B C( D( E)?)?$/, /^\d+ of (19|20)\d\d\.$/, /^Collection of tax$/, /^at source\.$/];
// Margin headings of the Finance Act pages only: "section 224." is real cell text in the tables.
const AMENDMENT_MARGIN = [/^Amendment of$/, /^section \d+\.$/];

/** One searchable stream: page furniture dropped, wrapped lines joined, clause starts kept on their own line. */
function makeStream(file, first, last, margin = []) {
  let text = '';
  const pageAt = [];
  for (const { line: raw, page } of pageLines(file, first, last)) {
    if (!raw || [...FURNITURE, ...margin].some((re) => re.test(raw))) continue;
    let line = raw.replace(/[—–]{1,2}/g, '—').replace(/section(\d)/g, 'section $1').replace(/Note(\d)/g, 'Note $1')
      .replace(/Sl\.No\./g, 'Sl. No.').replace(/No\.(\d)/g, 'No. $1').replace(/Table:Sl/g, 'Table: Sl').replace(/\)\(Table/g, ') (Table');
    for (const [bad, good] of GLUED) line = line.replaceAll(bad, good);
    const joiner = !text ? '' : /[a-z]-$/.test(text) ? '' : /^“?\((?:[a-z]{1,4}|[A-Z]{1,2})\) /.test(line) ? '\n' : ' ';
    text += joiner + line;
    pageAt.push([text.length - line.length, page]);
  }
  return new Stream(text, pageAt);
}

class Stream {
  constructor(text, pageAt) {
    this.text = text;
    this.pageAt = pageAt;
    this.map = [];
    this.flat = '';
    for (let i = 0; i < text.length; i += 1) if (!/\s/.test(text[i])) { this.flat += text[i]; this.map.push(i); }
  }

  find(needle, from = 0) {
    const at = this.flat.indexOf(needle.replace(/\s/g, ''), from);
    if (at < 0) fail(`Not found in the Gazette text after position ${from}: "${needle}"`);
    return at;
  }

  slice(a, b) { return this.text.slice(this.map[a], b >= this.map.length ? undefined : this.map[b]).trim(); }

  page(at) { return this.pageAt.filter(([start]) => start <= this.map[at]).at(-1)[1]; }

  between(startNeedle, endNeedle, from = 0) {
    const a = this.find(startNeedle, from);
    const b = this.find(endNeedle, a + startNeedle.replace(/\s/g, '').length);
    return this.slice(a, b);
  }
}

const squash = (s) => s.replace(/\s/g, '');
const len = (s) => squash(s).length;
const act = makeStream(SOURCES[0].file, 398, 418);
const defsStream = makeStream(SOURCES[0].file, 425, 432, [/^Interpretation\.$/, /^(Liability for|payment of|advance tax\.|Conditions of|liability to pay|Computation of)$/]);
const amend = makeStream(SOURCES[1].file, 56, 58, AMENDMENT_MARGIN);
const panStream = makeStream(SOURCES[0].file, 420, 421);

// ---------- Cutting ----------
/** Cut a table into rows. `ends` are the notes and headings that also close a row. */
function cutRows(rows, startNeedle, endNeedle, ends) {
  const begin = act.find(startNeedle);
  const end = act.find(endNeedle, begin);
  let cursor = begin;
  const starts = rows.map((row) => { const at = act.find(row.at, cursor); cursor = at + len(row.at); return at; });
  const stops = [...starts, end, ...ends.map((needle) => act.find(needle, begin))].sort((a, b) => a - b);
  return rows.map((row, i) => {
    const stop = stops.find((s) => s > starts[i]);
    if (stop > end) fail(`Row ${row.sl} runs past its table`);
    return { row, a: starts[i], b: stop, page: act.page(starts[i]) };
  });
}

/** The payer cell sits between the nature and the rate. */
function splitCells({ row, a, b }, columns) {
  const out = {};
  let from = a;
  let prev = 'nature';
  for (const [name, needle] of columns) {
    const at = act.find(needle, from);
    if (at >= b) fail(`Row ${row.sl}: ${name} not inside the row`);
    out[prev] = act.slice(from, at);
    from = at;
    prev = name;
  }
  out[prev] = act.slice(from, b);
  return out;
}

const LABEL = /^(?:\((?:i|ii|iii|iv|v|vi)\)|\d{1,2}\.)\s*/;

function checkNumbers(id, text, percents, what) {
  const printed = [...text.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1])).sort((x, y) => x - y);
  const mine = percents.filter((p) => p !== 'force').sort((x, y) => x - y);
  if (JSON.stringify(printed) !== JSON.stringify(mine)) fail(`${id}: ${what} prints ${printed.join(', ')}% but the row says ${mine.join(', ')}%`);
  if (percents.includes('force') !== /Rates in force/.test(text)) fail(`${id}: "rates in force" mismatch`);
}

const WORDS = { 'Fifty lakh rupees': 5000000, 'fifty lakh rupees': 5000000, 'ten lakh rupees': 1000000, 'three crore rupees': 30000000, 'one crore rupees': 10000000, Nil: 0 };
const amountOf = (printed) => WORDS[printed] ?? Number(printed.replace(/[₹,\s]/g, ''));
const rateRows = (rates) => rates.map(([p, applies]) => (p === 'force'
  ? { type: 'rates_in_force', percent: null, applies_to: applies }
  : { type: 'percent', percent: p, applies_to: applies }));

const FORCE_NOTE = 'The Act says "rates in force" and prints no percentage here. Section 2(90) sends you to the Finance Act of the tax year (and, for some payments to non-residents, to a tax treaty). This API does not turn that into a number.';

// ---------- Notes under the tables ----------
const note = (start, end, from) => act.between(start, end, act.find(from));
const G1 = '3. Payment on transfer of certain';
const G2 = '5. Interest income';
const G3 = '6. Payments to contractors, fees for';
const G4 = '8. Other cases';
const T2 = '(2) Where any income or sum of the nature';
const T3 = '(3) Where any income or sum of the nature';
const T4 = '(4) The deduction of tax at source shall not be made';
const S5 = '(5) Irrespective of anything contained in this Chapter, the tax shall not be';

const changedNote3 = note('Note 3.—For the purposes of serial number 3(iii)', '4. Income from capital market', G1);
if (!changedNote3.includes('serial number 3(iii)')) fail('Note 3 of serial 3 changed');

const NOTES = [
  ['393-1', '2 Note 1', ['2(i)'], note('Note 1.—In serial number 2(i)', G1, '2. Rent')],
  ['393-1', '3 Note 1', ['3(i)'], note('Note 1.—Consideration for transfer', 'Note 2.—In case', G1)],
  ['393-1', '3 Note 2', ['3(i)', '3(ii)'], note('Note 2.—In case of consideration', 'Note 3.—For the purposes', G1)],
  ['393-1', '3 Note 3', ['3(i)'], changedNote3.replace('serial number 3(iii)', 'serial number 3(i)'), 'fa2026-84-a'],
  ['393-1', '5 Note 1', ['5(ii)', '5(iii)'], note('Note 1.—In serial number 5(ii)', 'Note 2.—The person', G2)],
  ['393-1', '5 Note 2', ['5(ii)', '5(iii)'], note('Note 2.—The person responsible', G3, G2)],
  ['393-1', '6 Note', ['6(i)'], note('Note.—In serial number 6', '7. Dividend', G3)],
  ['393-1', '7 Note', ['7'], note('Note.—The tax shall be deducted', G4, '7. Dividend')],
  ['393-1', '8 Note 1', ['8(ii)'], note('Note 1.—(a) The deduction', 'Note 2.—The provisions', G4)],
  ['393-1', '8 Note 2', ['8(iv)'], note('Note 2.—The provisions of serial', 'Note 3.—In respect', G4)],
  ['393-1', '8 Note 3', ['8(v)'], note('Note 3.—In respect of serial', 'Note 4.—In case', G4)],
  ['393-1', '8 Note 4', ['8(v)', '8(vi)'], note('Note 4.—In case', 'Note 5.—The provisions', G4)],
  ['393-1', '8 Note 5', ['8(iii)'], note('Note 5.—The provisions', 'Note 6.—For serial', G4)],
  ['393-1', '8 Note 6', ['8(iv)', '8(vi)'], note('Note 6.—For serial numbers 8(iv)', T2, G4)],
  ['393-2', 'Note 1', ['2', '3', '4'], note('Note 1.—For serial numbers. 2, 3 and 4', 'Note 2.—For serial', T2)],
  ['393-2', 'Note 2', ['10', '15'], note('Note 2.—For serial numbers. 10', 'Note 3.—For serial', T2)],
  ['393-2', 'Note 3', ['17'], note('Note 3.—For serial number. 17', T3, T2)],
  ['393-3', 'Note 1', ['2'], note('Note 1.—For serial number 2', 'Note 2.—For serial', T3)],
  ['393-3', 'Note 2', ['1', '2'], note('Note 2.—For serial numbers 1', 'Note 3.—For serial', T3)],
  ['393-3', 'Note 3', ['4'], note('Note 3.—For serial number 4', T4, T3)],
];
const notesFor = (table, sl) => NOTES.filter(([t, , rows]) => t === table && rows.includes(sl))
  .map(([, label, , text, change]) => ({ label: `Table ${label}`, text, ...(change ? { changed_by: change } : {}) }));

// ---------- Definitions, section 402 ----------
const def = (start, end) => defsStream.between(start, end);
const WORK_ADDED = amend.between('(f) supply of manpower', '91. In section 411').replace(/”\.$/, '').replace(/\.$/, '');
const work = def('(47) “work” shall include', 'C.—Advance payment of tax');
if (!work.includes('section 36(3),')) fail('Definition of work changed');
// Table in section 402(6): who is a buyer, then who is left out.
const buyers = (n, next, left) => {
  const whole = defsStream.between(n, next, defsStream.find('(6) “buyer” for the purposes'));
  const who = whole.search(/A person\s/);
  const out = whole.indexOf(left, who + 1);
  if (who < 0 || out < 0) fail(`Buyer row "${n}" does not split`);
  return `Buyer: ${whole.slice(who, out).trim()}\nNot included: ${whole.slice(out).trim()}`;
};
const DEFS = {
  specified_person: ['402(37)', def('(37) “specified person” means', '(38) “special purpose')],
  designated_person: ['402(11)', def('(11) “designated person”', '(12) “electronic commerce”')],
  specified_bank: ['402(35)', def('(35) “specified bank”', '(36) “specified company”')],
  specified_company: ['402(36)', def('(36) “specified company”', '(37) “specified person”')],
  specified_senior_citizen: ['402(39)', def('(39) “specified senior citizen”', '(40) “specified undertaking”')],
  e_commerce_operator: ['402(13)', def('(13) “e-commerce operator”', '(14) “e-commerce participant”')],
  e_commerce_participant: ['402(14)', def('(14) “e-commerce participant”', '(15) “fees for technical')],
  professional_services: ['402(28)', def('(28) “professional services” means', '(29) “rent” means')],
  fees_for_technical_services: ['402(15)', def('(15) “fees for technical services”', '(16) “foreign exchange')],
  royalty: ['402(30)', def('(30) “royalty”', '(31) “scrap”')],
  rent: ['402(29)', def('(29) “rent” means', '(30) “royalty”')],
  work: ['402(47)', work.replace('section 36(3),', `section 36(3),\n${WORK_ADDED}.`), 'fa2026-90-b'],
  buyer_of_goods: ['402(6), Table Sl. No. 1', buyers('1. Purchase of', '2. Sale of goods', 'Any person, as the')],
  seller: ['402(33)', def('(33) “seller” means', '(34) “services” for')],
  scrap: ['402(31)', def('(31) “scrap” means', '(32) “securities”')],
  authorised_dealer: ['402(4)', def('(4) “authorised dealer”', '(5) “banking company”')],
  overseas_tour_programme_package: ['402(26)', def('(26) “overseas tour programme package”', '(27) “person responsible')],
  licensee_or_lessee: ['402(21)', def('(21) “licensee or lessee”', '(22) “licensor or lessor”')],
  licensor_or_lessor: ['402(22)', def('(22) “licensor or lessor”', '(23) “non-resident Indian”')],
  buyer_sl_1_to_5: ['402(6), Table Sl. No. 2', buyers('2. Sale of goods', '3. Sale of motor vehicle', '(a) A public')],
  buyer_sl_6: ['402(6), Table Sl. No. 3', buyers('3. Sale of motor vehicle', '4. Remittance under', '(a) A person as')],
  buyer_sl_7: ['402(6), Table Sl. No. 4', buyers('4. Remittance under', '5. Sale of overseas', '(a) A person as')],
  buyer_sl_8: ['402(6), Table Sl. No. 5', buyers('5. Sale of overseas', '(7) “commission or', 'A person as per')],
};
const definitions = Object.fromEntries(Object.entries(DEFS).map(([key, [section, text, change]]) => [key, {
  section, text, ...(change ? { changed_by: change } : {}),
}]));

// ---------- Rows ----------
const src = (page) => ({ document: SOURCES[0].title, gazette_page: page, url: SOURCES[0].url });
const EFFECTIVE = '2026-04-01';
const TABLES = {
  '393-1': { section: '393(1)', payee: 'A resident', basis: 'When the total for the tax year goes past the limit, tax is on the entire amount, not only the excess (section 393(1)(a)), except where the row says otherwise.' },
  '393-3': { section: '393(3)', payee: 'Any person, resident or not', basis: 'When the amount goes past the limit, tax is on the entire amount, not only the excess (section 393(3)(a)); online games follow Note 1.' },
};
const RULE_TEXT = {
  exceeds: 'Deduct when the amount, or the total for the tax year, is more than the limit.',
  equal_or_exceeds: 'Deduct when the consideration or the stamp duty value is equal to or more than the limit.',
  excess_only: 'Deduct only on the part above the limit.',
  none: 'The table says "Nil": no minimum amount in this row.',
  as_applicable: 'The table says "As applicable" and gives no amount.',
  see_note: 'The table says "As per Note 1" and gives no amount.',
  not_specified: 'This table has no threshold column.',
};
const slug = (sl) => sl.replace(/\((\w+)\)/, '-$1');

function thresholdRows(id, text, row) {
  return (row.thresholds ?? []).map(([rupees, printed, applies]) => {
    const inNote = printed.startsWith('NOTE:');
    const words = printed.replace('NOTE:', '');
    if (amountOf(words) !== rupees) fail(`${id}: "${words}" is not ${rupees}`);
    if (!inNote && !squash(text).includes(squash(words))) fail(`${id}: threshold "${words}" is not in the cell`);
    if (inNote && !NOTES.some(([, , rows, noteText]) => rows.includes(row.sl) && noteText.includes(words))) fail(`${id}: threshold "${words}" is not in a note`);
    return { amount_inr: rupees, applies_to: applies };
  });
}

function rateThresholdRecords(table, rows, start, end, ends) {
  const { section, payee, basis } = TABLES[table];
  let group = null;
  return cutRows(rows, start, end, ends).map((cut) => {
    const { row, page } = cut;
    const id = `${table}-${slug(row.sl)}`;
    const cells = splitCells(cut, [['payer', row.payer], ['rate', 'Rate:']]);
    if (squash(cells.payer) !== squash(row.payer)) fail(`${id}: payer cell is "${cells.payer}"`);
    if (row.tail) {
      const at = cells.rate.indexOf(row.tail.slice(0, 20));
      if (at < 0) fail(`${id}: continued text not found`);
      cells.nature += `\n${cells.rate.slice(at)}`;
      cells.rate = cells.rate.slice(0, at).trim();
    }
    const parts = cells.rate.split(/\s*—{1,2}\s*Threshold limit/);
    if (parts.length !== 2) fail(`${id}: rate cell has ${parts.length} parts`);
    const rateText = parts[0].replace(/^Rate:\s*/, '');
    const thresholdText = parts[1].replace(/^:\s*/, '').trim();
    checkNumbers(id, rateText, row.rates.map(([p]) => p), 'rate cell');
    const thresholds = thresholdRows(id, thresholdText, row);
    const printedAmounts = (thresholdText.match(/₹\s*[\d,]+\d|\b(?:lakh|crore) rupees|Nil/g) ?? []).length;
    if (row.rule !== 'none' && printedAmounts !== (row.thresholds ?? []).filter(([, p]) => !p.startsWith('NOTE:')).length) fail(`${id}: ${printedAmounts} amounts printed in "${thresholdText}"`);
    if (row.rule === 'none' && !/^Nil\.?$/.test(thresholdText)) fail(`${id}: expected Nil, cell says "${thresholdText}"`);
    if (table === '393-1') group = GROUPS[row.sl.match(/^\d+/)[0]];
    const rule = row.rule ?? 'exceeds';
    return {
      id, record_type: 'tds_rate', section, serial: row.sl, group, title: row.title, plain_note: row.plain,
      nature: cells.nature.replace(LABEL, ''), payee, payer: cells.payer,
      rates: rateRows(row.rates), rate_text: rateText,
      ...(row.rates.some(([p]) => p === 'force') ? { rate_note: FORCE_NOTE } : {}),
      thresholds, threshold_rule: rule, threshold_rule_note: RULE_TEXT[rule], threshold_text: thresholdText, tax_base_note: rule === 'excess_only' ? 'Tax is only on the sum above the limit (Note 1(b)).' : basis,
      notes: notesFor(table, row.sl), definitions: row.defs ?? [],
      no_deduction_ids: NO_DEDUCTION.filter((n) => n.rows.includes(id)).map((n) => `393-4-${n.sl}`),
      old_section: row.oldSection ? OLD_SECTION : null, keywords: row.keywords,
      effective_from: EFFECTIVE, source: src(page),
    };
  });
}

const OLD_SECTION = {
  act: 'Income-tax Act, 1961', section: '194C',
  stated_by: 'Income Tax Department, TDS Compliance FAQ 4',
  url: 'https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/tds-compliance',
};
const GROUPS = {
  1: 'Commission or brokerage', 2: 'Rent', 3: 'Payment on transfer of certain immovable property other than agricultural land', 4: 'Income from capital market',
  5: 'Interest income', 6: 'Payments to contractors, fees for professional and technical services, etc.', 7: 'Dividend', 8: 'Other cases',
};
for (const [n, name] of Object.entries(GROUPS)) act.find(`${n}. ${name}`);

const START1 = 'FOR PAYMENTS TO RESIDENT';
const resident = rateThresholdRecords('393-1', RESIDENT, START1, T2, [
  '2. Rent (i)', 'Note 1.—In serial number 2(i)', G1, 'Note 1.—Consideration for transfer', '4. Income from capital market', G2, 'Note 1.—In serial number 5(ii)',
  'Note.—In serial number 6', '7. Dividend Any', 'Note.—The tax shall be deducted', G4, 'Note 1.—(a) The deduction',
]);

const NOTE2 = NOTES.find(([t, l]) => t === '393-2' && l === 'Note 2')[3];
const nonResident = cutRows(NON_RESIDENT, 'FOR PAYMENTS TO NON-RESIDENT', T3, ['Note 1.—For serial numbers. 2, 3 and 4']).map((cut) => {
  const { row, page } = cut;
  const id = `393-2-${row.sl}`;
  const stream = act;
  const payeeAt = stream.find(row.payee, cut.a);
  const payerAt = stream.find(row.payer, payeeAt + len(row.payee) - 1);
  const rateAt = payerAt + len(row.payer);
  if (payerAt !== payeeAt + len(row.payee) || rateAt >= cut.b) fail(`${id}: payee, payer and rate are not next to each other`);
  const rateText = stream.slice(rateAt, cut.b);
  if (row.rateInNote) {
    if (rateText !== 'As per Note 2.' || !NOTE2.includes('(a) 20%')) fail(`${id}: expected "As per Note 2."`);
  } else checkNumbers(id, rateText, row.rates.map(([p]) => p), 'rate cell');
  return {
    id, record_type: 'tds_rate', section: '393(2)', serial: row.sl, group: null, title: row.title, plain_note: row.plain,
    nature: stream.slice(cut.a, payeeAt).replace(LABEL, ''), payee: stream.slice(payeeAt, payerAt).replace(/non- resident/g, 'non-resident'), payer: stream.slice(payerAt, rateAt),
    rates: rateRows(row.rates), rate_text: rateText,
    ...(row.rates.some(([p]) => p === 'force') ? { rate_note: FORCE_NOTE } : {}),
    thresholds: [], threshold_rule: 'not_specified', threshold_rule_note: RULE_TEXT.not_specified, threshold_text: null, tax_base_note: 'Tax is on the amount of the income or sum (section 393(2)).',
    notes: notesFor('393-2', row.sl), definitions: [],
    no_deduction_ids: NO_DEDUCTION.filter((n) => n.rows.includes(id)).map((n) => `393-4-${n.sl}`),
    old_section: null, keywords: row.keywords, effective_from: EFFECTIVE, source: src(page),
  };
});

const anyPerson = rateThresholdRecords('393-3', ANY_PERSON, 'FOR PAYMENTS TO ANY PERSON', T4, ['Note 1.—For serial number 2, tax']);

const tds = [...resident, ...nonResident, ...anyPerson];

// ---------- 393(4), with section 84(b) of the Finance Act 2026 applied ----------
function apply(text, from, to, id) {
  if (text.split(from).length !== 2) fail(`${id}: "${from}" is not there exactly once`);
  return text.replace(from, to);
}
const INSERT_I = amend.between('or any co-operative society engaged', '” shall be inserted;', amend.find('84. In section 393'));
const ITEM_IV = amend.between('(iv) on the compensation amount awarded by a Motor', '”;', amend.find('84. In section 393'));
const noDeduction = cutRows(NO_DEDUCTION, 'FOR NO DEDUCTION AT SOURCE', S5, []).map((cut) => {
  const { row, page } = cut;
  const id = `393-4-${row.sl}`;
  const cells = splitCells(cut, [['condition', row.cond]]);
  let condition = cells.condition;
  if (row.sl === '7') {
    condition = apply(condition, 'any banking company; or', `any banking company ${INSERT_I}; or`, id);
    const old = condition.slice(condition.indexOf('(iv) by way of interest on the'), condition.indexOf('(v) or payable by an infrastructure')).trim();
    condition = apply(condition, old, ITEM_IV, id);
  }
  for (const target of row.rows) if (!tds.some((r) => r.id === target)) fail(`${id}: ${target} does not exist`);
  return {
    id, record_type: 'no_deduction', section: '393(4)', serial: row.sl, title: row.title, plain_note: row.plain,
    provision: cells.nature.replace(LABEL, ''), condition, applies_to_ids: row.rows,
    ...(row.sl === '7' ? { changed_by: ['fa2026-84-b-i', 'fa2026-84-b-ii'] } : {}), effective_from: EFFECTIVE, source: src(page),
  };
});

// ---------- 394(1), with section 85 of the Finance Act 2026 applied ----------
const TCS_CONDITIONS = [
  ['394(2)', ['1', '2', '3', '4', '5'], act.between('(2) Irrespective of anything contained in sub-section (1) (Table: Sl.', '(3) Where no collection of tax', act.find('394. (1) Every person'))],
  ['394(4)', ['7'], act.between('(4) The collection of tax shall not be made', '(5) The collection of tax shall', act.find('394. (1) Every person'))],
  ['394(5)', ['7', '8'], act.slice(act.find('(5) The collection of tax shall not be made'), act.flat.length)],
];
const tcs = cutRows(TCS, 'TAX COLLECTION AT SOURCE', '(2) Irrespective of anything contained in sub-section (1) (Table: Sl.', []).map((cut) => {
  const { row, page } = cut;
  const id = `394-1-${row.sl}`;
  const at = act.find(row.payer, cut.a);
  const rateAt = at + len(row.payer);
  const printed = act.slice(rateAt, cut.b);
  checkNumbers(id, printed, row.before.map(([p]) => p), 'rate cell');
  if (row.after) {
    const clause = amend.slice(amend.find(`(${row.clause}) against Sl. No. ${row.sl}, in column D`, amend.find('85. In section 394')), amend.flat.length).split(';')[0].split('86. In')[0];
    const [olds, now] = clause.split(/, the figure and symbol|, the figure and symbol/);
    const changed = row.after.find(([p]) => !row.before.some(([q]) => q === p))[0];
    if (!`${now}`.includes(`“${changed}%”`)) fail(`${id}: Finance Act clause says "${clause}"`);
    if (row.sl !== '8' && !olds.includes(`“${row.before[0][0]}%”`)) fail(`${id}: Finance Act clause replaces something else: "${clause}"`);
  }
  if (row.threshold && (amountOf(row.threshold[1]) !== row.threshold[0] || !act.slice(cut.a, at).includes(row.threshold[1]))) fail(`${id}: threshold not in the row`);
  return {
    id, record_type: 'tcs_rate', section: '394(1)', serial: row.sl, title: row.title, plain_note: row.plain,
    nature: act.slice(cut.a, at).replace(LABEL, ''), collector: act.slice(at, rateAt),
    rates: rateRows(row.after ?? row.before), rate_text_as_first_enacted: printed,
    rates_as_first_enacted: rateRows(row.before), changed_by: row.after ? `fa2026-85-${row.clause}` : null,
    thresholds: row.threshold ? [{ amount_inr: row.threshold[0], applies_to: row.threshold[2] }] : [],
    threshold_rule: row.threshold ? 'exceeds' : 'none_printed',
    conditions: TCS_CONDITIONS.filter(([, rows]) => rows.includes(row.sl)).map(([section, , text]) => ({ section, text })),
    definitions: row.defs, keywords: row.keywords, effective_from: EFFECTIVE, source: src(page),
  };
});

// ---------- Changes ----------
const fa = (start, end) => amend.between(start, end, amend.find('84. In section 393'));
const change = (id, clause, amends, effective, plain, text, affected, page) => ({
  id, amended_by: `Finance Act, 2026, section ${clause}`, amends, effective_from: effective, plain_note: plain, text, affected_ids: affected,
  source: { document: SOURCES[1].title, gazette_page: page, url: SOURCES[1].url },
});
const tcsChange = (letter, start, end, sl, plain, page) => change(`fa2026-85-${letter}`, `85(${letter})`, `Section 394(1), Table Sl. No. ${sl}`, EFFECTIVE, plain, fa(start, end), [`394-1-${sl}`], page);
const changes = [
  change('fa2026-84-a', '84(a)', 'Section 393(1), Table Sl. No. 3, Note 3', EFFECTIVE, 'Fixes a wrong cross-reference: the Rs 50 lakh test in Note 3 belongs to property purchases, row 3(i), not to compulsory acquisition, row 3(iii).', fa('(a) in sub-section (1), in the Table, in serial number 3', '(b) in sub-section (4)'), ['393-1-3-i'], 56),
  change('fa2026-84-b-i', '84(b)(i)', 'Section 393(4), Table Sl. No. 7, clause (a)(i)', EFFECTIVE, 'Interest paid to a co-operative society that runs a bank is now spared TDS, as interest paid to a banking company already was.', fa('(i) in clause (a), in sub-clause (i)', '(ii) in clause (b), in the long line'), ['393-4-7', '393-1-5-ii', '393-1-5-iii'], 56),
  change('fa2026-84-b-ii', '84(b)(ii)', 'Section 393(4), Table Sl. No. 7, clause (c)(iv)', EFFECTIVE, 'Interest on Motor Accidents Claims Tribunal compensation paid to an individual is spared TDS at any amount. For others the Rs 50,000 yearly limit stays.', fa('(ii) in clause (b), in the long line', '(c) sub-section (6) shall be renumbered'), ['393-4-7', '393-1-5-ii', '393-1-5-iii'], 56),
  change('fa2026-84-c', '84(c)', 'Section 393(6)', '2027-04-01', 'From 1 April 2027 an investor may also give the no-deduction declaration electronically, to the depository that holds the listed units or securities.', fa('(c) sub-section (6) shall be renumbered', '(d) for sub-section (7)'), ['393-1-4-i', '393-1-5-i', '393-1-7'], 56),
  change('fa2026-84-d', '84(d)', 'Section 393(7)', EFFECTIVE, 'Payers send the no-deduction declarations they receive every quarter instead of every month.', fa('(d) for sub-section (7)', '85. In section 394'), [], 56),
  tcsChange('a', '(a) against Sl. No. 1, in column D', '(b) against Sl. No. 2', '1', 'TCS on alcoholic liquor: 2% in place of 1%.', 56),
  tcsChange('b', '(b) against Sl. No. 2', '(c) against Sl. No. 4', '2', 'TCS on tendu leaves: 2% in place of 5%.', 57),
  tcsChange('c', '(c) against Sl. No. 4', '(d) against Sl. No. 5', '4', 'TCS on scrap: 2% in place of 1%.', 57),
  tcsChange('d', '(d) against Sl. No. 5', '(e) against Sl. No. 7', '5', 'TCS on coal, lignite and iron ore: 2% in place of 1%.', 57),
  tcsChange('e', '(e) against Sl. No. 7', '(f) against Sl. No. 8', '7', 'TCS on foreign remittance for education or medical treatment: 2% in place of 5%. The 20% rate for other purposes is untouched.', 57),
  tcsChange('f', '(f) against Sl. No. 8', '86. In section 395', '8', 'TCS on overseas tour packages: a single 2% in place of the 5% and 20% slabs.', 57),
  change('fa2026-86', '86', 'Section 395', EFFECTIVE, 'A payee can also apply for a lower or nil deduction certificate to a prescribed authority that checks the application electronically, on conditions set by rules.', fa('86. In section 395', '87. In section 397'), [], 57),
  change('fa2026-87', '87', 'Section 397(1)(c)', '2026-10-01', 'Restates who can deduct tax without holding a TAN. From 1 October 2026 it also covers a resident individual or HUF buying property from a non-resident.', fa('87. In section 397', '88. In section 399'), ['393-1-2-i', '393-1-3-i', '393-1-6-ii', '393-1-8-vi', '393-2-17'], 57),
  change('fa2026-88', '88', 'Section 399', EFFECTIVE, 'Corrects a cross-reference to section 427. No rate or limit changes.', fa('88. In section 399', '89. In section 400'), [], 57),
  change('fa2026-89', '89', 'Section 400(2)', EFFECTIVE, 'Board guidelines that clear up difficulties in this Chapter bind both tax officers and the people who deduct or collect.', fa('89. In section 400', '90. In section 402'), [], 57),
  change('fa2026-90-a', '90(a)', 'Section 402(27)(c)', EFFECTIVE, 'Ties "authorised person" to the foreign exchange law definition. No rate or limit changes.', fa('(a) in clause (27)', '(b) in clause (47)'), [], 58),
  change('fa2026-90-b', '90(b)', 'Section 402(47)', EFFECTIVE, 'Supplying manpower to work under the client\'s supervision counts as "work", so it falls in the contractor row.', fa('(b) in clause (47)', '91. In section 411'), ['393-1-6-i', '393-1-6-ii'], 58),
];

// ---------- Rules that apply across the tables ----------
const rule = (section, title, start, end, tables, plain, rows) => ({ section, title, applies_to_sections: tables, ...(rows ? { applies_to_ids: rows } : {}), plain_note: plain, text: act.between(start, end, act.find(S5)) });
const generalRules = [
  rule('393(5)', 'Payees who are never deducted from', S5, '(6) The deduction of tax shall not be made', ['393(1)', '393(3)'], 'Interest, dividend and other income payable to the Government, the RBI, a Central Act corporation whose income is exempt from tax, or a Schedule VII mutual fund carries no TDS. Dividend is covered only on securities or shares the payee owns or has the full beneficial interest in.'),
  rule('393(6)', 'Declaration for no deduction', '(6) The deduction of tax shall not be made', '(7) The person responsible', ['393(1)'],
    'A resident individual, or any other person who is not a company or firm, can give the payer a written declaration that tax on the year\'s estimated income will be nil; no TDS is then made on the payments listed. Dividend is on the list for resident individuals only. The declaration is not allowed when the listed income for the year is above the tax-free limit, except for a resident individual aged 60 or more. It is invalid without a valid PAN (section 397(2)(f)).',
    ['393-1-1-i', '393-1-2-ii', '393-1-4-i', '393-1-5-i', '393-1-5-ii', '393-1-5-iii', '393-1-7', '393-1-8-i']),
  rule('393(8)', 'Offshore Banking Unit interest', '(8) Irrespective of anything contained in sub-section (6)', '(9) Irrespective', ['393(1)', '393(2)', '393(3)'], 'Interest an Offshore Banking Unit pays on a deposit or borrowing made on or after 1 April 2005 carries no TDS when the money came from a non-resident or a person not ordinarily resident in India.'),
  rule('393(9)', 'New Pension System Trust', '(9) Irrespective of anything contained', '(10) In a case', ['393(1)', '393(2)', '393(3)'], 'Payments for the New Pension System Trust carry no TDS.'),
  { section: '397(2)(b)', title: 'Payee or buyer gives no PAN', applies_to_sections: ['393(1)', '393(2)', '393(3)', '394(1)'],
    plain_note: 'Without a valid PAN the rate goes up. TDS: the highest of the row rate, the rates in force, and 20% (5% for rows 8(ii) and 8(v) of section 393(1)). TCS: the higher of twice the row rate and 5%, but never more than 20%. The TDS increase does not apply to "a non-resident, not being a company or a foreign company" (the Act\'s words) on interest under section 393(2) rows 2, 3 and 4, or on other payments that meet conditions set by rules. The TCS increase does not apply to a non-resident without a permanent establishment in India. For rent under row 2(i), the tax cannot be more than the last month\'s rent.',
    text: panStream.between('(b) in case of failure to comply with provisions of clause (a)', '(f) if a person does not furnish') },
  rule('393(10)', 'Tax borne by the payer', '(10) In a case other than that', '(11) The credit', ['393(1)', '393(2)', '393(3)'], 'If the payer agreed to bear the tax, the income is grossed up first. This does not apply to tax an employer chooses to pay on non-monetary perquisites under section 392(2)(a).'),
  rule('393(11)', 'Suspense account', '(11) The credit of any income', '394. (1) Every person', ['393(1)', '393(2)', '393(3)'], 'Crediting the sum to a suspense account still counts as crediting the payee.'),
];

// ---------- Write ----------
const sources = SOURCES.map((s) => {
  const file = path.join(SRC, s.file);
  return { ...s, sha256: createHash('sha256').update(readFileSync(file)).digest('hex'), fetched_at: statSync(file).mtime.toISOString() };
});
const meta = {
  name: 'India TDS and TCS Rates API',
  attribution: 'Income-tax Act, 2025 and Finance Act, 2026, as published in the Gazette of India by the Ministry of Law and Justice (Legislative Department)',
  source: 'Gazette of India, Extraordinary, Part II, Section 1',
  source_url: SOURCES[0].url,
  license: 'Act text reproduced with original notes under section 52(1)(q)(ii) of the Copyright Act, 1957. That section is an exception to copyright, not a licence.',
  latest_fetched_at: sources.map((s) => s.fetched_at).sort().at(-1),
  law_basis: 'Income-tax Act, 2025 as amended by the Finance Act, 2026 (Gazette, 30 March 2026) and its corrigenda of 22 April 2026. No later Gazette issue was checked.',
  effective_from: EFFECTIVE,
  counts: { tds_rate_rows: tds.length, no_deduction_rows: noDeduction.length, tcs_rows: tcs.length, changes: changes.length },
  serials: { '393(1)': 8, '393(2)': nonResident.length, '393(3)': anyPerson.length, '393(4)': noDeduction.length, '394(1)': tcs.length },
  disclaimer: 'Not tax advice. Later notifications, circulars or amendments may exist and are not tracked here. Check the current law before you deduct or collect tax.',
  not_provided: [
    'A percentage where the Act says "rates in force": read the Finance Act of the tax year, or the tax treaty',
    'Salary TDS and provident fund withdrawals (section 392)',
    'Surcharge and cess, and any worked-out tax amount',
    'Old 1961 Act section numbers, except 194C, the only one found on an official page',
    'Notifications, circulars and rules, including the list of goods notified for TCS serial 6(b)',
    'Tax treaty rates',
  ],
  sources,
};

mkdirSync(OUT, { recursive: true });
const write = (name, value) => writeFileSync(path.join(OUT, name), `${JSON.stringify(value, null, 2)}\n`);
write('tds.json', tds);
write('no-deduction.json', noDeduction);
write('tcs.json', tcs);
write('changes.json', changes);
write('definitions.json', definitions);
write('general-rules.json', generalRules);
write('meta.json', meta);
console.log(`tds ${tds.length} (${resident.length} + ${nonResident.length} + ${anyPerson.length}), no-deduction ${noDeduction.length}, tcs ${tcs.length}, changes ${changes.length}, definitions ${Object.keys(definitions).length}`);
