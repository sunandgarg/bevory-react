import { describe, expect, it } from "vitest";
import { matchExistingDrafts } from "./publish-existing-daily-content-2026-11-12.mjs";

const draft = { id: "old-id", slug: "example-guide", title: "Example guide" };
const record = { recordId: "admin-id", data: { slug: "example-guide", is_published: false } };

describe("publish existing daily content", () => {
  it("reuses the Admin record ID instead of inserting a duplicate", () => {
    expect(matchExistingDrafts([draft], [record])).toEqual([{ ...draft, id: "admin-id" }]);
  });

  it("refuses missing, duplicate, or already published records", () => {
    expect(() => matchExistingDrafts([draft], [])).toThrow(/exactly one/);
    expect(() => matchExistingDrafts([draft], [record, record])).toThrow(/exactly one/);
    expect(() => matchExistingDrafts([draft], [{ ...record, data: { ...record.data, is_published: true } }])).toThrow(/already published/);
  });
});
