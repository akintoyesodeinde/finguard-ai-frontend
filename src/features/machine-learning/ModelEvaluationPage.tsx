import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { api } from "@/api/client";
import { EChartCanvas } from "@/components/charts/EChartCanvas";
import {
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";
import { formatPct } from "@/utils/formatters";

export function ModelEvaluationPage() {
  const modelsQ = useQuery({ queryKey: ["ml-models"], queryFn: () => api.listModels() });
  const xgbModel = modelsQ.data?.items?.find((m) => m.model_type === "XGBOOST") || modelsQ.data?.items?.[0];

  const metricsQ = useQuery({
    queryKey: ["ml-model-metrics", xgbModel?.id],
    queryFn: () => api.getModelMetrics(String(xgbModel?.id)),
    enabled: Boolean(xgbModel?.id),
  });

  // Separate Hypothetical Model Evaluation Simulator (Section 20.6)
  const [simVolume, setSimVolume] = useState(100000);
  const [simPrevPct, setSimPrevPct] = useState(1.0);
  const [simRecallPct, setSimRecallPct] = useState(88);
  const [simFprPct, setSimFprPct] = useState(1.5);

  const actualFraud = Math.round(simVolume * (simPrevPct / 100));
  const actualLegit = simVolume - actualFraud;
  const tp = Math.round(actualFraud * (simRecallPct / 100));
  const fn = actualFraud - tp;
  const fp = Math.round(actualLegit * (simFprPct / 100));
  const tn = actualLegit - fp;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const alertWorkload = tp + fp;

  if (modelsQ.isLoading || metricsQ.isLoading) {
    return <LoadingState label="Loading measured model evaluation metrics..." />;
  }
  if (modelsQ.isError) return <ErrorState message={(modelsQ.error as Error).message} />;

  const latestMetrics = metricsQ.data?.versions?.[0]?.metrics || {};
  const importance = (metricsQ.data?.global_feature_importance || {}) as Record<string, number>;
  const cm = metricsQ.data?.confusion_matrix as { tn: number; fp: number; fn: number; tp: number } | null;

  const sortedImp = Object.entries(importance).sort((a, b) => a[1] - b[1]);
  const impOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    grid: { left: 170, right: 24, top: 10, bottom: 25 },
    xAxis: { type: "value", name: "Mean |SHAP|" },
    yAxis: { type: "category", data: sortedImp.map(([k]) => k) },
    series: [
      {
        type: "bar",
        itemStyle: { color: "#2563EB", borderRadius: [0, 4, 4, 0] },
        data: sortedImp.map(([, v]) => Number(v.toFixed(4))),
      },
    ],
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Evaluation & Operational Trade-off Simulator"
        subtitle="Measured chronological holdout metrics strictly separated from hypothetical workload exploration."
      />

      {/* Section A: Actual Measured Holdout Test Results */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold">
            Actual Measured Holdout Test Metrics — {metricsQ.data?.model_name || "XGBoost"}
          </h2>
          <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            MEASURED CHRONOLOGICAL TEST SPLIT
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Fraud Recall" value={formatPct(latestMetrics.recall)} subtext="Target: >= 85%" accent="success" />
          <StatCard label="False Positive Rate" value={formatPct(latestMetrics.false_positive_rate)} subtext="Target: <= 2.0%" />
          <StatCard label="PR-AUC / ROC-AUC" value={`${latestMetrics.pr_auc?.toFixed(3) ?? "—"} / ${latestMetrics.roc_auc?.toFixed(3) ?? "—"}`} subtext={`Brier: ${latestMetrics.brier_score?.toFixed(4) ?? "—"}`} />
          <StatCard label="p95 Latency" value={`${latestMetrics.inference_latency_p95_ms?.toFixed(1) ?? "—"} ms`} subtext="Target: < 100 ms" />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Global SHAP Feature Importance</h3>
            <EChartCanvas option={impOption} height={300} ariaLabel="Global SHAP feature importance chart" />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Holdout Confusion Matrix</h3>
            {cm ? (
              <div className="grid grid-cols-2 gap-3 pt-4 text-center">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">True Negatives (TN)</div>
                  <div className="mt-1 font-mono text-3xl font-bold">{cm.tn}</div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">False Positives (FP)</div>
                  <div className="mt-1 font-mono text-3xl font-bold">{cm.fp}</div>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
                  <div className="text-xs font-semibold text-red-700 dark:text-red-300">False Negatives (FN)</div>
                  <div className="mt-1 font-mono text-3xl font-bold">{cm.fn}</div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">True Positives (TP)</div>
                  <div className="mt-1 font-mono text-3xl font-bold">{cm.tp}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Confusion matrix unavailable.</p>
            )}
          </div>
        </div>
      </Card>

      {/* Section B: Separate Hypothetical Model Evaluation Simulator (Section 20.6) */}
      <Card className="border-indigo-200 dark:border-indigo-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Model Evaluation &amp; Analyst Workload Simulator</h2>
            <p className="text-xs text-slate-500">
              Explore how base-rate fraud prevalence, recall, and false positive rate drive alert precision and investigation queue volume.
            </p>
          </div>
          <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            HYPOTHETICAL EXPLORATION — DISTINCT FROM MEASURED METRICS
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-vol">Monthly Transactions Volume</label>
                <span className="font-mono font-bold">{simVolume.toLocaleString()}</span>
              </div>
              <input id="sim-vol" type="range" min={10000} max={500000} step={10000} value={simVolume} onChange={(e) => setSimVolume(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-prev">Fraud Prevalence (%)</label>
                <span className="font-mono font-bold">{simPrevPct.toFixed(2)}%</span>
              </div>
              <input id="sim-prev" type="range" min={0.1} max={5.0} step={0.1} value={simPrevPct} onChange={(e) => setSimPrevPct(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-rec">Hypothetical Recall (%)</label>
                <span className="font-mono font-bold">{simRecallPct}%</span>
              </div>
              <input id="sim-rec" type="range" min={50} max={99} step={1} value={simRecallPct} onChange={(e) => setSimRecallPct(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-fpr">Hypothetical False Positive Rate (%)</label>
                <span className="font-mono font-bold">{simFprPct.toFixed(2)}%</span>
              </div>
              <input id="sim-fpr" type="range" min={0.1} max={10.0} step={0.1} value={simFprPct} onChange={(e) => setSimFprPct(Number(e.target.value))} className="mt-1 w-full accent-indigo-600" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="True Positives" value={tp.toLocaleString()} accent="success" />
            <StatCard label="False Positives" value={fp.toLocaleString()} accent="warning" />
            <StatCard label="False Negatives" value={fn.toLocaleString()} accent="danger" />
            <StatCard label="True Negatives" value={tn.toLocaleString()} />
            <StatCard label="Implied Precision" value={formatPct(precision)} />
            <StatCard label="Analyst Queue" value={alertWorkload.toLocaleString()} subtext="Total alerts (TP + FP)" accent="warning" />
          </div>
        </div>
      </Card>
    </div>
  );
}
