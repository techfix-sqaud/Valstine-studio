import {
  Bot,
  ChartColumnBig,
  FileCode2,
  LayoutTemplate,
  NotebookTabs,
  PanelsTopLeft,
  PlayCircle,
  Settings2,
  TableProperties,
  Waypoints,
  Sparkles,
  Microscope,
  Wand2,
  LineChart,
  Lightbulb,
  Sigma,
  Cpu,
  BookOpen,
  Users,
  ShieldCheck,
  BrainCircuit,
  Store,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export type PillarStatus = "live" | "roadmap";

export type PillarId =
  | "explorer"
  | "sql"
  | "runner"
  | "tables"
  | "ai"
  | "viz"
  | "templates"
  | "migrations"
  | "notebook"
  | "settings"
  | "ai-copilot"
  | "dataset-profile"
  | "ai-cleaning"
  | "visual-analytics"
  | "insight-engine"
  | "stats-assistant"
  | "ml-workspace"
  | "storytelling"
  | "collaboration"
  | "governance"
  | "ai-memory"
  | "marketplace"
  | "polyglot";

export interface Pillar {
  id: PillarId;
  label: string;
  icon: LucideIcon;
  status: PillarStatus;
}

/**
 * The 10 ids that make up today's real workbench rail (status: "live").
 * Kept as its own alias so code that must handle every rail id exhaustively
 * (e.g. a Record keyed by id) doesn't also have to cover the roadmap pillars,
 * which don't have workbench-specific content — they render through
 * RoadmapPlaceholder instead (see M1/M4).
 */
export type WorkbenchPillarId =
  | "explorer"
  | "sql"
  | "runner"
  | "tables"
  | "ai"
  | "viz"
  | "templates"
  | "migrations"
  | "notebook"
  | "settings"
  | "polyglot";

/**
 * The current bespoke workbench rail (explorer/sql/runner/tables/ai/viz/
 * templates/migrations/notebook/settings) is kept as-is and "live" here —
 * it gets restructured onto the real shell in the M1 redesign milestone.
 * Everything below it is the Data Science OS vision-doc roadmap, shown as
 * "roadmap" so a redesigned activity rail can render clearly-labeled
 * coming-soon entries instead of pretending they're implemented.
 */
export const PILLARS: Pillar[] = [
  { id: "explorer", label: "Explorer", icon: PanelsTopLeft, status: "live" },
  { id: "sql", label: "SQL Editor", icon: FileCode2, status: "live" },
  { id: "runner", label: "Query Runner", icon: PlayCircle, status: "live" },
  { id: "tables", label: "Data Tables", icon: TableProperties, status: "live" },
  { id: "ai", label: "AI Assistant", icon: Bot, status: "live" },
  { id: "viz", label: "BI Studio", icon: ChartColumnBig, status: "live" },
  { id: "templates", label: "Excel Kit", icon: LayoutTemplate, status: "live" },
  { id: "migrations", label: "Migrations", icon: Waypoints, status: "live" },
  { id: "notebook", label: "Notebook", icon: NotebookTabs, status: "live" },
  { id: "settings", label: "Settings", icon: Settings2, status: "live" },
  { id: "polyglot", label: "Polyglot Notebook", icon: Workflow, status: "live" },

  { id: "ai-copilot", label: "AI Copilot", icon: Sparkles, status: "roadmap" },
  { id: "dataset-profile", label: "Smart Dataset Profile", icon: Microscope, status: "roadmap" },
  { id: "ai-cleaning", label: "AI Data Cleaning", icon: Wand2, status: "roadmap" },
  { id: "visual-analytics", label: "Visual Analytics", icon: LineChart, status: "roadmap" },
  { id: "insight-engine", label: "Automatic Insight Engine", icon: Lightbulb, status: "roadmap" },
  { id: "stats-assistant", label: "Statistical Assistant", icon: Sigma, status: "roadmap" },
  { id: "ml-workspace", label: "ML Workspace", icon: Cpu, status: "roadmap" },
  { id: "storytelling", label: "Business Storytelling", icon: BookOpen, status: "roadmap" },
  { id: "collaboration", label: "Collaboration", icon: Users, status: "roadmap" },
  { id: "governance", label: "Governance", icon: ShieldCheck, status: "roadmap" },
  { id: "ai-memory", label: "AI Memory", icon: BrainCircuit, status: "roadmap" },
  { id: "marketplace", label: "Marketplace", icon: Store, status: "roadmap" },
];
