import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "./db.js";
import { invalidateProductReadCache, readPublicProductDetail, readTable } from "./data.js";
import { invalidateProductRoutes } from "./productRoutes.js";

afterEach(() => {
  vi.restoreAllMocks();
  invalidateProductReadCache();
  invalidateProductRoutes();
});

describe("product reads", () => {
  it("returns one public product and only reviewed positive prices for its requested city", async () => {
    const product = { id: "a", slug: "one-product", is_active: true };
    const price = { product_id: "a", city_id: "delhi", price_available: true, volume: "750ml", price: 500, mrp: 500, in_stock: true };
    vi.spyOn(prisma, "$queryRaw")
      .mockResolvedValueOnce([{ slug: product.slug, active: 1 }])
      .mockResolvedValueOnce([{ data: product }])
      .mockResolvedValueOnce([
        { data: price },
        { data: { ...price, city_id: "mumbai" } },
        { data: { ...price, requires_review: true } },
        { data: { ...price, price: 0 } },
        { data: { ...price, price_available: false } },
      ]);
    vi.spyOn(prisma.contentRecord, "findMany").mockResolvedValue([]);

    await expect(readPublicProductDetail("delhi", "one-product")).resolves.toMatchObject({
      product: { id: "a", public_slug: "one-product" },
      prices: [{ volume: "750ml", price: 500, mrp: 500, in_stock: true }],
    });
  });

  it("reads one product by its indexed slug without warming the whole catalogue", async () => {
    const product = { id: "a", slug: "one-product" };
    const indexed = vi.spyOn(prisma, "$queryRaw").mockResolvedValue([{ data: product }]);
    const scan = vi.spyOn(prisma.contentRecord, "findMany");

    await expect(readTable("products", [{ column: "slug", operator: "eq", value: product.slug }]))
      .resolves.toEqual([product]);
    expect(indexed).toHaveBeenCalledTimes(1);
    expect(scan).not.toHaveBeenCalled();
  });

  it("reads legacy ID links by the compound record key", async () => {
    const product = { id: "a", slug: "one-product" };
    const find = vi.spyOn(prisma.contentRecord, "findUnique").mockResolvedValue({ data: product } as never);
    const scan = vi.spyOn(prisma.contentRecord, "findMany");

    await expect(readTable("products", [{ column: "id", operator: "eq", value: product.id }]))
      .resolves.toEqual([product]);
    expect(find).toHaveBeenCalledWith({
      where: { tableName_recordId: { tableName: "products", recordId: product.id } },
      select: { data: true },
    });
    expect(scan).not.toHaveBeenCalled();
  });

  it("preserves legacy links if the JSON id differs from the record key", async () => {
    const product = { id: "legacy-id", slug: "one-product" };
    vi.spyOn(prisma.contentRecord, "findUnique").mockResolvedValue(null);
    const read = vi.spyOn(prisma.contentRecord, "findMany").mockResolvedValue([{ data: product }] as never);

    await expect(readTable("products", [{ column: "id", operator: "eq", value: product.id }]))
      .resolves.toEqual([product]);
    expect(read).toHaveBeenCalledWith({
      where: { tableName: "products", data: { path: "$.id", equals: product.id } },
      select: { data: true },
    });
  });

  it("shares concurrent reads and reloads after invalidation", async () => {
    const read = vi.spyOn(prisma.contentRecord, "findMany").mockResolvedValue([
      { data: { id: "a", name: "Test product", category_id: "spirits" } },
    ] as never);

    const [first, second] = await Promise.all([
      readTable("products", [{ column: "category_id", operator: "eq", value: "spirits" }]),
      readTable("products", [{ column: "category_id", operator: "eq", value: "wine" }]),
    ]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(first).toEqual(second);

    invalidateProductReadCache();
    await readTable("products");
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("retries after a failed read", async () => {
    const read = vi.spyOn(prisma.contentRecord, "findMany")
      .mockRejectedValueOnce(new Error("Database busy"))
      .mockResolvedValueOnce([{ data: { id: "a" } }] as never);

    await expect(readTable("products")).rejects.toThrow("Database busy");
    await expect(readTable("products")).resolves.toEqual([{ id: "a" }]);
    expect(read).toHaveBeenCalledTimes(2);
  });
});
