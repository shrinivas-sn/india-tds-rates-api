'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const SECTIONS = ['393(1)', '393(2)', '393(3)', '393(4)'];
const PAYEES = { resident: '393(1)', 'non-resident': '393(2)', any: '393(3)' };
const MAX_LIMIT = 100;
const MAX_QUERY = 100;
const LIST_FIELDS = [
  'id', 'record_type', 'section', 'serial', 'group', 'title', 'plain_note', 'nature', 'payee', 'payer', 'collector', 'provision', 'condition', 'applies_to_ids',
  'rates', 'rate_text', 'rate_note', 'thresholds', 'threshold_rule', 'threshold_rule_note', 'threshold_text', 'no_deduction_ids', 'old_section', 'effective_from',
];
const STOP_WORDS = new Set(['the', 'and', 'for', 'on', 'of', 'to', 'in', 'by', 'or', 'an', 'is', 'tds', 'tcs', 'tax', 'rate', 'rates', 'section', 'what', 'payment', 'payments', 'paid']);

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const badParam = (message) => new ApiError(400, 'INVALID_PARAM', message);

/** A misspelt filter must not return the unfiltered table, so names are checked exactly. */
function onlyParams(query, valid) {
  const unknown = Object.keys(query).find((name) => !valid.includes(name));
  if (unknown === undefined) return;
  const help = valid.length ? `Valid parameters: ${valid.join(', ')}. Names are case-sensitive.` : 'This route takes no query parameters.';
  throw new ApiError(400, 'UNKNOWN_PARAM', `Unknown parameter "${unknown.slice(0, MAX_QUERY)}". ${help}`, { valid_parameters: valid });
}

function scalar(value, name) {
  if (value === undefined) return null;
  if (typeof value !== 'string') throw badParam(`Parameter "${name}" must be given once, as a single value.`);
  const text = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!text) throw badParam(`Parameter "${name}" is empty. Leave it out or give it a value.`);
  if (text.includes('\uFFFD')) throw badParam(`Parameter "${name}" is not valid UTF-8.`);
  if (text.length > MAX_QUERY) throw badParam(`Parameter "${name}" is longer than ${MAX_QUERY} characters.`);
  return text;
}

function wholeNumber(value, name, { min, max, fallback }) {
  const text = scalar(value, name);
  if (text === null) return fallback;
  if (!/^\d{1,6}$/.test(text) || Number(text) < min || Number(text) > max) throw badParam(`Parameter "${name}" must be a whole number from ${min} to ${max}.`);
  return Number(text);
}

/** "393(1) Sl. No. 6(i)", "393-1-6-I" and "393(1)-6(i)" all become "393-1-6-i". */
const normalizeId = (text) => text.toLowerCase().replace(/\b(section|table|sl|no)\b\.?/g, ' ').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const pick = (record, fields) => Object.fromEntries(fields.filter((f) => record[f] !== undefined).map((f) => [f, record[f]]));
const stem = (word) => (word.length > 4 ? word.replace(/ies$/, 'y').replace(/s$/, '') : word);
const words = (text) => (text.toLowerCase().match(/[\p{L}\p{M}\p{N}.]+/gu) ?? []).map((w) => stem(w.replace(/^\.+|\.+$/g, ''))).filter(Boolean);
const todayInIndia = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

function createService(options = {}) {
  const dataDir = options.dataDir ?? DEFAULT_DATA_DIR;
  const today = options.today ?? todayInIndia;
  const cache = new Map();
  // Files are read on first use, so "/" and "/health" touch meta.json only.
  const load = (name) => {
    if (!cache.has(name)) cache.set(name, JSON.parse(fs.readFileSync(path.join(dataDir, `${name}.json`), 'utf8')));
    return cache.get(name);
  };
  const meta = load('meta');
  const tdsRows = () => [...load('tds'), ...load('no-deduction')];
  const withStatus = (change) => ({ ...change, status: change.effective_from <= today() ? 'in_force' : 'not_yet_in_force' });
  const changesFor = (id) => load('changes').filter((c) => c.affected_ids.includes(id)).map(withStatus);
  const define = (keys = []) => keys.map((key) => ({ term: key, ...load('definitions')[key] }));
  const rulesFor = (section, id) => load('general-rules').filter((r) => r.applies_to_sections.includes(section) && (!r.applies_to_ids || r.applies_to_ids.includes(id)));

  function listTds(query) {
    const section = scalar(query.section, 'section');
    const payee = scalar(query.payee, 'payee');
    const limit = wholeNumber(query.limit, 'limit', { min: 1, max: MAX_LIMIT, fallback: MAX_LIMIT });
    const offset = wholeNumber(query.offset, 'offset', { min: 0, max: 999999, fallback: 0 });
    let rows = load('tds');
    if (section) {
      const found = SECTIONS.find((s) => normalizeId(s) === normalizeId(section));
      if (!found) throw new ApiError(404, 'UNKNOWN_SECTION', `No table for section "${section}". Use one of: ${SECTIONS.join(', ')}. For section 394(1) use /v1/tcs.`, { valid_values: SECTIONS });
      rows = tdsRows().filter((r) => r.section === found);
    }
    if (payee) {
      const key = payee.toLowerCase().replace(/[\s_]+/g, '-').replace(/^nonresident$/, 'non-resident');
      if (!Object.hasOwn(PAYEES, key)) throw new ApiError(404, 'UNKNOWN_PAYEE', `Unknown payee "${payee}". Use one of: ${Object.keys(PAYEES).join(', ')}.`, { valid_values: Object.keys(PAYEES) });
      rows = rows.filter((r) => r.section === PAYEES[key]);
    }
    return {
      rows: rows.slice(offset, offset + limit).map((r) => pick(r, LIST_FIELDS)),
      meta: { total: rows.length, limit, offset, ...(payee && payee.toLowerCase() !== 'any' ? { also_check: 'Section 393(3) applies to any payee: /v1/tds?section=393(3)' } : {}) },
    };
  }

  function getTds(rawId) {
    const text = scalar(rawId, 'id');
    const id = normalizeId(text);
    const row = tdsRows().find((r) => r.id === id);
    if (!row) {
      if (/^394-/.test(id)) throw new ApiError(404, 'UNKNOWN_ID', `"${text}" is a TCS row. Use /v1/tcs.`, { see: '/v1/tcs' });
      if (id === '194c') throw new ApiError(404, 'UNKNOWN_ID', `"${text}" is a section number of the 1961 Act, not a row id. Its row in the 2025 Act is 393-1-6-i: /v1/tds/393-1-6-i`, { closest: ['393-1-6-i'], see: '/v1/tds/393-1-6-i' });
      const closest = tdsRows().map((r) => [distance(id, r.id), r.id]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, v]) => v);
      const old = /^19[2-6]/.test(id) ? ' Section numbers of the 1961 Act are not mapped here, except 194C.' : '';
      throw new ApiError(404, 'UNKNOWN_ID', `No TDS row "${text}".${old} Closest ids: ${closest.join(', ')}. Find a row by words with /v1/search?q=`, { closest });
    }
    const { keywords, definitions, no_deduction_ids: noDeductionIds, ...rest } = row;
    if (row.record_type === 'no_deduction') return { ...rest, applies_to: row.applies_to_ids.map((x) => pick(tdsRows().find((r) => r.id === x), ['id', 'title', 'rate_text', 'threshold_text'])), changes: changesFor(id) };
    return {
      ...rest,
      no_deduction_cases: noDeductionIds.map((x) => pick(load('no-deduction').find((r) => r.id === x), ['id', 'title', 'plain_note', 'condition'])),
      definitions: define(definitions),
      general_rules: rulesFor(row.section, id),
      changes: changesFor(id),
    };
  }

  function listTcs(query) {
    const serial = scalar(query.serial, 'serial');
    let rows = load('tcs');
    if (serial) {
      rows = rows.filter((r) => r.serial === serial);
      if (!rows.length) throw new ApiError(404, 'UNKNOWN_SERIAL', `No TCS serial "${serial}". Use 1 to 9.`, { valid_values: load('tcs').map((r) => r.serial) });
    }
    return {
      rows: rows.map(({ keywords, definitions, ...rest }) => ({ ...rest, definitions: define(definitions), changes: changesFor(rest.id) })),
      meta: { total: rows.length, general_rules: rulesFor('394(1)') },
    };
  }

  function search(query) {
    if (query.q === undefined) throw new ApiError(400, 'MISSING_PARAM', 'Parameter "q" is required, for example /v1/search?q=contractor');
    const q = scalar(query.q, 'q');
    const limit = wholeNumber(query.limit, 'limit', { min: 1, max: 50, fallback: 10 });
    const wanted = [...new Set(words(q))].filter((w) => !STOP_WORDS.has(w));
    const id = normalizeId(q);
    const scored = [];
    for (const row of [...tdsRows(), ...load('tcs')]) {
      const title = new Set(words(row.title));
      const strong = new Set(words(`${row.title} ${row.keywords ?? ''}`));
      const weak = new Set(words(`${row.group ?? ''} ${row.plain_note} ${row.nature ?? ''} ${row.condition ?? ''} ${row.payer ?? ''} ${row.payee ?? ''}`));
      let score = row.id === id ? 100 : 0;
      let matched = 0;
      for (const w of wanted) {
        const points = title.has(w) ? 6 : strong.has(w) ? 5 : w.length > 3 && [...strong].some((s) => s.startsWith(w)) ? 3 : weak.has(w) ? 1 : 0;
        score += points;
        if (points) matched += 1;
      }
      if (score) scored.push({ row, matched: row.id === id ? Infinity : matched, score });
    }
    scored.sort((a, b) => (a.matched === b.matched ? b.score - a.score : b.matched - a.matched));
    const rows = scored.slice(0, limit).map(({ row, matched }) => ({ ...pick(row, LIST_FIELDS), ...(matched === Infinity ? { matched_id: true } : { words_matched: matched }) }));
    const oldSection = /\b(19[2-6]|206)[a-z]*\b/i.test(q) && !/194c\b/i.test(q);
    return {
      rows,
      meta: {
        query: q, total: scored.length, limit, words_searched: wanted,
        ...(rows.length ? {} : { note: 'No row matched these words. That does not mean no tax is due: try other words, or read all rows at /v1/tds and /v1/tcs.' }),
        ...(oldSection ? { old_section_note: 'This looks like a section number of the 1961 Act. Only 194C is mapped here; search by the kind of payment instead.' } : {}),
      },
    };
  }

  function listChanges(query) {
    const id = scalar(query.id, 'id');
    let rows = load('changes').map(withStatus);
    if (id) {
      const key = normalizeId(id);
      if (![...tdsRows(), ...load('tcs')].some((r) => r.id === key)) throw new ApiError(404, 'UNKNOWN_ID', `No row "${id}". Row ids look like 394-1-8; list them at /v1/tds and /v1/tcs.`);
      rows = rows.filter((c) => c.affected_ids.includes(key));
    }
    return { rows, meta: { total: rows.length, as_of: today(), scope: 'Finance Act, 2026, sections 84 to 90 only. Later amendments and notifications are not tracked.' } };
  }

  return { meta, listTds, getTds, listTcs, search, listChanges };
}

module.exports = { ApiError, createService, onlyParams };
