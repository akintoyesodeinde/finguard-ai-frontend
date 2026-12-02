import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import {
  Button,
  Card,
  ErrorState,
  PageHeader,
  PermissionDeniedState,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [chainResult, setChainResult] = useState<Record<string, any> | null>(null);

  const params = new URLSearchParams({ page: String(page), page_size: "25" });
  if (actionFilter) params.set("action", actionFilter);

  const q = useQuery({
    queryKey: ["audit-logs", page, actionFilter],
    queryFn: () => api.listAuditLogs(params),
    retry: false,
  });

  const verifyMut = useMutation({
    mutationFn: () => api.verifyAuditChain(),
    onSuccess: (res) => setChainResult(res),
  });

  if (q.isError && q.error instanceof ApiProblemError && q.error.status === 403) {
    return <PermissionDeniedState permission="audit:read" />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tamper-Evident Audit Trail"
        subtitle="Cryptographically hash-chained record of authentication, rule, policy, ML, case, and export events."
        actions={
          <Button size="sm" onClick={() => verifyMut.mutate()} disabled={verifyMut.isPending}>
            <ShieldCheck className="h-4 w-4" />
            Verify Hash Chain Integrity
          </Button>
        }
      />

      {chainResult && (
        <Card
          className={
            chainResult.chain_valid
              ? "border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30"
              : "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/30"
          }
        >
          <div className="text-sm font-semibold">
            Hash Chain Verification: {chainResult.chain_valid ? "PASSED (INTACT)" : "TAMPER DETECTED"} —{" "}
            {chainResult.records_verified} records verified
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{chainResult.note}</p>
        </Card>
      )}

      <Card className="p-4">
        <input
          placeholder="Filter by exact action (e.g. AUTH_SANDBOX_LOGIN, FRAUD_RULE_PUBLISHED)..."
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          className="w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
      </Card>

      {q.isError ? (
        <ErrorState message={(q.error as Error).message} />
      ) : (
        <DataTable
          loading={q.isLoading}
          rows={q.data?.items || []}
          rowKey={(r) => String(r.id)}
          page={page}
          pageSize={25}
          total={q.data?.total || 0}
          onPageChange={setPage}
          columns={[
            { key: "action", header: "Action", render: (r) => <code className="text-xs font-bold">{r.action}</code> },
            { key: "res", header: "Resource", render: (r) => `${r.resource_type} (${String(r.resource_id || "—").slice(0, 12)})` },
            { key: "hash", header: "Event Hash (SHA-256)", render: (r) => <code className="text-[11px] text-slate-500">{String(r.event_hash).slice(0, 18)}...</code> },
            { key: "cid", header: "Correlation ID", render: (r) => <code className="text-[11px]">{String(r.correlation_id || "—").slice(0, 12)}</code> },
            { key: "ts", header: "Timestamp (UTC)", render: (r) => formatDateTime(r.created_at) },
          ]}
        />
      )}
    </div>
  );
}
