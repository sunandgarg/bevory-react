import { afterEach, describe, expect, it, vi } from "vitest";
import { adEventSchema, getAdMetrics, recordAdEvent } from "./adMetrics.js";
import { prisma } from "./db.js";

afterEach(() => vi.restoreAllMocks());

describe("ad metrics", () => {
  it("accepts only known banners and event types", () => {
    expect(adEventSchema.safeParse({ banner: "amazon", event: "impression" }).success).toBe(true);
    expect(adEventSchema.safeParse({ banner: "other", event: "click" }).success).toBe(false);
    expect(adEventSchema.safeParse({ banner: "scapia", event: "click", userId: "private" }).success).toBe(false);
  });

  it("writes an aggregate counter without visitor details", async () => {
    const write = vi.spyOn(prisma, "$executeRaw").mockResolvedValue(1 as never);
    await recordAdEvent({ banner: "scapia", event: "click" });
    expect(write).toHaveBeenCalledOnce();
    const [sql, ...values] = write.mock.calls[0] as unknown as [TemplateStringsArray, ...unknown[]];
    expect(sql.join(" ")).toContain("ON DUPLICATE KEY UPDATE");
    expect(values).toContain("scapia");
    expect(values).not.toContain("private");
  });

  it("returns separate totals for the two banners", async () => {
    vi.spyOn(prisma.contentRecord, "findMany").mockResolvedValue([
      { data: { banner: "amazon", impressions: 5, clicks: 2 } },
      { data: { banner: "scapia", impressions: 3, clicks: 1 } },
    ] as never);
    expect(await getAdMetrics(7)).toEqual({ days: 7, totals: {
      amazon: { impressions: 5, clicks: 2 },
      scapia: { impressions: 3, clicks: 1 },
    } });
  });
});
