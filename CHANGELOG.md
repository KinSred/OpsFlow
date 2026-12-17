# Changelog

All notable changes to **EzRecon** (formerly OpsFlow) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-17

### Changed
- **EzRecon Brand Identity (Brand Kit R1 — Twin-Stream Match `#4338CA`)**: Rebranded `OpsFlow` to **EzRecon** (`KinSred/ez-recon`) within the EzManager ecosystem, updating the primary Deep Indigo palette (`#4338CA`), inline Twin-Stream Match sidebar mark, PWA manifest, complete favicon/icon suite, 1200×630 Open Graph / Twitter card, WebApplication JSON-LD (retaining `alternateName: "OpsFlow"`), ExcelJS workbook headers (`#4338CA`) and export filenames (`EzRecon_*`), and localized sidebar version footer (`v1.2.0 · MIT`).
- **Repository, Packaging & GitHub Pages Alignment**: Renamed root and frontend packages to `ez-recon` and `ez-recon-web` (`1.2.0`), updated `.github/workflows/pages.yml` and `frontend/vite.config.ts` to deploy at `https://kinsred.github.io/ez-recon` (`VITE_BASE_PATH=/ez-recon/`), updated `frontend/public/404.html`, `CONTRIBUTING.md`, `LICENSE`, GitHub issue templates, and regenerated bundled sample workbooks with `EzRecon` metadata and `#4338CA` header fill.
- **Backward-Compatible Browser Persistence**: Switched UI locale storage to `ezrecon:locale:v1` with automatic fallback read from legacy `opsflow:locale:v1`, while retaining IndexedDB `opsflow-db` and automatic migration from legacy `opsflow:sessions:v1` so existing users keep all runs, triage notes, rules, and mapping profiles.
- **Bilingual Documentation & Verified R1 Screenshots**: Updated `README.md` (EN) and `README.vi.md` (VI) with 100% structural parity, EzManager Ecosystem table, and 5 refreshed `1440×900` screenshots showcasing the EzRecon R1 Deep Indigo UI.

### Maintenance
- **Grouped Dependabot Updates & Asset Cleanup**: Grouped weekly `npm` minor/patch (`open-pull-requests-limit: 3`) and `github-actions` (`open-pull-requests-limit: 2`) updates in `.github/dependabot.yml`, and removed unused `frontend/public/logo-mark.svg`.

## [1.1.0] - 2026-12-17

### Security
- **Zero-CVE Dependency Migration**: Removed unfixable `xlsx@0.18.5` (`GHSA-4r6h-8v6p-xvw6`, `GHSA-5pgg-2g8v-p4x9`), plus unused `postcss` and `autoprefixer`; migrated spreadsheet parsing and export to `exceljs` with safe `unzipper@^0.12.5` override, upgraded `vite` (`^8.4.4`) and `react-router-dom` (`^7.18.8`), and added `npm audit --audit-level=high` to CI (**0 High / 0 Critical vulnerabilities**).
- **Legacy `.xls` Guardrail**: Blocked legacy binary `.xls` (Excel 97–2003) uploads with a clear bilingual error directing users to `.xlsx` or `.csv`.

### Added
- **Auto Header-Row Detection & Multi-Sheet Selection**: Added `detectHeaderRow()` scanning up to the first 20 rows of `.xlsx` and `.csv` statements to skip Vietnamese carrier title/banner rows automatically, plus worksheet and header-row selectors in the Wizard. Updated `viettelpost_statement.xlsx` with realistic banner rows and 2 sheets.
- **Multi-File Carrier Batch Upload**: Upgraded Wizard Step 1, Step 3, and the Web Worker to queue, map, and merge multiple carrier statements (`GHN`, `GHTK`, `ViettelPost`, `J&T Express`, `SPX Express`) in a single reconciliation run.
- **J&T Express (`JT`) & SPX Express (`SPX`) Support**: Added carrier normalization, WCAG AA badges, column aliases (plus Sapo, KiotViet, Haravan, and Shopee headers), downloadable `.csv` samples, and expanded the built-in multi-carrier demo to 5 carriers (40 internal orders + 2 carrier-only rows = 42 records).
- **IndexedDB Session Store & Saved Mapping Profiles**: Migrated persisted runs from 5 MB `localStorage` to high-capacity IndexedDB (`opsflow-db`) with automatic migration of legacy v1.0 sessions, explicit localized toast warnings on storage failures, and reusable Saved Mapping Profiles (`save`, `apply`, `delete`).
- **Delivery Date Rule (`deliveryDateDays`)**: Added multi-format date normalization (`DD/MM/YYYY`, `YYYY-MM-DD`, ISO, Excel Date/serial), added `delivery_date` and `surcharge` fields to the internal shipment schema, and activated `DELIVERY_DATE_MISMATCH` detection with configurable tolerance in Wizard and History.
- **1-Click Carrier Dispute Claim Generator**: Added a Claim Draft modal on the Exceptions page generating bilingual (EN/VI) carrier-grouped dispute summaries with total exposure and waybill details ready to copy into emails or carrier tickets.
- **Styled ExcelJS Multi-Sheet Export**: Upgraded `.xlsx` exports to lazy-loaded `exceljs` with bold `#0F5E7A` headers, frozen header rows, auto-filters, auto-fitted columns, VND / signed `+/-` currency number formats, and formula-injection sanitization.
- **Table Pagination**: Added `25 / 50 / 100` rows-per-page pagination on Dashboard Orders Ledger and Exceptions tables.
- **GitHub Pages Live Demo & Repo Hygiene**: Configured dynamic `VITE_BASE_PATH` in Vite, `BrowserRouter basename`, `404.html` SPA deep-route redirect, `.github/workflows/pages.yml`, GitHub issue/PR templates, and `.github/dependabot.yml`; removed legacy portfolio milestone reports.
- **Bilingual `v1.1.0` Documentation & Verified Screenshots**: Synced `README.md` (EN) and `README.vi.md` (VI) to 100% `v1.1.0` parity with GitHub Pages live demo links, updated Mermaid architecture diagram, IndexedDB & ExcelJS specs, and 5 refreshed screenshots under `docs/screenshots/` (including `claim-draft.png`).

### Fixed
- **Within-Tolerance Isolation**: Isolated non-blocking within-tolerance notes (`isWithinTolerance: true`, `severity: "low"`) from `totalIssues`, `resolutionCounts`, Sidebar badges, and `totalFinancialVariance`, tracking `toleranceIssueCount` and `toleranceVariance` separately with an optional Exceptions toggle.
- **Signed Financial Variance & Remittance Separation**: Added `signedDifference` (`carrier - internal`: negative = shortfall / carrier owes merchant, positive = excess / overbilled) across engine, UI, and exports, and separated `COD_REMITTANCE_MISMATCH` into `totalRemittanceVariance` so `totalCodVariance` never double-counts COD mismatches on the same order.
- **Internal Surcharge Support**: Updated `SURCHARGE_MISMATCH` to compare against `internalRow.surcharge` instead of hardcoding `0`.

## [1.0.0] - 2026-12-17

### Added
- **Bilingual English / Vietnamese UI (`EN | VI`)**: Added an instant header language switcher persisted in `localStorage` (`opsflow:locale:v1`), translating navigation, dashboard KPIs, charts, wizard steps, column mapping, exception explanations, audit note modals, toasts, and exported CSV/XLSX headers and localized values.
- **One-Click Quick Demo Load and Carrier Samples**: Added a built-in 3-carrier dataset (30 internal orders across GHN, GHTK, and ViettelPost plus 2 carrier-only rows = 32 records, 18 exceptions), single-carrier presets, and 5 deterministic downloadable `.csv` and `.xlsx` files under `frontend/public/samples/`.
- **Reconciliation Dashboard**: Added live KPI cards, a stacked match-rate distribution bar, a clickable per-carrier accuracy and financial variance comparison table, ranked discrepancy bars by category, a searchable/filterable shipment ledger, and a `Ctrl+K` quick search modal.
- **4-Step Import and Mapping Wizard**: Added dual drag-and-drop internal and carrier CSV/XLSX upload (up to 15 MB, UTF-8 BOM safe), conflict-free Vietnamese/English header auto-inference (GHN, GHTK, ViettelPost, and English exports), editable tolerance thresholds, data previews, and Web Worker execution.
- **Expanded Reconciliation Engine**: Added detection for COD amount mismatches, net COD remittance shortfalls, shipping fee variances (blocking vs. within tolerance), unexpected surcharges, billed weight variances (with `kg`-to-`g` normalization), delivery status conflicts, missing orders on either side, duplicate rows, and missing or conflicting match keys.
- **Exceptions Triage Workspace**: Added status tabs (`Open`, `Investigating`, `Resolved`), discrepancy category and carrier filters, search, bulk status updates, persisted audit notes per exception, formula-injection-safe UTF-8 BOM CSV export, and lazy-loaded multi-sheet XLSX export (`Summary`, `Exceptions`, `All Orders`).
- **Persisted Run History and Tolerance Rules**: Added `localStorage` session history (`opsflow:sessions:v1`, up to 15 runs) to compare, switch, delete, or clear runs alongside configurable default tolerance rules.
- **Bilingual Documentation, Testing, and CI**: Added matched English (`README.md`) and Vietnamese (`README.vi.md`) documentation with verified desktop screenshots in `docs/screenshots/`, Vitest unit test coverage (26 tests across 5 files), GitHub Actions CI (`.github/workflows/ci.yml`), `CONTRIBUTING.md`, root `package.json`, and MIT `LICENSE`.

### Changed
- Redesigned the interface with a high-contrast WCAG AA operational ledger palette (`#0F5E7A` accent on warm slate paper), sticky full-height desktop sidebar, accessible mobile drawer navigation, and Windows-safe Vietnamese typography (`Inter`, `Segoe UI`, `Noto Sans`, `JetBrains Mono`).
- Lazy-loaded SheetJS (`xlsx`) for report generation and removed unused `framer-motion`, `@tanstack/react-table`, and Vite starter boilerplate files.

### Fixed
- Fixed Vietnamese `đ`/`Đ` diacritic handling and UTF-8 BOM parsing during carrier header inference.
- Fixed localization of canonical status diffs, tolerance labels, severity/field labels, and missing values (`—`) in both the Exceptions UI and CSV/XLSX exports.
- Allowed any non-negative integer tolerance value (`step={1}`) in Wizard and History rule forms.

[1.2.0]: https://github.com/KinSred/ez-recon/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/KinSred/ez-recon/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/KinSred/ez-recon/releases/tag/v1.0.0
