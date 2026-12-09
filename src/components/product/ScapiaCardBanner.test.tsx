import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ScapiaCardBanner from "./ScapiaCardBanner";

describe("Scapia card banner", () => {
  it("uses the supplied artwork and link with a financial-terms disclosure", () => {
    const html = renderToStaticMarkup(<ScapiaCardBanner />);
    expect(html).toContain('src="/scapia-federal-card-promo.webp"');
    expect(html).toContain('href="https://bitli.in/zJA4gA3"');
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).toContain("Approval and application time vary");
    expect(html).toContain("Zero forex markup applies to the Visa card");
  });
});
