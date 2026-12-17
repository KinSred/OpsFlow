[English](README.md) | [Tiếng Việt](README.vi.md)

# EzRecon
*(Part of the [EzManager](https://ezmanager.info.vn/) Ecosystem · formerly OpsFlow)*

[![Version](https://img.shields.io/badge/version-v1.2.0-4338ca)](CHANGELOG.md)
[![Ecosystem](https://img.shields.io/badge/EzManager-Ecosystem-1d4ed8)](https://ezmanager.info.vn/)
[![Live Demo](https://img.shields.io/badge/live%20demo-GitHub%20Pages-0284c7)](https://kinsred.github.io/ez-recon/)
[![License: MIT](https://img.shields.io/badge/license-MIT-047857)](LICENSE)
[![React 19 + TypeScript](https://img.shields.io/badge/React%2019-TypeScript%206-1d4ed8)](frontend/package.json)
[![Vite 8.4](https://img.shields.io/badge/Vite-8.4-646cff)](frontend/vite.config.ts)
[![CI](https://github.com/KinSred/ez-recon/actions/workflows/ci.yml/badge.svg)](https://github.com/KinSred/ez-recon/actions/workflows/ci.yml)

Browser-local logistics and COD reconciliation workbench for e-commerce operations teams.

**Try the live browser demo:** [https://kinsred.github.io/ez-recon/](https://kinsred.github.io/ez-recon/) (runs completely in your browser; files never leave your device).

Upload internal order exports alongside one or more carrier statements from **GHN**, **GHTK**, **ViettelPost**, **J&T Express**, or **SPX Express** in `.csv` or `.xlsx` format. **EzRecon** skips carrier banner rows automatically, infers Vietnamese and English columns, reconciles COD amounts, remittances, shipping fees, surcharges, billed weights, delivery dates, and statuses inside a Web Worker, persists sessions and mapping profiles in IndexedDB, drafts carrier dispute claims in one click, and exports formula-safe CSV and styled multi-sheet ExcelJS `.xlsx` reports in English or Vietnamese (`EN | VI`).

![EzRecon reconciliation overview dashboard in English](docs/screenshots/dashboard-en.png)

## Key Features

- **Zero-CVE ExcelJS & Web Worker pipeline**: Parses `.csv` and `.xlsx` files up to 15 MB off the main thread using PapaParse and `exceljs` (`0 High / 0 Critical` vulnerabilities under `npm audit --audit-level=high`). Legacy binary `.xls` (Excel 97-2003) files are blocked with a clear security prompt recommending `.xlsx` or `.csv`. Files never leave your browser.
- **Auto header-row detection & multi-sheet support**: Scans up to the first 20 rows of `.xlsx` and `.csv` statements via `detectHeaderRow()` to skip Vietnamese carrier report banners automatically, and lets operators switch worksheets or override the header row in the Wizard.
- **Multi-file carrier batch upload (5 Vietnamese carriers)**: Queue, map, and merge multiple carrier files from **GHN**, **GHTK**, **ViettelPost**, **J&T Express (`JT`)**, and **SPX Express (`SPX`)** in one reconciliation run, with expanded header aliases for Sapo, KiotViet, Haravan, and Shopee exports.
- **Instant bilingual UI (`EN | VI`) & 5-carrier demo**: Switches every route, KPI card, chart, wizard step, mapping dropdown, exception explanation, claim draft, toast, and exported report header between English and Vietnamese (`ezrecon:locale:v1`, with fallback read from legacy `opsflow:locale:v1`). Includes a one-click 5-carrier preset (`40` internal orders + `2` carrier-only rows = `42` reconciled records: `18` exact, `3` within tolerance isolated, `21` exception orders / `22` blocking exceptions) and 7 downloadable sample files in `frontend/public/samples/`.
- **Accounting-accurate reconciliation engine**: Tracks signed variances (`carrier - internal`: negative = shortfall / carrier owes merchant, positive = excess / overbilled), isolates within-tolerance items (`isWithinTolerance: true`) from blocking exception counts and financial KPIs, separates `COD_REMITTANCE_MISMATCH` from `COD_MISMATCH` to avoid double-counting, compares internal surcharges, normalizes `kg`/`g` weights and multi-format dates (`DD/MM/YYYY`, `YYYY-MM-DD`, ISO, Excel serial) for active `DELIVERY_DATE_MISMATCH` detection, and flags missing or duplicate orders.
- **IndexedDB persistence & Saved Mapping Profiles**: Stores up to 30 reconciliation runs, triage notes, custom tolerance rules, and reusable Saved Mapping Profiles (`save`, `apply`, `delete`) in IndexedDB (`opsflow-db`, preserved for existing browser data) with automatic migration from legacy v1.0 `localStorage` sessions (`opsflow:sessions:v1`) and explicit localized warnings if browser storage fails.
- **Exceptions triage, pagination, 1-click Claim Draft & styled ExcelJS export**: Paginates Dashboard Orders Ledger and Exceptions tables (`25 / 50 / 100` rows/page), toggles optional within-tolerance notes without inflating blocking counts, copies carrier-grouped bilingual dispute claim text in one click, and exports UTF-8 BOM formula-safe CSV or lazy-loaded styled 3-sheet ExcelJS `.xlsx` reports (`Summary`, `Exceptions`, `All Orders` with `#4338CA` headers, frozen panes, auto-filters, and VND / signed `+/-` formatting).

## Screenshots

| Reconciliation overview (Vietnamese) | Multi-carrier mapping & header detection |
| --- | --- |
| ![EzRecon Vietnamese dashboard](docs/screenshots/dashboard-vi.png) | ![EzRecon multi-carrier column mapping studio](docs/screenshots/wizard-mapping.png) |

| Exceptions triage workspace & signed deltas | 1-click Carrier Dispute Claim Draft |
| --- | --- |
| ![EzRecon exceptions triage workspace](docs/screenshots/exceptions-triage.png) | ![EzRecon carrier dispute claim draft modal](docs/screenshots/claim-draft.png) |

## Architecture Overview

```mermaid
flowchart LR
    Files["Internal File + Multi-Carrier Batch (CSV / XLSX) or 5-Carrier Demo"] --> Worker["Web Worker Parser (PapaParse + ExcelJS, Legacy .xls Guard)"]
    Worker --> Detect["Sheet Selector & Auto Header-Row Detection (First 20 Rows)"]
    Detect --> Mapper["Heuristic Column Inference & Saved Mapping Profiles (GHN/GHTK/VTP/JT/SPX)"]
    Mapper --> Norm["Normalization Engine (Tracking, VND, Weight g/kg, Multi-Format Dates, Status)"]
    Norm --> Recon["Reconciliation Engine (Signed COD/Remit/Fee, Surcharge, Delivery Date, Tolerance Isolation)"]
    Recon --> Store["Zustand Store & IndexedDB opsflow-db (30 Runs, Triage Notes, Profiles, Rules)"]
    Store --> Views["Bilingual UI + Pagination (Dashboard, Wizard, Exceptions, History & Rules)"]
    Store --> Export["Claim Draft Generator + Formula-Safe CSV + Styled 3-Sheet ExcelJS XLSX"]
```

## Quick Start

### Try Online (No Install)

Open the static GitHub Pages deployment directly at [https://kinsred.github.io/ez-recon/](https://kinsred.github.io/ez-recon/).

### Prerequisites (Local Development)

- Node.js `22+` (tested on Node `24`)
- npm `10+`

### Install and run locally

```bash
git clone https://github.com/KinSred/ez-recon.git
cd ez-recon
cd frontend
npm install
cd ..
npm run dev
```

Open `http://localhost:5173` in your browser.

To build and preview the production bundle locally:

```bash
npm run build
npm run preview
```

To build for a subpath deployment such as GitHub Pages:

```bash
VITE_BASE_PATH=/ez-recon/ VITE_SITE_URL=https://kinsred.github.io/ez-recon npm run build
```

### Try a reconciliation run in 30 seconds

1. **Instant 5-carrier demo**: On `/`, click **All 5 carriers (40 orders)** (or a single preset for GHN, GHTK, ViettelPost, J&T Express, or SPX Express) to load Dashboard KPIs, signed carrier nets, and Exceptions immediately.
2. **Multi-carrier batch upload walkthrough**: Open **New reconciliation** (`/wizard`), download the bundled samples (`internal_data_sample.xlsx` plus `ghn_statement.csv`, `viettelpost_statement.xlsx`, `jt_statement.csv`, and `spx_statement.csv`), drop multiple carrier statements at once, inspect auto-detected Row 5 headers and 2-sheet switching on `viettelpost_statement.xlsx`, save a Mapping Profile, and run the Web Worker merge.
3. **Triage, claim & export**: Open **Exceptions** (`/exceptions`), inspect signed variances and optional tolerance notes, update triage statuses (`Open` / `Investigating` / `Resolved`) with persisted audit notes, click **Claim draft** to copy a carrier-grouped dispute email, and export filtered CSV or styled ExcelJS `.xlsx` reports.

## Default Reconciliation Rules & Configuration

EzRecon runs client-side with zero required backend services or environment variables. Default tolerance thresholds live in [`frontend/src/domain/reconciliation/engine.ts`](frontend/src/domain/reconciliation/engine.ts) and can be edited in **History & Rules** (`/history`) or per run in the Wizard (`/wizard`).

### Default tolerance thresholds

| Rule | Default value | Behavior |
| --- | --- | --- |
| `cod` | `0 VND` | Exact match required on collected COD amount and net remittance (`totalRemittanceVariance` tracked separately) |
| `shippingFee` | `5,000 VND` | Differences within threshold log an isolated tolerance note; higher deltas flag a blocking fee exception |
| `surcharge` | `0 VND` | Compares carrier surcharge against `internalRow.surcharge` and flags variances |
| `weightGrams` / `weightPercent` | `100 g` / `5%` | Flags billed weight variance after normalizing `kg` and `g` units |
| `deliveryDateDays` | `1 day` | Normalizes `DD/MM/YYYY`, `YYYY-MM-DD`, ISO, and Excel dates and flags `DELIVERY_DATE_MISMATCH` beyond allowed days |

### Browser storage architecture

| Store / Key | Purpose |
| --- | --- |
| IndexedDB `opsflow-db` (`kv` store) | Persists up to 30 reconciliation runs, active run selection, triage notes, default tolerance rules, and Saved Mapping Profiles (name retained for seamless upgrade compatibility) |
| `localStorage` `ezrecon:locale:v1` | Persisted UI language preference (`en` or `vi`), with automatic fallback read from legacy `opsflow:locale:v1` |
| `localStorage` `opsflow:sessions:v1` | Legacy v1.0 key automatically migrated into IndexedDB `opsflow-db` on first load |

## Testing & Quality Gates

GitHub Actions CI (`.github/workflows/ci.yml`) runs security auditing, linting, strict typechecking, unit tests, and production builds on every push and pull request. `.github/workflows/pages.yml` builds with `VITE_BASE_PATH=/ez-recon/` and deploys to GitHub Pages.

Run all checks locally from the repository root (`package.json`) or inside `frontend/`:

```bash
npm --prefix frontend audit --audit-level=high  # 0 High / 0 Critical CVEs
npm run lint                                    # Oxlint across frontend source files
npm run typecheck                               # Strict TypeScript build check (tsc -b)
npm run test                                    # Vitest unit suite (7 test files, 43 tests)
npm run build                                   # TypeScript check + Vite production bundle
```

Run lint, typecheck, unit tests, and build together:

```bash
npm run check
```

Regenerate all 7 deterministic carrier sample files in `frontend/public/samples/` using ExcelJS:

```bash
npm run samples
```

## Project Structure

```text
ez-recon/
├── .github/
│   ├── ISSUE_TEMPLATE/           # Bug report & feature request templates
│   ├── workflows/
│   │   ├── ci.yml                # GitHub Actions CI (Node 24: audit, lint, typecheck, test, build)
│   │   └── pages.yml             # Automated GitHub Pages build & deployment (/ez-recon/)
│   ├── dependabot.yml            # Grouped weekly npm & GitHub Actions dependency updates
│   └── pull_request_template.md
├── docs/
│   └── screenshots/              # Verified desktop EN & VI screenshots (EzRecon R1 Deep Indigo)
├── frontend/
│   ├── public/
│   │   ├── 404.html              # GitHub Pages SPA deep-route redirect
│   │   ├── manifest.webmanifest  # PWA manifest, favicons, app icons & 1200x630 OG card
│   │   └── samples/              # 7 bundled samples (internal + GHN/GHTK/VTP/JT/SPX/combined)
│   ├── scripts/                  # Deterministic ExcelJS sample generator (generate-samples.mjs)
│   └── src/
│       ├── components/           # Layout (sidebar, topbar, quick search), pagination, batch upload, UI
│       ├── domain/
│       │   ├── demo/             # Built-in 5-carrier and single-carrier demo datasets
│       │   ├── export/           # Formula-safe CSV, styled ExcelJS XLSX & Claim Draft generator
│       │   ├── import/           # ExcelJS/CSV parser, header detection, carrier aliases & normalization
│       │   └── reconciliation/   # Signed-variance, tolerance-isolated, delivery-date & duplicate engine
│       ├── i18n/                 # Typed EN & VI translations (en.ts, vi.ts, useI18n.ts)
│       ├── pages/                # Dashboard, Wizard, Exceptions, and History & Rules
│       ├── store/                # Zustand state, IndexedDB opsflow-db & Saved Mapping Profiles
│       └── workers/              # Off-main-thread multi-file CSV/XLSX import Web Worker
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json                  # Root script runner forwarding to frontend/
├── README.md
└── README.vi.md
```

## Privacy & Data Handling

- **Local-only processing**: Statement parsing, header detection, column matching, reconciliation, claim drafting, and ExcelJS/CSV generation execute completely inside your browser. No order data, recipient names, or financial amounts are transmitted to any server.
- **Spreadsheet security & export hardening**: EzRecon uses zero-CVE `exceljs` instead of `xlsx`, blocks legacy binary `.xls` files, prepends a UTF-8 BOM to CSV files for clean Vietnamese display in Microsoft Excel, and neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`) across CSV and XLSX cells.
- **Shared workstation hygiene**: Run history, triage notes, and saved mapping profiles live locally in browser IndexedDB (`opsflow-db`). Use **Clear history** on `/history` after auditing sensitive statements on a shared computer.

## Contributing & License

Contributions are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request, and check [`CHANGELOG.md`](CHANGELOG.md) for release notes.

Licensed under the [MIT License](LICENSE).

## EzManager Ecosystem

| Product | Description | Link |
| --- | --- | --- |
| **EzManager Hub** | Official software suite portal & product overview | [ezmanager.info.vn](https://ezmanager.info.vn/) |
| **EzResort** | Resort, hotel & hospitality operations platform | [ezresort.info.vn](https://ezresort.info.vn/) |
| **EzPOS** | Offline-first point-of-sale desktop application | [github.com/KinSred/ezpos-app](https://github.com/KinSred/ezpos-app) |
| **EzArrivals** | Airport arrival & flight tracking utility | [arrivals.io.vn](https://arrivals.io.vn/) |
| **EzDistribution** | B2B wholesale & warehouse operations | EzManager Ecosystem (direct onboarding) |
| **EzBook** | Venue & court booking operations platform | [github.com/KinSred/ez-book](https://github.com/KinSred/ez-book) |
| **EzRecon** | Browser-local logistics & COD reconciliation workbench *(this repository)* | [github.com/KinSred/ez-recon](https://github.com/KinSred/ez-recon) · [Live Demo](https://kinsred.github.io/ez-recon/) |
| **EzQuant** | Algorithmic trading engine, backtesting lab & risk terminal | [github.com/KinSred/ez-quant](https://github.com/KinSred/ez-quant) |
