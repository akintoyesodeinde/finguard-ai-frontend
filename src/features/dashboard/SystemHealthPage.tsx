import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { api } from "@/api/client";
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function SystemHealthPage() {
  const liveQ = useQuery({ queryKey: ["health-live"], queryFn: () => api.healthLive() });
  const readyQ = useQuery({
    queryKey: ["health-ready"],
    queryFn: () => api.healthReady(),
    refetchInterval: 15000,
  });

  if (liveQ.isLoading || readyQ.isLoading) return <LoadingState label="Probing service health..." />;
  if (liveQ.isError && readyQ.isError) return <ErrorState message="Backend health endpoints unreachable." />;

  const deps = readyQ.data?.dependencies || {};

  return (
    <div className="space-y-5">
      <PageHeader
        title="System Health & Dependency Readiness"
        subtitle="Live operational telemetry for FastAPI, MySQL 8.4 LTS, Redis, Transactional Outbox, and ML inference."
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              void liveQ.refetch();
              void readyQ.refetch();
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Probes
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">FastAPI Application</h2>
            <StatusBadge status={liveQ.data?.status || "DOWN"} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Version: {liveQ.data?.version} | Env: {liveQ.data?.environment}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Last check: {formatDateTime(liveQ.data?.timestamp_utc)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">MySQL 8.4 LTS (Authoritative)</h2>
            <StatusBadge status={deps.mysql?.status || "UNKNOWN"} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            System of record for transactions, risk assessments, rules, cases, and audit logs.
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Redis Cache (Non-Authoritative)</h2>
            <StatusBadge status={deps.redis?.status || "UNKNOWN"} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Accelerates features, aggregates, rate-limiting; degrades safely to MySQL.
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">ML Inference Engine (XGBoost + SHAP)</h2>
            <StatusBadge status={deps.ml_inference?.status || "UNKNOWN"} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Active Artifact: <code>{deps.ml_inference?.active_model_version || "None"}</code>
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Transactional Outbox Backlog</h2>
            <StatusBadge status={(deps.outbox?.unpublished_events ?? 0) < 50 ? "READY" : "BACKLOG"} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Unpublished events awaiting RabbitMQ confirmation:{" "}
            <strong>{deps.outbox?.unpublished_events ?? "—"}</strong>
          </p>
        </Card>
      </div>
    </div>
  );
}
