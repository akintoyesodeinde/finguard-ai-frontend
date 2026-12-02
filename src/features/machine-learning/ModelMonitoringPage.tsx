import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { RefreshCw } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { EChartCanvas } from "@/components/charts/EChartCanvas";
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/primitives";

export function ModelMonitoringPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const driftQ = useQuery({ queryKey: ["ml-drift"], queryFn: () => api.listDriftReports() });

  const runMut = useMutation({
    mutationFn: () => api.runDriftCheck(),
    onSuccess: (r) => {
      setNotice(`Drift report computed: PSI=${r.psi_score}, KS=${r.ks_statistic}, Alert=${String(r.alert_triggered)}.`);
      void qc.invalidateQueries({ queryKey: ["ml-drift"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  if (driftQ.isLoading) return <LoadingState label="Loading model drift telemetry..." />;
  if (driftQ.isError) return <ErrorState message={(driftQ.error as Error).message} />;

  const reports = (driftQ.data?.items || []).slice().reverse();
  const latest = reports[reports.length - 1];

  const trendOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    legend: { bottom: 0 },
    grid: { left: 48, right: 24, top: 20, bottom: 42 },
    xAxis: { type: "category", data: reports.map((r) => r.report_date) },
    yAxis: { type: "value", name: "Drift Score" },
    series: [
      { name: "Mean PSI", type: "line", smooth: true, itemStyle: { color: "#2563EB" }, data: reports.map((r) => r.psi_score) },
      { name: "Max Feature Drift", type: "line", smooth: true, itemStyle: { color: "#EA580C" }, data: reports.map((r) => r.drift_score) },
      { name: "Mean KS Stat", type: "line", smooth: true, itemStyle: { color: "#16A34A" }, data: reports.map((r) => r.ks_statistic) },
    ],
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="ML Model Monitoring & Drift Telemetry"
        subtitle="Population Stability Index (PSI), Kolmogorov-Smirnov (KS) feature drift, and prediction distribution checks."
        actions={
          <Button size="sm" onClick={() => runMut.mutate()} disabled={runMut.isPending}>
            <RefreshCw className={`h-3.5 w-3.5 ${runMut.isPending ? "animate-spin" : ""}`} />
            Run Live Drift Check
          </Button>
        }
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Feature Drift Trends (PSI / KS Over Time)</h2>
        <EChartCanvas option={trendOption} height={300} ariaLabel="Model drift PSI and KS trends" />
      </Card>

      {latest && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Latest Per-Feature Drift Breakdown ({latest.model_version} — {latest.report_date})
            </h2>
            <StatusBadge status={latest.alert_triggered ? "ALERT_TRIGGERED" : "STABLE"} />
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
              <thead className="bg-slate-50 dark:bg-slate-800/60">
                <tr>
                  <th className="px-3 py-2">Feature</th>
                  <th className="px-3 py-2">PSI</th>
                  <th className="px-3 py-2">KS Statistic</th>
                  <th className="px-3 py-2">Reference Mean</th>
                  <th className="px-3 py-2">Current Mean</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries((latest.feature_drift || {}) as Record<string, any>).map(([feat, st]) => (
                  <tr key={feat}>
                    <td className="px-3 py-2 font-mono font-semibold">{feat}</td>
                    <td className="px-3 py-2 font-mono">{st.psi}</td>
                    <td className="px-3 py-2 font-mono">{st.ks_statistic}</td>
                    <td className="px-3 py-2 font-mono">{st.reference_mean}</td>
                    <td className="px-3 py-2 font-mono">{st.current_mean}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
