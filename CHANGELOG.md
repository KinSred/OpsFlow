# Changelog

All notable changes to **OpsFlow** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-17

### Added
- **Bilingual English / Vietnamese UI (`EN` / `VI`)**: Instant header switcher persisted in `localStorage`, translating navigation, dashboard KPIs, charts, wizard steps, mapping studio, exception explanations, modals, toasts, and exported CSV/XLSX report headers.
- **One-click Quick Demo Load**: Preloaded realistic multi-carrier dataset (GHN, GHTK, ViettelPost — 30 internal orders + carrier statements) plus individual carrier presets and downloadable `.csv` / `.xlsx` samples.
- **Enhanced Reconciliation Dashboard**: Real-time KPI cards, stacked match-rate distribution bar, per-carrier accuracy & financial variance comparison table, ranked discrepancy breakdown by category, and searchable/filterable reconciled shipment ledger.
- **Upgraded 4-Step Import & Mapping Wizard**: Side-by-side internal + carrier CSV/XLSX drag-and-drop uploads, UTF-8 BOM handling, conflict-free carrier header auto-inference (GHN, GHTK, ViettelPost, and English exports), editable tolerance thresholds, and Web Worker execution.
- **Expanded Reconciliation Engine**: Detects COD amount mismatch, net COD remittance shortfall, shipping fee variance (blocking vs. within tolerance), unexpected surcharges, billed weight variance (with kg-to-gram unit normalization), delivery status conflicts, missing orders in either dataset, duplicate rows, and conflicting/missing keys.
- **Exceptions Triage Workspace**: Filter by resolution status (`Open`, `Investigating`, `Resolved`), discrepancy category, carrier, and search query; bulk status updates; persisted audit notes per exception; and filtered CSV (UTF-8 BOM + formula-injection safe) & multi-sheet XLSX export.
- **Persisted Run History & Tolerance Rules**: Browser `localStorage` session history to compare, switch, or clear past runs alongside editable default tolerance thresholds.
- **Automated Testing & CI**: Vitest unit test suite covering normalization, column inference, reconciliation engine, demo presets, and report exports, plus GitHub Actions CI workflow (`.github/workflows/ci.yml`) and MIT `LICENSE`.

### Changed
- Redesigned UI with a high-contrast WCAG AA operational ledger palette (`#0F5E7A` accent on warm slate paper), responsive mobile drawer navigation, and Windows-safe Vietnamese typography (`Inter`, `Segoe UI`, `Noto Sans`, `JetBrains Mono`).
- Lazy-loaded SheetJS (`xlsx`) for report export and removed unused `framer-motion`, `@tanstack/react-table`, and Vite starter boilerplate files.
