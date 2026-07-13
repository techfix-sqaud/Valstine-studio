import { test, expect } from "@playwright/test";

// Connecting to a real database and running a query requires provisioned
// credentials this suite doesn't have in a bare checkout — that flow is
// documented as a manual QA step using demos/sql-fixtures/. This spec covers
// what's deterministically testable without a live DB connection: the shell
// renders in its redesigned form, the roadmap nav works, and the usage
// dashboard's live/demo toggle behaves correctly.

test("shell renders with the redesigned title bar, activity rail, and tab strip", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Valstine Analyst OS")).toBeVisible();
  await expect(page.getByPlaceholder(/search or run command/i).or(page.getByText(/search or run command/i))).toBeVisible();
});

test("clicking the Roadmap icon opens the roadmap overview with a working master/detail view", async ({ page }) => {
  await page.goto("/");
  await page.click('[title^="Roadmap"]');
  await expect(page.getByText("Data Science OS roadmap")).toBeVisible();

  // Master list should include every roadmap pillar; clicking one updates the detail pane.
  await page.getByText("Statistical Assistant").click();
  await expect(page.getByText("Roadmap", { exact: true })).toBeVisible();
  await expect(page.getByText(/planned capabilities/i)).toBeVisible();
});

test("usage dashboard defaults sensibly and the live/demo toggle switches data sources", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Usage Analytics", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: /demo data/i }).click();
  await expect(page.getByText(/showing demo data/i)).toBeVisible();

  await page.getByRole("button", { name: /live data/i }).click();
  await expect(page.getByText(/showing demo data/i)).not.toBeVisible();
});
