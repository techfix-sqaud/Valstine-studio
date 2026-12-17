import type { CSSProperties } from "react";
import type { DBConnection, QueryResult } from "@valstine/core/lib/mock-data";
import type { WorkbenchPillarId } from "./pillars";

// Shared types, static demo data, and pure helper functions used across the
// Analyst OS workbench composition root, its 4 `use-workbench-*` hooks, and
// its 3 extracted render components. Pulled out of the former 3,190-line
// ValstineAnalystOSWorkbench.tsx monolith (Phase 1 decomposition) so the
// hooks/components don't each redefine the same types and pure helpers.

export const panelTabs = ["results", "logs", "problems", "insights"] as const;
export type PanelTab = (typeof panelTabs)[number];

// Shared token-based button treatments (Phase 1 CSS-variable migration —
// replaces the old `ghostButtonClass`/`primaryButtonClass` strings that were
// built from `--analyst-*` CSS vars). Static now: the design-token CSS
// variables (`--border`, `--accent`, ...) already swap per theme via the
// `.dark`/`.theme-*` classes on <html>, so no per-render JS branching is
// needed to react to the active theme.
export const ghostButtonClass =
  "whitespace-nowrap rounded-lg border border-border bg-muted px-3 py-2 text-xs text-muted-foreground transition hover:border-accent hover:text-foreground";
export const primaryButtonClass =
  "whitespace-nowrap rounded-lg border border-accent bg-accent px-3 py-2 text-xs font-medium text-accent-foreground transition hover:brightness-95";

// Rest of the shared token-class palette used across the composition root
// and the 3 extracted render components (WorkbenchSidebar/BottomPanel/
// EditorSurface). Static: unlike the deleted `--analyst-*` vars these never
// need per-render JS branching — the design-token CSS variables already
// swap per theme via the `.dark`/`.theme-*` classes on <html>.
export const borderClass = "border-border";
export const subtleSurfaceClass = "bg-muted";
export const panelSurfaceClass = "bg-card";
export const editorSurfaceClass = "bg-background";
export const wellSurfaceClass = "bg-muted";
export const chromeSurfaceClass = "bg-titlebar";
export const modalSurfaceClass = "bg-popover";
export const textStrongClass = "text-foreground";
export const textMutedClass = "text-muted-foreground";
export const textDimClass = "text-muted-foreground/70";
export const accentTextClass = "text-accent-foreground";
export const accentSurfaceClass = "bg-accent";
export const accentBorderClass = "border-accent";

export interface ClassStyle {
  className?: string;
  style?: CSSProperties;
}

/** Joins truthy class-name fragments — skips `undefined`/`false`/"" entries. */
export const cx = (...parts: Array<string | undefined | false | null>) =>
  parts.filter(Boolean).join(" ");

export type CsvImportPreview = {
  filename: string;
  headers: string[];
  rows: string[][];
  schema: { name: string; type: string }[];
} | null;

export interface BrandPalette {
  surface: string;
  elevated: string;
  border: string;
  text: string;
  muted: string;
  dim: string;
}

// Intentionally theme-invariant hero/rail "brand" colors (the fixed navy/
// blue hero-banner look), kept as raw hex deliberately NOT derived from the
// shared --border/--accent/... design-token CSS variables — the one
// exception carried over from the deleted --analyst-brand-* vars (see the
// Phase 1 CSS-variable-migration table in the redesign plan). Only 3
// buckets: "light" also covers "light-modern" (the original pick() call for
// these vars never passed a lightModern override, so light-modern already
// fell back to the light bucket by design).
const BRAND_PALETTES: Record<"light" | "dark" | "black", BrandPalette> = {
  light: {
    surface: "#214c91",
    elevated: "rgba(255,255,255,0.08)",
    border: "rgba(255,255,255,0.16)",
    text: "#ffffff",
    muted: "#dbe8ff",
    dim: "#b8cef4",
  },
  dark: {
    surface: "#0c1a31",
    elevated: "rgba(129,168,255,0.14)",
    border: "rgba(129,168,255,0.22)",
    text: "#edf4ff",
    muted: "#b6cae6",
    dim: "#8da9d1",
  },
  black: {
    surface: "#242424",
    elevated: "rgba(255,255,255,0.08)",
    border: "rgba(255,255,255,0.14)",
    text: "#ededed",
    muted: "#b0b0b0",
    dim: "#808080",
  },
};

export const getBrandPalette = (theme: string): BrandPalette => {
  if (theme === "black") return BRAND_PALETTES.black;
  if (theme === "dark") return BRAND_PALETTES.dark;
  return BRAND_PALETTES.light;
};

const brandOr = (
  useBrand: boolean,
  brandValue: string,
  styleProp: "backgroundColor" | "color" | "borderColor",
  fallbackClassName: string,
): ClassStyle =>
  useBrand
    ? { style: { [styleProp]: brandValue } as CSSProperties }
    : { className: fallbackClassName };

export interface WorkbenchChrome {
  explorerSurface: ClassStyle;
  explorerElevated: ClassStyle;
  explorerBorder: ClassStyle;
  explorerText: ClassStyle;
  explorerMutedText: ClassStyle;
  explorerDimText: ClassStyle;
  explorerActiveBadge: ClassStyle;
  explorerStatusBadge: ClassStyle;
  statusBarSurface: ClassStyle;
  statusBarBorder: ClassStyle;
  statusBarMutedText: ClassStyle;
  statusBarDimText: ClassStyle;
  statusBarAccentText: ClassStyle;
}

/**
 * Builds the theme-dependent (brand-vs-token) class/style pairs used by the
 * explorer rail card and the bottom status bar. Moved out of the former
 * inline `pick()`/`themeVars` mechanism in ValstineAnalystOSWorkbench.tsx —
 * behavior-identical branch directions preserved (explorer uses brand color
 * on dark/black themes, status bar uses brand color on light themes).
 */
export const buildWorkbenchChrome = (
  theme: string,
  isDark: boolean,
): WorkbenchChrome => {
  const brand = getBrandPalette(theme);

  return {
    explorerSurface: brandOr(isDark, brand.surface, "backgroundColor", "bg-card"),
    explorerElevated: brandOr(isDark, brand.elevated, "backgroundColor", "bg-muted"),
    explorerBorder: brandOr(isDark, brand.border, "borderColor", "border-border"),
    explorerText: brandOr(isDark, brand.text, "color", "text-foreground"),
    explorerMutedText: brandOr(isDark, brand.muted, "color", "text-muted-foreground"),
    explorerDimText: brandOr(isDark, brand.dim, "color", "text-muted-foreground"),
    explorerActiveBadge: isDark
      ? { style: { backgroundColor: brand.elevated, color: brand.text } }
      : { className: "bg-accent text-accent-foreground" },
    explorerStatusBadge: isDark
      ? {
          style: {
            borderColor: brand.border,
            backgroundColor: brand.elevated,
            color: brand.text,
          },
        }
      : { className: "border-accent bg-accent text-accent-foreground" },
    statusBarSurface: brandOr(!isDark, brand.surface, "backgroundColor", "bg-titlebar"),
    statusBarBorder: brandOr(!isDark, brand.border, "borderColor", "border-border"),
    statusBarMutedText: brandOr(!isDark, brand.muted, "color", "text-muted-foreground"),
    statusBarDimText: brandOr(!isDark, brand.dim, "color", "text-muted-foreground"),
    statusBarAccentText: brandOr(!isDark, brand.text, "color", "text-accent-foreground"),
  };
};

export const paletteCommands = [
  "Create SQL query",
  "Create notebook",
  "Connect to PostgreSQL warehouse",
  "Generate SQL from natural language",
  "Open BI Studio",
  "Open Excel template library",
  "Import CSV into new table",
  "Show retention heatmap",
  "Open Sample Polyglot Workspace",
] as const;
export type PaletteCommand = (typeof paletteCommands)[number];

export const sidebarTitles: Record<
  WorkbenchPillarId,
  { eyebrow: string; heading: string; summary: string }
> = {
  explorer: {
    eyebrow: "Workspace graph",
    heading: "Databases, projects, and notebooks",
    summary:
      "Browse schemas, scripts, and datasets with VS Code-style structure and quick actions.",
  },
  sql: {
    eyebrow: "Editor system",
    heading: "Multi-tab SQL workbench",
    summary:
      "Edit real SQL with Monaco, keep multiple query tabs open, and run the active script.",
  },
  runner: {
    eyebrow: "Execution lane",
    heading: "Runtime, history, and logs",
    summary:
      "Track executions, inspect outputs, and review plans from the same workspace.",
  },
  tables: {
    eyebrow: "Data browser",
    heading: "Preview rows and metadata",
    summary:
      "Inspect generated result sets and schema-facing table metadata before shipping a query.",
  },
  ai: {
    eyebrow: "Database copilot",
    heading: "Actionable AI assistance",
    summary:
      "Chat against the active editor state for query generation, explanation, and tuning suggestions.",
  },
  viz: {
    eyebrow: "BI studio",
    heading: "Dashboard and story builder",
    summary:
      "Build Tableau-style boards, drilldowns, and stakeholder stories directly from live result sets.",
  },
  templates: {
    eyebrow: "Excel templates",
    heading: "Workbook packs and governed exports",
    summary:
      "Start from reusable Excel-style templates for finance, ops, and executive handoff without leaving Analyst OS.",
  },
  migrations: {
    eyebrow: "Import pipeline",
    heading: "CSV and Excel migrations",
    summary:
      "Prepare imports with schema inference, warnings, and platform-ready migration steps.",
  },
  notebook: {
    eyebrow: "Analysis canvas",
    heading: "Notebook-powered workflows",
    summary:
      "Create notebooks, add markdown and SQL cells, and run SQL cells into the shared results pane.",
  },
  settings: {
    eyebrow: "Platform settings",
    heading: "Connections and preferences",
    summary:
      "Manage connections, theme, defaults, and the runtime profile for Analyst OS.",
  },
  polyglot: {
    eyebrow: "Reactive workspace",
    heading: "Polyglot Notebook",
    summary:
      "Arriving soon: SQL, Python, and visual-canvas blocks in one reactive workspace.",
  },
};

export type AssistantFeedItem = {
  role: "assistant" | "user";
  title: string;
  body: string;
};

export type NotebookCell = {
  id: string;
  kind: "markdown" | "sql";
  content: string;
  output?: string[];
};

export type SqlWorkspaceTab = {
  id: string;
  kind: "sql";
  title: string;
  dialect: string;
  status: string;
  content: string;
};

export type NotebookWorkspaceTab = {
  id: string;
  kind: "notebook";
  title: string;
  dialect: "Notebook";
  status: string;
  cells: NotebookCell[];
};

export type DashboardWorkspaceTab = {
  id: string;
  kind: "dashboard";
  title: string;
  dialect: "Operations";
  status: string;
  summary: string;
};

export type BIStudioWorkspaceTab = {
  id: string;
  kind: "bistudio";
  title: string;
  dialect: "BI Studio";
  status: string;
};

export type WorkspaceTab =
  | BIStudioWorkspaceTab
  | DashboardWorkspaceTab
  | SqlWorkspaceTab
  | NotebookWorkspaceTab;

export const initialWorkspaceTabs: WorkspaceTab[] = [
  {
    id: "usage-dashboard",
    kind: "dashboard",
    title: "studio_usage.vdash",
    dialect: "Operations",
    status: "Live",
    summary:
      "Launch Analyst OS into a real operating dashboard for execution, notebooks, and migrations.",
  },
];

export const initialLogEntries = [
  "09:14:03 Connected to postgres://campus-warehouse",
  "09:14:10 AI optimizer suggested bitmap index on session_started_at",
  "09:14:11 Query runtime dropped 64% after pre-aggregation",
  "09:14:13 Visualization builder prepared retention_heatmap.viz",
];

export const createId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const createNotebookDraft = (sequence: number): NotebookWorkspaceTab => ({
  id: createId("notebook"),
  kind: "notebook",
  title: `analysis_notebook_${sequence}.ipynb`,
  dialect: "Notebook",
  status: "Interactive",
  cells: [
    {
      id: createId("cell"),
      kind: "markdown",
      content:
        "# New analysis notebook\nDescribe the objective, connection, and metric you want to evaluate.",
    },
    {
      id: createId("cell"),
      kind: "sql",
      content:
        "SELECT\n  cohort_month,\n  COUNT(DISTINCT learner_id) AS active_learners\nFROM analytics.student_sessions\nGROUP BY 1\nORDER BY 1;",
    },
  ],
});

export const countLines = (content: string) => content.split("\n").length;

export const resolveActivityForTab = (tab: WorkspaceTab): WorkbenchPillarId => {
  if (tab.kind === "notebook") return "notebook";
  if (tab.kind === "dashboard") return "explorer";
  if (tab.kind === "bistudio") return "viz";
  return "sql";
};

export const formatSql = (content: string) => {
  const lines = content
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""));

  return lines
    .join("\n")
    .replace(/\bselect\b/gi, "SELECT")
    .replace(/\bfrom\b/gi, "FROM")
    .replace(/\bwhere\b/gi, "WHERE")
    .replace(/\bgroup by\b/gi, "GROUP BY")
    .replace(/\border by\b/gi, "ORDER BY")
    .replace(/\bhaving\b/gi, "HAVING")
    .replace(/\bjoin\b/gi, "JOIN")
    .replace(/\bon\b/gi, "ON")
    .replace(/\blimit\b/gi, "LIMIT");
};

export const buildAiResponse = (
  prompt: string,
  activeSql: string,
  activeTitle: string,
) => {
  const promptLower = prompt.toLowerCase();

  if (promptLower.includes("generate") || promptLower.includes("write sql")) {
    return `I can draft SQL for ${activeTitle}. Tell me the table and metric you need, and I will shape it for the active engine.`;
  }

  if (promptLower.includes("optimize") || promptLower.includes("faster")) {
    return `For ${activeTitle}, start with index coverage on WHERE and JOIN columns, reduce selected columns, and confirm the current ORDER BY can use an index. The active query has ${countLines(activeSql)} lines to review.`;
  }

  if (promptLower.includes("notebook")) {
    return "Create a notebook, add markdown context first, then keep SQL cells narrow and composable so each cell has one analytical job.";
  }

  return `I am reading the active workbench state for ${activeTitle}. Ask for SQL generation, explanation, or a notebook plan and I will respond in-context.`;
};

export const formatConnectionLabel = (connection: DBConnection) => {
  const databaseLabel =
    connection.type === "sqlite"
      ? connection.filename || connection.database || "SQLite file"
      : connection.database || "database";

  return `${connection.name} · ${databaseLabel}`;
};

export const getCellDisplayValue = (value: unknown) => {
  if (value === null || value === undefined) {
    return "NULL";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
};

export const getNumericValue = (value: unknown) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === "string") {
    const cleaned = value.replace(/[$,% ,]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

export const buildResultSummaryLines = (
  result: QueryResult,
  connection: DBConnection,
  queryLabel: string,
) => {
  const lines = [
    `Executed ${queryLabel} on ${connection.name}`,
    `Runtime ${result.executionTime} ms`,
    `Returned ${result.rowCount} rows across ${result.columns.length} columns`,
  ];

  if (result.columns.length) {
    lines.push(
      `Columns: ${result.columns.slice(0, 4).join(", ")}${result.columns.length > 4 ? "..." : ""}`,
    );
  }

  return lines;
};

export const buildChartModel = (result: QueryResult | null) => {
  if (!result || result.status !== "success" || result.rows.length === 0) {
    return null;
  }

  const numericColumn = result.columns.find((column) =>
    result.rows.some((row) => getNumericValue(row[column]) !== null),
  );
  if (!numericColumn) {
    return null;
  }

  const labelColumn =
    result.columns.find((column) => column !== numericColumn) ?? numericColumn;

  const points = result.rows
    .map((row) => ({
      label: getCellDisplayValue(row[labelColumn]),
      value: getNumericValue(row[numericColumn]) ?? 0,
    }))
    .slice(0, 8);

  const maxValue = Math.max(...points.map((point) => point.value), 1);

  return {
    labelColumn,
    numericColumn,
    maxValue,
    points,
  };
};

export const buildExplainQuery = (connection: DBConnection, sql: string) => {
  switch (connection.type) {
    case "pg":
    case "mysql":
      return `EXPLAIN ${sql}`;
    case "sqlite":
      return `EXPLAIN QUERY PLAN ${sql}`;
    default:
      return null;
  }
};

export const buildInsightMessage = (result: QueryResult | null) => {
  if (!result || result.status !== "success") {
    return "Run a query to generate a chart from live results.";
  }

  if (!result.rows.length) {
    return "The last query completed successfully but returned no rows.";
  }

  return `Visualization prepared from ${result.rowCount} rows and ${result.columns.length} columns in the last live result set.`;
};
