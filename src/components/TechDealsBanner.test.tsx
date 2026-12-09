import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TechDealsBanner from "./TechDealsBanner";

describe("tech deals banner", () => {
  it("links the three categories to Amazon without promising a price or discount", () => {
    const html = renderToStaticMarkup(<TechDealsBanner />);
    expect(html).toContain("Advertisement: Tech deals on Amazon");
    expect(html.match(/href="https:\/\/www\.amazon\.in\/dp\//g)).toHaveLength(3);
    expect(html.match(/rel="sponsored noopener noreferrer"/g)).toHaveLength(3);
    expect(html).not.toMatch(/₹|% off|limited.time/i);
  });
});
