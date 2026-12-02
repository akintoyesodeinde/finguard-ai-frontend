import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Plus } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import { Button, Card, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function OrganizationSettingsPage() {
  const qc = useQueryClient();
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [clientName, setClientName] = useState("Core Payment Gateway Client");
  const [issuedToken, setIssuedToken] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const orgsQ = useQuery({ queryKey: ["organizations"], queryFn: () => api.listOrganizations() });
  const clientsQ = useQuery({
    queryKey: ["api-clients"],
    queryFn: () => api.listApiClients(),
    retry: false,
  });

  const createOrgMut = useMutation({
    mutationFn: () => api.createOrganization({ name: orgName, slug: orgSlug, default_currency: "NGN" }),
    onSuccess: (o) => {
      setOrgName("");
      setOrgSlug("");
      setNotice(`Organization '${o.name}' onboarded.`);
      void qc.invalidateQueries({ queryKey: ["organizations"] });
      void qc.invalidateQueries({ queryKey: ["auth-me"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const createClientMut = useMutation({
    mutationFn: () => api.createApiClient({ name: clientName }),
    onSuccess: (c) => {
      setIssuedToken(c.bearer_token_once);
      setNotice(`API Client '${c.name}' created. Copy the Bearer token below — shown once only.`);
      void qc.invalidateQueries({ queryKey: ["api-clients"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Settings & API Clients"
        subtitle="Multi-tenant institution onboarding and machine-to-machine transaction ingestion credentials."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      {issuedToken && (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30">
          <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
            One-Time API Client Bearer Token (Store Securely):
          </div>
          <code className="mt-1 block break-all rounded bg-slate-900 p-2 text-xs text-emerald-300">
            {issuedToken}
          </code>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Onboard New Financial Institution Tenant</h2>
          <div className="space-y-3">
            <input
              placeholder="Organization Name (e.g. ZenithPay Sandbox)"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <input
              placeholder="URL Slug (e.g. zenithpay-sandbox)"
              value={orgSlug}
              onChange={(e) => setOrgSlug(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
            />
            <Button size="sm" onClick={() => createOrgMut.mutate()} disabled={!orgName || !orgSlug || createOrgMut.isPending}>
              <Plus className="h-3.5 w-3.5" />
              Create Tenant
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold">Provision Machine-to-Machine API Client</h2>
          <div className="space-y-3">
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            <Button size="sm" onClick={() => createClientMut.mutate()} disabled={createClientMut.isPending}>
              <KeyRound className="h-3.5 w-3.5" />
              Generate Scoped API Key
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Authorized Organizations</h2>
        <DataTable
          loading={orgsQ.isLoading}
          rows={orgsQ.data?.items || []}
          rowKey={(r) => String(r.id)}
          columns={[
            { key: "name", header: "Name", render: (r) => <strong>{r.name}</strong> },
            { key: "slug", header: "Slug", render: (r) => <code>{r.slug}</code> },
            { key: "ind", header: "Industry", render: (r) => r.industry },
            { key: "cur", header: "Currency", render: (r) => r.default_currency },
            { key: "st", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>

      {!clientsQ.isError && (
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Organization API Clients</h2>
          <DataTable
            loading={clientsQ.isLoading}
            rows={clientsQ.data?.items || []}
            rowKey={(r) => String(r.id)}
            columns={[
              { key: "name", header: "Client", render: (r) => <strong>{r.name}</strong> },
              { key: "pfx", header: "Key Prefix", render: (r) => <code>{r.client_key_prefix}</code> },
              { key: "scopes", header: "Scopes", render: (r) => (r.scopes || []).join(", ") },
              { key: "st", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
              { key: "created", header: "Created", render: (r) => formatDateTime(r.created_at) },
            ]}
          />
        </Card>
      )}
    </div>
  );
}
