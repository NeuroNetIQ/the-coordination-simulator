import { describe, expect, it } from "vitest";
import { DEFAULT_GUIDED_PARAMETERS, PARAMETER_BOUNDS, STAGE_ORDER, clampParameter, clampParameters } from "./constants";

describe("coordination simulator constants", () => {
  it("keeps the canonical six-stage order", () => {
    expect(STAGE_ORDER).toEqual(["nodes", "edges", "coordination", "hierarchy", "civilisation", "distributed_intelligence"]);
  });

  it("documents safe min and max values for every numeric public parameter", () => {
    for (const [key, bound] of Object.entries(PARAMETER_BOUNDS)) {
      expect(bound.min).toBeLessThan(bound.max);
      expect(bound.step).toBeGreaterThan(0);
      expect(bound.label.length).toBeGreaterThan(0);
      expect(bound.helper.length).toBeGreaterThan(0);
      expect(clampParameter(key as keyof typeof PARAMETER_BOUNDS, -Infinity)).toBe(bound.min);
      expect(clampParameter(key as keyof typeof PARAMETER_BOUNDS, Infinity)).toBe(bound.max);
    }
  });

  it("clamps malformed URL, storage, string, and devtools values without throwing", () => {
    const clamped = clampParameters({
      nodeCount: "9999",
      trust: "not-a-number",
      communicationRange: "-100",
      seed: "bad seed !!! with spaces",
      comparisonMode: "unknown",
    });

    expect(clamped.nodeCount).toBe(PARAMETER_BOUNDS.nodeCount.max);
    expect(clamped.trust).toBe(PARAMETER_BOUNDS.trust.min);
    expect(clamped.communicationRange).toBe(PARAMETER_BOUNDS.communicationRange.min);
    expect(clamped.seed).toBe("badseedwithspaces");
    expect(clamped.comparisonMode).toBe(DEFAULT_GUIDED_PARAMETERS.comparisonMode);
  });

  it("ships guided defaults within public bounds", () => {
    for (const key of Object.keys(PARAMETER_BOUNDS) as (keyof typeof PARAMETER_BOUNDS)[]) {
      expect(DEFAULT_GUIDED_PARAMETERS[key]).toBeGreaterThanOrEqual(PARAMETER_BOUNDS[key].min);
      expect(DEFAULT_GUIDED_PARAMETERS[key]).toBeLessThanOrEqual(PARAMETER_BOUNDS[key].max);
    }
  });
});
