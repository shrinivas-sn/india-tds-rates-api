# India TDS and TCS Rates API

Free, keyless REST API for TDS and TCS rates and thresholds under the Income-tax Act 2025, as amended by the Finance Act 2026.

- Portal and API: https://india-tds-rates-api.vercel.app
- Source: Gazette of India, [Income-tax Act, 2025](https://egazette.gov.in/WriteReadData/2025/265620.pdf) and [Finance Act, 2026](https://egazette.gov.in/WriteReadData/2026/271439.pdf)

This is not tax advice. No Gazette issue after the Finance Act 2026 and its corrigenda of 22 April 2026 was checked, so later changes may exist.

## Routes

| Route | Returns |
|---|---|
| `GET /v1/tds` | TDS rows of sections 393(1) to 393(3); `section=393(4)` for no-deduction cases; filters `section`, `payee`, `limit`, `offset` |
| `GET /v1/tds/{id}` | One row in full, such as `393-1-6-i` |
| `GET /v1/tcs` | TCS rows of section 394(1), with the rates first printed; filter `serial` |
| `GET /v1/search?q=` | Rows matching everyday words |
| `GET /v1/changes` | What the Finance Act 2026 changed, and from when |
| `GET /v1/meta` | Sources with SHA-256, counts, what is left out |
| `GET /health` | Status |

```bash
curl "https://india-tds-rates-api.vercel.app/v1/tds/393-1-6-i"
```

Where the Act says "rates in force", `percent` is `null`. The API never fills in a number the table does not print.

## Not provided

- A percentage for "rates in force" rows, tax treaty rates, surcharge and cess
- Salary TDS and provident fund withdrawals (section 392)
- Old 1961 Act section numbers, except 194C
- Notifications, circulars and rules

## Data

`ingest/build-data.mjs` cuts the tables out of the Gazette PDFs with `pdftotext` and stops if a stored percentage or rupee limit differs from the printed cell. The PDFs are not in this repository; download them from the links in `SOURCES` into `ingest/source/` and run `npm run ingest`.

Act text is reproduced together with our own notes under section 52(1)(q)(ii) of the Copyright Act, 1957. The code is under the [MIT licence](LICENSE).

## Development

```bash
npm install
npm test
npm --prefix frontend install
SITE_URL=https://india-tds-rates-api.vercel.app npm run verify
```

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-tds-rates-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [32 more on the About page](https://india-tds-rates-api.vercel.app/about#more-apis).
<!-- identity:end -->
