import { useCallback, useEffect, useRef, useState } from "react";
import { X, Plus, FileCode2, NotebookTabs, LayoutDashboard, ChartColumnBig } from "lucide-react";
import { cn } from "@valstine/ui/lib/utils";

export interface AnalystTab {
  id: string;
  kind: "sql" | "notebook" | "dashboard" | "bistudio";
  title: string;
  dialect?: string;
  status?: string;
}

interface AnalystTabBarProps {
  tabs: AnalystTab[];
  activeTabId: string;
  onSelect: (tabId: string) => void;
  onClose: (tabId: string) => void;
  onReorder: (draggedId: string, targetId: string, before: boolean) => void;
  onNew: () => void;
}

const iconForKind = {
  sql: FileCode2,
  notebook: NotebookTabs,
  dashboard: LayoutDashboard,
  bistudio: ChartColumnBig,
} as const;

/**
 * Visually/behaviorally cloned from Studio's TabBar.tsx (same active/inactive
 * classnames, drag-to-reorder, hover-close), bound to analyst-os's own local
 * workspaceTabs state via props rather than the shared app-store — the two
 * tab models (this app's sql/notebook/dashboard/bistudio union vs. Studio's
 * QueryTab) are intentionally kept separate.
 */
export function AnalystTabBar({
  tabs,
  activeTabId,
  onSelect,
  onClose,
  onReorder,
  onNew,
}: AnalystTabBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; before: boolean } | null>(null);

  useEffect(() => {
    const el = scrollRef.current?.querySelector('[data-active="true"]');
    el?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeTabId]);

  const handleDragStart = useCallback((e: React.DragEvent, tabId: string) => {
    setDraggedId(tabId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setDragImage(e.currentTarget as HTMLElement, 20, 14);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, tabId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const before = e.clientX < rect.left + rect.width / 2;
    setDropTarget({ id: tabId, before });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, tabId: string) => {
      e.preventDefault();
      if (draggedId && draggedId !== tabId) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const before = e.clientX < rect.left + rect.width / 2;
        onReorder(draggedId, tabId, before);
      }
      setDraggedId(null);
      setDropTarget(null);
    },
    [draggedId, onReorder],
  );

  const handleDragEnd = useCallback(() => {
    setDraggedId(null);
    setDropTarget(null);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!scrollRef.current?.contains(e.relatedTarget as Node)) {
      setDropTarget(null);
    }
  }, []);

  return (
    <div
      ref={scrollRef}
      onDragLeave={handleDragLeave}
      className="flex shrink-0 items-center gap-1 overflow-x-auto overflow-y-hidden scrollbar-none px-0.5 py-0.5"
    >
      {tabs.map((tab) => {
        const Icon = iconForKind[tab.kind] ?? FileCode2;
        const isDragging = draggedId === tab.id;
        const isDropLeft = dropTarget?.id === tab.id && dropTarget.before;
        const isDropRight = dropTarget?.id === tab.id && !dropTarget.before;

        return (
          <button
            key={tab.id}
            data-active={activeTabId === tab.id}
            draggable
            onClick={() => onSelect(tab.id)}
            onDragStart={(e) => handleDragStart(e, tab.id)}
            onDragOver={(e) => handleDragOver(e, tab.id)}
            onDrop={(e) => handleDrop(e, tab.id)}
            onDragEnd={handleDragEnd}
            className={cn(
              "group relative flex h-8 max-w-[220px] shrink-0 select-none items-center gap-1.5 rounded-md border px-3 text-xs transition-colors",
              activeTabId === tab.id
                ? "border-panel-border bg-background text-foreground shadow-sm"
                : "border-transparent bg-tab-inactive text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
              isDragging && "opacity-40",
            )}
          >
            {isDropLeft && (
              <span className="pointer-events-none absolute bottom-1 left-0 top-1 z-10 w-0.5 rounded-full bg-primary" />
            )}

            <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{tab.title}</span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                onClose(tab.id);
              }}
              className="ml-1 shrink-0 rounded p-0.5 opacity-0 transition-opacity hover:bg-secondary group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </span>

            {isDropRight && (
              <span className="pointer-events-none absolute bottom-1 right-0 top-1 z-10 w-0.5 rounded-full bg-primary" />
            )}
          </button>
        );
      })}
      <button
        onClick={onNew}
        title="New query"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
