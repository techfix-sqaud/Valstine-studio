import { useState, type Dispatch, type SetStateAction } from "react";
import assistantMessages from "../../demos/roadmap-placeholders/assistant-messages.json";
import type { WorkbenchPillarId } from "../lib/pillars";
import { buildAiResponse, type AssistantFeedItem } from "../lib/workbench-shared";

export interface UseWorkbenchAssistantParams {
  activeSql: string;
  activeTabTitle: string;
  setActiveActivity: Dispatch<SetStateAction<WorkbenchPillarId>>;
  setRightPanelOpen: Dispatch<SetStateAction<boolean>>;
}

/**
 * Owns the AI assistant feed/prompt mechanics. `handleSuggestedAction` stays
 * in `use-workbench-execution.ts` since its dominant behavior is triggering
 * `handleExplainPlan`/execution-panel state — this hook only owns the
 * prompt/feed side of the assistant (feed history, appending messages,
 * sending a prompt), which a later phase's AI diagnostics panel is expected
 * to reuse independently of execution concerns.
 */
export function useWorkbenchAssistant({
  activeSql,
  activeTabTitle,
  setActiveActivity,
  setRightPanelOpen,
}: UseWorkbenchAssistantParams) {
  const [assistantFeed, setAssistantFeed] = useState<AssistantFeedItem[]>(
    assistantMessages.map((message) => ({
      ...message,
      role: message.role as AssistantFeedItem["role"],
    })),
  );
  const [assistantPrompt, setAssistantPrompt] = useState("");

  const appendAssistantMessage = (message: AssistantFeedItem) => {
    setAssistantFeed((current) => [...current, message].slice(-10));
  };

  const handleSendAssistantPrompt = () => {
    const prompt = assistantPrompt.trim();
    if (!prompt) {
      return;
    }

    appendAssistantMessage({
      role: "user",
      title: "You",
      body: prompt,
    });
    appendAssistantMessage({
      role: "assistant",
      title: "Database Copilot",
      body: buildAiResponse(prompt, activeSql, activeTabTitle),
    });
    setAssistantPrompt("");
    setRightPanelOpen(true);
    setActiveActivity("ai");
  };

  return {
    assistantFeed,
    assistantPrompt,
    setAssistantPrompt,
    appendAssistantMessage,
    handleSendAssistantPrompt,
  } as const;
}

export type UseWorkbenchAssistantReturn = ReturnType<typeof useWorkbenchAssistant>;
