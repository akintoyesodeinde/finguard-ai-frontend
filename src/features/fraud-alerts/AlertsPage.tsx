import { useState } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FolderPlus } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import {
  Button,
  Card,
  ErrorState,
  PageHeader,
  RiskBadge,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatDateTime, formatMinorCurrency } from "@/utils/formatters";

export function AlertsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [severity, setSeverity] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const params = new URLSearchParams({ page: String(page), page_size: "20" });
  if (severity) params.set("severity", severity);
  if (statusFilter) params.set("status", statusFilter);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["alerts", page, severity, statusFilter],
    queryFn: () => api.listAlerts(params),
  });

  const ackMut = useMutation({
    mutationFn: (id: string) => api.acknowledgeAlert(id),
    onSuccess: () => {
      setNotice("Alert acknowledged and recorded in audit trail.");
      void qc.invalidateQueries({ queryKey: ["alerts"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const openCaseMut = useMutation({
    mutationFn: (alert: Record<string, any>) =>
      api.createCase({
        title: `Case for ${alert.external_reference}`,
        description: alert.summary,
        priority: alert.severity === "CRITICAL" ? "CRITICAL" : "HIGH",
        alert_ids: [alert.id],
      }),
    onSuccess: (c) => {
      setNotice(`Investigation case ${c.case_number} opened.`);
      void qc.invalidateQueries({ queryKey: ["alerts"] });
      void qc.invalidateQueries({ queryKey: ["cases"] });
      navigate("/investigations");
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fraud Alerts Queue"
        subtitle="Real-time deduplicated suspicious transaction alerts awaiting analyst triage."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Filter by alert severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Severities</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
          </select>
          <select
            aria-label="Filter by alert status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="IN_INVESTIGATION">IN_INVESTIGATION</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
        </div>
      </Card>

      {isError ? (
        <ErrorState message={(error as Error).message} onRetry={() => void refetch()} />
      ) : (
        <DataTable
          loading={isLoading}
          rows={data?.items || []}
          rowKey={(r) => String(r.id)}
          page={page}
          pageSize={20}
          total={data?.total || 0}
          onPageChange={setPage}
          columns={[
            {
              key: "title",
              header: "Alert / Transaction",
              render: (r) => (
                <div>
                  <button
                    type="button"
                    onClick={() => navigate(`/transactions/${r.transaction_id}`)}
                    className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {r.external_reference}
                  </button>
                  <div className="max-w-md truncate text-xs text-slate-500">{r.summary}</div>
                </div>
              ),
            },
            {
              key: "amount",
              header: "Exposure",
              render: (r) => (
                <span className="font-mono font-semibold">
                  {formatMinorCurrency(r.amount_minor, r.currency)}
                </span>
              ),
            },
            { key: "score", header: "Score", render: (r) => <strong>{r.risk_score}</strong> },
            { key: "sev", header: "Severity", render: (r) => <RiskBadge level={r.severity} /> },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "created",
              header: "Created",
              render: (r) => <span className="text-xs">{formatDateTime(r.created_at)}</span>,
            },
            {
              key: "actions",
              header: "Actions",
              render: (r) => (
                <div className="flex gap-1.5">
                  {r.status === "OPEN" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => ackMut.mutate(String(r.id))}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ack
                    </Button>
                  )}
                  <Button size="sm" onClick={() => openCaseMut.mutate(r)}>
                    <FolderPlus className="h-3.5 w-3.5" />
                    Open Case
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
