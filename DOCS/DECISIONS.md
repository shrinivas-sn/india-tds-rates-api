# Decisions

| Date | Decision | Reason |
|---|---|---|
| 26/12/2026 | Act text is cut from the Gazette PDF by `ingest/build-data.mjs`; `ingest/rows.mjs` holds only cell starts, structured numbers and our notes | Every percentage and rupee limit is checked against the printed cell, so a typing slip stops the build |
| 26/12/2026 | Consolidated text applies sections 84 to 90 of the Finance Act 2026; the first printed TCS rates stay visible as `rates_as_first_enacted` | Both Acts start on 1 April 2026, so the first printed rates never applied |
| 26/12/2026 | Section 393(4) rows are served by `/v1/tds?section=393(4)` and linked from each rate row | Needed to answer "is there an exception", without a sixth route |
| 26/12/2026 | Definitions (section 402) and the no-PAN rule (section 397(2)(b)) are included as text | "Specified person" means nothing to a reader without its definition |
| 26/12/2026 | `meta.law_basis` names the Acts read and says no later Gazette issue was checked | A bare "as of" date would claim more than was checked |
| 26/12/2026 | "Rates in force" returns `percent: null` with a note | The Act prints no number there |
| 26/12/2026 | Only 194C is mapped to its new row | It is the only pair found on an official page (Income Tax Department TDS Compliance FAQ 4) |
| 26/12/2026 | Basis for publishing Act text is section 52(1)(q)(ii) of the Copyright Act, with our own note on every row | Stated as an exception, not as a licence |
| 26/12/2026 | `/v1` caching header is set by the API only; the `/v1` rule was removed from `vercel.json` | A `vercel.json` header applies to every status, so it could make errors cacheable |
| 26/12/2026 | A search with no match returns 200 with an empty list and a note that this does not mean no tax is due | An empty answer must not read as "tax free" |
| 26/12/2026 | `limit` above the maximum is a 400, not silently cut | The caller sees why fewer rows come back |
| 26/12/2026 | Look: one flat main colour (#0b6b4b, darker #084f38 on hover) for the header bar, active nav item, links, main button, table header text and rule, and focus ring. Text #1f2328, muted #57606a, lines #d8dce1, neutral fill #f4f5f7 behind code and results, white page, errors #b3261e. System sans everywhere, monospace only for code. One 64rem width and left edge. The layout is shared with the sister portals; only the main colour differs | The owner called the earlier themes AI slop: tinted page, display fonts, eyebrow, big buttons, loose padding |
| 26/12/2026 | Guide code samples are run by `test/guides.test.js`, output compared | A guide cannot drift from the API |
| 26/12/2026 | An unknown parameter name is a 400 (`UNKNOWN_PARAM`), names are case-sensitive | A misspelt filter used to return the whole table, which reads as a filtered answer |
| 26/12/2026 | The section 393(6) declaration rule is attached only to the eight rows its table lists | It was shown on rows, such as contractor payments, where no declaration is possible |
| 26/12/2026 | The no-PAN note quotes "a non-resident, not being a company or a foreign company" | The printed wording can be read two ways, so the note does not pick one |
