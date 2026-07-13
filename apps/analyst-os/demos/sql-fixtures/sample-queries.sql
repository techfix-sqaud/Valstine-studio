-- Canonical golden-path query against sample-schema.sql's demo_orders table.
-- Used for manual QA: run this in SQL Studio, then open BI Studio and chart
-- region (x) vs amount (y) to exercise the chart-builder path end-to-end.

SELECT region, amount, ordered_at
FROM demo_orders
ORDER BY ordered_at DESC
LIMIT 20;
