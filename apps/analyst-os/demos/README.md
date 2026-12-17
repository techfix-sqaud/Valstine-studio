# demos/

Sample content and fixtures for analyst-os, kept separate from `src/` on purpose.
Nothing in this folder is required to build or run the app. There are two distinct
consumption modes — know which one you're touching before adding to it:

## 1. Shippable "demo data" content

- `usage-dashboard/` — sample usage-analytics data shaped to match the real
  `GET /api/app/analytics/usage` response contract. The Usage Dashboard's
  Live/Demo toggle reads this when the user explicitly switches to Demo mode,
  or automatically when there's no real query history yet. This ships in the
  production bundle (it's a real, user-facing feature), but it is only ever
  imported from the one demo-mode branch in `ValstineUsageDashboard.tsx` —
  never required unconditionally.
- `roadmap-placeholders/` — copy/example content for the not-yet-built
  "Data Science OS" pillars (AI Copilot, ML Workspace, Governance, etc.).
  Loaded only when a user clicks a roadmap nav item, via
  `src/lib/roadmap-content.ts`.
- `polyglot/` — fixture data for the live "Polyglot Notebook" pillar
  (`schema-browser-sample.json`, `sql-results-sample.json`,
  `lineage-sample.json`, `ai-diagnostics-sample.json`,
  `data-dictionary-sample.json`, `query-logs-sample.json`,
  `starter-workspace.json`). Loaded exclusively by
  `src/lib/polyglot/mock-provider.ts` — the mock implementation of the
  `PolyglotDataProvider` interface — never imported directly by any
  component. `starter-workspace.json` is also the canned notebook the
  command-palette "Open Sample Polyglot Workspace" action loads. Swapping in
  a real backend later means implementing `PolyglotDataProvider` against a
  live API and pointing `use-polyglot-provider.ts` at it; this folder simply
  stops being imported at that point.

## 2. Dev/test-only fixtures

- `sql-fixtures/` — sample schema + queries used to seed a throwaway SQLite
  database for manual QA and Playwright e2e tests. Referenced only from
  `e2e/`, never from `src/`.
- `bi-studio/` — a `QueryResult`-shaped fixture for exercising the BI Studio
  chart builder without a live connection, used in tests/manual QA only.

## Rule of thumb

If you're adding feature logic, it does not belong in `demos/`. If you're
adding example/sample/seed content that a real feature optionally loads
(never unconditionally), it does.
