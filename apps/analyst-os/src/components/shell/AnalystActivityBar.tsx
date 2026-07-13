import { Compass, Moon, PanelLeft, PanelLeftClose, Sun } from "lucide-react";
import { cn } from "@valstine/ui/lib/utils";
import { ThemeMenu } from "@valstine/ui/components/theme-menu";
import { THEME_OPTIONS, isDarkTheme } from "@valstine/core/lib/themes";
import { PILLARS, type WorkbenchPillarId } from "@/lib/pillars";

interface AnalystActivityBarProps {
  activeId: WorkbenchPillarId;
  isRoadmapActive: boolean;
  onSelect: (id: WorkbenchPillarId) => void;
  onSelectRoadmap: () => void;
  theme: string;
  onThemeChange: (id: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

const livePillars = PILLARS.filter((pillar) => pillar.status === "live");

/**
 * Studio's ActivityBar pattern (48px icon rail, left accent bar on the
 * active item, bottom-pinned theme/sidebar controls), parameterized over
 * analyst-os's own local activity/tab state instead of the shared app-store.
 * The 12 vision-doc pillars collapse into a single "Roadmap" entry (see
 * RoadmapOverview) rather than 12 more rail icons — a rail with 20+ items
 * stops being usable navigation.
 */
export function AnalystActivityBar({
  activeId,
  isRoadmapActive,
  onSelect,
  onSelectRoadmap,
  theme,
  onThemeChange,
  sidebarOpen,
  onToggleSidebar,
}: AnalystActivityBarProps) {
  return (
    <div className="flex w-12 shrink-0 flex-col items-center gap-0.5 border-r border-panel-border bg-titlebar py-2">
      {livePillars.map((pillar) => {
        const active = pillar.id === activeId && !isRoadmapActive;
        return (
          <button
            key={pillar.id}
            onClick={() => onSelect(pillar.id as WorkbenchPillarId)}
            title={pillar.label}
            className={cn(
              "relative flex h-10 w-10 items-center justify-center rounded-md transition-colors",
              active
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            )}
          >
            {active && (
              <div className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-primary" />
            )}
            <pillar.icon className="h-5 w-5" />
          </button>
        );
      })}

      <div className="my-1 h-px w-6 shrink-0 bg-panel-border" />

      <button
        onClick={onSelectRoadmap}
        title="Roadmap — Data Science OS vision"
        className={cn(
          "relative flex h-10 w-10 items-center justify-center rounded-md transition-colors",
          isRoadmapActive
            ? "bg-accent text-foreground"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        {isRoadmapActive && (
          <div className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-primary" />
        )}
        <Compass className="h-5 w-5" />
      </button>

      <div className="mt-auto flex flex-col items-center gap-0.5">
        <ThemeMenu
          value={theme}
          options={THEME_OPTIONS}
          onChange={onThemeChange}
          align="end"
          triggerClassName="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
          trigger={
            isDarkTheme(theme) ? (
              <Moon className="h-5 w-5" />
            ) : (
              <Sun className="h-5 w-5" />
            )
          }
        />
        <button
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/50 hover:text-foreground"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-5 w-5" />
          ) : (
            <PanelLeft className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
}
