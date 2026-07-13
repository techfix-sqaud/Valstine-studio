-- Minimal SQLite schema + seed data for manual QA and local e2e testing.
-- Not wired into any automated test by default — provision a connection
-- pointing at a database seeded with this file, then run sample-queries.sql
-- to exercise the SQL Studio / BI Studio / Usage Dashboard golden path.

CREATE TABLE IF NOT EXISTS demo_orders (
  id INTEGER PRIMARY KEY,
  region TEXT NOT NULL,
  amount REAL NOT NULL,
  ordered_at TEXT NOT NULL
);

INSERT INTO demo_orders (region, amount, ordered_at) VALUES
  ('North', 412.50, '2026-07-01'),
  ('North', 389.00, '2026-07-02'),
  ('West', 275.25, '2026-07-01'),
  ('West', 301.10, '2026-07-03'),
  ('South', 198.75, '2026-07-02'),
  ('Central', 356.40, '2026-07-03');
