# Progress

Newest at the bottom. One entry per finished step: what is done, the command and its real output, the exact next step.

## 26/12/2026 21:41 IST: data
Done: 48 TDS rows, 19 no-deduction rows, 9 TCS rows, 17 changes, 23 definitions. Gazette pages 398 to 418 and Finance Act pages 56 and 57 were read as images and every row compared.
`node ingest/build-data.mjs` printed `tds 48 (24 + 17 + 7), no-deduction 19, tcs 9, changes 17, definitions 23`. `node --test test/data.test.js` printed 9 pass, 0 fail.
Next: write `backend/src/service.js` and its tests.
