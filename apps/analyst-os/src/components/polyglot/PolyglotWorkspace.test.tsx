import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { PolyglotWorkspace } from "./PolyglotWorkspace";

function renderWorkspace(loadStarterToken = 0) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <PolyglotWorkspace theme="dark" onOpenPalette={() => {}} loadStarterToken={loadStarterToken} />
    </QueryClientProvider>,
  );
}

describe("PolyglotWorkspace", () => {
  it("renders without crashing and shows the empty-state canvas message", () => {
    renderWorkspace();
    expect(screen.getByText(/Search tables, SQL models, or variables/i)).toBeInTheDocument();
    expect(screen.getByText(/No blocks yet/i)).toBeInTheDocument();
  });

  it("shows the notebook canvas add-block controls", () => {
    renderWorkspace();
    expect(screen.getByText("Notebook canvas")).toBeInTheDocument();
  });
});
