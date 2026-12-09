import { describe, expect, it } from "vitest";
import { productHeroImageUrl } from "./productHeroImage";

describe("product hero image", () => {
  it("requests the bounded WebP variant only for first-party migrated media", () => {
    expect(productHeroImageUrl("https://bevory.in/media/migrated-images/products/a/0123456789abcdefabcd.jpg"))
      .toBe("https://bevory.in/media/migrated-images/products/a/0123456789abcdefabcd.jpg?w=960");
    expect(productHeroImageUrl("https://other.example/bottle.jpg")).toBe("https://other.example/bottle.jpg");
    expect(productHeroImageUrl("https://bevory.in/media/migrated-images/products/a/0123456789abcdefabcd.jpg?v=1"))
      .toBe("https://bevory.in/media/migrated-images/products/a/0123456789abcdefabcd.jpg?v=1");
  });
});
