import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { WorkbenchPillarId } from "../lib/pillars";
import {
  createId,
  createNotebookDraft,
  initialWorkspaceTabs,
  resolveActivityForTab,
  type NotebookCell,
  type PanelTab,
  type SqlWorkspaceTab,
  type WorkspaceTab,
} from "../lib/workbench-shared";

export interface UseWorkbenchWorkspaceParams {
  appendLog: (entry: string) => void;
  setActivityMessage: Dispatch<SetStateAction<string>>;
}

/**
 * Owns activity/tab/panel-visibility/layout state for the workbench, plus
 * the workspace-tab bookkeeping handlers (create/update/close/reorder/open)
 * that only ever touch `workspaceTabs` state. Moved verbatim out of
 * ValstineAnalystOSWorkbench.tsx (Phase 1 decomposition) — behavior-identical.
 */
export function useWorkbenchWorkspace({
  appendLog,
  setActivityMessage,
}: UseWorkbenchWorkspaceParams) {
  // Owned here (rather than in the execution hook, as originally sketched)
  // because createNotebookTab needs it and lives in this hook — threading it
  // in from execution would create a circular hook dependency, since
  // execution in turn needs createQueryTab/createNotebookTab from here.
  const [notebookSequence, setNotebookSequence] = useState(1);
  const [activeActivity, setActiveActivity] =
    useState<WorkbenchPillarId>("explorer");
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [workspaceTabs, setWorkspaceTabs] = useState(initialWorkspaceTabs);
  const [activeTabId, setActiveTabId] = useState(initialWorkspaceTabs[0].id);
  const [activePanelTab, setActivePanelTab] = useState<PanelTab>("results");
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [bottomPanelOpen, setBottomPanelOpen] = useState(false);
  const [splitView, setSplitView] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selectedExplorerItem, setSelectedExplorerItem] = useState(
    initialWorkspaceTabs[0].title,
  );
  const [projectStatusLabel, setProjectStatusLabel] = useState(
    `${initialWorkspaceTabs.length} open`,
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }

      if (event.key === "Escape") {
        setPaletteOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    setProjectStatusLabel(`${workspaceTabs.length} open`);
  }, [workspaceTabs.length]);

  const activeTab = useMemo(
    () =>
      workspaceTabs.find((tab) => tab.id === activeTabId) ?? workspaceTabs[0],
    [activeTabId, workspaceTabs],
  );

  const activeSql = useMemo(() => {
    if (!activeTab) {
      return "";
    }

    if (activeTab.kind === "dashboard" || activeTab.kind === "bistudio") {
      return "";
    }

    if (activeTab.kind === "sql") {
      return activeTab.content;
    }

    return activeTab.cells
      .filter((cell) => cell.kind === "sql")
      .map((cell) => cell.content)
      .join("\n\n");
  }, [activeTab]);

  const updateSqlTabContent = (tabId: string, content: string) => {
    setWorkspaceTabs((current) =>
      current.map((tab) =>
        tab.id === tabId && tab.kind === "sql"
          ? { ...tab, content, status: "Modified" }
          : tab,
      ),
    );
  };

  const updateNotebookCell = (
    tabId: string,
    cellId: string,
    content: string,
  ) => {
    setWorkspaceTabs((current) =>
      current.map((tab) => {
        if (tab.id !== tabId || tab.kind !== "notebook") {
          return tab;
        }

        return {
          ...tab,
          status: "Modified",
          cells: tab.cells.map((cell) =>
            cell.id === cellId ? { ...cell, content } : cell,
          ),
        };
      }),
    );
  };

  const addNotebookCell = (kind: NotebookCell["kind"]) => {
    if (!activeTab || activeTab.kind !== "notebook") {
      return;
    }

    const nextCell: NotebookCell = {
      id: createId("cell"),
      kind,
      content:
        kind === "markdown"
          ? "## New section\nDocument the analytical step here."
          : "SELECT\n  *\nFROM analytics.fact_sessions\nLIMIT 50;",
    };

    setWorkspaceTabs((current) =>
      current.map((tab) =>
        tab.id === activeTab.id && tab.kind === "notebook"
          ? { ...tab, status: "Modified", cells: [...tab.cells, nextCell] }
          : tab,
      ),
    );
    setActivityMessage(
      `${kind === "markdown" ? "Markdown" : "SQL"} cell added to ${activeTab.title}.`,
    );
  };

  const removeNotebookCell = (cellId: string) => {
    if (
      !activeTab ||
      activeTab.kind !== "notebook" ||
      activeTab.cells.length === 1
    ) {
      return;
    }

    setWorkspaceTabs((current) =>
      current.map((tab) =>
        tab.id === activeTab.id && tab.kind === "notebook"
          ? {
              ...tab,
              status: "Modified",
              cells: tab.cells.filter((cell) => cell.id !== cellId),
            }
          : tab,
      ),
    );
  };

  const createQueryTab = () => {
    const sequence =
      workspaceTabs.filter((tab) => tab.kind === "sql").length + 1;
    const nextTab: SqlWorkspaceTab = {
      id: createId("query"),
      kind: "sql",
      title: `query_${sequence}.sql`,
      dialect: "PostgreSQL",
      status: "Draft",
      content:
        "SELECT\n  learner_id,\n  COUNT(*) AS session_count\nFROM analytics.student_sessions\nGROUP BY 1\nORDER BY session_count DESC\nLIMIT 25;",
    };

    setWorkspaceTabs((current) => [...current, nextTab]);
    setActiveTabId(nextTab.id);
    setSelectedExplorerItem(nextTab.title);
    setActiveActivity("sql");
    setActivityMessage(
      `${nextTab.title} created and opened in the query editor.`,
    );
    appendLog(`Created ${nextTab.title}`);
  };

  const createNotebookTab = () => {
    const nextNotebook = createNotebookDraft(notebookSequence);
    setNotebookSequence((value) => value + 1);
    setWorkspaceTabs((current) => [...current, nextNotebook]);
    setActiveTabId(nextNotebook.id);
    setSelectedExplorerItem(nextNotebook.title);
    setActiveActivity("notebook");
    setActivityMessage(
      `${nextNotebook.title} created with starter markdown and SQL cells.`,
    );
    appendLog(`Created ${nextNotebook.title}`);
  };

  const closeWorkspaceTab = (tabId: string) => {
    if (workspaceTabs.length === 1) {
      return;
    }

    const closingIndex = workspaceTabs.findIndex((tab) => tab.id === tabId);
    const remaining = workspaceTabs.filter((tab) => tab.id !== tabId);
    const nextActive =
      remaining[Math.max(0, closingIndex - 1)] ??
      remaining[remaining.length - 1];

    setWorkspaceTabs(remaining);
    if (activeTabId === tabId && nextActive) {
      setActiveTabId(nextActive.id);
      setSelectedExplorerItem(nextActive.title);
      setActiveActivity(resolveActivityForTab(nextActive));
    }
  };

  const reorderWorkspaceTabs = (
    draggedId: string,
    targetId: string,
    before: boolean,
  ) => {
    if (draggedId === targetId) return;
    setWorkspaceTabs((current) => {
      const tabs = [...current];
      const fromIdx = tabs.findIndex((tab) => tab.id === draggedId);
      if (fromIdx === -1) return current;
      const [dragged] = tabs.splice(fromIdx, 1);
      const toIdx = tabs.findIndex((tab) => tab.id === targetId);
      if (toIdx === -1) return current;
      tabs.splice(before ? toIdx : toIdx + 1, 0, dragged);
      return tabs;
    });
  };

  const openWorkspaceTab = (title: string) => {
    const workspaceTab = workspaceTabs.find((tab) => tab.title === title);
    if (!workspaceTab) {
      return;
    }

    setActiveTabId(workspaceTab.id);
    setSelectedExplorerItem(workspaceTab.title);
    setActiveActivity(resolveActivityForTab(workspaceTab));
    setActivityMessage(`Opened ${workspaceTab.title}.`);
  };

  return {
    activeActivity,
    setActiveActivity,
    showRoadmap,
    setShowRoadmap,
    workspaceTabs,
    setWorkspaceTabs,
    activeTabId,
    setActiveTabId,
    activeTab,
    activeSql,
    activePanelTab,
    setActivePanelTab,
    leftPanelOpen,
    setLeftPanelOpen,
    rightPanelOpen,
    setRightPanelOpen,
    bottomPanelOpen,
    setBottomPanelOpen,
    splitView,
    setSplitView,
    paletteOpen,
    setPaletteOpen,
    selectedExplorerItem,
    setSelectedExplorerItem,
    projectStatusLabel,
    notebookSequence,
    updateSqlTabContent,
    updateNotebookCell,
    addNotebookCell,
    removeNotebookCell,
    createQueryTab,
    createNotebookTab,
    closeWorkspaceTab,
    reorderWorkspaceTabs,
    openWorkspaceTab,
  } as const;
}

export type UseWorkbenchWorkspaceReturn = ReturnType<typeof useWorkbenchWorkspace>;
