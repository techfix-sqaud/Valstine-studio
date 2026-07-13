import type { QueryResult } from "@valstine/core/lib/mock-data";

export type ChartPoint = Record<string, string | number>;

const MAX_CHART_ROWS = 50;

/** Coerces a query-result cell (number, currency string, percent string) to a number, or null if it isn't numeric. */
export function getNumVal(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const cleaned = value.replace(/[$,% ]/g, "");
    const num = Number(cleaned);
    return Number.isFinite(num) && cleaned !== "" ? num : null;
  }
  return null;
}

/** Builds chart-ready points from a query result, capped at MAX_CHART_ROWS. */
export function buildChartPoints(
  queryResult: QueryResult | null,
  xField: string,
  yField: string,
): ChartPoint[] {
  if (!queryResult || !xField || !yField) return [];
  return queryResult.rows.slice(0, MAX_CHART_ROWS).map((row) => ({
    [xField]: String(row[xField] ?? ""),
    [yField]: getNumVal(row[yField]) ?? 0,
  }));
}
