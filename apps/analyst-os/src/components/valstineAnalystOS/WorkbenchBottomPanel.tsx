import type { DBConnection, QueryResult } from "@valstine/core/lib/mock-data";
import type { PanelTab } from "../../lib/workbench-shared";
import {
  accentBorderClass,
  accentSurfaceClass,
  borderClass,
  cx,
  formatConnectionLabel,
  getCellDisplayValue,
  subtleSurfaceClass,
  textMutedClass,
  textStrongClass,
} from "../../lib/workbench-shared";

export interface WorkbenchBottomPanelProps {
  activePanelTab: PanelTab;
  logEntries: string[];
  executionProblems: string[];
  executionPlanLines: string[];
  activeConnection: DBConnection | null;
  queryRuntimeMs: number;
  insightMessage: string;
  isExecuting: boolean;
  queryResult: QueryResult | null;
}

/**
 * Replaces the original `ValstineAnalystOSWorkbench.renderBottomPanel`
 * (lines ~2295-2416 of the pre-decomposition monolith) — the Results/Logs/
 * Problems/Insights tabbed panel content. Behavior-identical; styling
 * migrated off the bespoke `--analyst-*` vars onto the shared design-token
 * classes exported from `workbench-shared.ts`.
 */
export function WorkbenchBottomPanel({
  activePanelTab,
  logEntries,
  executionProblems,
  executionPlanLines,
  activeConnection,
  queryRuntimeMs,
  insightMessage,
  isExecuting,
  queryResult,
}: WorkbenchBottomPanelProps) {
  if (activePanelTab === "logs") {
    return (
      <div className={cx("space-y-2 p-4 font-mono text-[12px]", textMutedClass)}>
        {logEntries.map((entry, index) => (
          <div key={`log-${index}-${entry}`}>{entry}</div>
        ))}
      </div>
    );
  }

  if (activePanelTab === "problems") {
    const problems = executionProblems.length
      ? executionProblems
      : ["No live issues detected. Run a query or connect a database to populate this panel."];

    return (
      <div className={cx("space-y-3 p-4 text-[12px]", textStrongClass)}>
        {problems.map((problem, index) => (
          <div
            key={`${index}-${problem}`}
            className={cx(
              "rounded-xl px-3 py-3",
              executionProblems.length === 0 || index === 0
                ? "border border-amber-500/20 bg-amber-500/10"
                : "border border-rose-500/20 bg-rose-500/10",
            )}
          >
            {problem}
          </div>
        ))}
      </div>
    );
  }

  if (activePanelTab === "insights") {
    const insightCards = executionPlanLines.length
      ? executionPlanLines
      : [
          activeConnection
            ? `Active connection: ${formatConnectionLabel(activeConnection)}`
            : "No active connection selected",
          queryRuntimeMs ? `Last runtime: ${queryRuntimeMs} ms` : "No live query executed yet",
          insightMessage,
        ];

    return (
      <div className="grid gap-3 p-4 md:grid-cols-3">
        {insightCards.map((line) => (
          <div
            key={line}
            className={cx(
              "rounded-xl border px-3 py-3 text-[12px]",
              accentBorderClass,
              accentSurfaceClass,
              textStrongClass,
            )}
          >
            {line}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-auto p-4">
      {isExecuting ? (
        <div
          className={cx(
            "rounded-xl border px-4 py-8 text-center text-sm",
            borderClass,
            subtleSurfaceClass,
            textMutedClass,
          )}
        >
          Running live query...
        </div>
      ) : !queryResult ? (
        <div
          className={cx(
            "rounded-xl border px-4 py-8 text-center text-sm",
            borderClass,
            subtleSurfaceClass,
            textMutedClass,
          )}
        >
          Run a query to see live database results here.
        </div>
      ) : queryResult.status === "error" ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-4 text-sm text-rose-700 dark:text-rose-200">
          {queryResult.message || "The query failed."}
        </div>
      ) : (
        <table className={cx("min-w-full border-separate border-spacing-0 text-left text-[12px]", textStrongClass)}>
          <thead>
            <tr>
              {queryResult.columns.map((column) => (
                <th
                  key={column}
                  className={cx("border-b px-3 py-2 font-medium", borderClass, textMutedClass)}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {queryResult.rows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`} className={rowIndex % 2 === 0 ? subtleSurfaceClass : ""}>
                {queryResult.columns.map((column) => (
                  <td
                    key={`cell-${rowIndex}-${column}`}
                    className={cx("border-b px-3 py-2 font-mono", borderClass, textStrongClass)}
                  >
                    {getCellDisplayValue(row[column])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
