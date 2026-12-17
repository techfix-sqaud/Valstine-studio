import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@valstine/ui/components/ui/table";
import type { SqlExecutionResult } from "../../lib/polyglot/types";

function inferColumnBadge(rows: Record<string, unknown>[], column: string): string {
  const sample = rows.find((row) => row[column] !== null && row[column] !== undefined)?.[column];
  if (typeof sample === "number") return Number.isInteger(sample) ? "INTEGER" : "DECIMAL";
  if (typeof sample === "boolean") return "BOOLEAN";
  if (typeof sample === "string" && /^\d{4}-\d{2}(-\d{2})?/.test(sample)) return "DATE";
  return "VARCHAR";
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

const BADGE_CLASS: Record<string, string> = {
  DATE: "bg-purple-500/10 text-purple-600 dark:text-purple-300",
  VARCHAR: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
  DECIMAL: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  INTEGER: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  BOOLEAN: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
};

/** Result-set grid with a per-column type badge, used by the SQL block output. */
export function OutputGrid({ result }: { result: SqlExecutionResult }) {
  if (result.status === "error") {
    return (
      <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-4 text-sm text-rose-700 dark:text-rose-200">
        {result.message || "The query failed."}
      </div>
    );
  }

  if (!result.rows.length) {
    return (
      <div className="rounded-lg border border-panel-border bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
        Query completed with 0 rows.
      </div>
    );
  }

  return (
    <div className="max-h-72 overflow-auto rounded-lg border border-panel-border">
      <Table>
        <TableHeader className="sticky top-0 bg-titlebar">
          <TableRow>
            {result.columns.map((column) => {
              const badge = inferColumnBadge(result.rows, column);
              return (
                <TableHead key={column} className="whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-foreground">{column}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${BADGE_CLASS[badge] ?? "bg-muted text-muted-foreground"}`}
                    >
                      {badge}
                    </span>
                  </div>
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.rows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {result.columns.map((column) => (
                <TableCell key={column} className="whitespace-nowrap font-mono text-[12px]">
                  {formatCell(row[column])}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
