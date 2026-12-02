import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Plus, UploadCloud } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import { Button, Card, ErrorState, PageHeader, StatusBadge } from "@/components/ui/primitives";

export function FraudRuleBuilderPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, any> | null>(null);
  const [form, setForm] = useState({
    code: "CUSTOM_HIGH_VALUE_API",
    name: "Custom High Value API Alert",
    description: "Flags API transfers exceeding 400,000 NGN.",
    category: "AMOUNT",
    field: "amount_minor",
    op: "gte",
    value: "40000000",
    weight: "22",
    priority: "60",
    is_mandatory_override: false,
  });

  const rulesQ = useQuery({ queryKey: ["fraud-rules"], queryFn: () => api.listFraudRules() });
  const schemaQ = useQuery({ queryKey: ["fraud-rules-schema"], queryFn: () => api.getRuleSchema() });

  const createMut = useMutation({
    mutationFn: () => {
      const numVal = Number(form.value);
      const parsedVal = Number.isNaN(numVal) ? form.value : numVal;
      return api.createFraudRule({
        code: form.code.toUpperCase(),
        name: form.name,
        description: form.description,
        category: form.category,
        weight: Number(form.weight),
        priority: Number(form.priority),
        is_mandatory_override: form.is_mandatory_override,
        override_recommendation: form.is_mandatory_override ? "DECLINE" : null,
        conditions_json: { field: form.field, op: form.op, value: parsedVal },
      });
    },
    onSuccess: (r) => {
      setNotice(`Rule ${r.code} v${r.version} created in DRAFT state.`);
      void qc.invalidateQueries({ queryKey: ["fraud-rules"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const publishMut = useMutation({
    mutationFn: (id: string) => api.publishFraudRule(id),
    onSuccess: (r) => {
      setNotice(`Rule ${r.code} v${r.active_version} published and active cache refreshed.`);
      void qc.invalidateQueries({ queryKey: ["fraud-rules"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const testMut = useMutation({
    mutationFn: (id: string) =>
      api.testFraudRule(id, {
        amount_minor: 95000000,
        amount_to_average_ratio: 6.2,
        transaction_count_1h: 6,
        transaction_count_24h: 18,
        total_amount_24h: 240000000,
        device_seen_before: 0,
        beneficiary_seen_before: 0,
        account_age_days: 10,
        hours_since_last_transaction: 0.2,
        failed_transaction_count: 4,
        channel_risk_score: 0.65,
        historical_anomaly_score: 75,
        currency: "NGN",
        channel: "API",
        country: "GB",
        hour_of_day: 2,
        rapid_channel_change: 1,
        location_anomaly: 1,
      }),
    onSuccess: (res) => setTestResult(res),
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Configurable Fraud Rule Builder"
        subtitle="Deterministic, version-controlled declarative JSON rules (zero executable code permitted)."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      {testResult && (
        <Card className="border-amber-300 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
          <div className="text-xs font-semibold uppercase text-amber-800 dark:text-amber-300">
            Sandbox Rule Dry-Run Result ({testResult.rule_code} v{testResult.version})
          </div>
          <div className="mt-1 text-sm">
            Matched: <strong>{String(testResult.matched)}</strong> | Weight Contribution:{" "}
            <strong>+{testResult.contribution}</strong> | Mandatory Override:{" "}
            <strong>{String(testResult.is_mandatory_override)}</strong>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Create New Declarative Rule</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-500">Rule Code (UPPER_SNAKE)</label>
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-mono dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Rule Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Whitelisted Field</label>
            <select
              value={form.field}
              onChange={(e) => setForm({ ...form, field: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {(schemaQ.data?.allowed_fields || ["amount_minor", "transaction_count_1h"]).map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Operator</label>
            <select
              value={form.op}
              onChange={(e) => setForm({ ...form, op: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {(schemaQ.data?.allowed_operators || ["gte", "gt", "eq", "lte"]).map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Threshold Value</label>
            <input
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Score Weight (0–100)</label>
            <input
              type="number"
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.is_mandatory_override}
              onChange={(e) => setForm({ ...form, is_mandatory_override: e.target.checked })}
            />
            Mandatory Policy Override (DECLINE recommendation)
          </label>
          <Button size="sm" onClick={() => createMut.mutate()} disabled={createMut.isPending}>
            <Plus className="h-3.5 w-3.5" />
            Create Rule Version
          </Button>
        </div>
      </Card>

      {rulesQ.isError ? (
        <ErrorState message={(rulesQ.error as Error).message} />
      ) : (
        <DataTable
          loading={rulesQ.isLoading}
          rows={rulesQ.data?.items || []}
          rowKey={(r) => String(r.id)}
          columns={[
            {
              key: "code",
              header: "Code & Name",
              render: (r) => (
                <div>
                  <div className="font-mono text-xs font-bold">{r.code}</div>
                  <div className="text-xs text-slate-500">{r.name}</div>
                </div>
              ),
            },
            { key: "cat", header: "Category", render: (r) => r.category },
            { key: "ver", header: "Version", render: (r) => `v${r.active_version || r.latest_version}` },
            { key: "weight", header: "Weight / Priority", render: (r) => `+${r.weight} (P${r.priority})` },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "actions",
              header: "Actions",
              render: (r) => (
                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => testMut.mutate(String(r.id))}>
                    <Play className="h-3.5 w-3.5" />
                    Test
                  </Button>
                  {r.status !== "ACTIVE" && (
                    <Button size="sm" onClick={() => publishMut.mutate(String(r.id))}>
                      <UploadCloud className="h-3.5 w-3.5" />
                      Publish
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
