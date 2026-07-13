import { describe, expect, it } from "vitest";
import { PILLARS } from "./pillars";
import { getRoadmapContent } from "./roadmap-content";

describe("roadmap pillar content integrity", () => {
  const roadmapPillars = PILLARS.filter((pillar) => pillar.status === "roadmap");

  it("has at least one roadmap pillar", () => {
    expect(roadmapPillars.length).toBeGreaterThan(0);
  });

  it("has a matching demos/roadmap-placeholders/<id>.json for every roadmap pillar", () => {
    for (const pillar of roadmapPillars) {
      const content = getRoadmapContent(pillar.id);
      expect(content, `missing roadmap content for pillar "${pillar.id}"`).toBeDefined();
    }
  });

  it("every roadmap content entry has a tagline, description, and non-empty capabilities", () => {
    for (const pillar of roadmapPillars) {
      const content = getRoadmapContent(pillar.id)!;
      expect(content.tagline.length).toBeGreaterThan(0);
      expect(content.description.length).toBeGreaterThan(0);
      expect(content.capabilities.length).toBeGreaterThan(0);
    }
  });

  it("has no duplicate pillar ids", () => {
    const ids = PILLARS.map((pillar) => pillar.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
