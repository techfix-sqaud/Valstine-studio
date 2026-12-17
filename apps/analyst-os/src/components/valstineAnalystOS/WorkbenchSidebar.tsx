import { ChevronRight, Database, Download, Plus, Sparkles } from "lucide-react";
import type { DBConnection, QueryResult } from "@valstine/core/lib/mock-data";
import type { WorkbenchPillarId } from "../../lib/pillars";
import biStudioBoards from "../../../demos/roadmap-placeholders/bi-studio-boards.json";
import dataSourceConnectors from "../../../demos/roadmap-placeholders/data-source-connectors.json";
import excelTemplateLibrary from "../../../demos/roadmap-placeholders/excel-template-library.json";
import migrationChecklist from "../../../demos/roadmap-placeholders/migration-checklist.json";
import notebookHighlights from "../../../demos/roadmap-placeholders/notebook-highlights.json";
import platformBadges from "../../../demos/roadmap-placeholders/platform-badges.json";
import templateWorkflowChecklist from "../../../demos/roadmap-placeholders/template-workflow-checklist.json";
import visualizationLibrary from "../../../demos/roadmap-placeholders/visualization-library.json";
import visualizationCards from "../../../demos/roadmap-placeholders/visualization-cards.json";
import {
  accentBorderClass,
  accentSurfaceClass,
  accentTextClass,
  buildChartModel,
  cx,
  formatConnectionLabel,
  ghostButtonClass,
  primaryButtonClass,
  type CsvImportPreview,
  type WorkbenchChrome,
} from "../../lib/workbench-shared";

export interface WorkbenchSidebarProps {
  activeActivity: WorkbenchPillarId;
  chrome: WorkbenchChrome;
  isDark: boolean;

  // Migrations (CSV import)
  csvImportPreview: CsvImportPreview;
  setCsvImportPreview: (preview: CsvImportPreview) => void;
  onImportCsvClick: () => void;
  handleGenerateMigrationSql: () => void;

  // Viz / BI Studio
  queryResult: QueryResult | null;
  handleOpenBiStudio: () => void;

  // Templates
  exportAsCSV: (result: QueryResult | null, filename?: string) => void;

  // Notebook
  createNotebookTab: () => void;

  // Settings / connections
  connections: DBConnection[];
  handleConnectDatabase: () => void;

  // Default explorer
  explorerSections: { title: string; items: string[] }[];
  selectedExplorerItem: string;
  handleExplorerSelection: (section: string, item: string) => void | Promise<void>;
}

/**
 * Replaces the original `ValstineAnalystOSWorkbench.renderSidebarBody`
 * (lines ~1932-2293 of the pre-decomposition monolith) — the per-activity
 * sidebar body content (migrations/viz/templates/notebook/settings/default
 * explorer). Behavior-identical; styling migrated off the bespoke
 * `--analyst-*` vars onto the shared design-token classes plus the
 * `WorkbenchChrome` brand/token picker built by `buildWorkbenchChrome`.
 */
export function WorkbenchSidebar({
  activeActivity,
  chrome,
  isDark,
  csvImportPreview,
  setCsvImportPreview,
  onImportCsvClick,
  handleGenerateMigrationSql,
  queryResult,
  handleOpenBiStudio,
  exportAsCSV,
  createNotebookTab,
  connections,
  handleConnectDatabase,
  explorerSections,
  selectedExplorerItem,
  handleExplorerSelection,
}: WorkbenchSidebarProps) {
  const border = cx("border", chrome.explorerBorder.className);
  const cardClass = cx(
    "rounded-xl border",
    chrome.explorerBorder.className,
    chrome.explorerElevated.className,
  );

  if (activeActivity === "migrations") {
    return (
      <div className="space-y-3">
        <button onClick={onImportCsvClick} className={`${primaryButtonClass} w-full`}>
          <Plus className="mr-2 inline h-3.5 w-3.5" />
          Import CSV File
        </button>
        {csvImportPreview ? (
          <div
            className={cx("overflow-hidden", cardClass)}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <div
              className={cx("px-3 py-2.5", border, "border-b")}
              style={chrome.explorerBorder.style}
            >
              <div
                className="text-[12px] font-medium"
                style={chrome.explorerText.style}
              >
                <span className={chrome.explorerText.className}>{csvImportPreview.filename}</span>
              </div>
              <div
                className="mt-0.5 text-[11px]"
                style={chrome.explorerMutedText.style}
              >
                <span className={chrome.explorerMutedText.className}>
                  {csvImportPreview.headers.length} columns · {csvImportPreview.rows.length} preview rows
                </span>
              </div>
            </div>
            <div className="max-h-40 overflow-auto">
              <table className="w-full border-separate border-spacing-0 text-[11px]">
                <thead>
                  <tr>
                    <th
                      className={cx(border, "border-b px-2 py-1.5 text-left", chrome.explorerMutedText.className)}
                      style={chrome.explorerMutedText.style}
                    >
                      Column
                    </th>
                    <th
                      className={cx(border, "border-b px-2 py-1.5 text-left", chrome.explorerMutedText.className)}
                      style={chrome.explorerMutedText.style}
                    >
                      Type
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {csvImportPreview.schema.map((col) => (
                    <tr key={col.name}>
                      <td
                        className={cx(border, "border-b px-2 py-1 font-mono", chrome.explorerText.className)}
                        style={chrome.explorerText.style}
                      >
                        {col.name}
                      </td>
                      <td
                        className={cx(border, "border-b px-2 py-1", chrome.explorerMutedText.className)}
                        style={chrome.explorerMutedText.style}
                      >
                        {col.type}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 p-2.5">
              <button onClick={handleGenerateMigrationSql} className={`${primaryButtonClass} flex-1`}>
                Generate SQL
              </button>
              <button onClick={() => setCsvImportPreview(null)} className={ghostButtonClass}>
                Clear
              </button>
            </div>
          </div>
        ) : (
          migrationChecklist.map((item) => (
            <div
              key={item}
              className={cx(cardClass, "px-3 py-3 text-[12px]", chrome.explorerText.className)}
              style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style, ...chrome.explorerText.style }}
            >
              {item}
            </div>
          ))
        )}
      </div>
    );
  }

  if (activeActivity === "viz") {
    const chartModel = buildChartModel(queryResult);
    return (
      <div className="space-y-3">
        {chartModel ? (
          <>
            <div
              className={cx(cardClass, "px-3 py-3")}
              style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
            >
              <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
                Active chart mapping
              </div>
              <div
                className={cx("mt-1 text-[12px] leading-5", chrome.explorerMutedText.className)}
                style={chrome.explorerMutedText.style}
              >
                Labels from {chartModel.labelColumn}, values from {chartModel.numericColumn}.
              </div>
            </div>
          </>
        ) : (
          biStudioBoards.map((card) => (
            <div
              key={card.title}
              className={cx(cardClass, "px-3 py-3")}
              style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
            >
              <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
                {card.title}
              </div>
              <div
                className={cx("mt-1 text-[12px] leading-5", chrome.explorerMutedText.className)}
                style={chrome.explorerMutedText.style}
              >
                {card.detail}
              </div>
            </div>
          ))
        )}
        {visualizationCards.map((card) => (
          <div
            key={card.title}
            className={cx(cardClass, "px-3 py-3")}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {card.title}
            </div>
            <div
              className={cx("mt-1 text-[12px] leading-5", chrome.explorerMutedText.className)}
              style={chrome.explorerMutedText.style}
            >
              {card.detail}
            </div>
          </div>
        ))}
        {dataSourceConnectors.map((connector) => (
          <div
            key={connector.title}
            className={cx(cardClass, "px-3 py-3")}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {connector.title}
            </div>
            <div
              className={cx("mt-1 text-[12px] leading-5", chrome.explorerMutedText.className)}
              style={chrome.explorerMutedText.style}
            >
              {connector.status}
            </div>
          </div>
        ))}
        {visualizationLibrary.slice(0, 3).map((item) => (
          <div
            key={item.title}
            className={cx(cardClass, "px-3 py-3")}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {item.title}
            </div>
            <div
              className={cx("mt-1 text-[12px] leading-5", chrome.explorerMutedText.className)}
              style={chrome.explorerMutedText.style}
            >
              {item.detail}
            </div>
          </div>
        ))}
        <button onClick={handleOpenBiStudio} className={`${primaryButtonClass} w-full`}>
          <Sparkles className="mr-2 inline h-3.5 w-3.5" />
          Focus BI Studio
        </button>
      </div>
    );
  }

  if (activeActivity === "templates") {
    const hasData = queryResult?.status === "success" && queryResult.rows.length > 0;
    return (
      <div className="space-y-3">
        {hasData && (
          <div className={cx("rounded-xl border", accentBorderClass, accentSurfaceClass, "px-3 py-2.5")}>
            <div className={cx("text-[10px] uppercase tracking-[0.18em]", accentTextClass)}>
              Live data ready
            </div>
            <div className={cx("mt-1 text-[12px]", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {queryResult!.rowCount} rows · {queryResult!.columns.length} columns
            </div>
          </div>
        )}
        {excelTemplateLibrary.map((template) => (
          <div
            key={template.title}
            className={cx(cardClass, "px-3 py-3")}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <div className={cx("text-sm font-medium", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {template.title}
            </div>
            <div
              className={cx("mt-1 text-[11px] uppercase tracking-[0.16em]", chrome.explorerDimText.className)}
              style={chrome.explorerDimText.style}
            >
              {template.format}
            </div>
            <div
              className={cx("mt-2 text-[12px] leading-5", chrome.explorerMutedText.className)}
              style={chrome.explorerMutedText.style}
            >
              {template.detail}
            </div>
            <button
              onClick={() => exportAsCSV(queryResult, template.title.toLowerCase().replace(/\s+/g, "_"))}
              className={cx(
                "mt-3 w-full rounded-lg border px-2.5 py-2 text-[12px] transition",
                hasData
                  ? cx(accentBorderClass, accentSurfaceClass, accentTextClass)
                  : cx(chrome.explorerBorder.className, chrome.explorerElevated.className, chrome.explorerMutedText.className),
              )}
              style={
                hasData
                  ? undefined
                  : { ...chrome.explorerBorder.style, ...chrome.explorerElevated.style, ...chrome.explorerMutedText.style }
              }
            >
              <Download className="mr-1.5 inline h-3.5 w-3.5" />
              {hasData ? `Export ${queryResult!.rowCount} rows as CSV` : "Run a query to export"}
            </button>
          </div>
        ))}
        {templateWorkflowChecklist.map((item) => (
          <div
            key={item}
            className={cx(cardClass, "px-3 py-3 text-[12px]", chrome.explorerText.className)}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style, ...chrome.explorerText.style }}
          >
            {item}
          </div>
        ))}
      </div>
    );
  }

  if (activeActivity === "notebook") {
    return (
      <div className="space-y-3">
        {notebookHighlights.map((item) => (
          <div
            key={item}
            className={cx(cardClass, "px-3 py-3 text-[12px]", chrome.explorerText.className)}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style, ...chrome.explorerText.style }}
          >
            {item}
          </div>
        ))}
        <button onClick={createNotebookTab} className={`${primaryButtonClass} w-full`}>
          <Plus className="mr-2 inline h-3.5 w-3.5" />
          Create Notebook
        </button>
      </div>
    );
  }

  if (activeActivity === "settings") {
    return (
      <div className="space-y-3">
        {connections.map((connection) => (
          <div
            key={connection.id}
            className={cx(cardClass, "flex items-center justify-between px-3 py-3")}
            style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
          >
            <span className={cx("text-[12px]", chrome.explorerText.className)} style={chrome.explorerText.style}>
              {formatConnectionLabel(connection)}
            </span>
            <span
              className={cx(
                "rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.2em]",
                chrome.explorerStatusBadge.className,
              )}
              style={chrome.explorerStatusBadge.style}
            >
              {connection.status}
            </span>
          </div>
        ))}
        {connections.length === 0
          ? platformBadges.map((badge) => (
              <div
                key={badge}
                className={cx(cardClass, "flex items-center justify-between px-3 py-3")}
                style={{ ...chrome.explorerBorder.style, ...chrome.explorerElevated.style }}
              >
                <span className={cx("text-[12px]", chrome.explorerText.className)} style={chrome.explorerText.style}>
                  {badge}
                </span>
                <span
                  className={cx(
                    "rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.2em]",
                    chrome.explorerStatusBadge.className,
                  )}
                  style={chrome.explorerStatusBadge.style}
                >
                  supported
                </span>
              </div>
            ))
          : null}
        <button onClick={handleConnectDatabase} className={`${primaryButtonClass} w-full`}>
          <Database className="mr-2 inline h-3.5 w-3.5" />
          Add Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {explorerSections.map((section) => (
        <div key={section.title}>
          <div
            className={cx("mb-2 text-[10px] uppercase tracking-[0.22em]", chrome.explorerDimText.className)}
            style={chrome.explorerDimText.style}
          >
            {section.title}
          </div>
          <div className="space-y-1">
            {section.items.map((item) => (
              <button
                key={`${section.title}-${item}`}
                onClick={() => {
                  void handleExplorerSelection(section.title, item);
                }}
                className={cx(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[12px] transition",
                  chrome.explorerText.className,
                  isDark ? "hover:bg-white/10 hover:text-white" : "hover:bg-muted hover:text-foreground",
                )}
                style={chrome.explorerText.style}
              >
                <ChevronRight className={cx("h-3.5 w-3.5", chrome.explorerDimText.className)} style={chrome.explorerDimText.style} />
                <span className="truncate">{item}</span>
                {selectedExplorerItem === item ? (
                  <span
                    className={cx(
                      "ml-auto rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.18em]",
                      chrome.explorerActiveBadge.className,
                    )}
                    style={chrome.explorerActiveBadge.style}
                  >
                    active
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
