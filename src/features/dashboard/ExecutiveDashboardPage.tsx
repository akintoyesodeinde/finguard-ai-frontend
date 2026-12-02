import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { api } from "@/api/client";
import { useUiStore } from "@/stores/uiStore";
import { EChartCanvas } from "@/components/charts/EChartCanvas";
import {
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";
import { formatMinorCurrency, formatPct } from "@/utils/formatters";

export function ExecutiveDashboardPage() {
  const { dateWindowDays, setDateWindowDays, selectedCurrency, setSelectedCurrency } = useUiStore();

  const overviewQ = useQuery({
    queryKey: ["analytics-overview", dateWindowDays, selectedCurrency],
    queryFn: () => api.analyticsOverview(dateWindowDays, selectedCurrency || undefined),
  });
  const trendsQ = useQuery({
    queryKey: ["analytics-trends", dateWindowDays],
    queryFn: () => api.analyticsTrends(dateWindowDays),
  });
  const distQ = useQuery({
    queryKey: ["analytics-risk-dist", dateWindowDays],
    queryFn: () => api.analyticsRiskDist(dateWindowDays),
  });

  if (overviewQ.isLoading || trendsQ.isLoading || distQ.isLoading) {
    return <LoadingState label="Computing real-time MySQL fraud analytics..." />;
  }
  if (overviewQ.isError) {
    return (
      <ErrorState
        message={(overviewQ.error as Error).message}
        onRetry={() => void overviewQ.refetch()}
      />
    );
  }

  const ov = overviewQ.data!;
  const kpis = ov.kpis || {};
  const series = trendsQ.data?.series || [];
  const dist = distQ.data?.distribution || { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  const channels = ov.channel_distribution || {};
  const alertSev = ov.alert_severity_distribution || {};
  const caseStatus = ov.investigation_status_distribution || {};
  const modelPerf = ov.model_performance || {};

  const trendOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    legend: { bottom: 0 },
    grid: { left: 48, right: 24, top: 20, bottom: 42 },
    xAxis: { type: "category", data: series.map((s) => s.date) },
    yAxis: [
      { type: "value", name: "Total" },
      { type: "value", name: "Flagged" },
    ],
    series: [
      {
        name: "Monitored Transactions",
        type: "bar",
        itemStyle: { color: "#2563EB", borderRadius: [3, 3, 0, 0] },
        data: series.map((s) => s.total_transactions),
      },
      {
        name: "Flagged (High + Critical)",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        itemStyle: { color: "#EA580C" },
        data: series.map((s) => s.flagged_transactions),
      },
      {
        name: "Critical Risk",
        type: "line",
        yAxisIndex: 1,
        smooth: true,
        itemStyle: { color: "#DC2626" },
        data: series.map((s) => s.critical_transactions),
      },
    ],
  };

  const riskPieOption: EChartsOption = {
    tooltip: { trigger: "item" },
    legend: { bottom: 0 },
    series: [
      {
        name: "Risk Classification",
        type: "pie",
        radius: ["45%", "72%"],
        label: { formatter: "{b}: {d}%" },
        data: [
          { value: dist.LOW || 0, name: "LOW", itemStyle: { color: "#16A34A" } },
          { value: dist.MEDIUM || 0, name: "MEDIUM", itemStyle: { color: "#D97706" } },
          { value: dist.HIGH || 0, name: "HIGH", itemStyle: { color: "#EA580C" } },
          { value: dist.CRITICAL || 0, name: "CRITICAL", itemStyle: { color: "#DC2626" } },
        ],
      },
    ],
  };

  const channelOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    grid: { left: 110, right: 20, top: 15, bottom: 25 },
    xAxis: { type: "value" },
    yAxis: { type: "category", data: Object.keys(channels) },
    series: [
      {
        name: "Transactions",
        type: "bar",
        itemStyle: { color: "#0F172A", borderRadius: [0, 4, 4, 0] },
        data: Object.values(channels),
      },
    ],
  };

  const workloadOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    grid: { left: 40, right: 20, top: 20, bottom: 45 },
    xAxis: { type: "category", data: Object.keys(caseStatus), axisLabel: { rotate: 20 } },
    yAxis: { type: "value" },
    series: [
      {
        name: "Cases",
        type: "bar",
        itemStyle: { color: "#2563EB", borderRadius: [4, 4, 0, 0] },
        data: Object.values(caseStatus),
      },
    ],
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Risk Intelligence Dashboard"
        subtitle="Real-time database-driven transaction monitoring, fraud exposure, and ML performance."
        actions={
          <>
            <select
              aria-label="Date range filter"
              value={dateWindowDays}
              onChange={(e) => setDateWindowDays(Number(e.target.value))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
            <select
              aria-label="Currency filter"
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="">All Currencies (Grouped)</option>
              <option value="NGN">NGN Only</option>
              <option value="USD">USD Only</option>
              <option value="GBP">GBP Only</option>
            </select>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Transactions Monitored"
          value={(kpis.total_transactions_monitored || 0).toLocaleString()}
          subtext={`Window: last ${dateWindowDays} days`}
        />
        <StatCard
          label="Flagged Transactions"
          value={(kpis.transactions_flagged || 0).toLocaleString()}
          subtext={`${kpis.flagged_rate_pct ?? 0}% flag rate (${kpis.critical_risk_transactions ?? 0} critical)`}
          accent="warning"
        />
        <StatCard
          label="Open Investigations"
          value={(kpis.open_investigations || 0).toLocaleString()}
          subtext={`${kpis.confirmed_fraud_cases ?? 0} confirmed fraud cases`}
          accent="danger"
        />
        <StatCard
          label="Avg Scoring Latency"
          value={`${kpis.average_scoring_latency_ms ?? 0} ms`}
          subtext={`Active Model: ${modelPerf.active_version || "None"} (Recall ${formatPct(modelPerf.recall)})`}
          accent="success"
        />
      </div>

      {/* Per-Currency Monetary Breakdown (Never silently sums across currencies) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Monitored Volume by Currency
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Grouped strictly by ISO-4217 currency (no unverified FX conversion).
          </p>
          <div className="mt-3 space-y-2">
            {(ov.value_by_currency || []).map((row: Record<string, any>) => (
              <div
                key={row.currency}
                className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60"
              >
                <span className="font-semibold">{row.currency}</span>
                <span className="font-mono font-bold">
                  {formatMinorCurrency(row.total_amount_minor, row.currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-orange-700 dark:text-orange-400">
            Flagged Financial Exposure (Advisory)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            High &amp; Critical risk transactions pending review — distinct from confirmed loss.
          </p>
          <div className="mt-3 space-y-2">
            {(ov.flagged_exposure_by_currency || []).map((row: Record<string, any>) => (
              <div
                key={row.currency}
                className="flex items-center justify-between rounded-lg bg-orange-50 px-3 py-2 text-sm dark:bg-orange-950/30"
              >
                <span>
                  <strong>{row.currency}</strong> ({row.flagged_count} txns)
                </span>
                <span className="font-mono font-bold text-orange-700 dark:text-orange-300">
                  {formatMinorCurrency(row.flagged_amount_minor, row.currency)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-red-700 dark:text-red-400">
            Confirmed Fraud Loss &amp; Validated FPR
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Computed exclusively from independently verified investigation labels (
            {kpis.verified_label_count || 0} verified).
          </p>
          <div className="mt-3 space-y-2">
            {(ov.confirmed_fraud_loss_by_currency || []).length === 0 ? (
              <div className="text-xs text-slate-500">No verified fraud losses in window.</div>
            ) : (
              (ov.confirmed_fraud_loss_by_currency || []).map((row: Record<string, any>) => (
                <div
                  key={row.currency}
                  className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-sm dark:bg-red-950/30"
                >
                  <span>
                    <strong>{row.currency}</strong> ({row.confirmed_count} confirmed)
                  </span>
                  <span className="font-mono font-bold text-red-700 dark:text-red-300">
                    {formatMinorCurrency(row.confirmed_loss_minor, row.currency)}
                  </span>
                </div>
              ))
            )}
            <div className="pt-1 text-xs text-slate-600 dark:text-slate-400">
              Validated False Positive Rate:{" "}
              <strong>
                {kpis.validated_false_positive_rate !== null &&
                kpis.validated_false_positive_rate !== undefined
                  ? formatPct(kpis.validated_false_positive_rate)
                  : "Awaiting verified labels"}
              </strong>
            </div>
          </div>
        </Card>
      </div>

      {/* ECharts Analytics Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Transaction Monitoring &amp; Fraud Trends</h2>
          <EChartCanvas option={trendOption} height={310} ariaLabel="Transaction and fraud trends chart" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Risk Classification Distribution</h2>
          <EChartCanvas option={riskPieOption} height={310} ariaLabel="Risk level breakdown donut chart" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Transaction Channel Distribution</h2>
          <EChartCanvas option={channelOption} height={260} ariaLabel="Channel breakdown bar chart" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Investigation Case Statuses</h2>
          <EChartCanvas option={workloadOption} height={260} ariaLabel="Case status bar chart" />
        </Card>
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Active Model &amp; Alert Summary</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Active Classifier</dt>
              <dd className="font-mono font-semibold">{modelPerf.active_version || "N/A"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Test Fraud Recall</dt>
              <dd className="font-semibold text-emerald-600">{formatPct(modelPerf.recall)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Test PR-AUC / ROC-AUC</dt>
              <dd className="font-semibold">
                {modelPerf.pr_auc?.toFixed(3) ?? "—"} / {modelPerf.roc_auc?.toFixed(3) ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Test FPR / p95 Latency</dt>
              <dd className="font-semibold">
                {formatPct(modelPerf.false_positive_rate)} /{" "}
                {modelPerf.inference_latency_p95_ms?.toFixed(1) ?? "—"} ms
              </dd>
            </div>
            <div className="border-t border-slate-200 pt-2 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500">Alerts by Severity</div>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                {Object.entries(alertSev).map(([sev, cnt]) => (
                  <span
                    key={sev}
                    className="rounded-md bg-slate-100 px-2 py-1 font-medium dark:bg-slate-800"
                  >
                    {sev}: <strong>{String(cnt)}</strong>
                  </span>
                ))}
              </div>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
