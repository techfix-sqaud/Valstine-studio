import { AlertTriangle, Info, OctagonAlert } from "lucide-react";
import { cn } from "@valstine/ui/lib/utils";
import { useAiDiagnostics } from "../../../hooks/use-ai-diagnostics";
import type { AiDiagnosticSeverity } from "../../../lib/polyglot/types";

const SEVERITY_ICON: Record<AiDiagnosticSeverity, typeof Info> = {
  info: Info,
  warning: AlertTriangle,
  critical: OctagonAlert,
};

const SEVERITY_CLASS: Record<AiDiagnosticSeverity, string> = {
  info: "border-accent/30 bg-accent/10 text-accent-foreground",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  critical: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300",
};

export function AiDiagnosticsTab() {
  const { data: suggestions, isLoading } = useAiDiagnostics();

  if (isLoading) {
    return <div className="p-4 text-[12px] text-muted-foreground">Loading AI diagnostics…</div>;
  }

  return (
    <div className="h-full space-y-2 overflow-auto p-4">
      {suggestions?.map((suggestion) => {
        const Icon = SEVERITY_ICON[suggestion.severity];
        return (
          <div
            key={suggestion.id}
            className={cn("flex gap-2 rounded-xl border px-3 py-3", SEVERITY_CLASS[suggestion.severity])}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="text-[12px] font-medium text-foreground">{suggestion.title}</div>
              <div className="mt-1 text-[12px] leading-5 text-muted-foreground">{suggestion.body}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
