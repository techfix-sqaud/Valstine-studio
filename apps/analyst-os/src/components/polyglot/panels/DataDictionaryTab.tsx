import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@valstine/ui/components/ui/table";
import { useDataDictionary } from "../../../hooks/use-data-dictionary";

export function DataDictionaryTab() {
  const { data: entries, isLoading } = useDataDictionary();
  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    if (!entries) return [];
    const needle = filter.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter((entry) =>
      [entry.table, entry.column, entry.type, entry.description].some((field) =>
        field.toLowerCase().includes(needle),
      ),
    );
  }, [entries, filter]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-panel-border px-4 py-2">
        <Search className="h-3.5 w-3.5 text-muted-foreground" />
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by table, column, type, or description..."
          className="w-full bg-transparent text-[12px] text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {isLoading ? (
          <div className="p-4 text-[12px] text-muted-foreground">Loading data dictionary…</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Table</TableHead>
                <TableHead>Column</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((entry) => (
                <TableRow key={`${entry.table}.${entry.column}`}>
                  <TableCell className="whitespace-nowrap font-mono text-[12px]">{entry.table}</TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-[12px]">{entry.column}</TableCell>
                  <TableCell className="whitespace-nowrap text-[11px] text-muted-foreground">{entry.type}</TableCell>
                  <TableCell className="text-[12px]">{entry.description}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
