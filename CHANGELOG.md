# Changelog

All notable changes to **OpsFlow** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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

[1.0.0]: https://github.com/KinSred/OpsFlow/releases/tag/v1.0.0
