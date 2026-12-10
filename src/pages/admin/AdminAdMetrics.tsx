import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/integrations/api/client";

type Counts = { impressions: number; clicks: number };
type Report = { days: 7 | 30; totals: { amazon: Counts; scapia: Counts } };

export default function AdminAdMetrics() {
  const [days, setDays] = useState<7 | 30>(7);
  const [refresh, setRefresh] = useState(0);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void apiClient.functions.invoke("ad-metrics", { body: { days } }).then(({ data, error: loadError }) => {
      if (!active) return;
      setReport(loadError ? null : data as Report);
      setError(loadError?.message || "");
      setLoading(false);
    });
    return () => { active = false; };
  }, [days, refresh]);

  return <div className="mx-auto max-w-5xl space-y-5 p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Ad performance</h1>
        <p className="mt-1 text-sm text-muted-foreground">Viewable banner impressions and outbound clicks. Counts begin after deployment and are not unique visitors.</p>
      </div>
      <div className="flex items-center gap-2">
        <div role="group" aria-label="Date range" className="flex border rounded-md">
          {([7, 30] as const).map(value => <Button key={value} size="sm" variant={days === value ? "default" : "ghost"} onClick={() => setDays(value)}>{value} days</Button>)}
        </div>
        <Button variant="outline" size="icon" aria-label="Refresh ad report" title="Refresh ad report" disabled={loading} onClick={() => setRefresh(value => value + 1)}><RefreshCw className="h-4 w-4" /></Button>
      </div>
    </header>
    {error && <p role="alert" className="text-sm text-destructive">Could not load ad metrics: {error}</p>}
    {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
    {!loading && report && <div className="overflow-x-auto border rounded-md">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left"><tr><th className="px-4 py-3">Banner</th><th className="px-4 py-3 text-right">Impressions</th><th className="px-4 py-3 text-right">Clicks</th><th className="px-4 py-3 text-right">CTR</th></tr></thead>
        <tbody>{(["amazon", "scapia"] as const).map(banner => {
          const counts = report.totals[banner];
          const ctr = counts.impressions ? `${(counts.clicks / counts.impressions * 100).toFixed(1)}%` : "—";
          return <tr key={banner} className="border-t"><th scope="row" className="px-4 py-3 text-left font-medium">{banner === "amazon" ? "Amazon electronics" : "Scapia Federal Credit Card"}</th><td className="px-4 py-3 text-right tabular-nums">{counts.impressions.toLocaleString()}</td><td className="px-4 py-3 text-right tabular-nums">{counts.clicks.toLocaleString()}</td><td className="px-4 py-3 text-right tabular-nums">{ctr}</td></tr>;
        })}</tbody>
      </table>
    </div>}
  </div>;
}
