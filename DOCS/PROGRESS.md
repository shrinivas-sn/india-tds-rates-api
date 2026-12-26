# Progress

Newest at the bottom. One entry per finished step: what is done, the command and its real output, the exact next step.

## 26/12/2026 21:41 IST: data
Done: 48 TDS rows, 19 no-deduction rows, 9 TCS rows, 17 changes, 23 definitions. Gazette pages 398 to 418 and Finance Act pages 56 and 57 were read as images and every row compared.
`node ingest/build-data.mjs` printed `tds 48 (24 + 17 + 7), no-deduction 19, tcs 9, changes 17, definitions 23`. `node --test test/data.test.js` printed 9 pass, 0 fail.
Next: write `backend/src/service.js` and its tests.

## 26/12/2026 21:43 IST: API
Done: `/v1/tds`, `/v1/tds/{id}`, `/v1/tcs`, `/v1/search`, `/v1/changes`, `/v1/meta`. `npm test` printed 22 pass, 0 fail.
Next: portal files, `api.json`, README.

## 26/12/2026 21:47 IST: portal, guides and manifest
Done: pages, three guides, `about.json`, identity sync, `api.json` (`manifest.js validate` printed `valid: api.json`), README, icon and preview image. `npm test` printed 23 pass.
Next: the checks table in `swarm/BUILDER.md` step 4, then step 5.

## 26/12/2026 21:53 IST: checks and proof
| Check | Result |
|---|---|
| Real data gate | exit 0, 0 findings |
| `npm run verify` | exit 0; 23 + 2 + 1 tests pass; SEO 0 errors, 0 warnings |
| UI audit, desktop and phone | exit 0, PASS |
| Pre-publish checks | exit 3. Five offline checks pass; `row-urls-live`, `live-fields` and `routes-live` fail because the site is not deployed yet |
| Leftover text | 3 lines, all in the generated `identity.json`: the link to the owner's ports API in "more APIs" |
| Secrets | none |

Three records from the running API (port 4102) beside the Gazette text:

| Request | API | Gazette of India, 21/08/2025 |
|---|---|---|
| `/v1/tds/393-2-4` | 4% and 9%, payer "Any Indian company or a business trust." | Page 406, Sl. 4: "(a) 4%, where such bonds are issued on or after the 1st April, 2020 but before the 1st July, 2023; or (b) 9%, where such bonds are issued on or after the 1st July, 2023." |
| `/v1/tds/393-1-3-iii` | 10%, limit 500000, payer "Any person." | Page 399, Sl. 3(iii): "Any person. Rate: 10% Threshold limit: ₹ 5,00,000." |
| `/v1/tcs?serial=7` | first printed 5% and 20%; now 2% and 20%; limit 1000000 | Page 418, Sl. 7: "exceeding ten lakh rupees" "(a) 5% for purposes of education or medical treatment; (b) 20% for purposes other than". Finance Act 2026, page 57, section 85(e): "5%" becomes "2%" |

Next: the lead publishes, then runs the pre-publish checks again against the live site.

## 26/12/2026 22:03 IST: review fixes
Done: the 393(6) and 393(8) notes are corrected, and every other plain note was compared again with the Act text cut from its page; about 45 notes gained a left-out exception or limit. `/v1/tds/194C` points to `393-1-6-i`. Unknown parameter names are a 400 on every `/v1` route. The four new tests failed first. `npm run verify` through the lock: exit 0, 27 + 2 + 1 tests pass, SEO 0 errors, 0 warnings. Real-data gate: PASS, 0 findings.
Page images opened: 405, 412, 416, 421. The other notes were compared with the extracted text only.
Next: the lead publishes, then calls `/v1/tds?limit=1` and `/v1/meta` on the live site to confirm the host adds no parameter of its own.
