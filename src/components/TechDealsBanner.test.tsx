import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TechDealsBanner from "./TechDealsBanner";

describe("tech deals banner", () => {
  it("shows no-price artwork and links the whole banner to the supplied Amazon item", () => {
    const html = renderToStaticMarkup(<TechDealsBanner />);
    expect(html).toContain("Advertisement: earbuds on Amazon");
    expect(html).toContain('href="https://link.amazon/B06u3vLvH"');
    expect(html).toContain('src="/tech-picks-earbuds.webp"');
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).not.toMatch(/₹|% off|limited.time/i);
  });
});
