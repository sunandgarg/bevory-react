import { describe, expect, it } from "vitest";
import { nextPromptAfterDismiss } from "./CityUpdatesModal";

describe("city-updates prompt timing", () => {
  it("retries after 10 seconds, then every 20 seconds", () => {
    expect(nextPromptAfterDismiss(0, 100)).toEqual({ dismissals: 1, nextAt: 10_100 });
    expect(nextPromptAfterDismiss(1, 100)).toEqual({ dismissals: 2, nextAt: 20_100 });
    expect(nextPromptAfterDismiss(2, 100)).toEqual({ dismissals: 3, nextAt: 20_100 });
  });
});
