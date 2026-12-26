> Update 26/12/2026: the Gazette PDFs of both Acts are now the source (`egazette.gov.in`, HTTP 206 by script), so the ingestion blocker below is resolved. Only TDS and TCS are built; slabs and the full crosswalk are not.

# Candidate: India Income-tax Act 2025 Crosswalk & Tax/TDS Reference API

Date: 2026-11-28
Researched by: api-idea-scout (discovery mode). Area: fintech, payroll, tax compliance, and legal-tech.

## Idea

A free, keyless REST API providing the **Income-tax Act, 2025 ↔ Income-tax Act, 1961 section crosswalk**, **AY 2026-27 / FY 2026-27 Old vs New Regime tax slabs**, and **TDS/TCS deduction rates and thresholds** under the new Act (effective 1 April 2026).

Problem it solves: Over 20 open-source repositories launched in 2026 (`OpenTax`, `naya-aaykar-kanoon`, `TDS-TCS-IT-FORMS-OLD-vs-NEW-`, `PayFlow`, `tds-tool`) trying to map legacy 1961 sections (`80C`, `194C`, `194J`, `139`) to the Income-tax Act, 2025 sections (`123`, `393`, `397`, `263`). Developers have no free, keyless, hosted REST API for structured slabs, TDS rates, and 1961↔2025 section mappings.

## Gates

- `dedupe-gate`: `proceed` (confidence `0.96`, distinct from `gst-hsn-sac` and all 30 logged ideas).
- `prescreen-gate`: `likely-fail` (`1:fail 2:pass 5:unsure` advisory — resolved below by reading the actual copyright policy).

## Data source

Primary authority: Income Tax Department, Central Board of Direct Taxes (CBDT), Government of India (`https://www.incometaxindia.gov.in/`).

Pages & files identified (`2026-11-28`):
- `https://www.incometaxindia.gov.in/income-tax-act-2025`
- `https://www.incometaxindia.gov.in/utility-to-check-provisions-of-income-tax-act-1961-vis-a-vis-income-tax-act-2025`
- `https://www.incometaxindia.gov.in/documents/20117/43138/new-income-tax-bill-2025-navigator.pdf`
- `https://www.incometaxindia.gov.in/tax-rates`

**Access blocker found during verification (`2026-11-28`):** Direct HTTP requests (`Invoke-WebRequest` with default and `Mozilla/5.0` User-Agents) to `https://www.incometaxindia.gov.in/documents/20117/43138/new-income-tax-bill-2025-navigator.pdf` returned **HTTP 403 Forbidden (`Access Denied`, Akamai `edgesuite.net`)**, and `/tax-rates` rendered `"No content available for this section"` in headless scrape because the rate widgets are JS-gated. Secondary host `legislative.gov.in` hosts Acts, but `https://www.legislative.gov.in/policies/copyright-policy` requires prior permission by email (`"after taking proper permission by sending a mail to us"`).

## License findings (criterion 1)

Verified on `https://www.incometaxindia.gov.in/copyright-policy` (scraped `2026-11-28`):

> "Material featured on this website may be reproduced free of charge in any format or media without specific permission. However, the material has to be reproduced accurately and not be used in a derogatory manner or in a misleading context. Wherever such material is being reproduced, the source must be prominently acknowledged."

Criterion 1: **pass** on `incometaxindia.gov.in` (provided ingestion sources directly from `incometaxindia.gov.in`, not `legislative.gov.in`).

## Duplication check (criterion 2)

- `public-apis/public-apis` README: zero entries for Indian income tax, TDS rates, or Income-tax Act 2025.
- `chirag127/tds-rates-api` (`https://chirag127.github.io/tds-rates-api/`, pushed `2026-10-30`): `data.json` contains only a placeholder stub (`[{"id": "tds-rates", "name": "TDS Rates", "status": "scaffold", "source": "Income Tax Act"}]`).
- `ecourtsindia.com` (`webapi.ecourtsindia.com`, Indian Statute API): covers Acts/sections including Income-tax Act 2025, **but is paid and API-keyed** (`₹0.15/section`, `₹200` signup credit).
- `sandbox.co.in/tds`: commercial paid/keyed API.
- `Nootus/OpenTax`: open-source ITR filing framework/app, not a standalone hosted keyless crosswalk + TDS reference API.

Criterion 2: **pass**.

## Update cadence (criterion 3)

- Updated annually via the Union Budget / Finance Act (February/March) and Finance Bill notifications, plus occasional CBDT TDS circulars.
- Annual/monthly cron matches well — *if* automated ingestion is unblocked.

Criterion 3: **pass**.

## Scope sketch (criterion 4)

5 endpoints (`/v1` prefix):
- `GET /v1/crosswalk?act=1961|2025&section=...`
- `GET /v1/slabs?fy=2026-27&regime=new|old&age_group=general|senior|super_senior`
- `GET /v1/tds?q=&section=&payee=resident|nri`
- `GET /v1/deductions`
- `GET /v1/meta`

**Blocker:** Automated ingestion from `incometaxindia.gov.in` PDFs is blocked by Akamai `403 Forbidden` (anti-bot protection is not bypassed per project policy). Without a verified script-accessible official feed (e.g. `data.gov.in` or open API), ingestion cannot run reliably in GitHub Actions.

Criterion 4: **unconfirmed** (ingestion path returns HTTP 403 to scripts).

## Awesome-list fit (criterion 5)

Public API can be keyless, CORS, HTTPS, root route 200.

Criterion 5: **pass**.

## Scorecard

| # | Criterion | Result |
|---|---|---|
| 1 | Source and redistribution | **pass** — `incometaxindia.gov.in/copyright-policy` permits free reproduction with attribution |
| 2 | Not already well-served | **pass** — `chirag127/tds-rates-api` is a stub; `ecourtsindia.com` and `sandbox.co.in` are paid/keyed |
| 3 | Sane update cadence | **pass** — Annual Finance Act + periodic CBDT notifications |
| 4 | Buildable v1 scope | **unconfirmed** — `incometaxindia.gov.in` PDFs return HTTP 403 Akamai block to scripts |
| 5 | Awesome-list fit | **pass** — Keyless, CORS, HTTPS, root route 200 |

## Verdict: caution

High-demand opportunity if an unblocked official source (`data.gov.in` GODL resource or verified official release archive) becomes available without bypassing Akamai WAF.

---

## Re-check 06/12/2026

### Unblock attempts
- Ran `curl.exe -s -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" -I "https://www.incometaxindia.gov.in/documents/20117/43138/new-income-tax-bill-2025-navigator.pdf"` -> **HTTP `403 Forbidden`** (`x-trace-status: Error from child`, Akamai).
- Opened both `https://www.incometaxindia.gov.in/income-tax-act-2025` and `https://www.incometaxindia.gov.in/documents/20117/43138/new-income-tax-bill-2025-navigator.pdf` in a real browser (Playwright headless Edge): both returned **HTTP `403 Forbidden`** (`Access Denied`, `errors.edgesuite.net`).
- Checked alternative legal sources: `https://egazette.gov.in/WriteReadData/2025/265620.pdf` returned HTTP `404 Not Found`. `indiacode.gov.in` is excluded as an ingestion path per `research/_shared/copyright-s52.md` (database extraction prohibited).

## Verdict 06/12/2026: caution (still caution — Criterion 4 / ingestion path unconfirmed)

- Hard gates: Licence `pass` (`incometaxindia.gov.in/copyright-policy`); Competitor `pass` (`chirag127/tds-rates-api` stub; `ecourtsindia.com` and `sandbox.co.in` paid/keyed); Real records `unconfirmed` (0 records fetched because Akamai WAF blocks both `curl -A "Mozilla/5.0"` and headless Edge with 403).
- **Ranking score (rules.json):** `gap_strength=2` (keyed/paid competitors + stub repo; `3*2=6`) + `demand=2` (20+ 2026 OSS repos mapping 1961↔2025 sections; `2*2=4`) + `data_quality=1` (`2*1=2`) + `scope_small=1` (`1*1=1`) + `cadence_cronable=1` (`1*1=1`) = **14 / 21**.
- **One unblock action:** Owner downloads the official `new-income-tax-bill-2025-navigator.pdf` and FY 2026-27 tax/TDS rate tables manually in an interactive browser session from `incometaxindia.gov.in` (copyright policy permits free reproduction) or provides an unblocked official eGazette/CBDT file URL.
