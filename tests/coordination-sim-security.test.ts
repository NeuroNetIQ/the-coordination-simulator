import { describe, expect, it, vi } from "vitest";
import {
  SIMULATION_NUMERIC_SPECS,
  coerceNumericParameter,
  coerceNumericSettings,
  privacyFilterTelemetry,
  sanitizeReflectedText,
  sendTelemetrySafely,
  validateMode,
  validateReplayRunId,
  validateStage,
} from "../lib/coordination-sim/security";

describe("coordination simulator security and validation regressions", () => {
  it("clamps numeric parameters from query strings", () => {
    expect(coerceNumericParameter("population", "999", "query")).toMatchObject({
      value: SIMULATION_NUMERIC_SPECS.population.max,
      source: "query",
      clamped: true,
      valid: true,
    });

    expect(coerceNumericParameter("communicationRange", "-1000", "query")).toMatchObject({
      value: SIMULATION_NUMERIC_SPECS.communicationRange.min,
      source: "query",
      clamped: true,
      valid: true,
    });
  });

  it("clamps typed, pasted, storage-derived, and devtools-edited control values", () => {
    const cases = [
      ["typed", "2"],
      ["pasted", "500000"],
      ["storage", "Infinity"],
      ["dom", Number.NaN],
    ] as const;

    for (const [source, rawValue] of cases) {
      const result = coerceNumericParameter("population", rawValue, source);
      expect(result.value).toBeGreaterThanOrEqual(SIMULATION_NUMERIC_SPECS.population.min);
      expect(result.value).toBeLessThanOrEqual(SIMULATION_NUMERIC_SPECS.population.max);
      expect(result.source).toBe(source);
      expect(result.clamped).toBe(true);
    }
  });

  it("coerces local-storage-like settings objects without allowing out-of-range values", () => {
    const settings = coerceNumericSettings(
      {
        population: "0",
        resourceAbundance: "10000",
        dangerLevel: "<script>alert(1)</script>",
        trust: "88.7",
        memoryDepth: null,
        aiToolAccess: undefined,
      },
      "storage",
    );

    expect(settings.population).toBe(SIMULATION_NUMERIC_SPECS.population.min);
    expect(settings.resourceAbundance).toBe(SIMULATION_NUMERIC_SPECS.resourceAbundance.max);
    expect(settings.dangerLevel).toBe(SIMULATION_NUMERIC_SPECS.dangerLevel.defaultValue);
    expect(settings.trust).toBe(89);
    expect(settings.memoryDepth).toBe(SIMULATION_NUMERIC_SPECS.memoryDepth.defaultValue);
    expect(settings.aiToolAccess).toBe(SIMULATION_NUMERIC_SPECS.aiToolAccess.defaultValue);
  });

  it("prevents XSS payloads in reflected labels, copied summaries, and shared text", () => {
    const payload = "The Great Inversion <img src=x onerror=alert('xss')>&\u0000<script>alert(1)</script>`";
    const safe = sanitizeReflectedText(payload);

    expect(safe).toContain("The Great Inversion");
    expect(safe).not.toContain("<");
    expect(safe).not.toContain(">");
    expect(safe).not.toContain("&");
    expect(safe).not.toContain("'");
    expect(safe).not.toContain("`");
    expect(safe).not.toContain("\u0000");
    expect(safe.toLowerCase()).not.toContain("onerror");
  });

  it("falls back safely for malformed stage and mode names", () => {
    expect(validateStage("hierarchy")).toBe("hierarchy");
    expect(validateStage("<script>alert(1)</script>")).toBe("nodes");
    expect(validateStage("admin")).toBe("nodes");
    expect(validateStage(undefined)).toBe("nodes");

    expect(validateMode("sandbox")).toBe("sandbox");
    expect(validateMode("../../private")).toBe("guided");
    expect(validateMode("replay<script>")).toBe("guided");
    expect(validateMode(null)).toBe("guided");
  });

  it("privacy-filters telemetry and removes identifiers or private simulation state", () => {
    const filtered = privacyFilterTelemetry({
      name: "metric_view<script>alert(1)</script>",
      payload: {
        population: 12,
        hierarchyIndex: 64,
        email: "visitor@example.com",
        userId: "user_123",
        sessionId: "secret_session",
        token: "secret_token",
        agentMemory: [{ x: 1, y: 2 }],
        runState: { agents: [] },
        scenario: "Distributed Tribe <img src=x onerror=alert(1)>",
        unsupported: { nested: "object" },
      },
    });

    expect(filtered.name).toBe("metric_viewscriptalert(1)/script");
    expect(filtered.payload).toEqual({
      population: 12,
      hierarchyIndex: 64,
      scenario: "Distributed Tribe img src=x onerror=alert(1)",
    });
    expect(filtered.payload).not.toHaveProperty("email");
    expect(filtered.payload).not.toHaveProperty("userId");
    expect(filtered.payload).not.toHaveProperty("sessionId");
    expect(filtered.payload).not.toHaveProperty("token");
    expect(filtered.payload).not.toHaveProperty("agentMemory");
    expect(filtered.payload).not.toHaveProperty("runState");
  });

  it("keeps telemetry non-blocking when rejected or unavailable", async () => {
    const rejectedSender = vi.fn().mockRejectedValue(new Error("telemetry provider unavailable"));
    const rejected = await sendTelemetrySafely(
      {
        name: "simulator_metric",
        payload: { population: 7, email: "private@example.com" },
      },
      rejectedSender,
    );

    expect(rejected.ok).toBe(false);
    expect(rejected.filtered.payload).toEqual({ population: 7 });
    expect(rejectedSender).toHaveBeenCalledOnce();

    await expect(
      sendTelemetrySafely({ name: "simulator_metric", payload: { dangerLevel: 40 } }, undefined),
    ).resolves.toMatchObject({ ok: true, filtered: { payload: { dangerLevel: 40 } } });
  });

  it("rejects invalid or inaccessible replay run IDs with safe user-facing errors", () => {
    const invalidValues = [
      "",
      "short",
      "../../etc/passwd",
      "run id with spaces",
      "<script>alert(1)</script>",
      "a".repeat(200),
    ];

    for (const rawRunId of invalidValues) {
      const result = validateReplayRunId(rawRunId);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.message).toBe("Replay unavailable. Check the shared link or start a new seeded run.");
        expect(result.message).not.toContain("Error:");
        expect(result.message).not.toContain("stack");
        expect(result.message).not.toContain(rawRunId);
      }
    }

    expect(validateReplayRunId("run_01ABCdef-2025")).toEqual({ ok: true, runId: "run_01ABCdef-2025" });
  });
});
