import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import * as api from "@valstine/core/lib/api";
import { useAppStore } from "@valstine/core/store/app-store";
import type { DBConnection, QueryResult } from "@valstine/core/lib/mock-data";
import type { WorkbenchPillarId } from "../lib/pillars";
import {
  buildExplainQuery,
  buildResultSummaryLines,
  createId,
  formatConnectionLabel,
  formatSql,
  getCellDisplayValue,
  type AssistantFeedItem,
  type PanelTab,
  type SqlWorkspaceTab,
  type WorkspaceTab,
} from "../lib/workbench-shared";

export interface UseWorkbenchExecutionParams {
  // connection
  activeConnection: DBConnection | null;
  activeConnectionId: string;
  connections: DBConnection[];
  connectConnection: (id: string) => Promise<{ ok: boolean; error?: string }>;
  setActiveConnection: (id: string) => void;
  openConnectionDialog: (conn?: DBConnection) => void;
  setAiStatusLabel: Dispatch<SetStateAction<string>>;
  setQueryRuntimeMs: Dispatch<SetStateAction<number>>;
  setActivityMessage: Dispatch<SetStateAction<string>>;
  // logging / assistant
  appendLog: (entry: string) => void;
  appendAssistantMessage: (message: AssistantFeedItem) => void;
  setAssistantPrompt: Dispatch<SetStateAction<string>>;
  // workspace
  activeTab: WorkspaceTab;
  activeSql: string;
  workspaceTabs: WorkspaceTab[];
  setWorkspaceTabs: Dispatch<SetStateAction<WorkspaceTab[]>>;
  setActiveTabId: Dispatch<SetStateAction<string>>;
  setSelectedExplorerItem: Dispatch<SetStateAction<string>>;
  setActiveActivity: Dispatch<SetStateAction<WorkbenchPillarId>>;
  setLeftPanelOpen: Dispatch<SetStateAction<boolean>>;
  setRightPanelOpen: Dispatch<SetStateAction<boolean>>;
  setBottomPanelOpen: Dispatch<SetStateAction<boolean>>;
  setActivePanelTab: Dispatch<SetStateAction<PanelTab>>;
  setSplitView: Dispatch<SetStateAction<boolean>>;
  createQueryTab: () => void;
  createNotebookTab: () => void;
  updateSqlTabContent: (tabId: string, content: string) => void;
  updateNotebookCell: (tabId: string, cellId: string, content: string) => void;
}

/**
 * Owns query-execution state (`queryResult`, `isExecuting`,
 * `executionProblems`, `executionPlanLines`, `csvImportPreview`,
 * `notebookSequence`, the CSV file input ref) plus every execution-adjacent
 * handler. These handlers reach into workspace/connection/log/assistant
 * state via explicit params rather than duplicating it — moved verbatim out
 * of ValstineAnalystOSWorkbench.tsx (Phase 1 decomposition).
 */
export function useWorkbenchExecution(params: UseWorkbenchExecutionParams) {
  const {
    activeConnection,
    activeConnectionId,
    connections,
    connectConnection,
    setActiveConnection,
    openConnectionDialog,
    setAiStatusLabel,
    setQueryRuntimeMs,
    setActivityMessage,
    appendLog,
    appendAssistantMessage,
    setAssistantPrompt,
    activeTab,
    activeSql,
    workspaceTabs,
    setWorkspaceTabs,
    setActiveTabId,
    setSelectedExplorerItem,
    setActiveActivity,
    setLeftPanelOpen,
    setRightPanelOpen,
    setBottomPanelOpen,
    setActivePanelTab,
    setSplitView,
    createQueryTab,
    createNotebookTab,
    updateSqlTabContent,
    updateNotebookCell,
  } = params;

  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionProblems, setExecutionProblems] = useState<string[]>([]);
  const [executionPlanLines, setExecutionPlanLines] = useState<string[]>([]);
  const csvFileInputRef = useRef<HTMLInputElement>(null);
  const [csvImportPreview, setCsvImportPreview] = useState<{
    filename: string;
    headers: string[];
    rows: string[][];
    schema: { name: string; type: string }[];
  } | null>(null);

  const ensureConnected = async () => {
    const candidate =
      activeConnection ??
      connections.find((connection) => connection.status === "connected") ??
      connections[0] ??
      null;

    if (!candidate) {
      openConnectionDialog();
      setExecutionProblems([
        "No database connection is configured. Use Connect Database to add one.",
      ]);
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      setActivityMessage(
        "A real database connection is required before execution.",
      );
      return null;
    }

    if (!activeConnectionId) {
      setActiveConnection(candidate.id);
    }

    if (candidate.status === "connected") {
      return candidate;
    }

    const connectionResult = await connectConnection(candidate.id);
    if (!connectionResult.ok) {
      const error =
        connectionResult.error || "Failed to connect to the selected database.";
      setExecutionProblems([error]);
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      setActivityMessage(error);
      appendAssistantMessage({
        role: "assistant",
        title: "Connection Manager",
        body: error,
      });
      return null;
    }

    const refreshedConnection = useAppStore
      .getState()
      .connections.find((connection) => connection.id === candidate.id) ?? {
      ...candidate,
      status: "connected" as const,
    };

    return refreshedConnection;
  };

  const executeSql = async (sql: string, sourceLabel: string) => {
    const connection = await ensureConnected();
    if (!connection) {
      return null;
    }

    setIsExecuting(true);
    setExecutionProblems([]);
    setBottomPanelOpen(true);
    setActivePanelTab("results");
    setActiveActivity("runner");
    setAiStatusLabel("Executing live query");

    try {
      const result = await api.executeQuery(connection, sql);
      setQueryResult(result);
      setQueryRuntimeMs(result.executionTime);
      setExecutionPlanLines(
        buildResultSummaryLines(result, connection, sourceLabel),
      );
      setAiStatusLabel(
        result.status === "success" ? "Results refreshed" : "Execution failed",
      );

      if (result.status === "error") {
        const errorMessage = result.message || "The query failed.";
        setExecutionProblems([errorMessage]);
        setActivePanelTab("problems");
        setActivityMessage(errorMessage);
      } else {
        setActivityMessage(
          `Executed ${sourceLabel} against ${formatConnectionLabel(connection)} in ${result.executionTime} ms.`,
        );
      }

      appendLog(
        `Executed ${sourceLabel} on ${connection.name} in ${result.executionTime} ms`,
      );

      api
        .appAddHistoryEntry({
          id: `hist-${Date.now()}`,
          query: sql.trim(),
          connectionId: connection.id,
          connectionName: connection.name,
          executedAt: new Date().toISOString(),
          executionTime: result.executionTime,
          rowCount: result.rowCount,
          status: result.status,
          errorMessage: result.message,
        })
        .catch(() => {});

      return { connection, result };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to run the query.";
      const failureResult: QueryResult = {
        columns: [],
        rows: [],
        rowCount: 0,
        executionTime: 0,
        status: "error",
        message,
      };

      setQueryResult(failureResult);
      setExecutionProblems([message]);
      setActivePanelTab("problems");
      setAiStatusLabel("Execution failed");
      setActivityMessage(message);

      api
        .appAddHistoryEntry({
          id: `hist-${Date.now()}`,
          query: sql.trim(),
          connectionId: connection.id,
          connectionName: connection.name,
          executedAt: new Date().toISOString(),
          executionTime: failureResult.executionTime,
          rowCount: failureResult.rowCount,
          status: failureResult.status,
          errorMessage: failureResult.message,
        })
        .catch(() => {});

      return null;
    } finally {
      setIsExecuting(false);
    }
  };

  const handleRunNotebookCell = async (cellId: string) => {
    if (!activeTab || activeTab.kind !== "notebook") {
      return;
    }

    const cell = activeTab.cells.find((entry) => entry.id === cellId);
    if (!cell || cell.kind !== "sql" || !cell.content.trim()) {
      return;
    }

    const execution = await executeSql(
      cell.content,
      `${activeTab.title} cell ${activeTab.cells.findIndex((entry) => entry.id === cellId) + 1}`,
    );
    if (!execution) {
      return;
    }

    const { connection, result } = execution;

    setWorkspaceTabs((current) =>
      current.map((tab) => {
        if (tab.id !== activeTab.id || tab.kind !== "notebook") {
          return tab;
        }

        return {
          ...tab,
          status: "Ran",
          cells: tab.cells.map((entry) =>
            entry.id === cellId
              ? {
                  ...entry,
                  output: [
                    `Connected to ${formatConnectionLabel(connection)}`,
                    `Runtime ${result.executionTime} ms`,
                    result.status === "success"
                      ? `Returned ${result.rowCount} rows`
                      : result.message || "Execution failed",
                  ],
                }
              : entry,
          ),
        };
      }),
    );
  };

  const handleRunQuery = async () => {
    if (!activeTab) {
      return;
    }

    if (activeTab.kind === "dashboard" || activeTab.kind === "bistudio") {
      createQueryTab();
      setActivityMessage(
        activeTab.kind === "bistudio"
          ? "A new query tab was created — run it to load data into the BI Studio."
          : "Usage dashboard kept open. A new SQL workspace was launched for the investigation.",
      );
      return;
    }

    if (activeTab.kind === "notebook") {
      const firstSqlCell = activeTab.cells.find(
        (cell) => cell.kind === "sql" && cell.content.trim(),
      );
      if (!firstSqlCell) {
        setActivePanelTab("problems");
        setBottomPanelOpen(true);
        setActivityMessage("No SQL cell found in the active notebook.");
        appendAssistantMessage({
          role: "assistant",
          title: "Notebook Runner",
          body: "Add a SQL cell to the notebook before running it.",
        });
        return;
      }

      await handleRunNotebookCell(firstSqlCell.id);
      return;
    }

    if (!activeTab.content.trim()) {
      setActivePanelTab("problems");
      setBottomPanelOpen(true);
      setActivityMessage("No SQL found in the active editor.");
      appendAssistantMessage({
        role: "assistant",
        title: "Runner",
        body: "The active query tab is empty. Write SQL in the editor and try again.",
      });
      return;
    }

    await executeSql(activeTab.content, activeTab.title);
  };

  const handleOpenBiStudio = () => {
    const existing = workspaceTabs.find((tab) => tab.kind === "bistudio");
    if (existing) {
      setActiveTabId(existing.id);
      setSelectedExplorerItem(existing.title);
      setActiveActivity("viz");
      setActivityMessage(
        "Switched to BI Studio — assign fields from your last result to build charts.",
      );
      return;
    }
    const biTab = {
      id: createId("bistudio"),
      kind: "bistudio" as const,
      title: "bi_studio.vdash",
      dialect: "BI Studio" as const,
      status: queryResult ? "Live data" : "No data",
    };
    setWorkspaceTabs((prev) => [...prev, biTab]);
    setActiveTabId(biTab.id);
    setSelectedExplorerItem(biTab.title);
    setLeftPanelOpen(true);
    setActiveActivity("viz");
    setActivityMessage(
      queryResult
        ? `BI Studio opened — ${queryResult.rowCount} rows ready for visualization.`
        : "BI Studio opened. Run a query first to load data for charts.",
    );
    appendLog("Opened BI Studio workspace");
  };

  const handleOpenTemplateLibrary = () => {
    setActiveActivity("templates");
    setLeftPanelOpen(true);
    setBottomPanelOpen(true);
    setActivePanelTab("insights");
    setActivityMessage(
      "Excel template library opened with governed workbook packs and export steps.",
    );
    appendLog("Opened the Excel template library");
  };

  const exportAsCSV = (result: QueryResult | null, filename = "export") => {
    if (!result || result.status !== "success" || !result.rows.length) {
      setActivityMessage("No data to export — run a query first.");
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      return;
    }
    const header = result.columns.join(",");
    const rows = result.rows.map((row) =>
      result.columns
        .map((col) => {
          const val = String(row[col] ?? "");
          return val.includes(",") || val.includes('"') || val.includes("\n")
            ? `"${val.replace(/"/g, '""')}"`
            : val;
        })
        .join(","),
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setActivityMessage(`Exported ${result.rowCount} rows as ${filename}.csv.`);
    appendLog(
      `${new Date().toTimeString().slice(0, 8)} Exported ${filename}.csv (${result.rowCount} rows)`,
    );
  };

  const handleCsvFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      if (!lines.length) return;
      const parseRow = (line: string): string[] => {
        const result: string[] = [];
        let current = "";
        let inQuotes = false;
        for (const ch of line) {
          if (ch === '"') inQuotes = !inQuotes;
          else if (ch === "," && !inQuotes) {
            result.push(current.trim());
            current = "";
          } else {
            current += ch;
          }
        }
        result.push(current.trim());
        return result;
      };
      const headers = parseRow(lines[0]);
      const dataRows = lines.slice(1, 11).map(parseRow);
      const schema = headers.map((header, i) => {
        const values = dataRows
          .map((r) => r[i] ?? "")
          .filter((v) => v !== "");
        const isNumeric =
          values.length > 0 && values.every((v) => !isNaN(Number(v)));
        const isDate =
          !isNumeric &&
          values.length > 0 &&
          values.some((v) => !isNaN(Date.parse(v)));
        return {
          name: header
            .replace(/[^a-zA-Z0-9_]/g, "_")
            .toLowerCase()
            .replace(/^(\d)/, "_$1"),
          type: isNumeric ? "NUMERIC" : isDate ? "DATE" : "TEXT",
        };
      });
      setCsvImportPreview({
        filename: file.name,
        headers,
        rows: dataRows,
        schema,
      });
      setActivityMessage(
        `CSV loaded: ${headers.length} columns, ${lines.length - 1} rows detected.`,
      );
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleGenerateMigrationSql = () => {
    if (!csvImportPreview) return;
    const tableName = csvImportPreview.filename
      .replace(/\.csv$/i, "")
      .replace(/[^a-zA-Z0-9_]/g, "_")
      .toLowerCase();
    const cols = csvImportPreview.schema
      .map((c) => `  ${c.name} ${c.type}`)
      .join(",\n");
    const createStmt = `-- Migration from ${csvImportPreview.filename}\nCREATE TABLE IF NOT EXISTS ${tableName} (\n${cols}\n);`;
    const insertRows = csvImportPreview.rows.slice(0, 5).map((row) => {
      const values = row
        .map((v, i) => {
          const type = csvImportPreview.schema[i]?.type;
          if (!v) return "NULL";
          if (type === "NUMERIC") return v;
          return `'${v.replace(/'/g, "''")}'`;
        })
        .join(", ");
      return `INSERT INTO ${tableName} VALUES (${values});`;
    });
    const sql = [
      createStmt,
      "",
      "-- Preview rows (first 5)",
      ...insertRows,
    ].join("\n");
    const nextTab: SqlWorkspaceTab = {
      id: createId("query"),
      kind: "sql",
      title: `${tableName}_migration.sql`,
      dialect: "SQL",
      status: "Draft",
      content: sql,
    };
    setWorkspaceTabs((prev) => [...prev, nextTab]);
    setActiveTabId(nextTab.id);
    setSelectedExplorerItem(nextTab.title);
    setActiveActivity("sql");
    setCsvImportPreview(null);
    setActivityMessage(
      `Migration SQL for ${tableName} created from ${csvImportPreview.filename}.`,
    );
    appendLog(
      `${new Date().toTimeString().slice(0, 8)} Generated migration SQL from ${csvImportPreview.filename}`,
    );
  };

  const handleConnectToEngine = (id: string) => {
    setActiveConnection(id);
    const conn = connections.find((c) => c.id === id);
    if (conn) {
      appendLog(`Connecting to ${conn.name}...`);
      setActivityMessage(`Connecting to ${conn.name}...`);
    }
    void connectConnection(id);
  };

  const handleOptimizeQuery = () => {
    if (!activeTab) {
      return;
    }

    if (activeTab.kind === "dashboard" || activeTab.kind === "bistudio") {
      createQueryTab();
      setActivityMessage(
        "Opened a fresh SQL workspace to write and optimize a query.",
      );
      return;
    }

    if (activeTab.kind === "sql") {
      const optimized = formatSql(activeTab.content);
      updateSqlTabContent(activeTab.id, optimized);
      setWorkspaceTabs((current) =>
        current.map((tab) =>
          tab.id === activeTab.id && tab.kind === "sql"
            ? { ...tab, status: "Optimized" }
            : tab,
        ),
      );
    } else {
      const firstSqlCell = activeTab.cells.find((cell) => cell.kind === "sql");
      if (firstSqlCell) {
        updateNotebookCell(
          activeTab.id,
          firstSqlCell.id,
          formatSql(firstSqlCell.content),
        );
      }
    }

    setRightPanelOpen(true);
    setBottomPanelOpen(true);
    setActivePanelTab("insights");
    setActiveActivity("ai");
    setAiStatusLabel("Optimization ready");
    setActivityMessage(`Optimization draft prepared for ${activeTab.title}.`);
    appendAssistantMessage({
      role: "assistant",
      title: "Optimizer",
      body: "SQL formatting was applied to the active script. Next, run EXPLAIN on a real connection and verify indexes on WHERE, JOIN, and ORDER BY columns.",
    });
  };

  const handleExplainPlan = async () => {
    if (!activeSql.trim()) {
      setExecutionProblems([
        "Write a SQL statement before opening an execution plan.",
      ]);
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      return;
    }

    const connection = await ensureConnected();
    if (!connection) {
      return;
    }

    const explainQuery = buildExplainQuery(connection, activeSql);
    if (!explainQuery) {
      const message = `Explain plans are not configured for ${connection.type} connections yet.`;
      setExecutionProblems([message]);
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      setActivityMessage(message);
      return;
    }

    setIsExecuting(true);
    setSplitView(true);
    setBottomPanelOpen(true);
    setActivePanelTab("insights");
    setActiveActivity("runner");

    try {
      const result = await api.executeQuery(connection, explainQuery);
      setQueryResult(result);
      setQueryRuntimeMs(result.executionTime);
      setExecutionPlanLines(
        result.status === "success"
          ? result.rows.slice(0, 12).map((row) =>
              Object.values(row)
                .map((value) => getCellDisplayValue(value))
                .join(" | "),
            )
          : [result.message || "Failed to retrieve an execution plan."],
      );
      setExecutionProblems(
        result.status === "error"
          ? [result.message || "Failed to retrieve an execution plan."]
          : [],
      );
      setAiStatusLabel(
        result.status === "success"
          ? "Execution plan ready"
          : "Execution failed",
      );
      setActivityMessage(`Execution plan opened for ${activeTab.title}.`);
      appendLog(`Opened explain plan for ${activeTab.title}`);
    } finally {
      setIsExecuting(false);
    }
  };

  const handleConnectDatabase = () => {
    setActiveActivity("settings");
    setLeftPanelOpen(true);
    openConnectionDialog();
    setActivityMessage(
      "Open the real connection dialog to add, test, and save a database connection.",
    );
    appendLog("Opened the connection dialog for a live database session");
    appendAssistantMessage({
      role: "assistant",
      title: "Connection Manager",
      body: "Use the connection dialog to test credentials and save a real database profile for Analyst OS.",
    });
  };

  const handleExplorerSelection = async (section: string, item: string) => {
    setSelectedExplorerItem(item);
    setLeftPanelOpen(true);

    if (section === "Workspace") {
      const workspaceTab = workspaceTabs.find((tab) => tab.title === item);
      if (workspaceTab) {
        setActiveTabId(workspaceTab.id);
        setSelectedExplorerItem(workspaceTab.title);
        setActiveActivity(
          workspaceTab.kind === "notebook"
            ? "notebook"
            : workspaceTab.kind === "dashboard"
              ? "explorer"
              : workspaceTab.kind === "bistudio"
                ? "viz"
                : "sql",
        );
        setActivityMessage(`Opened ${workspaceTab.title}.`);
      }
      return;
    }

    if (section === "Connections") {
      if (item === "Add connection") {
        handleConnectDatabase();
        return;
      }

      const selectedConnection = connections.find(
        (connection) => connection.name === item,
      );
      if (!selectedConnection) {
        return;
      }

      setActiveConnection(selectedConnection.id);
      if (selectedConnection.status !== "connected") {
        await connectConnection(selectedConnection.id);
      }

      setActiveActivity("explorer");
      setActivityMessage(`Focused connection ${selectedConnection.name}.`);
      appendLog(`Switched active connection to ${selectedConnection.name}`);
      return;
    }

    if (
      item === "Loading database objects..." ||
      item === "No tables discovered"
    ) {
      return;
    }

    if (item === "Connect a database to browse tables") {
      handleConnectDatabase();
      return;
    }

    const matchingTab = workspaceTabs.find(
      (tab) => tab.kind === "sql" && tab.content.includes(`FROM ${item}`),
    );
    if (matchingTab) {
      setActiveTabId(matchingTab.id);
      setSelectedExplorerItem(matchingTab.title);
      setActiveActivity("sql");
    } else {
      const nextTab: SqlWorkspaceTab = {
        id: createId("query"),
        kind: "sql",
        title: `${item.split(".").pop() || "table"}.sql`,
        dialect: activeConnection?.type === "mysql" ? "MySQL" : "SQL",
        status: "Draft",
        content: `SELECT\n  *\nFROM ${item}\nLIMIT 100;`,
      };

      setWorkspaceTabs((current) => [...current, nextTab]);
      setActiveTabId(nextTab.id);
      setSelectedExplorerItem(nextTab.title);
    }

    setActiveActivity("tables");
    setBottomPanelOpen(true);
    setActivePanelTab("results");
    setActivityMessage(`Opened ${item} in the query editor.`);
  };

  const handleSuggestedAction = (action: string) => {
    if (action === "Generate SQL from plain English") {
      setRightPanelOpen(true);
      setActiveActivity("ai");
      setAssistantPrompt(
        "Generate SQL to show weekly learner retention by campus.",
      );
      setActivityMessage("AI copilot is ready for SQL generation.");
      return;
    }

    if (action === "Fix migration type mismatches") {
      setActiveActivity("migrations");
      setBottomPanelOpen(true);
      setActivePanelTab("problems");
      setActivityMessage(
        "Migration review opened with type warnings and fixes.",
      );
      return;
    }

    void handleExplainPlan();
  };

  return {
    queryResult,
    isExecuting,
    executionProblems,
    executionPlanLines,
    csvFileInputRef,
    csvImportPreview,
    setCsvImportPreview,
    ensureConnected,
    executeSql,
    handleRunNotebookCell,
    handleRunQuery,
    handleOpenBiStudio,
    handleOpenTemplateLibrary,
    exportAsCSV,
    handleCsvFileChange,
    handleGenerateMigrationSql,
    handleConnectToEngine,
    handleOptimizeQuery,
    handleExplainPlan,
    handleConnectDatabase,
    handleExplorerSelection,
    handleSuggestedAction,
  } as const;
}

export type UseWorkbenchExecutionReturn = ReturnType<typeof useWorkbenchExecution>;
