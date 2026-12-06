import { afterEach, expect, it, vi } from "vitest";
import { recordContentView, recordPopupEvent } from "./ContentAnalytics";

afterEach(() => vi.unstubAllGlobals());
it("tracks public content without form data, queries or duplicate page_view events", () => {
  const gtag = vi.fn();
  vi.stubGlobal("window", { gtag, location: { origin: "https://bevory.in", search: "?email=private@example.com" } });
  recordContentView("/guide/whisky-guide");
  recordContentView("/auth");
  recordContentView("/admin/users");
  expect(gtag).toHaveBeenCalledTimes(1);
  expect(gtag).toHaveBeenCalledWith("event", "content_view", {
    send_to: "G-QPBTP7TCDV", page_location: "https://bevory.in/guide/whisky-guide", page_path: "/guide/whisky-guide",
  });
});

it("tracks popup views without form details or a second page view", () => {
  const gtag = vi.fn();
  vi.stubGlobal("window", { gtag, location: { origin: "https://bevory.in", pathname: "/guide", search: "?email=private@example.com" } });
  recordPopupEvent("age_gate_view");
  recordPopupEvent("city_offers_view");
  expect(gtag.mock.calls.map((call) => call[1])).toEqual(["age_gate_view", "city_offers_view"]);
  for (const call of gtag.mock.calls) expect(call[2]).toEqual({ send_to: "G-QPBTP7TCDV", page_location: "https://bevory.in/guide" });
});
