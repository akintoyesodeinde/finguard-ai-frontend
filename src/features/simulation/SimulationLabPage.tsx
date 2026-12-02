import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import { Button, Card, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function SimulationLabPage() {
  const qc = useQueryClient();
  const [scenario, setScenario] = useState("ACCOUNT_TAKEOVER_BURST");
  const [count, setCount] = useState(12);
  const [seed, setSeed] = useState(42);
  const [notice, setNotice] = useState<string | null>(null);

  const simsQ = useQuery({ queryKey: ["simulations"], queryFn: () => api.listSimulations() });

  const runMut = useMutation({
    mutationFn: () => api.startSimulation({ scenario, count, seed, currency: "NGN" }),
    onSuccess: (res) => {
      setNotice(
        `Simulation ${res.scenario} completed: ${res.processed_count} transactions ingested, ${res.flagged_count} flagged as High/Critical.`,
      );
      void qc.invalidateQueries({ queryKey: ["simulations"] });
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: ["alerts"] });
      void qc.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Synthetic Transaction Simulation Laboratory"
        subtitle="Generate reproducible synthetic fraud attack waves directly into the live scoring & alerting pipeline."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500">Fraud Scenario</label>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ACCOUNT_TAKEOVER_BURST">Account Takeover Burst (Foreign IP + New Device + Mule)</option>
              <option value="VELOCITY_SMURFING">Velocity Smurfing Attack (Rapid Burst Transfers)</option>
              <option value="DORMANT_ACCOUNT_DRAIN">Dormant Account High-Value Drain</option>
              <option value="MIXED_PORTFOLIO">Mixed Portfolio Traffic (Normal + Adversarial)</option>
              <option value="NORMAL_TRAFFIC">Normal Benign Traffic Baseline</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Transactions Count</label>
            <input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Deterministic Seed</label>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => runMut.mutate()} disabled={runMut.isPending}>
            <FlaskConical className="h-4 w-4" />
            {runMut.isPending ? "Generating & Scoring..." : "Execute Sandbox Simulation"}
          </Button>
        </div>
      </Card>

      <DataTable
        loading={simsQ.isLoading}
        rows={simsQ.data?.items || []}
        rowKey={(r) => String(r.id)}
        columns={[
          { key: "scenario", header: "Scenario", render: (r) => <strong>{r.scenario}</strong> },
          { key: "seed", header: "Seed", render: (r) => r.seed },
          { key: "proc", header: "Processed", render: (r) => r.processed_count },
          { key: "flagged", header: "Flagged (High/Crit)", render: (r) => <strong className="text-orange-600">{r.flagged_count}</strong> },
          { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          { key: "started", header: "Started", render: (r) => formatDateTime(r.started_at) },
        ]}
      />
    </div>
  );
}
