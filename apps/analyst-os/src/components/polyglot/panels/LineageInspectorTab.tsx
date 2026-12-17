import { useLineageGraph } from "../../../hooks/use-lineage-graph";
import { LineageGraph } from "./LineageGraph";

export function LineageInspectorTab() {
  const { data, isLoading } = useLineageGraph();

  if (isLoading || !data) {
    return <div className="p-4 text-[12px] text-muted-foreground">Loading lineage graph…</div>;
  }

  return (
    <div className="h-full overflow-auto p-4">
      <LineageGraph data={data} />
    </div>
  );
}
