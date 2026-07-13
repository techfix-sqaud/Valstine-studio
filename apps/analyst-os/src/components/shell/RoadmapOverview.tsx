import { useMemo, useState } from "react";
import { cn } from "@valstine/ui/lib/utils";
import { PILLARS } from "@/lib/pillars";
import { getRoadmapContent } from "@/lib/roadmap-content";
import { RoadmapPlaceholder } from "./RoadmapPlaceholder";

/**
 * A single rail icon ("Roadmap") opens this instead of stacking all 12
 * vision-doc pillars as individual rail icons — keeps the primary nav usable
 * while still giving every pillar a real, individually-labeled destination.
 */
export function RoadmapOverview() {
  const roadmapPillars = useMemo(
    () => PILLARS.filter((pillar) => pillar.status === "roadmap"),
    [],
  );
  const [selectedId, setSelectedId] = useState(roadmapPillars[0]?.id ?? "");
  const selected = roadmapPillars.find((pillar) => pillar.id === selectedId);
  const content = selected ? getRoadmapContent(selected.id) : undefined;

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <div className="w-64 shrink-0 overflow-y-auto border-r border-panel-border p-2">
        <div className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Data Science OS roadmap
        </div>
        {roadmapPillars.map((pillar) => (
          <button
            key={pillar.id}
            onClick={() => setSelectedId(pillar.id)}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-xs transition-colors",
              pillar.id === selectedId
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            )}
          >
            <pillar.icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{pillar.label}</span>
          </button>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        {selected && content ? (
          <RoadmapPlaceholder
            icon={selected.icon}
            title={selected.label}
            tagline={content.tagline}
            description={content.description}
            capabilities={content.capabilities}
          />
        ) : null}
      </div>
    </div>
  );
}
