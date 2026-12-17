import { useQueryLogs } from "../../../hooks/use-query-logs";

export function QueryLogsTab() {
  const { data: logs, isLoading } = useQueryLogs();

  return (
    <div className="h-full overflow-auto p-4 font-mono text-[12px] text-muted-foreground">
      {isLoading ? (
        <div>Loading query logs…</div>
      ) : (
        logs?.map((line, index) => <div key={`${index}-${line}`}>{line}</div>)
      )}
    </div>
  );
}
