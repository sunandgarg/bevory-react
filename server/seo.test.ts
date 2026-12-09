import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { DEMAND_GUIDES } from "../src/lib/demandGuides.js";
import {
  enrichProductSeo,
  isInternalSeoPath,
  legacyRedirectPath,
  productAliasBucketForPath,
  productContentBucketForPath,
  rememberRecentPromise,
  resolveDynamicProductSeo,
  resolveSeo,
  rewriteSeoDocument,
  seoBucketForPath,
} from "./seo.js";

const template = `<!doctype html><html><head>
<link rel="canonical" href="https://bevory.in/" />
<link rel="alternate" href="https://bevory.in/" hreflang="en-in" />
<link rel="alternate" hreflang="x-default" href="https://bevory.in/" />
<title>Default</title>
<meta name="description" content="Default">
<meta name="robots" content="index, follow">
<meta property="og:title" content="Default">
<meta property="og:description" content="Default">
<meta property="og:url" content="https://bevory.in/">
<meta property="og:image" content="https://bevory.in/og-image.png">
<meta name="twitter:title" content="Default">
<meta name="twitter:description" content="Default">
<meta name="twitter:image" content="https://bevory.in/og-image.png">
</head><body><div id="root"><h1>Default</h1></div><script type="module" src="/app.js"></script></body></html>`;

describe("origin SEO rendering", () => {
  it("discovers the same resized product hero from the initial HTML", () => {
    const seo = {
      ...resolveSeo("/gurgaon/product/test-gin", {}),
      image: "https://bevory.in/media/migrated-images/products/product-1/0123456789abcdefabcd.jpg",
    };
    const html = rewriteSeoDocument(template, seo);
    expect(html).toContain('src="https://bevory.in/media/migrated-images/products/product-1/0123456789abcdefabcd.jpg?w=960"');
    expect(html).toContain('fetchpriority="high"');
  });

  it("keeps internal SEO data off public URLs without hiding rendered pages or sitemaps", () => {
    for (const pathname of ["/seo-routes", "/seo-routes/product-index.json", "/%73eo-routes/content.json", "/dir/../seo-routes/content.json"]) {
      expect(isInternalSeoPath(pathname)).toBe(true);
    }
    for (const pathname of ["/guide", "/delhi/product/old-monk-xxx/750ml", "/sitemaps/catalog-1.xml"]) {
      expect(isInternalSeoPath(pathname)).toBe(false);
    }
  });
  it("keeps guide articles readable in crawler routes and the sitemap", () => {
    const routes = JSON.parse(readFileSync("public/seo-routes/content.json", "utf8")) as Record<string, { body?: string[] }>;
    const sitemap = readFileSync("public/sitemaps/catalog-45.xml", "utf8");
    const guidePaths = Object.keys(routes).filter((path) => path.startsWith("/guide/"));

    expect(guidePaths.length).toBeGreaterThanOrEqual(DEMAND_GUIDES.length);
    for (const path of guidePaths) {
      expect(routes[path].body?.join(" ").trim().split(/\s+/).length, path).toBeGreaterThanOrEqual(300);
      expect(sitemap, path).toContain(`<loc>https://bevory.in${path}</loc>`);
    }
  });

  it.each(["/", "/pune/product/johnnie-walker-red-label/750ml", "/brands"])("aligns language alternates with the unchanged canonical for %s", (path) => {
    const seo = resolveSeo(path, {});
    const html = rewriteSeoDocument(template, seo);
    const canonical = `https://bevory.in${seo.canonicalPath}`;
    expect(html).toContain(`<link rel="canonical" href="${canonical}" />`);
    expect(html).toContain(`<link rel="alternate" href="${canonical}" hreflang="en-in" />`);
    expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${canonical}" />`);
    expect(html).toContain(`<meta name="robots" content="${seo.robots}">`);
  });

  it.each([{ breadcrumbs: [] }, { breadcrumbs: [{ name: "Home", path: "/" }] }])("omits insufficient breadcrumb trails without changing homepage SEO", ({ breadcrumbs }) => {
    const seo = { ...resolveSeo("/", {}), breadcrumbs };
    const html = rewriteSeoDocument(template, seo);
    expect(html).not.toContain('"@type":"BreadcrumbList"');
    expect(html).toContain('"@type":"WebPage"');
    expect(html).toContain('href="https://bevory.in/"');
    expect(html).toContain(`<meta name="robots" content="${seo.robots}">`);
    expect(html).toContain('<script type="module" src="/app.js"></script>');
    expect(html).toContain(seo.heading);
  });

  it("retains complete inner-page breadcrumb trails and product schema", () => {
    const path = "/pune/product/johnnie-walker-red-label/750ml";
    const breadcrumbs = [{ name: "Home", path: "/" }, { name: "Pune", path: "/pune" }, { name: "Johnnie Walker Red Label", path }];
    const product = { "@type": "Product", name: "Johnnie Walker Red Label", sku: "stable-product-id" };
    const seo = { ...resolveSeo(path, {}), breadcrumbs, structuredData: product, robots: "index, follow" };
    const html = rewriteSeoDocument(template, seo);
    expect(html).toContain(JSON.stringify({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem", position: index + 1, name: item.name, item: `https://bevory.in${item.path}`,
      })),
    }));
    expect(html).toContain(JSON.stringify(product));
    expect(html).toContain(`href="https://bevory.in${path}"`);
    expect(html).toContain('<meta name="robots" content="index, follow">');
  });

  it("overlays researched bottle copy on the origin SEO shell", () => {
    const seo = enrichProductSeo("/gurgaon/product/johnnie-walker-black-label-6e8300f", {
      title: "Black Label price in Gurgaon", description: "Old summary", heading: "Black Label",
      canonicalPath: "/gurgaon/product/johnnie-walker-black-label-6e8300f", robots: "index, follow",
      breadcrumbs: [], body: ["Local price guide"],
    }, {});
    expect(seo.body?.join(" ")).toContain("Nose: Vanilla");
    expect(seo.faqs).toHaveLength(2);
  });
  it("uses second-batch metadata and sensory copy for origin crawler pages", () => {
    const seo = enrichProductSeo("/gurgaon/product/glenmorangie-signet-8ee8eec", {
      title: "Old", description: "Old", heading: "Signet", canonicalPath: "/gurgaon/product/glenmorangie-signet-8ee8eec",
      robots: "index, follow", breadcrumbs: [], body: ["Local prices"],
    }, {});
    expect(seo.title).toBe("Glenmorangie Signet Price, Taste & Review | BevOry");
    expect(seo.body?.join(" ")).toContain("Nose: Espresso");
  });
  it("bounds the parsed SEO shard cache and refreshes recent entries", () => {
    const cache = new Map<string, Promise<number>>();
    rememberRecentPromise(cache, "a", Promise.resolve(1), 2);
    rememberRecentPromise(cache, "b", Promise.resolve(2), 2);
    rememberRecentPromise(cache, "a", cache.get("a")!, 2);
    rememberRecentPromise(cache, "c", Promise.resolve(3), 2);

    expect([...cache.keys()]).toEqual(["a", "c"]);
  });

  it("preserves application hydration in server-rendered SEO documents", () => {
    const html = rewriteSeoDocument(template, resolveSeo("/gurgaon", {}));
    expect(html).toContain('<script type="module" src="/app.js"></script>');
    expect(html).toContain("<title>BevOry: Compare Drink Prices, Brands &amp; Bottle Sizes</title>");
  });

  it("selects city product shards", () => {
    expect(seoBucketForPath("/mangalore/product/8-pm-whisky-503f9e4/375ml"))
      .toBe("mangalore-product-8");
    expect(seoBucketForPath("/hubli-dharwad/category/whisky")).toBe("hubli-dharwad-pages");
    expect(productContentBucketForPath("/mangalore/product/8-pm-whisky-503f9e4/375ml"))
      .toBe("product-content-8");
    expect(productAliasBucketForPath("/mangalore/product/8-pm-whisky-503f9e4/375ml"))
      .toBe("product-alias-8");
  });

  it("renders exact metadata, canonical URL and schema", () => {
    const path = "/mangalore/product/8-pm-whisky-503f9e4/375ml";
    const seo = resolveSeo(path, {
      [path]: {
        title: "8 Pm Whisky 375ml Price in Mangalore | BevOry",
        description: "Compare the reviewed local bottle price.",
        heading: "8 Pm Whisky 375ml price in Mangalore",
        breadcrumbs: [{ name: "Home", path: "/" }, { name: "Mangalore", path: "/mangalore" }],
        structuredData: { "@type": "Product", name: "8 Pm Whisky 375ml" },
      },
    });
    const html = rewriteSeoDocument(template, seo);

    expect(html).toContain("<title>8 Pm Whisky 375ml Price in Mangalore | BevOry</title>");
    expect(html).toContain(`href="https://bevory.in${path}"`);
    expect(html).toContain("<h1>8 Pm Whisky 375ml price in Mangalore</h1>");
    expect(html).toContain('"@type":"Product"');
  });

  it("uses singular Beer in generated category metadata while preserving the plural route", () => {
    const path = "/gurgaon/category/beers";
    const seo = resolveSeo(path, {
      [path]: {
        title: "Beers Prices in Gurgaon | BevOry",
        description: "Browse more Beers products in Gurgaon.",
        heading: "Beers Prices in Gurgaon",
        breadcrumbs: [{ name: "Home", path: "/" }, { name: "Beers", path }],
        structuredData: { "@type": "CollectionPage", name: "Beers Prices in Gurgaon" },
      },
    });

    expect(seo.canonicalPath).toBe(path);
    expect(seo.title).toBe("Beer Prices in Gurgaon | BevOry");
    expect(seo.heading).toBe("Beer Prices in Gurgaon");
    expect(seo.description).toContain("Beer products");
    expect(seo.breadcrumbs.at(-1)?.name).toBe("Beer");
    expect(JSON.stringify(seo.structuredData)).toContain("Beer Prices");
  });

  it("keeps private and unknown routes out of the index", () => {
    expect(resolveSeo("/admin", {}).robots).toContain("noindex");
    expect(resolveSeo("/not-a-real-page", {}).robots).toContain("noindex");
    expect(resolveSeo("/not-a-real-page", {}).statusCode).toBe(404);
  });

  it("publishes the complete legal suite as indexable canonical routes", () => {
    const legalPaths = [
      "/terms",
      "/privacy-policy",
      "/disclaimer",
      "/cookie-policy",
      "/responsible-drinking",
      "/intellectual-property",
      "/community-guidelines",
      "/source-disclosure",
      "/grievance-redressal",
    ];

    for (const path of legalPaths) {
      const seo = resolveSeo(path, {});
      expect(seo.statusCode).toBeUndefined();
      expect(seo.robots).toContain("index, follow");
      expect(seo.canonicalPath).toBe(path);
      expect(seo.title).toContain("BevOry");
    }
  });

  it("keeps the canonical root homepage and redirects legacy Gurgaon home URLs", () => {
    const homepage = resolveSeo("/", {});
    expect(homepage.title).toBe("BevOry: Compare Drink Prices, Brands & Bottle Sizes");
    expect(homepage.description).toContain("across India");
    expect(`${homepage.title} ${homepage.description} ${homepage.heading}`).not.toContain("Gurgaon");
    expect(legacyRedirectPath("/")).toBeNull();
    expect(legacyRedirectPath("/gurgaon")).toBe("/");
    expect(legacyRedirectPath("/haryana")).toBe("/");
    expect(legacyRedirectPath("/haryana/whisky/scotch/black-dog-123")).toBe("/gurgaon/product/black-dog-123");
    expect(legacyRedirectPath("/brand/peter-scot")).toBe("/gurgaon/brand/peter-scot");
    expect(legacyRedirectPath("/category/beer")).toBe("/gurgaon/category/beers");
    expect(legacyRedirectPath("/delhi/category/beer")).toBe("/delhi/category/beers");
    expect(legacyRedirectPath("/delhi/category/beer/lager")).toBe("/delhi/category/beers/lager");
    expect(legacyRedirectPath("/brand/78575e48-2b55-4a22-9970-39dd28d337e6", {
      brandsById: { "78575e48-2b55-4a22-9970-39dd28d337e6": "peter-scot" },
      products: {},
    })).toBe("/gurgaon/brand/peter-scot");
    expect(legacyRedirectPath("/product/johnnie-walker-blonde"))
      .toBe("/gurgaon/product/johnnie-walker-blonde-f5823b7");
    expect(legacyRedirectPath("/product/glenfiddich-ipa-750ml-t1"))
      .toBe("/gurgaon/product/glenfiddich-ipa-1c62014");
    expect(legacyRedirectPath("/gurgaon/")).toBe("/");
    expect(legacyRedirectPath("/product/not-a-real-product")).toBeNull();
    expect(legacyRedirectPath("/delhi/product/old-black-label/750ml", {
      brandsById: {},
      products: {},
      aliases: { "old-black-label": "johnnie-walker-black-label" },
    })).toBe("/delhi/product/johnnie-walker-black-label/750ml");
  });

  it("keeps known unpriced variants visible without indexing or creating an Offer", () => {
    const seo = resolveDynamicProductSeo("/mumbai/product/black-label/180ml", {
      brandsById: {},
      products: {
        "black-label": {
          name: "Black Label",
          brand: "Johnnie Walker",
          description: "Blended Scotch whisky.",
          categoryName: "Whisky",
          categorySlug: "whisky",
          volumes: ["750ml", "180ml"],
          prices: { delhi: { "180ml": 900 }, gurgaon: { "750ml": 3200 } },
        },
      },
    });
    expect(seo?.robots).toContain("noindex, follow");
    expect(seo?.body?.join(" ")).toContain("does not yet have a verified price");
    expect(JSON.stringify(seo?.structuredData)).not.toContain('"offers"');
    expect(resolveDynamicProductSeo("/mumbai/product/black-label/100ml", {
      brandsById: {},
      products: {
        "black-label": {
          name: "Black Label",
          brand: "Johnnie Walker",
          description: "Blended Scotch whisky.",
          volumes: ["750ml", "180ml"],
          prices: {},
        },
      },
    })).toBeNull();
  });

  it("keeps known but locally unpriced products visible and out of the index", () => {
    const seo = resolveDynamicProductSeo("/mumbai/product/black-label/180ml", {
      brandsById: {},
      products: {
        "black-label": {
          name: "Black Label",
          brand: "Johnnie Walker",
          description: "Blended Scotch whisky.",
          volumes: ["180ml"],
          prices: { delhi: { "180ml": 900 } },
        },
      },
    });
    expect(seo?.robots).toContain("noindex, follow");
    expect(seo?.body?.join(" ")).toContain("does not yet have a verified price");
  });

  it("adds product editorial content and matching FAQ schema to the initial HTML", () => {
    const path = "/delhi/product/johnnie-walker-black-label";
    const base = resolveSeo(path, {
      [path]: {
        title: "Johnnie Walker Black Label Price in Delhi | BevOry",
        description: "Compare reviewed local prices.",
        heading: "Johnnie Walker Black Label price in Delhi",
        body: ["Reviewed Delhi price guidance."],
        breadcrumbs: [{ name: "Home", path: "/" }],
        structuredData: { "@type": "ProductGroup", name: "Johnnie Walker Black Label" },
      },
    });
    const enriched = enrichProductSeo(path, base, {
      "johnnie-walker-black-label": {
        description: "A catalogue-grounded product overview.",
        tasteProfile: "General style guidance, not a bottle-specific tasting claim.",
        faqs: [{ question: "Which sizes are listed?", answer: "Known sizes are shown on the page." }],
      },
    });
    const html = rewriteSeoDocument(template, enriched);

    expect(enriched.body).toContain("A catalogue-grounded product overview.");
    expect(html).toContain("Common questions");
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain("Which sizes are listed?");
  });
});
