import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Group, Panel } from "react-resizable-panels";
// Studio is a separate app/deployment now, not a route within this app —
// cross-app "navigation" is a real page load. Defaults to same-origin
// (e.g. behind a shared reverse proxy); override via VITE_STUDIO_URL when
// Studio is hosted on a different origin.
const STUDIO_URL = (import.meta.env.VITE_STUDIO_URL ?? "").replace(/\/$/, "");
function goToStudio(path: "/welcome" | "/studio") {
  window.location.href = `${STUDIO_URL}${path}`;
}
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  Database,
  Download,
  PanelsTopLeft,
  Play,
  Plus,
  Search,
  Sparkles,
  SplitSquareVertical,
  TerminalSquare,
  WandSparkles,
} from "lucide-react";
import { ConnectionDialog } from "@valstine/core/components/ConnectionDialog";
import { ResizableHandle } from "@valstine/ui/components/ui/resizable";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAppStore } from "@valstine/core/store/app-store";
import { isDarkTheme, applyThemeClass, isThemeId } from "@valstine/core/lib/themes";
import { AnalystTitleBar } from "../shell/AnalystTitleBar";
import { AnalystActivityBar } from "../shell/AnalystActivityBar";
import { AnalystTabBar } from "../shell/AnalystTabBar";
import { RoadmapOverview } from "../shell/RoadmapOverview";
import { PolyglotWorkspace } from "../polyglot/PolyglotWorkspace";
import { WorkbenchSidebar } from "./WorkbenchSidebar";
import { WorkbenchBottomPanel } from "./WorkbenchBottomPanel";
import { WorkbenchEditorSurface } from "./WorkbenchEditorSurface";
import { useWorkbenchWorkspace } from "../../hooks/use-workbench-workspace";
import { useWorkbenchConnection } from "../../hooks/use-workbench-connection";
import { useWorkbenchExecution } from "../../hooks/use-workbench-execution";
import { useWorkbenchAssistant } from "../../hooks/use-workbench-assistant";
import {
  accentBorderClass,
  accentSurfaceClass,
  accentTextClass,
  borderClass,
  buildChartModel,
  buildInsightMessage,
  buildWorkbenchChrome,
  chromeSurfaceClass,
  cx,
  editorSurfaceClass,
  ghostButtonClass,
  initialLogEntries,
  modalSurfaceClass,
  panelSurfaceClass,
  panelTabs,
  paletteCommands,
  primaryButtonClass,
  sidebarTitles,
  subtleSurfaceClass,
  textDimClass,
  textMutedClass,
  textStrongClass,
  type PaletteCommand,
} from "../../lib/workbench-shared";

export function ValstineAnalystOSWorkbench() {
  const {
    theme,
    setTheme,
    connections,
    activeConnectionId,
    setActiveConnection,
    connectConnection,
    openConnectionDialog,
    initApp,
  } = useAppStore();

  // Restores persisted theme/connections/settings from the server on mount —
  // without this, setTheme() still saves correctly but nothing ever loads it
  // back, so the theme (and saved connections) silently reset on every reload.
  useEffect(() => {
    initApp();
  }, []);

  const isDark = isDarkTheme(theme);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const [logEntries, setLogEntries] = useState(initialLogEntries);
  const [polyglotStarterToken, setPolyglotStarterToken] = useState(0);
  const appendLog = (entry: string) => {
    setLogEntries((current) => [...current, entry].slice(-10));
  };

  const connection = useWorkbenchConnection({
    connections,
    activeConnectionId,
    setActiveConnection,
  });

  const workspace = useWorkbenchWorkspace({
    appendLog,
    setActivityMessage: connection.setActivityMessage,
  });

  const assistant = useWorkbenchAssistant({
    activeSql: workspace.activeSql,
    activeTabTitle: workspace.activeTab?.title ?? "",
    setActiveActivity: workspace.setActiveActivity,
    setRightPanelOpen: workspace.setRightPanelOpen,
  });

  const execution = useWorkbenchExecution({
    activeConnection: connection.activeConnection,
    activeConnectionId,
    connections,
    connectConnection,
    setActiveConnection,
    openConnectionDialog,
    setAiStatusLabel: connection.setAiStatusLabel,
    setQueryRuntimeMs: connection.setQueryRuntimeMs,
    setActivityMessage: connection.setActivityMessage,
    appendLog,
    appendAssistantMessage: assistant.appendAssistantMessage,
    setAssistantPrompt: assistant.setAssistantPrompt,
    activeTab: workspace.activeTab,
    activeSql: workspace.activeSql,
    workspaceTabs: workspace.workspaceTabs,
    setWorkspaceTabs: workspace.setWorkspaceTabs,
    setActiveTabId: workspace.setActiveTabId,
    setSelectedExplorerItem: workspace.setSelectedExplorerItem,
    setActiveActivity: workspace.setActiveActivity,
    setLeftPanelOpen: workspace.setLeftPanelOpen,
    setRightPanelOpen: workspace.setRightPanelOpen,
    setBottomPanelOpen: workspace.setBottomPanelOpen,
    setActivePanelTab: workspace.setActivePanelTab,
    setSplitView: workspace.setSplitView,
    createQueryTab: workspace.createQueryTab,
    createNotebookTab: workspace.createNotebookTab,
    updateSqlTabContent: workspace.updateSqlTabContent,
    updateNotebookCell: workspace.updateNotebookCell,
  });

  const chartModel = useMemo(
    () => buildChartModel(execution.queryResult),
    [execution.queryResult],
  );
  const insightMessage = useMemo(
    () => buildInsightMessage(execution.queryResult),
    [execution.queryResult],
  );

  const explorerSections = useMemo(
    () => [
      {
        title: "Workspace",
        items: workspace.workspaceTabs.map((tab) => tab.title),
      },
      {
        title: "Connections",
        items: connections.length
          ? connections.map((c) => c.name)
          : ["Add connection"],
      },
      {
        title: "Database Objects",
        items: connection.databaseObjects.length
          ? connection.databaseObjects
          : [
              connection.loadingObjects
                ? "Loading database objects..."
                : connection.activeConnection
                  ? "No tables discovered"
                  : "Connect a database to browse tables",
            ],
      },
    ],
    [
      connection.activeConnection,
      connections,
      connection.databaseObjects,
      connection.loadingObjects,
      workspace.workspaceTabs,
    ],
  );

  const sidebarMeta =
    workspace.activeActivity in sidebarTitles
      ? sidebarTitles[workspace.activeActivity]
      : sidebarTitles.explorer;

  const chrome = useMemo(
    () => buildWorkbenchChrome(theme, isDark),
    [theme, isDark],
  );

  // Decorative glow + grid texture. Branches on the actual theme (not just
  // isDark) so "Black (Space Gray)" gets a neutral glow instead of the same
  // blue-tinted glow as "Dark", and "Light Modern" gets a neutral glow
  // instead of silently reusing "Light"'s blue one. Uses literal rgba colors
  // (not `--analyst-*` CSS vars), so it's kept as-is for visual parity.
  const overlayStyle = useMemo<CSSProperties>(() => {
    if (theme === "black") {
      return {
        backgroundImage:
          "radial-gradient(circle at top left, rgba(255,255,255,0.05), transparent 28%), radial-gradient(circle at 82% 18%, rgba(255,255,255,0.04), transparent 24%), linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)",
      };
    }
    if (theme === "light-modern") {
      return {
        backgroundImage:
          "radial-gradient(circle at top left, rgba(0,0,0,0.05), transparent 28%), radial-gradient(circle at 82% 18%, rgba(0,0,0,0.04), transparent 24%), linear-gradient(rgba(0,0,0,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.025) 1px, transparent 1px)",
      };
    }
    return {
      backgroundImage: isDark
        ? "radial-gradient(circle at top left, rgba(129,168,255,0.18), transparent 28%), radial-gradient(circle at 82% 18%, rgba(64,124,224,0.16), transparent 24%), linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)"
        : "radial-gradient(circle at top left, rgba(33,88,179,0.20), transparent 28%), radial-gradient(circle at 82% 18%, rgba(102,146,223,0.18), transparent 22%), linear-gradient(rgba(34,91,179,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(34,91,179,0.05) 1px, transparent 1px)",
    };
  }, [theme, isDark]);

  const handlePaletteCommand = (command: PaletteCommand) => {
    workspace.setPaletteOpen(false);

    if (command === "Create SQL query") {
      workspace.createQueryTab();
      return;
    }
    if (command === "Create notebook") {
      workspace.createNotebookTab();
      return;
    }
    if (command === "Connect to PostgreSQL warehouse") {
      execution.handleConnectDatabase();
      return;
    }
    if (command === "Generate SQL from natural language") {
      workspace.setRightPanelOpen(true);
      workspace.setActiveActivity("ai");
      assistant.setAssistantPrompt(
        "Generate SQL to show new learners by month and campus.",
      );
      connection.setActivityMessage(
        "AI copilot is ready to generate SQL from a prompt.",
      );
      return;
    }
    if (command === "Import CSV into new table") {
      workspace.setActiveActivity("migrations");
      workspace.setBottomPanelOpen(true);
      workspace.setActivePanelTab("problems");
      connection.setActivityMessage(
        "CSV import flow opened with schema inference and validation enabled.",
      );
      return;
    }
    if (command === "Open BI Studio" || command === "Show retention heatmap") {
      execution.handleOpenBiStudio();
      return;
    }
    if (command === "Open Excel template library") {
      execution.handleOpenTemplateLibrary();
      return;
    }
    if (command === "Open Sample Polyglot Workspace") {
      workspace.setShowRoadmap(false);
      workspace.setActiveActivity("polyglot");
      workspace.setLeftPanelOpen(true);
      setPolyglotStarterToken((token) => token + 1);
      connection.setActivityMessage(
        "Loaded the sample Polyglot Notebook workspace with starter SQL, Python, and visual-canvas blocks.",
      );
      return;
    }

    execution.handleOpenBiStudio();
  };

  const chromeMenus = useMemo(
    () => [
      {
        label: "File",
        items: [
          { label: "New Query", action: workspace.createQueryTab },
          { label: "New Notebook", action: workspace.createNotebookTab },
          { label: "Connect Database", action: execution.handleConnectDatabase },
        ],
      },
      {
        label: "Edit",
        items: [
          { label: "Command Palette", action: () => workspace.setPaletteOpen(true) },
        ],
      },
      {
        label: "View",
        items: [
          {
            label: workspace.leftPanelOpen ? "Hide Explorer" : "Show Explorer",
            action: () => workspace.setLeftPanelOpen((open) => !open),
          },
          {
            label: workspace.rightPanelOpen ? "Hide Assistant" : "Show Assistant",
            action: () => workspace.setRightPanelOpen((open) => !open),
          },
          {
            label: workspace.bottomPanelOpen ? "Hide Panel" : "Show Panel",
            action: () => workspace.setBottomPanelOpen((open) => !open),
          },
        ],
      },
      {
        label: "Go",
        items: [
          { label: "Product Hub", action: () => goToStudio("/welcome") },
          { label: "Open Studio", action: () => goToStudio("/studio") },
        ],
      },
      {
        label: "Run",
        items: [
          { label: "Run Active Query", action: () => void execution.handleRunQuery() },
          { label: "Optimize Active Query", action: execution.handleOptimizeQuery },
          { label: "Explain Plan", action: () => void execution.handleExplainPlan() },
        ],
      },
      {
        label: "Terminal",
        items: [
          {
            label: workspace.bottomPanelOpen ? "Hide Panel" : "Show Panel",
            action: () => workspace.setBottomPanelOpen((open) => !open),
          },
        ],
      },
      {
        label: "Help",
        items: [
          { label: "Open BI Studio", action: execution.handleOpenBiStudio },
          { label: "Open Template Library", action: execution.handleOpenTemplateLibrary },
        ],
      },
    ],
    [
      workspace.bottomPanelOpen,
      workspace.createNotebookTab,
      workspace.createQueryTab,
      execution.handleConnectDatabase,
      execution.handleExplainPlan,
      execution.handleOpenBiStudio,
      execution.handleOpenTemplateLibrary,
      execution.handleOptimizeQuery,
      execution.handleRunQuery,
      workspace.leftPanelOpen,
      workspace.rightPanelOpen,
    ],
  );

  const isPolyglotActive = workspace.activeActivity === "polyglot" && !workspace.showRoadmap;

  return (
    <div className={cx("relative h-screen overflow-hidden", textStrongClass)}>
      <div
        className="pointer-events-none absolute inset-0 bg-[size:auto,auto,32px_32px,32px_32px] opacity-60"
        style={overlayStyle}
      />
      <div className="relative flex h-full flex-col backdrop-blur-[1px]">
        <AnalystTitleBar
          menus={chromeMenus}
          connectionLabel={connection.connectedLabel}
          onOpenPalette={() => workspace.setPaletteOpen(true)}
          rightPanelOpen={workspace.rightPanelOpen}
          onToggleRightPanel={() => workspace.setRightPanelOpen((open) => !open)}
        />

        <div className="flex min-h-0 flex-1 gap-1 overflow-hidden bg-canvas p-1">
          <AnalystActivityBar
            activeId={workspace.activeActivity}
            isRoadmapActive={workspace.showRoadmap}
            onSelect={(id) => {
              workspace.setShowRoadmap(false);
              workspace.setActiveActivity(id);
              workspace.setLeftPanelOpen(true);
            }}
            onSelectRoadmap={() => workspace.setShowRoadmap(true)}
            theme={theme}
            onThemeChange={(id) => {
              if (isThemeId(id)) setTheme(id);
            }}
            sidebarOpen={workspace.leftPanelOpen}
            onToggleSidebar={() => workspace.setLeftPanelOpen((open) => !open)}
          />

          {workspace.showRoadmap ? (
            <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-panel-border bg-card shadow-sm">
              <RoadmapOverview />
            </div>
          ) : isPolyglotActive ? (
            <div className="min-w-0 flex-1 overflow-hidden rounded-lg border border-panel-border bg-card shadow-sm">
              <PolyglotWorkspace
                theme={theme}
                onOpenPalette={() => workspace.setPaletteOpen(true)}
                loadStarterToken={polyglotStarterToken}
              />
            </div>
          ) : (
            <Group orientation="horizontal" className="flex min-w-0 flex-1 gap-1">
              {workspace.leftPanelOpen ? (
                <Panel
                  id="analyst-left-panel"
                  defaultSize="13%"
                  minSize="10%"
                  maxSize="24%"
                  className="rounded-lg border border-panel-border shadow-sm overflow-hidden"
                >
                  <section
                    className={cx(
                      "flex h-full min-w-0 flex-col overflow-hidden",
                      chrome.explorerSurface.className,
                    )}
                    style={chrome.explorerSurface.style}
                  >
                    <div
                      className={cx("border-b px-4 py-4", chrome.explorerBorder.className)}
                      style={chrome.explorerBorder.style}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div
                            className={cx(
                              "text-[10px] uppercase tracking-[0.24em]",
                              chrome.explorerDimText.className,
                            )}
                            style={chrome.explorerDimText.style}
                          >
                            {sidebarMeta.eyebrow}
                          </div>
                          <div
                            className={cx(
                              "mt-2 text-lg font-semibold",
                              chrome.explorerText.className,
                            )}
                            style={chrome.explorerText.style}
                          >
                            {sidebarMeta.heading}
                          </div>
                          <div
                            className={cx(
                              "mt-1 text-[12px] leading-5",
                              chrome.explorerMutedText.className,
                            )}
                            style={chrome.explorerMutedText.style}
                          >
                            {sidebarMeta.summary}
                          </div>
                        </div>
                        <button
                          onClick={() => workspace.setLeftPanelOpen(false)}
                          className={cx(
                            "rounded-lg border p-2 transition",
                            chrome.explorerBorder.className,
                            chrome.explorerElevated.className,
                            chrome.explorerMutedText.className,
                            isDark
                              ? "hover:border-white/25 hover:text-white"
                              : "hover:border-accent hover:text-foreground",
                          )}
                          style={{
                            ...chrome.explorerBorder.style,
                            ...chrome.explorerElevated.style,
                            ...chrome.explorerMutedText.style,
                          }}
                          aria-label="Close explorer panel"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                      </div>
                      <div
                        onClick={() => workspace.setPaletteOpen(true)}
                        className={cx(
                          "mt-4 flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2",
                          chrome.explorerBorder.className,
                          chrome.explorerElevated.className,
                          chrome.explorerMutedText.className,
                        )}
                        style={{
                          ...chrome.explorerBorder.style,
                          ...chrome.explorerElevated.style,
                          ...chrome.explorerMutedText.style,
                        }}
                      >
                        <Search className="h-4 w-4" />
                        <span className="text-[12px]">
                          Search tables, files, notebooks, and commands...
                        </span>
                      </div>
                    </div>
                    <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
                      <WorkbenchSidebar
                        activeActivity={workspace.activeActivity}
                        chrome={chrome}
                        isDark={isDark}
                        csvImportPreview={execution.csvImportPreview}
                        setCsvImportPreview={execution.setCsvImportPreview}
                        onImportCsvClick={() => execution.csvFileInputRef.current?.click()}
                        handleGenerateMigrationSql={execution.handleGenerateMigrationSql}
                        queryResult={execution.queryResult}
                        handleOpenBiStudio={execution.handleOpenBiStudio}
                        exportAsCSV={execution.exportAsCSV}
                        createNotebookTab={workspace.createNotebookTab}
                        connections={connections}
                        handleConnectDatabase={execution.handleConnectDatabase}
                        explorerSections={explorerSections}
                        selectedExplorerItem={workspace.selectedExplorerItem}
                        handleExplorerSelection={execution.handleExplorerSelection}
                      />
                    </div>
                  </section>
                </Panel>
              ) : null}

              {workspace.leftPanelOpen ? <ResizableHandle withHandle /> : null}

              <Panel defaultSize="53%" minSize="36%">
                <Group orientation="vertical" className="h-full min-w-0 gap-1">
                  <Panel
                    defaultSize="64%"
                    minSize="36%"
                    className="rounded-lg border border-panel-border shadow-sm overflow-hidden"
                  >
                    <section
                      className={cx(
                        "flex h-full min-w-0 flex-col overflow-hidden",
                        editorSurfaceClass,
                      )}
                    >
                      <div className={cx("border-b", borderClass)}>
                        <div className="px-1 pt-1">
                          <AnalystTabBar
                            tabs={workspace.workspaceTabs}
                            activeTabId={workspace.activeTabId}
                            onSelect={(tabId) => {
                              const tab = workspace.workspaceTabs.find((t) => t.id === tabId);
                              if (tab) workspace.openWorkspaceTab(tab.title);
                            }}
                            onClose={workspace.closeWorkspaceTab}
                            onReorder={workspace.reorderWorkspaceTabs}
                            onNew={workspace.createQueryTab}
                          />
                        </div>

                        <div
                          className={cx(
                            "flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3",
                            borderClass,
                          )}
                        >
                          <div
                            className={cx(
                              "flex min-w-0 flex-wrap items-center gap-2 text-[12px]",
                              textMutedClass,
                            )}
                          >
                            {workspace.activeTab.kind === "bistudio" ? (
                              <>
                                <button onClick={workspace.createQueryTab} className={primaryButtonClass}>
                                  <Play className="mr-2 inline h-3.5 w-3.5" />
                                  New Query
                                </button>
                                {execution.queryResult?.status === "success" &&
                                execution.queryResult.rows.length > 0 ? (
                                  <button
                                    onClick={() => execution.exportAsCSV(execution.queryResult, "bi_studio_export")}
                                    className={ghostButtonClass}
                                  >
                                    <Download className="mr-2 inline h-3.5 w-3.5" />
                                    Export CSV
                                  </button>
                                ) : null}
                              </>
                            ) : workspace.activeTab.kind === "dashboard" ? (
                              <>
                                <button onClick={workspace.createQueryTab} className={primaryButtonClass}>
                                  <Play className="mr-2 inline h-3.5 w-3.5" />
                                  New Query
                                </button>
                                <button onClick={workspace.createNotebookTab} className={ghostButtonClass}>
                                  <Plus className="mr-2 inline h-3.5 w-3.5" />
                                  New Notebook
                                </button>
                                <button onClick={execution.handleConnectDatabase} className={ghostButtonClass}>
                                  <Database className="mr-2 inline h-3.5 w-3.5" />
                                  Connect Database
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={execution.handleRunQuery} className={primaryButtonClass}>
                                  <Play className="mr-2 inline h-3.5 w-3.5" />
                                  {workspace.activeTab.kind === "notebook" ? "Run Notebook" : "Run Query"}
                                </button>
                                <button
                                  onClick={execution.handleOptimizeQuery}
                                  className={cx(
                                    "rounded-lg border px-3 py-2 transition hover:border-accent hover:text-foreground",
                                    borderClass,
                                    subtleSurfaceClass,
                                  )}
                                >
                                  <WandSparkles className="mr-2 inline h-3.5 w-3.5" />
                                  Optimize
                                </button>
                                <button
                                  onClick={execution.handleExplainPlan}
                                  className={cx(
                                    "rounded-lg border px-3 py-2 transition hover:border-accent hover:text-foreground",
                                    borderClass,
                                    subtleSurfaceClass,
                                  )}
                                >
                                  <PanelsTopLeft className="mr-2 inline h-3.5 w-3.5" />
                                  Explain Plan
                                </button>
                                {workspace.activeTab.kind === "notebook" ? (
                                  <>
                                    <button
                                      onClick={() => workspace.addNotebookCell("markdown")}
                                      className={ghostButtonClass}
                                    >
                                      <Plus className="mr-2 inline h-3.5 w-3.5" />
                                      Markdown Cell
                                    </button>
                                    <button
                                      onClick={() => workspace.addNotebookCell("sql")}
                                      className={ghostButtonClass}
                                    >
                                      <Plus className="mr-2 inline h-3.5 w-3.5" />
                                      SQL Cell
                                    </button>
                                  </>
                                ) : null}
                              </>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => workspace.setSplitView((value) => !value)}
                              className={cx(
                                "rounded-lg border px-3 py-2 text-[12px] transition hover:border-accent",
                                borderClass,
                                subtleSurfaceClass,
                                textStrongClass,
                              )}
                            >
                              <SplitSquareVertical className="mr-2 inline h-3.5 w-3.5" />
                              {workspace.splitView ? "Single View" : "Split View"}
                            </button>
                            <button
                              onClick={() => workspace.setPaletteOpen(true)}
                              className={cx(
                                "rounded-lg border px-3 py-2 text-[12px] transition hover:border-accent",
                                borderClass,
                                subtleSurfaceClass,
                                textStrongClass,
                              )}
                            >
                              <Command className="mr-2 inline h-3.5 w-3.5" />
                              Palette
                            </button>
                          </div>
                        </div>
                      </div>

                      <div
                        className={cx(
                          "grid min-h-0 flex-1 gap-4 p-4",
                          workspace.splitView &&
                            workspace.activeTab.kind !== "bistudio" &&
                            workspace.activeTab.kind !== "dashboard"
                            ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]"
                            : "grid-cols-1",
                        )}
                      >
                        <WorkbenchEditorSurface
                          activeTab={workspace.activeTab}
                          activeActivity={workspace.activeActivity}
                          theme={theme}
                          queryResult={execution.queryResult}
                          activityMessage={connection.activityMessage}
                          aiStatusLabel={connection.aiStatusLabel}
                          connectedLabel={connection.connectedLabel}
                          connections={connections}
                          logEntries={logEntries}
                          onConnectDatabase={execution.handleConnectDatabase}
                          onConnectToEngine={execution.handleConnectToEngine}
                          onCreateNotebook={workspace.createNotebookTab}
                          onCreateQuery={workspace.createQueryTab}
                          onOpenBiStudio={execution.handleOpenBiStudio}
                          onOpenTemplateLibrary={execution.handleOpenTemplateLibrary}
                          queryRuntimeMs={connection.queryRuntimeMs}
                          workspaceCount={workspace.workspaceTabs.length}
                          handleRunNotebookCell={execution.handleRunNotebookCell}
                          removeNotebookCell={workspace.removeNotebookCell}
                          updateNotebookCell={workspace.updateNotebookCell}
                          updateSqlTabContent={workspace.updateSqlTabContent}
                        />

                        {workspace.splitView &&
                        workspace.activeTab.kind !== "bistudio" &&
                        workspace.activeTab.kind !== "dashboard" ? (
                          <div className="grid min-h-0 gap-4 lg:grid-rows-[1fr_1fr]">
                            <div
                              className={cx("overflow-auto rounded-2xl border p-4", borderClass, panelSurfaceClass)}
                            >
                              <div className={cx("text-[10px] uppercase tracking-[0.24em]", accentTextClass)}>
                                Execution Plan
                              </div>
                              <div className="mt-3 space-y-3">
                                {(execution.executionPlanLines.length
                                  ? execution.executionPlanLines
                                  : ["Run EXPLAIN on a live query to inspect the current execution plan."]
                                ).map((item) => (
                                  <div
                                    key={item}
                                    className={cx(
                                      "rounded-xl border px-3 py-3 text-[12px]",
                                      borderClass,
                                      editorSurfaceClass,
                                      textStrongClass,
                                    )}
                                  >
                                    {item}
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div
                              className={cx("overflow-auto rounded-2xl border p-4", borderClass, panelSurfaceClass)}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className={cx("text-[10px] uppercase tracking-[0.24em]", accentTextClass)}>
                                    Visualization Builder
                                  </div>
                                  <div className={cx("mt-2 text-sm font-medium", textStrongClass)}>
                                    Result Preview
                                  </div>
                                </div>
                                <Download className={cx("h-4 w-4", textDimClass)} />
                              </div>
                              {chartModel ? (
                                <div className="mt-2 h-32">
                                  <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={chartModel.points} barSize={14}>
                                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                      <XAxis
                                        dataKey="label"
                                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }}
                                      />
                                      <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 9 }} />
                                      <Tooltip
                                        contentStyle={{
                                          background: "hsl(var(--popover))",
                                          border: "1px solid hsl(var(--border))",
                                          borderRadius: 8,
                                          fontSize: 11,
                                        }}
                                      />
                                      <Bar dataKey="value" fill="hsl(var(--accent))" radius={[3, 3, 0, 0]} />
                                    </BarChart>
                                  </ResponsiveContainer>
                                </div>
                              ) : (
                                <div
                                  className={cx(
                                    "mt-4 rounded-xl border px-4 py-8 text-center text-sm",
                                    borderClass,
                                    editorSurfaceClass,
                                    textMutedClass,
                                  )}
                                >
                                  Run a live query that returns at least one numeric column to build a chart here.
                                </div>
                              )}
                              <div className={cx("mt-4 text-[12px] leading-5", textMutedClass)}>
                                {insightMessage}
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </section>
                  </Panel>

                  {workspace.bottomPanelOpen ? <ResizableHandle withHandle /> : null}

                  {workspace.bottomPanelOpen ? (
                    <Panel
                      id="analyst-bottom-panel"
                      defaultSize="36%"
                      minSize="18%"
                      className="rounded-lg border border-panel-border shadow-sm overflow-hidden"
                    >
                      <section
                        className={cx("flex h-full flex-col overflow-hidden border-t", borderClass, chromeSurfaceClass)}
                      >
                        <div className={cx("flex items-center justify-between border-b px-4 py-2.5", borderClass)}>
                          <div className="flex items-center gap-1">
                            {panelTabs.map((tab) => (
                              <button
                                key={tab}
                                onClick={() => workspace.setActivePanelTab(tab)}
                                className={cx(
                                  "rounded-lg px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] transition",
                                  workspace.activePanelTab === tab
                                    ? cx(accentSurfaceClass, accentTextClass)
                                    : cx(textDimClass, "hover:bg-muted hover:text-foreground"),
                                )}
                              >
                                {tab}
                              </button>
                            ))}
                          </div>
                          <div className={cx("flex items-center gap-2 text-[12px]", textDimClass)}>
                            <button
                              onClick={() => workspace.setBottomPanelOpen(false)}
                              className={cx(
                                "rounded-lg border p-2 transition hover:border-accent hover:text-foreground",
                                borderClass,
                                subtleSurfaceClass,
                              )}
                              aria-label="Close bottom panel"
                            >
                              <ChevronDown className="h-4 w-4" />
                            </button>
                            <TerminalSquare className="h-4 w-4" />
                            Runtime {connection.queryRuntimeMs} ms
                          </div>
                        </div>
                        <div className="min-h-0 flex-1 overflow-auto">
                          <WorkbenchBottomPanel
                            activePanelTab={workspace.activePanelTab}
                            logEntries={logEntries}
                            executionProblems={execution.executionProblems}
                            executionPlanLines={execution.executionPlanLines}
                            activeConnection={connection.activeConnection}
                            queryRuntimeMs={connection.queryRuntimeMs}
                            insightMessage={insightMessage}
                            isExecuting={execution.isExecuting}
                            queryResult={execution.queryResult}
                          />
                        </div>
                      </section>
                    </Panel>
                  ) : null}
                </Group>
              </Panel>

              {workspace.rightPanelOpen ? <ResizableHandle withHandle /> : null}

              {workspace.rightPanelOpen ? (
                <Panel
                  id="analyst-right-panel"
                  defaultSize="25%"
                  minSize="20%"
                  maxSize="32%"
                  className="rounded-lg border border-panel-border shadow-sm overflow-hidden"
                >
                  <section className={cx("flex h-full min-w-0 flex-col overflow-hidden", panelSurfaceClass)}>
                    <div className={cx("border-b px-4 py-4", borderClass)}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className={cx("text-[10px] uppercase tracking-[0.24em]", accentTextClass)}>
                            <ConnectionDialog />
                            AI Assistant
                          </div>
                          <div className={cx("mt-2 text-lg font-semibold", textStrongClass)}>
                            Real database copilot
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Sparkles className={cx("h-4 w-4", accentTextClass)} />
                          <button
                            onClick={() => workspace.setRightPanelOpen(false)}
                            className={cx(
                              "rounded-lg border p-2 transition hover:border-accent hover:text-foreground",
                              borderClass,
                              subtleSurfaceClass,
                              textMutedClass,
                            )}
                            aria-label="Close assistant panel"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className={cx("mt-2 text-[12px] leading-5", textMutedClass)}>
                        Prompt against the active editor or notebook state for explanations, SQL drafts, and
                        optimization guidance.
                      </div>
                    </div>

                    <div className="min-h-0 flex-1 space-y-3 overflow-auto px-4 py-4">
                      {assistant.assistantFeed.map((message, index) => (
                        <div
                          key={`${message.role}-${index}-${message.title}`}
                          className={cx(
                            "rounded-2xl border px-3 py-3",
                            message.role === "assistant"
                              ? cx(accentBorderClass, accentSurfaceClass)
                              : cx(borderClass, subtleSurfaceClass),
                          )}
                        >
                          <div className={cx("text-[10px] uppercase tracking-[0.18em]", textDimClass)}>
                            {message.title}
                          </div>
                          <div className={cx("mt-2 text-[12px] leading-5", textStrongClass)}>{message.body}</div>
                        </div>
                      ))}
                    </div>

                    <div className={cx("border-t px-4 py-4", borderClass)}>
                      <div className={cx("rounded-2xl border p-3", borderClass, editorSurfaceClass)}>
                        <div className={cx("mb-3 flex items-center gap-2 text-[12px]", textMutedClass)}>
                          <Bell className={cx("h-4 w-4", accentTextClass)} />
                          Suggested actions
                        </div>
                        <div className="space-y-2">
                          {[
                            "Generate SQL from plain English",
                            "Fix migration type mismatches",
                            "Explain slow query plan",
                          ].map((action) => (
                            <button
                              key={action}
                              onClick={() => execution.handleSuggestedAction(action)}
                              className={cx(
                                "w-full rounded-xl border px-3 py-2 text-left text-[12px] transition hover:border-accent",
                                borderClass,
                                subtleSurfaceClass,
                                textStrongClass,
                              )}
                            >
                              {action}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className={cx("mt-3 rounded-2xl border p-3", borderClass, editorSurfaceClass)}>
                        <textarea
                          value={assistant.assistantPrompt}
                          onChange={(event) => assistant.setAssistantPrompt(event.target.value)}
                          placeholder="Ask about the active query, notebook, or result set"
                          className={cx(
                            "min-h-[88px] w-full resize-none border-0 bg-transparent text-sm leading-6 outline-none",
                            textStrongClass,
                          )}
                        />
                        <div className="mt-3 flex justify-end">
                          <button onClick={assistant.handleSendAssistantPrompt} className={primaryButtonClass}>
                            Send Prompt
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                </Panel>
              ) : null}
            </Group>
          )}
        </div>

        {/* ── Bottom status bar ── */}
        <footer
          className={cx(
            "flex h-7 shrink-0 items-center justify-between border-t px-4",
            chrome.statusBarBorder.className,
            chrome.statusBarSurface.className,
          )}
          style={{ ...chrome.statusBarBorder.style, ...chrome.statusBarSurface.style }}
        >
          <div
            className={cx("flex items-center gap-4 font-mono text-[11px]", chrome.statusBarMutedText.className)}
            style={chrome.statusBarMutedText.style}
          >
            <span className="flex items-center gap-1.5">
              <span
                className={cx(
                  "h-2 w-2 rounded-full",
                  connection.activeConnection?.status === "connected" ? "bg-emerald-400" : "bg-amber-400",
                )}
              />
              {connection.connectedLabel}
            </span>
            {connection.queryRuntimeMs > 0 && <span>⚡ {connection.queryRuntimeMs}ms</span>}
            <span>AI · {connection.aiStatusLabel}</span>
          </div>
          <div
            className={cx("flex items-center gap-4 font-mono text-[11px]", chrome.statusBarDimText.className)}
            style={chrome.statusBarDimText.style}
          >
            <span>{workspace.workspaceTabs.length} open</span>
            <span>UTF-8</span>
            <span>SQL</span>
            <span className={chrome.statusBarAccentText.className} style={chrome.statusBarAccentText.style}>
              Analyst OS
            </span>
          </div>
        </footer>
      </div>

      <input
        ref={execution.csvFileInputRef}
        type="file"
        accept=".csv"
        aria-hidden="true"
        className="sr-only"
        onChange={execution.handleCsvFileChange}
      />

      {workspace.paletteOpen ? (
        <div
          className="absolute inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-20 backdrop-blur-sm"
          onClick={() => workspace.setPaletteOpen(false)}
        >
          <div
            className={cx(
              "w-full max-w-2xl rounded-2xl border shadow-[0_25px_80px_rgba(0,0,0,0.18)]",
              borderClass,
              modalSurfaceClass,
            )}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={cx("flex items-center gap-3 border-b px-4 py-4", borderClass, textMutedClass)}>
              <Search className="h-4 w-4" />
              <span className="text-sm">
                Create tabs, notebooks, connections, and visualizations from the command palette
              </span>
            </div>
            <div className="p-3">
              {paletteCommands.map((command) => (
                <button
                  key={command}
                  onClick={() => handlePaletteCommand(command)}
                  className={cx(
                    "flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition hover:bg-muted",
                    textStrongClass,
                  )}
                >
                  <span>{command}</span>
                  <span className={cx("text-[10px] uppercase tracking-[0.22em]", textDimClass)}>enter</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
