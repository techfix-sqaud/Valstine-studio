import { describe, expect, it } from "vitest";
import { getNumVal, buildChartPoints } from "./chart-utils";
import type { QueryResult } from "@valstine/core/lib/mock-data";

describe("getNumVal", () => {
  it("passes through finite numbers", () => {
    expect(getNumVal(42)).toBe(42);
  });

  it("rejects non-finite numbers", () => {
    expect(getNumVal(Infinity)).toBeNull();
    expect(getNumVal(NaN)).toBeNull();
  });

  it("parses currency strings", () => {
    expect(getNumVal("$1,234")).toBe(1234);
  });

  it("parses percent strings", () => {
    expect(getNumVal("12%")).toBe(12);
  });

  it("returns null for non-numeric strings", () => {
    expect(getNumVal("abc")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(getNumVal("")).toBeNull();
  });

  it("returns null for other types", () => {
    expect(getNumVal(null)).toBeNull();
    expect(getNumVal(undefined)).toBeNull();
    expect(getNumVal({})).toBeNull();
  });
});

function makeResult(columns: string[], rows: Record<string, unknown>[]): QueryResult {
  return {
    columns,
    rows,
    rowCount: rows.length,
    executionTime: 1,
    status: "success",
  } as QueryResult;
}

describe("buildChartPoints", () => {
  it("returns an empty array when there is no query result", () => {
    expect(buildChartPoints(null, "x", "y")).toEqual([]);
  });

  it("returns an empty array when x or y field is missing", () => {
    const result = makeResult(["a", "b"], [{ a: "1", b: 2 }]);
    expect(buildChartPoints(result, "", "b")).toEqual([]);
    expect(buildChartPoints(result, "a", "")).toEqual([]);
  });

  it("maps rows into {x, y} points, coercing y to a number", () => {
    const result = makeResult(
      ["region", "revenue"],
      [
        { region: "North", revenue: "$1,200" },
        { region: "South", revenue: 800 },
      ],
    );
    expect(buildChartPoints(result, "region", "revenue")).toEqual([
      { region: "North", revenue: 1200 },
      { region: "South", revenue: 800 },
    ]);
  });

  it("falls back to 0 when the y value isn't numeric", () => {
    const result = makeResult(["a", "b"], [{ a: "x", b: "not-a-number" }]);
    expect(buildChartPoints(result, "a", "b")).toEqual([{ a: "x", b: 0 }]);
  });

  it("caps output at 50 rows", () => {
    const rows = Array.from({ length: 75 }, (_, i) => ({ a: String(i), b: i }));
    const result = makeResult(["a", "b"], rows);
    expect(buildChartPoints(result, "a", "b")).toHaveLength(50);
  });
});
