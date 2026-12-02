import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import {
  Button,
  Card,
  PageHeader,
  RiskBadge,
  StatusBadge,
} from "@/components/ui/primitives";

export function RiskPolicyManagementPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [policyName, setPolicyName] = useState("Q4 Conservative Fraud Policy");

  // Interactive Sandbox Risk Scoring Simulator state (Hypothetical Simulation — Section 20.6)
  const [simMl, setSimMl] = useState(78);
  const [simRules, setSimRules] = useState(55);
  const [simAnom, setSimAnom] = useState(42);
  const [simOverride, setSimOverride] = useState(false);

  const policiesQ = useQuery({ queryKey: ["risk-policies"], queryFn: () => api.listRiskPolicies() });
  const approvalsQ = useQuery({ queryKey: ["approvals"], queryFn: () => api.listApprovals() });

  const createPolMut = useMutation({
    mutationFn: () =>
      api.createRiskPolicy({
        name: policyName,
        description: "Proposed policy awaiting second-person maker-checker approval.",
        weights: { ml: 0.6, rules: 0.25, anomaly: 0.15 },
        thresholds: { low_max: 29.99, medium_max: 59.99, high_max: 79.99 },
        fallback_mode: "RULES_ONLY_REVIEW",
      }),
    onSuccess: (r) => {
      setNotice(`Policy '${r.name}' created (${r.status}). A different Risk Manager must activate it.`);
      void qc.invalidateQueries({ queryKey: ["risk-policies"] });
      void qc.invalidateQueries({ queryKey: ["approvals"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const activateMut = useMutation({
    mutationFn: (id: string) => api.activateRiskPolicy(id),
    onSuccess: () => {
      setNotice("Risk policy activated via maker-checker approval.");
      void qc.invalidateQueries({ queryKey: ["risk-policies"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  // Live deterministic client preview mirroring backend formula (0.60*ML + 0.25*Rules + 0.15*Anomaly)
  const simulatedScore = simOverride
    ? 100
    : Number((0.6 * simMl + 0.25 * simRules + 0.15 * simAnom).toFixed(2));
  const simulatedLevel =
    simOverride || simulatedScore >= 80
      ? "CRITICAL"
      : simulatedScore >= 60
        ? "HIGH"
        : simulatedScore >= 30
          ? "MEDIUM"
          : "LOW";
  const simulatedRec = simOverride
    ? "DECLINE"
    : simulatedScore >= 60
      ? "REVIEW"
      : simulatedScore >= 30
        ? "STEP_UP"
        : "ALLOW";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Policy Management & Scoring Simulator"
        subtitle="Version-controlled hybrid scoring weights, maker-checker policy activation, and interactive sandbox preview."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      {/* Interactive Sandbox Risk Scoring Simulator (Section 20.6) */}
      <Card className="border-blue-200 dark:border-blue-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Interactive Sandbox Risk Scoring Simulator</h2>
            <p className="text-xs text-slate-500">
              Adjust component scores to preview hybrid formula: 0.60 × ML + 0.25 × Rules + 0.15 × Anomaly.
            </p>
          </div>
          <span className="rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            HYPOTHETICAL SIMULATION — NOT PERSISTED
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-ml">Normalized Supervised ML Score (60%)</label>
                <span className="font-mono font-bold">{simMl}</span>
              </div>
              <input
                id="sim-ml"
                type="range"
                min={0}
                max={100}
                value={simMl}
                onChange={(e) => setSimMl(Number(e.target.value))}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-rules">Deterministic Fraud Rules Score (25%)</label>
                <span className="font-mono font-bold">{simRules}</span>
              </div>
              <input
                id="sim-rules"
                type="range"
                min={0}
                max={100}
                value={simRules}
                onChange={(e) => setSimRules(Number(e.target.value))}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium">
                <label htmlFor="sim-anom">Isolation Forest Anomaly Score (15%)</label>
                <span className="font-mono font-bold">{simAnom}</span>
              </div>
              <input
                id="sim-anom"
                type="range"
                min={0}
                max={100}
                value={simAnom}
                onChange={(e) => setSimAnom(Number(e.target.value))}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={simOverride}
                onChange={(e) => setSimOverride(e.target.checked)}
              />
              Simulate Mandatory Policy Override Match
            </label>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-6 dark:bg-slate-800/50">
            <div className="text-xs uppercase tracking-wider text-slate-500">
              Previewed Hybrid Risk Score
            </div>
            <div className="mt-2 font-mono text-5xl font-extrabold">{simulatedScore}</div>
            <div className="mt-3 flex items-center gap-2">
              <RiskBadge level={simulatedLevel} />
              <StatusBadge status={simulatedRec} />
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-500">
              Advisory policy recommendation preview only. Combined score is distinct from calibrated fraud probability.
            </p>
          </div>
        </div>
      </Card>

      {/* Policies List & Propose New Policy */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Organization Risk Policies (Maker-Checker Protected)</h2>
          <div className="flex gap-2">
            <input
              value={policyName}
              onChange={(e) => setPolicyName(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <Button size="sm" onClick={() => createPolMut.mutate()} disabled={createPolMut.isPending}>
              Propose Policy
            </Button>
          </div>
        </div>
        <DataTable
          loading={policiesQ.isLoading}
          rows={policiesQ.data?.items || []}
          rowKey={(r) => String(r.id)}
          columns={[
            { key: "name", header: "Policy Name", render: (r) => <strong>{r.name}</strong> },
            { key: "ver", header: "Ver", render: (r) => `v${r.version}` },
            {
              key: "weights",
              header: "Weights (ML/Rules/Anom)",
              render: (r) =>
                `${r.weights?.ml ?? 0.6} / ${r.weights?.rules ?? 0.25} / ${r.weights?.anomaly ?? 0.15}`,
            },
            { key: "fb", header: "Fallback Mode", render: (r) => <code>{r.fallback_mode}</code> },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "act",
              header: "Action",
              render: (r) =>
                r.status !== "ACTIVE" ? (
                  <Button size="sm" onClick={() => activateMut.mutate(String(r.id))}>
                    Activate (Approver)
                  </Button>
                ) : (
                  <span className="text-xs text-emerald-600 font-semibold">Active</span>
                ),
            },
          ]}
        />
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Maker-Checker Approval Queue</h2>
        <DataTable
          loading={approvalsQ.isLoading}
          rows={approvalsQ.data?.items || []}
          rowKey={(r) => String(r.id)}
          emptyTitle="No pending maker-checker approvals"
          emptyDescription="Sensitive policy proposals appear here for independent second-person approval."
          columns={[
            { key: "type", header: "Resource", render: (r) => r.resource_type },
            { key: "action", header: "Action", render: (r) => <code>{r.action}</code> },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </Card>
    </div>
  );
}
