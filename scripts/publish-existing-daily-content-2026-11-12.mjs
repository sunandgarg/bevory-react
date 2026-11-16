import "dotenv/config";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";
import { runContentCycle } from "./hourly-content-cycle.mjs";
import { posts } from "./upsert-daily-content-2026-11-12.mjs";

export function matchExistingDrafts(drafts, records) {
  const bySlug = new Map();
  for (const record of records) {
    const slug = record.data?.slug;
    if (!bySlug.has(slug)) bySlug.set(slug, []);
    bySlug.get(slug).push(record);
  }
  return drafts.map((post) => {
    const matches = bySlug.get(post.slug) ?? [];
    assert.equal(matches.length, 1, `${post.slug}: expected exactly one existing record`);
    assert.equal(matches[0].data.is_published, false, `${post.slug}: already published`);
    return { ...post, id: matches[0].recordId };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const publishedAt = process.env.CONTENT_PUBLISHED_AT;
  assert.ok(publishedAt, "Set CONTENT_PUBLISHED_AT to the actual production publication time");
  const prisma = new PrismaClient();
  let existing;
  try {
    existing = await prisma.contentRecord.findMany({ where: { tableName: "blog_posts" } });
  } finally {
    await prisma.$disconnect();
  }
  const matched = matchExistingDrafts(posts, existing);
  await runContentCycle(matched, publishedAt);
}
