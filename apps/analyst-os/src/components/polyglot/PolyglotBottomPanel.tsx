import { Tabs, TabsContent, TabsList, TabsTrigger } from "@valstine/ui/components/ui/tabs";
import { QueryLogsTab } from "./panels/QueryLogsTab";
import { LineageInspectorTab } from "./panels/LineageInspectorTab";
import { DataDictionaryTab } from "./panels/DataDictionaryTab";
import { AiDiagnosticsTab } from "./panels/AiDiagnosticsTab";

/** Bottom panel tab shell: Query Logs / Lineage Inspector / Data Dictionary / AI Diagnostics. */
export function PolyglotBottomPanel() {
  return (
    <Tabs defaultValue="logs" className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-panel-border px-2 py-1.5">
        <TabsList className="bg-transparent p-0">
          <TabsTrigger value="logs" className="text-[11px]">
            Query Logs
          </TabsTrigger>
          <TabsTrigger value="lineage" className="text-[11px]">
            Lineage Inspector
          </TabsTrigger>
          <TabsTrigger value="dictionary" className="text-[11px]">
            Data Dictionary
          </TabsTrigger>
          <TabsTrigger value="ai" className="text-[11px]">
            AI Diagnostics
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="logs" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <QueryLogsTab />
      </TabsContent>
      <TabsContent value="lineage" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <LineageInspectorTab />
      </TabsContent>
      <TabsContent value="dictionary" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <DataDictionaryTab />
      </TabsContent>
      <TabsContent value="ai" className="mt-0 min-h-0 flex-1 overflow-hidden">
        <AiDiagnosticsTab />
      </TabsContent>
    </Tabs>
  );
}
