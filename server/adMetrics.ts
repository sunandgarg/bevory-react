import { z } from "zod";
import { prisma } from "./db.js";

export const adEventSchema = z.object({
  banner: z.enum(["amazon", "scapia"]),
  event: z.enum(["impression", "click"]),
}).strict();

export type AdEvent = z.infer<typeof adEventSchema>;

export const recordAdEvent = async ({ banner, event }: AdEvent) => {
  const day = new Date().toISOString().slice(0, 10);
  const key = `ad_metrics:${day}:${banner}`;
  const impressions = event === "impression" ? 1 : 0;
  const clicks = event === "click" ? 1 : 0;
  await prisma.$executeRaw`
    INSERT INTO content_records (\`key\`, table_name, record_id, data, created_at, updated_at)
    VALUES (${key}, 'ad_metrics', ${key}, JSON_OBJECT('banner', ${banner}, 'date', ${day}, 'impressions', ${impressions}, 'clicks', ${clicks}), NOW(), NOW())
    ON DUPLICATE KEY UPDATE
      data = JSON_SET(data,
        '$.impressions', CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(data, '$.impressions')), '0') AS UNSIGNED) + ${impressions},
        '$.clicks', CAST(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(data, '$.clicks')), '0') AS UNSIGNED) + ${clicks}),
      updated_at = NOW()
  `;
};

export const getAdMetrics = async (days: 7 | 30) => {
  const from = new Date();
  from.setUTCDate(from.getUTCDate() - days + 1);
  from.setUTCHours(0, 0, 0, 0);
  const rows = await prisma.contentRecord.findMany({
    where: { tableName: "ad_metrics", createdAt: { gte: from } },
    select: { data: true },
  });
  const totals = { amazon: { impressions: 0, clicks: 0 }, scapia: { impressions: 0, clicks: 0 } };
  for (const row of rows) {
    const data = row.data && typeof row.data === "object" && !Array.isArray(row.data) ? row.data : {};
    if (data.banner !== "amazon" && data.banner !== "scapia") continue;
    totals[data.banner].impressions += Number(data.impressions) || 0;
    totals[data.banner].clicks += Number(data.clicks) || 0;
  }
  return { days, totals };
};
