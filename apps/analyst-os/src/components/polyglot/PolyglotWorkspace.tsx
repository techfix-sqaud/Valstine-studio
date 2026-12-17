import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Group, Panel } from "react-resizable-panels";
import { ResizableHandle } from "@valstine/ui/components/ui/resizable";
import { PolyglotTopBar } from "./PolyglotTopBar";
import { SchemaBrowserPanel } from "./SchemaBrowserPanel";
import { PolyglotBottomPanel } from "./PolyglotBottomPanel";
import { SqlBlock } from "./blocks/SqlBlock";
import { PythonBlock } from "./blocks/PythonBlock";
import { VisualCanvasBlock } from "./blocks/VisualCanvasBlock";
import { useSqlExecution } from "../../hooks/use-sql-execution";
import { usePythonProfile } from "../../hooks/use-python-profile";
import { createId } from "../../lib/workbench-shared";
import type {
  NotebookBlockData,
  PythonBlockData,
  SqlBlockData,
  StarterWorkspace,
  VisualBlockData,
} from "../../lib/polyglot/types";
import starterWorkspaceFixture from "../../../demos/polyglot/starter-workspace.json";

const starterWorkspace = starterWorkspaceFixture as StarterWorkspace;

const createSqlBlock = (): SqlBlockData => ({
  id: createId("sql-block"),
  kind: "sql",
  title: "New SQL block",
  sql: "SELECT\n  *\nFROM analytics.student_sessions\nLIMIT 25;",
});

const createPythonBlock = (): PythonBlockData => ({
  id: createId("py-block"),
  kind: "python",
  title: "New Python block",
  code: 'import pandas as pd\n\ndf = notebook.read("<sql-block-id>")\ndf.describe()',
});

const createVisualBlock = (): VisualBlockData => ({
  id: createId("visual-block"),
  kind: "visual",
  title: "New visual canvas",
  chartType: "line",
});

export interface PolyglotWorkspaceProps {
  theme: string;
  onOpenPalette: () => void;
  /** Incrementing token — bumping it (from the command palette) loads the starter workspace fixture. */
  loadStarterToken: number;
}

/**
 * Top-level Polyglot Notebook workspace: top bar (omnibox + connection/kernel
 * badges), schema browser, a stacked-block notebook canvas (SQL / Python /
 * Visual Canvas blocks, addable/removable/reorderable), and a 4-tab bottom
 * panel. All data comes from the mock `PolyglotDataProvider` via the
 * `use-*` react-query hooks — nothing here talks to a network.
 */
export function PolyglotWorkspace({ theme, onOpenPalette, loadStarterToken }: PolyglotWorkspaceProps) {
  const [blocks, setBlocks] = useState<NotebookBlockData[]>([]);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [runningIds, setRunningIds] = useState<Set<string>>(new Set());

  const sqlExecution = useSqlExecution();
  const pythonProfile = usePythonProfile();

  useEffect(() => {
    if (loadStarterToken > 0) {
      setBlocks(starterWorkspace.blocks.map((block) => ({ ...block })));
    }
  }, [loadStarterToken]);

  const sqlBlocks = blocks.filter((block): block is SqlBlockData => block.kind === "sql");

  const setRunning = (id: string, running: boolean) => {
    setRunningIds((current) => {
      const next = new Set(current);
      if (running) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const runSqlBlock = async (block: SqlBlockData) => {
    setRunning(block.id, true);
    try {
      const result = await sqlExecution.mutateAsync({ sql: block.sql, blockId: block.id });
      setBlocks((current) =>
        current.map((b) => (b.id === block.id && b.kind === "sql" ? { ...b, result } : b)),
      );
    } finally {
      setRunning(block.id, false);
    }
  };

  const runPythonBlock = async (block: PythonBlockData) => {
    const source = sqlBlocks.find((b) => b.id === block.sourceBlockId);
    if (!source?.result) return;
    setRunning(block.id, true);
    try {
      const profile = await pythonProfile.mutateAsync({
        sourceBlockId: block.id,
        sourceResult: source.result,
      });
      setBlocks((current) =>
        current.map((b) => (b.id === block.id && b.kind === "python" ? { ...b, profile } : b)),
      );
    } finally {
      setRunning(block.id, false);
    }
  };

  const removeBlock = (id: string) => setBlocks((current) => current.filter((b) => b.id !== id));

  const moveBlock = (id: string, direction: -1 | 1) => {
    setBlocks((current) => {
      const index = current.findIndex((b) => b.id === id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const toggleCollapsed = (id: string) =>
    setCollapsedIds((current) => ({ ...current, [id]: !current[id] }));

  const addBlock = (kind: NotebookBlockData["kind"]) => {
    const block =
      kind === "sql" ? createSqlBlock() : kind === "python" ? createPythonBlock() : createVisualBlock();
    setBlocks((current) => [...current, block]);
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <PolyglotTopBar onOpenPalette={onOpenPalette} />
      <Group orientation="vertical" className="min-h-0 flex-1 gap-1 p-1">
        <Panel defaultSize="72%" minSize="40%">
          <Group orientation="horizontal" className="h-full min-h-0 gap-1">
            <Panel
              defaultSize="22%"
              minSize="14%"
              maxSize="34%"
              className="overflow-hidden rounded-lg border border-panel-border bg-card"
            >
              <SchemaBrowserPanel />
            </Panel>
            <ResizableHandle withHandle />
            <Panel
              defaultSize="78%"
              minSize="50%"
              className="overflow-hidden rounded-lg border border-panel-border bg-background"
            >
              <div className="flex h-full flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-panel-border px-3 py-2">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    Notebook canvas
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => addBlock("sql")}
                      className="inline-flex items-center gap-1 rounded-md border border-panel-border px-2 py-1 text-[11px] text-foreground transition hover:border-accent"
                    >
                      <Plus className="h-3 w-3" /> SQL
                    </button>
                    <button
                      onClick={() => addBlock("python")}
                      className="inline-flex items-center gap-1 rounded-md border border-panel-border px-2 py-1 text-[11px] text-foreground transition hover:border-accent"
                    >
                      <Plus className="h-3 w-3" /> Python
                    </button>
                    <button
                      onClick={() => addBlock("visual")}
                      className="inline-flex items-center gap-1 rounded-md border border-panel-border px-2 py-1 text-[11px] text-foreground transition hover:border-accent"
                    >
                      <Plus className="h-3 w-3" /> Visual
                    </button>
                  </div>
                </div>
                <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                  {blocks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-panel-border px-4 py-10 text-center text-sm text-muted-foreground">
                      No blocks yet. Add a SQL, Python, or Visual Canvas block above, or open the command
                      palette and run "Open Sample Polyglot Workspace" to load a starter notebook.
                    </div>
                  ) : (
                    blocks.map((block, index) => {
                      const collapsed = collapsedIds[block.id] ?? false;
                      const onToggleCollapsed = () => toggleCollapsed(block.id);
                      const onRemove = () => removeBlock(block.id);
                      const onMoveUp = index > 0 ? () => moveBlock(block.id, -1) : undefined;
                      const onMoveDown = index < blocks.length - 1 ? () => moveBlock(block.id, 1) : undefined;

                      if (block.kind === "sql") {
                        return (
                          <SqlBlock
                            key={block.id}
                            block={block}
                            theme={theme}
                            running={runningIds.has(block.id)}
                            collapsed={collapsed}
                            onToggleCollapsed={onToggleCollapsed}
                            onChangeSql={(sql) =>
                              setBlocks((current) =>
                                current.map((b) => (b.id === block.id && b.kind === "sql" ? { ...b, sql } : b)),
                              )
                            }
                            onRun={() => void runSqlBlock(block)}
                            onRemove={onRemove}
                            onMoveUp={onMoveUp}
                            onMoveDown={onMoveDown}
                          />
                        );
                      }

                      if (block.kind === "python") {
                        const sourceBlock = sqlBlocks.find((b) => b.id === block.sourceBlockId);
                        return (
                          <PythonBlock
                            key={block.id}
                            block={block}
                            theme={theme}
                            running={runningIds.has(block.id)}
                            collapsed={collapsed}
                            onToggleCollapsed={onToggleCollapsed}
                            sourceBlock={sourceBlock}
                            sqlBlocks={sqlBlocks}
                            onChangeCode={(code) =>
                              setBlocks((current) =>
                                current.map((b) =>
                                  b.id === block.id && b.kind === "python" ? { ...b, code } : b,
                                ),
                              )
                            }
                            onChangeSource={(sourceBlockId) =>
                              setBlocks((current) =>
                                current.map((b) =>
                                  b.id === block.id && b.kind === "python" ? { ...b, sourceBlockId } : b,
                                ),
                              )
                            }
                            onRun={() => void runPythonBlock(block)}
                            onRemove={onRemove}
                            onMoveUp={onMoveUp}
                            onMoveDown={onMoveDown}
                          />
                        );
                      }

                      const sourceBlock = sqlBlocks.find((b) => b.id === block.sourceBlockId);
                      return (
                        <VisualCanvasBlock
                          key={block.id}
                          block={block}
                          collapsed={collapsed}
                          onToggleCollapsed={onToggleCollapsed}
                          sourceBlock={sourceBlock}
                          sqlBlocks={sqlBlocks}
                          onChangeSource={(sourceBlockId) =>
                            setBlocks((current) =>
                              current.map((b) =>
                                b.id === block.id && b.kind === "visual" ? { ...b, sourceBlockId } : b,
                              ),
                            )
                          }
                          onRemove={onRemove}
                          onMoveUp={onMoveUp}
                          onMoveDown={onMoveDown}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </Panel>
          </Group>
        </Panel>
        <ResizableHandle withHandle />
        <Panel
          defaultSize="28%"
          minSize="16%"
          className="overflow-hidden rounded-lg border border-panel-border bg-card"
        >
          <PolyglotBottomPanel />
        </Panel>
      </Group>
    </div>
  );
}
