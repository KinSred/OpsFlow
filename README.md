[English](README.md) | [Tiếng Việt](README.vi.md)

# OpsFlow

[![Version](https://img.shields.io/badge/version-v1.0.0-0f5e7a)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-047857)](LICENSE)
[![React 19 + TypeScript](https://img.shields.io/badge/React%2019-TypeScript%206-1d4ed8)](frontend/package.json)
[![Vite 8](https://img.shields.io/badge/Vite-8.2-646cff)](frontend/vite.config.ts)
[![CI](https://github.com/KinSred/OpsFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/KinSred/OpsFlow/actions/workflows/ci.yml)

Browser-local logistics and COD reconciliation workbench for e-commerce operations teams.

Upload internal order exports alongside carrier statements from GHN, GHTK, or ViettelPost in CSV or XLSX format. OpsFlow infers column headers automatically, reconciles COD amounts, shipping fees, surcharges, billed weights, and delivery statuses inside a Web Worker, tracks exception triage notes locally, and exports clean CSV and multi-sheet XLSX reports in English or Vietnamese (`EN | VI`).

![OpsFlow reconciliation overview dashboard in English](docs/screenshots/dashboard-en.png)

## Key Features

- **Browser-local Web Worker pipeline**: Parses CSV and XLSX statements up to 15 MB off the main thread with UTF-8 BOM support. Files stay on your device and are never uploaded to a remote server.
- **Instant bilingual UI (`EN | VI`)**: Switches every route, KPI card, chart, wizard step, mapping dropdown, exception explanation, audit note modal, toast, and exported CSV/XLSX header between English and Vietnamese (`localStorage` key `opsflow:locale:v1`).
- **One-click demo presets and bundled carrier samples**: Loads a 3-carrier dataset (30 internal orders across GHN, GHTK, and ViettelPost plus 2 carrier-only rows, yielding 32 reconciled records and 18 exceptions) or individual carrier presets immediately, with 5 downloadable `.csv` and `.xlsx` files in `frontend/public/samples/`.
- **4-step import and column mapping wizard**: Pairs drag-and-drop internal and carrier statement uploads with conflict-free Vietnamese/English header inference, sample value previews, editable tolerance thresholds, and Web Worker reconciliation.
- **Multi-rule COD and logistics reconciliation engine**: Detects COD amount mismatches, net COD remittance shortfalls, shipping fee variances (blocking vs. within tolerance), unexpected surcharges, billed weight variances (with kg-to-gram normalization), delivery status conflicts, missing orders on either side, duplicate rows, and missing or conflicting match keys.
- **Exceptions triage workspace and clean exports**: Filters exceptions by resolution status (`Open`, `Investigating`, `Resolved`), discrepancy category, carrier, or search query (`Ctrl+K` global search included). Supports bulk status updates, persisted audit notes per issue, formula-injection-safe UTF-8 BOM CSV exports, and lazy-loaded multi-sheet XLSX reports (`Summary`, `Exceptions`, `All Orders`).

## Screenshots

| Reconciliation overview (Vietnamese) | Carrier column mapping studio |
| --- | --- |
| ![OpsFlow Vietnamese dashboard](docs/screenshots/dashboard-vi.png) | ![Carrier column mapping studio](docs/screenshots/wizard-mapping.png) |

| Exceptions triage workspace & audit notes |
| --- |
| ![Exceptions triage workspace](docs/screenshots/exceptions-triage.png) |

## Architecture Overview

```mermaid
flowchart LR
    Files["Internal & Carrier Files (CSV / XLSX) or Quick Demo Presets"] --> Worker["Web Worker Parser (PapaParse + SheetJS, UTF-8 BOM safe)"]
    Worker --> Mapper["Heuristic Column Inference (GHN / GHTK / ViettelPost / EN)"]
    Mapper --> Norm["Normalization Engine (Tracking, VND Currency, Weight g/kg, Status)"]
    Norm --> Recon["Reconciliation Engine (COD, Fees, Surcharges, Weight, Status, Duplicates)"]
    Recon --> Store["Zustand Store & localStorage (Run History + Triage Notes + Rules)"]
    Store --> Views["Bilingual UI (Dashboard, Wizard, Exceptions, History & Rules)"]
    Store --> Export["Report Exporter (Safe UTF-8 CSV + Lazy Multi-Sheet XLSX)"]
```

## Quick Start

### Prerequisites

- Node.js `22+` (tested on Node `24`)
- npm `10+`

### Install and run

```bash
git clone https://github.com/KinSred/OpsFlow.git
cd OpsFlow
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

### Try a reconciliation run in 30 seconds

1. **Instant demo**: On `/`, click **All 3 carriers (30 orders)** (or a single carrier preset for GHN, GHTK, or ViettelPost) to populate the Dashboard and Exceptions workspace immediately.
2. **File upload walkthrough**: Open **New reconciliation** (`/wizard`), download the bundled sample files (`internal_data_sample.xlsx` plus `ghn_statement.csv`, `ghtk_statement.csv`, or `viettelpost_statement.xlsx`), upload both sides, verify the auto-mapped columns, and run the reconciliation.
3. **Triage and export**: Open **Exceptions** (`/exceptions`), filter by discrepancy type or carrier, update statuses (`Open` / `Investigating` / `Resolved`), save investigation notes, and export a filtered CSV or multi-sheet XLSX report.

## Default Reconciliation Rules & Configuration

OpsFlow runs client-side with zero required backend services or environment variables. Default tolerance thresholds are defined in [`frontend/src/domain/reconciliation/engine.ts`](frontend/src/domain/reconciliation/engine.ts) and can be customized directly in **History & Rules** (`/history`) or per run in the Wizard (`/wizard`).

### Default tolerance thresholds

| Rule | Default value | Behavior |
| --- | --- | --- |
| `cod` | `0 VND` | Exact match required on collected COD amount and net remittance |
| `shippingFee` | `5,000 VND` | Differences within threshold mark as matched within tolerance; higher deltas flag a fee exception |
| `surcharge` | `0 VND` | Any unrecorded or mismatched carrier surcharge flags an exception |
| `weightGrams` / `weightPercent` | `100 g` / `5%` | Flags billed weight variance after normalizing `kg` and `g` units |
| `deliveryDateDays` | `1 day` | Allowed calendar-day spread on delivery timestamps |

### Browser storage keys

| `localStorage` key | Purpose |
| --- | --- |
| `opsflow:locale:v1` | Persisted UI language preference (`en` or `vi`) |
| `opsflow:sessions:v1` | Persisted reconciliation run history (up to 15 runs), triage notes, and custom default tolerance rules |

## Testing & Quality Gates

All verification scripts can be executed from the repository root (`package.json`) or inside `frontend/`:

```bash
npm run lint       # Oxlint across frontend source files
npm run typecheck  # Strict TypeScript build check (tsc -b)
npm run test       # Vitest unit suite (5 test files, 26 tests)
npm run build      # TypeScript check + Vite production bundle
```

Run all four gates together:

```bash
npm run check
```

Regenerate the deterministic carrier sample files in `frontend/public/samples/`:

```bash
npm run samples
```

## Project Structure

```text
OpsFlow/
├── .github/workflows/ci.yml      # GitHub Actions CI (Node 24: lint, typecheck, test, build)
├── docs/
│   └── screenshots/              # Verified desktop EN & VI screenshots
├── frontend/
│   ├── public/samples/           # Bundled internal and GHN/GHTK/ViettelPost sample files
│   ├── scripts/                  # Deterministic sample generator (generate-samples.mjs)
│   └── src/
│       ├── components/           # Layout (sticky sidebar, topbar, quick search) & UI primitives
│       ├── domain/
│       │   ├── demo/             # Built-in 3-carrier and per-carrier demo datasets
│       │   ├── export/           # Formula-safe CSV & lazy multi-sheet XLSX exporter
│       │   ├── import/           # Parser, Vietnamese/English header inference & normalization
│       │   └── reconciliation/   # Multi-rule COD, fee, weight, status & duplicate engine
│       ├── i18n/                 # Typed EN & VI translations (en.ts, vi.ts, useI18n.ts)
│       ├── pages/                # Dashboard, Wizard, Exceptions, and History & Rules
│       ├── store/                # Zustand state & localStorage session persistence
│       └── workers/              # Off-main-thread CSV/XLSX import Web Worker
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json                  # Root script runner forwarding to frontend/
├── README.md
└── README.vi.md
```

## Privacy & Data Handling

- **Local-only processing**: Statement parsing, column matching, reconciliation, and XLSX/CSV generation execute completely inside your browser. No order data, recipient names, or financial amounts are transmitted to any backend.
- **Spreadsheet export hardening**: CSV exports prepend a UTF-8 BOM for clean Vietnamese rendering in Microsoft Excel and neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).
- **Shared workstation hygiene**: Run history and triage notes are stored in browser `localStorage` (`opsflow:sessions:v1`). Use **Clear history** on `/history` after auditing sensitive statements on a shared computer.

## Contributing & License

Contributions are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request, and check [`CHANGELOG.md`](CHANGELOG.md) for release notes.

Licensed under the [MIT License](LICENSE).
