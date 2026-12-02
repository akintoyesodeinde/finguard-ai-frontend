import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import {
  Button,
  Card,
  ErrorState,
  PageHeader,
  PermissionDeniedState,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function IntegrationSettingsPage() {
  const qc = useQueryClient();
  const [displayName, setDisplayName] = useState("Paystack Test Mode Webhook");
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ["integrations"], queryFn: () => api.listIntegrations() });

  const createMut = useMutation({
    mutationFn: () =>
      api.createIntegration({
        provider_code: "PAYSTACK_TEST",
        display_name: displayName,
        webhook_secret_ref: "env:PAYSTACK_WEBHOOK_SECRET",
        api_key_ref: "env:PAYSTACK_SECRET_KEY",
      }),
    onSuccess: (r) => {
      setNotice(`Paystack Test Mode integration created. Webhook URL: ${r.webhook_endpoint}`);
      void qc.invalidateQueries({ queryKey: ["integrations"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  if (q.isError && q.error instanceof ApiProblemError && q.error.status === 403) {
    return <PermissionDeniedState permission="organizations:manage" />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sandbox Integration Settings"
        subtitle="Configure Paystack Test Mode webhooks with HMAC-SHA512 raw body verification. Live keys are strictly rejected."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-medium text-slate-500">Integration Display Name</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <Button onClick={() => createMut.mutate()} disabled={createMut.isPending}>
            <Plus className="h-4 w-4" />
            Add Paystack Test Mode
          </Button>
        </div>
      </Card>

      {q.isError ? (
        <ErrorState message={(q.error as Error).message} />
      ) : (
        <>
          <DataTable
            loading={q.isLoading}
            rows={q.data?.items || []}
            rowKey={(r) => String(r.id)}
            columns={[
              { key: "name", header: "Integration", render: (r) => <strong>{r.display_name}</strong> },
              { key: "prov", header: "Provider", render: (r) => <code>{r.provider_code}</code> },
              { key: "env", header: "Environment", render: (r) => <StatusBadge status={r.environment} /> },
              { key: "url", header: "Webhook Endpoint", render: (r) => <code className="text-xs">{r.webhook_endpoint}</code> },
              { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            ]}
          />

          <Card>
            <h2 className="mb-3 text-sm font-semibold">Recent Authenticated Provider Events</h2>
            <DataTable
              rows={q.data?.recent_events || []}
              rowKey={(r) => String(r.id)}
              emptyTitle="No webhook deliveries yet"
              emptyDescription="Signed Paystack Test Mode webhook events appear here after HMAC-SHA512 verification."
              columns={[
                { key: "eid", header: "Provider Event ID", render: (r) => <code className="text-xs">{r.provider_event_id}</code> },
                { key: "type", header: "Event Type", render: (r) => r.event_type },
                { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
                { key: "recv", header: "Received", render: (r) => formatDateTime(r.received_at) },
              ]}
            />
          </Card>
        </>
      )}
    </div>
  );
}
