import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Rocket } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatPct } from "@/utils/formatters";

export function ModelRegistryPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const modelsQ = useQuery({ queryKey: ["ml-models"], queryFn: () => api.listModels() });

  const promoteMut = useMutation({
    mutationFn: (versionId: string) => api.promoteModelVersion(versionId),
    onSuccess: (r) => {
      setNotice(`Model version ${r.version} promoted to ACTIVE via authorized Risk Manager approval.`);
      void qc.invalidateQueries({ queryKey: ["ml-models"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const rollbackMut = useMutation({
    mutationFn: (versionId: string) => api.rollbackModelVersion(versionId),
    onSuccess: (r) => {
      setNotice(`Rolled back active inference to ${r.version}.`);
      void qc.invalidateQueries({ queryKey: ["ml-models"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  if (modelsQ.isLoading) return <LoadingState label="Loading ML model registry..." />;
  if (modelsQ.isError) return <ErrorState message={(modelsQ.error as Error).message} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="ML Model Registry & Lifecycle"
        subtitle={`Active loaded inference model: ${modelsQ.data?.loaded_inference_version || "None"}. Promotion enforces Risk Manager maker-checker approval.`}
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <div className="space-y-4">
        {(modelsQ.data?.items || []).map((model) => (
          <Card key={model.id}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">{model.name}</h2>
                <p className="text-xs text-slate-500">
                  Type: <code>{model.model_type}</code> — {model.description}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-3 py-2">Version</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Recall</th>
                    <th className="px-3 py-2">PR-AUC</th>
                    <th className="px-3 py-2">FPR</th>
                    <th className="px-3 py-2">p95 Latency</th>
                    <th className="px-3 py-2">Artifact SHA-256</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(model.versions || []).map((v: Record<string, any>) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{v.version}</td>
                      <td className="px-3 py-2"><StatusBadge status={v.status} /></td>
                      <td className="px-3 py-2">{formatPct(v.metrics?.recall)}</td>
                      <td className="px-3 py-2">{v.metrics?.pr_auc?.toFixed(4) ?? "—"}</td>
                      <td className="px-3 py-2">{formatPct(v.metrics?.false_positive_rate)}</td>
                      <td className="px-3 py-2">
                        {v.metrics?.inference_latency_p95_ms
                          ? `${v.metrics.inference_latency_p95_ms.toFixed(1)} ms`
                          : "—"}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                        {String(v.artifact_checksum).slice(0, 14)}...
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex gap-1.5">
                          {v.status !== "ACTIVE" && (
                            <Button size="sm" onClick={() => promoteMut.mutate(v.id)}>
                              <Rocket className="h-3 w-3" />
                              Promote
                            </Button>
                          )}
                          {v.status === "RETIRED" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => rollbackMut.mutate(v.id)}
                            >
                              <RotateCcw className="h-3 w-3" />
                              Rollback
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
