import { useEffect, useMemo, useState } from "react";
import * as api from "@valstine/core/lib/api";
import type { DBConnection } from "@valstine/core/lib/mock-data";
import { formatConnectionLabel } from "../lib/workbench-shared";

export interface UseWorkbenchConnectionParams {
  connections: DBConnection[];
  activeConnectionId: string;
  setActiveConnection: (id: string) => void;
}

/**
 * Owns connection-derived display state (`connectedLabel`, `connectedCount`,
 * `aiStatusLabel`, `queryRuntimeMs`, `activityMessage`, `databaseObjects`,
 * `loadingObjects`) plus the `activeConnection` memo and its 3 effects
 * (auto-select first connection, sync label/count, load database objects).
 * `useAppStore` itself stays called once in the composition root — this hook
 * only receives the pieces it needs, per the existing app-wide pattern of
 * centralizing store access.
 */
export function useWorkbenchConnection({
  connections,
  activeConnectionId,
  setActiveConnection,
}: UseWorkbenchConnectionParams) {
  const [connectedLabel, setConnectedLabel] = useState("No database connected");
  const [connectedCount, setConnectedCount] = useState("0 saved");
  const [aiStatusLabel, setAiStatusLabel] = useState("Live suggestions");
  const [queryRuntimeMs, setQueryRuntimeMs] = useState(0);
  const [activityMessage, setActivityMessage] = useState(
    "Workspace ready. Open a script, run a query, or ask the copilot for help.",
  );
  const [databaseObjects, setDatabaseObjects] = useState<string[]>([]);
  const [loadingObjects, setLoadingObjects] = useState(false);

  const activeConnection = useMemo(
    () =>
      connections.find((connection) => connection.id === activeConnectionId) ??
      null,
    [activeConnectionId, connections],
  );

  useEffect(() => {
    if (!activeConnectionId && connections.length > 0) {
      setActiveConnection(connections[0].id);
    }
  }, [activeConnectionId, connections, setActiveConnection]);

  useEffect(() => {
    setConnectedCount(`${connections.length} saved`);

    if (activeConnection) {
      setConnectedLabel(formatConnectionLabel(activeConnection));
      return;
    }

    setConnectedLabel("No database connected");
  }, [activeConnection, connections.length]);

  useEffect(() => {
    if (!activeConnection || activeConnection.status !== "connected") {
      setDatabaseObjects([]);
      return;
    }

    let cancelled = false;

    const loadDatabaseObjects = async () => {
      setLoadingObjects(true);
      try {
        const tables = await api.fetchTables(activeConnection);
        if (!cancelled) {
          setDatabaseObjects(
            tables.slice(0, 16).map((table) => `${table.schema}.${table.name}`),
          );
        }
      } catch {
        if (!cancelled) {
          setDatabaseObjects([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingObjects(false);
        }
      }
    };

    void loadDatabaseObjects();

    return () => {
      cancelled = true;
    };
  }, [activeConnection]);

  return {
    activeConnection,
    connectedLabel,
    setConnectedLabel,
    connectedCount,
    setConnectedCount,
    aiStatusLabel,
    setAiStatusLabel,
    queryRuntimeMs,
    setQueryRuntimeMs,
    activityMessage,
    setActivityMessage,
    databaseObjects,
    loadingObjects,
  } as const;
}

export type UseWorkbenchConnectionReturn = ReturnType<typeof useWorkbenchConnection>;
