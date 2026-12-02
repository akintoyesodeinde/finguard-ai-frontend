import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import { Button, Card, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function ModelTrainingPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [nTxns, setNTxns] = useState(4000);
  const [seed, setSeed] = useState(101);
  const [versionTag, setVersionTag] = useState("1.1.0");

  const runsQ = useQuery({ queryKey: ["ml-training-runs"], queryFn: () => api.listTrainingRuns() });

  const trainMut = useMutation({
    mutationFn: () =>
      api.startTrainingRun({
        dataset_name: "finguard-synthetic-v1",
        algorithm: "ALL",
        n_transactions: nTxns,
        fraud_rate: 0.015,
        seed,
        version_tag: versionTag,
      }),
    onSuccess: (res) => {
      setNotice(
        `Training completed (run ${res.training_run_id}). XGBoost PR-AUC=${res.evaluation?.xgboost?.pr_auc}, Recall=${res.evaluation?.xgboost?.recall}.`,
      );
      void qc.invalidateQueries({ queryKey: ["ml-training-runs"] });
      void qc.invalidateQueries({ queryKey: ["ml-models"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Model Training Workbench"
        subtitle="Train Logistic Regression, Random Forest, XGBoost, and Isolation Forest with chronological splits & MLflow lineage."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Launch Reproducible Training Run (ML Engineer Role)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-500">Synthetic Rows (Chronological)</label>
            <input
              type="number"
              min={500}
              max={50000}
              value={nTxns}
              onChange={(e) => setNTxns(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Random Seed</label>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Candidate Version Tag</label>
            <input
              value={versionTag}
              onChange={(e) => setVersionTag(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => trainMut.mutate()} disabled={trainMut.isPending}>
            <Play className="h-4 w-4" />
            {trainMut.isPending ? "Training Models Off Event Loop..." : "Run Full 4-Model Benchmark"}
          </Button>
        </div>
      </Card>

      <DataTable
        loading={runsQ.isLoading}
        rows={runsQ.data?.items || []}
        rowKey={(r) => String(r.id)}
        columns={[
          { key: "id", header: "Run ID", render: (r) => <code className="text-xs">{String(r.id).slice(0, 14)}...</code> },
          { key: "algo", header: "Algorithm", render: (r) => r.algorithm },
          { key: "mlflow", header: "MLflow Run", render: (r) => <code className="text-xs">{r.mlflow_run_id || "—"}</code> },
          { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          { key: "started", header: "Started (UTC)", render: (r) => formatDateTime(r.started_at) },
        ]}
      />
    </div>
  );
}
