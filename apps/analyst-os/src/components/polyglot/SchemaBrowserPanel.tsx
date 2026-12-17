import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Table2 } from "lucide-react";
import { useSchemaBrowser } from "../../hooks/use-schema-browser";

/** Left-side schema browser: mock database tables with columns/types + a freshness indicator. */
export function SchemaBrowserPanel() {
  const { data: tables, isLoading } = useSchemaBrowser();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (name: string) =>
    setExpanded((current) => ({ ...current, [name]: !current[name] }));

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-panel-border px-3 py-2.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        Schema Browser
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {isLoading ? (
          <div className="px-2 py-4 text-[12px] text-muted-foreground">Loading tables…</div>
        ) : (
          tables?.map((table) => {
            const key = `${table.schema}.${table.name}`;
            const isOpen = expanded[key] ?? false;
            return (
              <div key={key} className="mb-1">
                <button
                  onClick={() => toggle(key)}
                  className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[12px] text-foreground transition hover:bg-accent/40"
                >
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <Table2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">{key}</span>
                </button>
                {isOpen ? (
                  <div className="ml-6 border-l border-panel-border pl-2">
                    <div className="flex items-center gap-1 py-1 text-[10px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {table.freshness} · {table.rowCount.toLocaleString()} rows
                    </div>
                    {table.columns.map((column) => (
                      <div
                        key={column.name}
                        className="flex items-center justify-between gap-2 py-1 text-[11px]"
                      >
                        <span className="truncate text-foreground">
                          {column.name}
                          {column.primaryKey ? <span className="ml-1 text-amber-500">PK</span> : null}
                        </span>
                        <span className="shrink-0 text-muted-foreground">{column.type}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
