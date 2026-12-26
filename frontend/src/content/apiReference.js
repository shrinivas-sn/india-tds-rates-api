const q = (name, about, required = false) => ({ name, in: 'query', required, about });

export const API_ENDPOINTS = [
  {
    id: 'tds',
    method: 'GET',
    path: '/v1/tds',
    summary: 'All TDS rows of sections 393(1), 393(2) and 393(3): rate, limit, who pays, who receives. Pass section=393(4) for the cases where no tax is deducted.',
    params: [
      q('section', '393(1), 393(2), 393(3) or 393(4)'),
      q('payee', 'resident, non-resident or any'),
      q('limit', '1 to 100, default 100'),
      q('offset', 'rows to skip, default 0'),
    ],
    example: '/v1/tds?payee=non-resident&limit=5',
  },
  {
    id: 'tds-id',
    method: 'GET',
    path: '/v1/tds/{id}',
    summary: 'One row in full: Act text, notes, the definitions it relies on, no-deduction cases, rules that apply across the table, and 2026 changes.',
    params: [{ name: 'id', in: 'path', required: true, about: 'a row id such as 393-1-6-i; 393(1)-6(i) also works', sample: '393-1-6-i' }],
    example: '/v1/tds/393-1-6-i',
  },
  {
    id: 'tcs',
    method: 'GET',
    path: '/v1/tcs',
    summary: 'The nine TCS rows of section 394(1) with the Finance Act 2026 rates applied, beside the rates first printed in the Act.',
    params: [q('serial', '1 to 9')],
    example: '/v1/tcs?serial=8',
  },
  {
    id: 'search',
    method: 'GET',
    path: '/v1/search',
    summary: 'Find rows by everyday words such as contractor, rent, crypto or scrap.',
    params: [q('q', 'words to look for, up to 100 characters', true), q('limit', '1 to 50, default 10')],
    example: '/v1/search?q=contractor',
  },
  {
    id: 'changes',
    method: 'GET',
    path: '/v1/changes',
    summary: 'What sections 84 to 90 of the Finance Act 2026 changed, with the date each change starts and whether it is in force today.',
    params: [q('id', 'only changes touching one row, such as 394-1-8')],
    example: '/v1/changes?id=394-1-8',
  },
  {
    id: 'meta',
    method: 'GET',
    path: '/v1/meta',
    summary: 'Source files with date and SHA-256, row counts, and what this API leaves out.',
    params: [],
    example: '/v1/meta',
  },
];

export const ERROR_CODES = [
  ['400', 'MISSING_PARAM', 'The search route was called without q.'],
  ['400', 'INVALID_PARAM', 'A value is empty, repeated, too long, out of range or badly encoded.'],
  ['400', 'UNKNOWN_PARAM', 'A parameter name is not one this route takes. Names are case-sensitive; the reply lists the valid ones.'],
  ['404', 'UNKNOWN_SECTION', 'No table for that section. The reply lists the valid ones.'],
  ['404', 'UNKNOWN_PAYEE', 'Payee is not resident, non-resident or any.'],
  ['404', 'UNKNOWN_ID', 'No row with that id. The reply lists the closest ids.'],
  ['404', 'UNKNOWN_SERIAL', 'TCS serial is not 1 to 9.'],
  ['404', 'NOT_FOUND', 'No such route.'],
  ['429', 'RATE_LIMITED', 'More than 100 requests in 15 minutes from one IP address.'],
];
