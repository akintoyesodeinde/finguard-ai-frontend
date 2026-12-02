import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { api } from "@/api/client";
import { EChartCanvas } from "@/components/charts/EChartCanvas";
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  RiskBadge,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatDateTime, formatMinorCurrency, formatPct, riskColorHex } from "@/utils/formatters";

export function TransactionDetailPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();

  const detailQ = useQuery({
    queryKey: ["transaction-detail", id],
    queryFn: () => api.getTransaction(id),
    enabled: Boolean(id),
  });
  const assessQ = useQuery({
    queryKey: ["transaction-assessments", id],
    queryFn: () => api.getTransactionAssessments(id),
    enabled: Boolean(id),
  });
  const expQ = useQuery({
    queryKey: ["transaction-explanations", id],
    queryFn: () => api.getTransactionExplanations(id),
    enabled: Boolean(id),
  });

  const rescoreMut = useMutation({
    mutationFn: () => api.rescoreTransaction(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["transaction-detail", id] });
      void qc.invalidateQueries({ queryKey: ["transaction-assessments", id] });
      void qc.invalidateQueries({ queryKey: ["transaction-explanations", id] });
    },
  });

  if (detailQ.isLoading) return <LoadingState label="Loading transaction risk intelligence..." />;
  if (detailQ.isError || !detailQ.data) {
    return <ErrorState message={(detailQ.error as Error)?.message || "Transaction not found"} />;
  }

  const txn = detailQ.data;
  const la = txn.latest_assessment || {};
  const exp = expQ.data || {};
  const shapEntries = Object.entries((exp.shap_contributions || {}) as Record<string, number>).sort(
    (a, b) => Math.abs(b[1]) - Math.abs(a[1]),
  );

  const gaugeOption: EChartsOption = {
    series: [
      {
        type: "gauge",
        min: 0,
        max: 100,
        startAngle: 200,
        endAngle: -20,
        progress: { show: true, width: 14, itemStyle: { color: riskColorHex(la.risk_level) } },
        axisLine: { lineStyle: { width: 14 } },
        pointer: { show: true, length: "58%" },
        detail: { valueAnimation: true, formatter: "{value}", fontSize: 26, fontWeight: 700 },
        data: [{ value: Number(la.risk_score || 0), name: la.risk_level || "SCORE" }],
      },
    ],
  };

  const shapOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    grid: { left: 165, right: 24, top: 10, bottom: 25 },
    xAxis: { type: "value", name: "SHAP Impact" },
    yAxis: {
      type: "category",
      data: shapEntries.map(([k]) => k).reverse(),
    },
    series: [
      {
        type: "bar",
        data: shapEntries
          .map(([, v]) => ({
            value: Number(v.toFixed(4)),
            itemStyle: { color: v >= 0 ? "#DC2626" : "#16A34A" },
          }))
          .reverse(),
      },
    ],
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/transactions" className="inline-flex items-center gap-1 hover:text-blue-600">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Transaction Monitoring
        </Link>
      </div>

      <PageHeader
        title={`Transaction ${txn.external_reference}`}
        subtitle={`Amount ${formatMinorCurrency(txn.amount_minor, txn.currency)} • Channel ${txn.channel} • Country ${txn.country}`}
        actions={
          <Button
            size="sm"
            disabled={rescoreMut.isPending}
            onClick={() => rescoreMut.mutate()}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${rescoreMut.isPending ? "animate-spin" : ""}`} />
            {rescoreMut.isPending ? "Rescoring..." : "Rescore (Append Assessment)"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="flex flex-col items-center justify-center">
          <h2 className="mb-1 text-sm font-semibold">Final Hybrid Risk Score (0–100)</h2>
          <EChartCanvas option={gaugeOption} height={240} ariaLabel="Risk score gauge 0 to 100" />
          <div className="mt-2 flex items-center gap-2">
            <RiskBadge level={la.risk_level} />
            <StatusBadge status={la.recommendation} />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            Advisory decision only. Model: <code>{la.model_version || "fallback"}</code> | Mode:{" "}
            <code>{la.scoring_mode || "—"}</code>
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Transaction &amp; Risk Component Breakdown</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Customer</dt>
              <dd className="font-semibold">
                <Link
                  to={`/customers/${txn.customer?.id}`}
                  className="text-blue-600 hover:underline dark:text-blue-400"
                >
                  {txn.customer?.external_reference}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Device Reference</dt>
              <dd className="font-mono text-xs">{txn.device_reference || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Beneficiary</dt>
              <dd className="font-mono text-xs">{txn.beneficiary_reference || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ML Fraud Probability</dt>
              <dd className="font-semibold">{formatPct(la.fraud_probability)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Rules Score / Anomaly Score</dt>
              <dd className="font-semibold">
                {la.rules_score ?? 0} / {la.anomaly_score ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Occurred / Status</dt>
              <dd className="text-xs">
                {formatDateTime(txn.occurred_at)} (<StatusBadge status={txn.status} />)
              </dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500">Reason Codes</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(la.reason_codes || []).length === 0 ? (
                <span className="text-xs text-slate-400">No risk reason codes triggered.</span>
              ) : (
                (la.reason_codes || []).map((rc: string) => (
                  <span
                    key={rc}
                    className="rounded-md bg-red-50 px-2 py-0.5 font-mono text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300"
                  >
                    {rc}
                  </span>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* SHAP Explainability & Triggered Fraud Rules */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold">Explainable AI — Transaction SHAP Attributions</h2>
          <p className="mb-3 text-xs text-slate-500">
            {exp.advisory_disclaimer ||
              "Positive values push probability toward fraud; negative values lower risk. Statistical indicator only, not proof of fraud."}
          </p>
          {shapEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Click <strong>Rescore</strong> to compute fresh per-transaction SHAP contributions.
            </div>
          ) : (
            <EChartCanvas option={shapOption} height={290} ariaLabel="SHAP feature attributions" />
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold">Deterministic Rule Evaluations &amp; Assessment History</h2>
          <div className="space-y-3">
            <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-3 py-2">Rule Code</th>
                    <th className="px-3 py-2">Ver</th>
                    <th className="px-3 py-2">Matched</th>
                    <th className="px-3 py-2">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(exp.rule_evaluations || []).map((ev: Record<string, any>, idx: number) => (
                    <tr key={idx}>
                      <td className="px-3 py-1.5 font-mono">{ev.rule_code}</td>
                      <td className="px-3 py-1.5">v{ev.rule_version}</td>
                      <td className="px-3 py-1.5">
                        <StatusBadge status={ev.matched ? "MATCHED" : "PASS"} />
                      </td>
                      <td className="px-3 py-1.5 font-mono">+{ev.contribution}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-slate-500">
                Historical Risk Assessments (Immutable Audit Trail — {(assessQ.data?.items || []).length})
              </div>
              <div className="space-y-1.5">
                {(assessQ.data?.items || []).map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
                  >
                    <span>
                      <strong>{a.risk_score}</strong> ({a.risk_level} / {a.recommendation}) —{" "}
                      <code>{a.scoring_mode}</code>
                    </span>
                    <span className="text-slate-500">{formatDateTime(a.scored_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
