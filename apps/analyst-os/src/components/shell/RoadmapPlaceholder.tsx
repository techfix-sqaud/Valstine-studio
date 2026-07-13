import type { LucideIcon } from "lucide-react";
import { Compass } from "lucide-react";
import { cn } from "@valstine/ui/lib/utils";

export interface RoadmapPlaceholderProps {
  icon: LucideIcon;
  title: string;
  tagline: string;
  description: string;
  capabilities: string[];
  className?: string;
}

/**
 * The single reusable "coming soon" screen for every not-yet-built Data
 * Science OS pillar. Never claims a capability works — it names the pillar,
 * explains the pitch, and lists what's planned, so a roadmap nav entry never
 * reads as a dead click or a fake-functional feature.
 */
export function RoadmapPlaceholder({
  icon: Icon,
  title,
  tagline,
  description,
  capabilities,
  className,
}: RoadmapPlaceholderProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col items-center justify-center overflow-auto p-8",
        className,
      )}
    >
      <div className="w-full max-w-lg rounded-lg border border-panel-border bg-card p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-panel-border bg-accent/50 text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">{title}</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-panel-border bg-secondary px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                <Compass className="h-2.5 w-2.5" />
                Roadmap
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{tagline}</p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-foreground/90">
          {description}
        </p>

        <div className="mt-4 border-t border-panel-border pt-4">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Planned capabilities
          </div>
          <ul className="mt-2 space-y-1.5">
            {capabilities.map((capability) => (
              <li
                key={capability}
                className="flex items-start gap-2 text-xs text-foreground/80"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                {capability}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-[11px] text-muted-foreground">
          Not built yet — this screen describes what's planned, not what's
          working today.
        </p>
      </div>
    </div>
  );
}
