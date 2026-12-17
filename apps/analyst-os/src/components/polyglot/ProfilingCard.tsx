import { Bar, BarChart, ResponsiveContainer, Tooltip } from "recharts";
import type { PythonProfileResult } from "../../lib/polyglot/types";

/**
 * Auto-profiling card for the Python block: mean/median/null% plus a small
 * sparkline-style histogram per column. Modeled on `BIStudioPanel`'s recharts
 * usage but intentionally compact (fixed small heights, no interactivity).
 */
export function ProfilingCard({ profile }: { profile: PythonProfileResult }) {
  if (!profile.columns.length) {
    return (
      <div className="rounded-lg border border-panel-border bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
        No columns to profile — run the source SQL block first.
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {profile.columns.map((column) => (
        <div key={column.column} className="rounded-lg border border-panel-border bg-muted p-3">
          <div className="flex items-center justify-between">
            <span className="truncate text-[12px] font-medium text-foreground">{column.column}</span>
            <span className="shrink-0 rounded bg-card px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              {column.type}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px] text-muted-foreground">
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                {column.mean === null ? "—" : column.mean}
              </div>
              mean
            </div>
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                {column.median === null ? "—" : column.median}
              </div>
              median
            </div>
            <div>
              <div className="text-[13px] font-semibold text-foreground">{column.nullPct}%</div>
              null
            </div>
          </div>
          <div className="mt-2 h-16">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={column.histogram}>
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 6,
                    fontSize: 10,
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--accent))" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
}
