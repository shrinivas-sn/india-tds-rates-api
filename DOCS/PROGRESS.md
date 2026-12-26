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
