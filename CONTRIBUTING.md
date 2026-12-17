# Contributing to EzRecon

Thank you for your interest in contributing to **EzRecon** (`KinSred/ez-recon`)!

## Development Setup

Requirements:
- Node.js 22+ (tested on Node 24)
- npm 10+

Install dependencies and start the development server:

```bash
cd frontend
npm install
npm run dev
```

Or run scripts directly from the repository root:

```bash
npm run dev
```

## Quality Checks

Before opening a pull request, please ensure all verification gates pass locally:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

You can also run all four checks together:

```bash
npm run check
```

## Regenerating Bundled Sample Files

Sample carrier statements in `frontend/public/samples/` are generated deterministically:

```bash
npm run samples
```

## Guidelines

- **Browser-local privacy**: Reconciliation logic must run entirely in the browser (Web Worker + client state) without uploading user statements to third-party servers.
- **Bilingual UI parity**: Any user-facing copy added to `frontend/src/i18n/en.ts` must also be translated in `frontend/src/i18n/vi.ts` (enforced by TypeScript's `Translations` interface).
- **Domain tests**: Add or update Vitest specs under `frontend/src/domain/**/__tests__/` when changing normalization, column inference, reconciliation rules, or report exports.
- **Keep PRs focused**: Prefer small, reviewable pull requests with a clear summary of changes and screenshots for UI updates.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
