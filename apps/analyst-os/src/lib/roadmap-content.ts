export interface RoadmapContent {
  tagline: string;
  description: string;
  capabilities: string[];
}

// Eagerly bundled: this is a fixed, small set of JSON files known at build
// time, not user-uploaded content, so eager glob-import is simplest and
// keeps the lookup synchronous for callers.
const modules = import.meta.glob("../../demos/roadmap-placeholders/*.json", {
  eager: true,
}) as Record<string, { default: RoadmapContent }>;

const contentById = new Map<string, RoadmapContent>();
for (const [path, mod] of Object.entries(modules)) {
  const id = path.split("/").pop()?.replace(/\.json$/, "");
  if (id) contentById.set(id, mod.default);
}

export function getRoadmapContent(id: string): RoadmapContent | undefined {
  return contentById.get(id);
}
