import { useState } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Upload } from "lucide-react";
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

export function TransactionsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [channel, setChannel] = useState("");
  const [showSubmit, setShowSubmit] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    external_reference: `SANDBOX-TXN-${Date.now().toString().slice(-6)}`,
    customer_reference: "CUSTOMER-1001",
    amount_minor: "95000000",
    currency: "NGN",
    transaction_type: "TRANSFER",
    channel: "API",
    country: "GB",
    device_reference: "new-unfamiliar-device-99",
    beneficiary_reference: "NEW-BENEFICIARY-9001",
  });

  const params = new URLSearchParams({
    page: String(page),
    page_size: "20",
  });
  if (search) params.set("search", search);
  if (riskLevel) params.set("risk_level", riskLevel);
  if (channel) params.set("channel", channel);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["transactions", page, search, riskLevel, channel],
    queryFn: () => api.listTransactions(params),
  });

  const createMut = useMutation({
    mutationFn: () =>
      api.createTransaction(
        {
          ...form,
          amount_minor: Number(form.amount_minor),
          occurred_at: new Date().toISOString(),
        },
        `ui-idem-${form.external_reference}`,
      ),
    onSuccess: (res) => {
      setFeedback(
        `Transaction ${res.external_reference} scored: ${res.risk_assessment.risk_score} (${res.risk_assessment.risk_level} / ${res.risk_assessment.recommendation})`,
      );
      setShowSubmit(false);
      setForm((f) => ({
        ...f,
        external_reference: `SANDBOX-TXN-${Date.now().toString().slice(-6)}`,
      }));
      void qc.invalidateQueries({ queryKey: ["transactions"] });
      void qc.invalidateQueries({ queryKey: ["analytics-overview"] });
    },
    onError: (err) => {
      setFeedback(err instanceof ApiProblemError ? err.detail : (err as Error).message);
    },
  });

  const csvMut = useMutation({
    mutationFn: (file: File) => api.importTransactionsCsv(file),
    onSuccess: (res) => {
      setFeedback(
        `CSV import ${res.status}: ${res.imported_count} imported, ${res.flagged_count} flagged, ${res.failed_count} failed.`,
      );
      void qc.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (err) => {
      setFeedback(err instanceof ApiProblemError ? err.detail : (err as Error).message);
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transaction Monitoring"
        subtitle="Real-time transaction ingestion, hybrid risk scoring, and server-side filtering."
        actions={
          <>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <Upload className="h-3.5 w-3.5" />
              Import CSV
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) csvMut.mutate(file);
                }}
              />
            </label>
            <Button size="sm" onClick={() => setShowSubmit((s) => !s)}>
              <Plus className="h-4 w-4" />
              Ingest Transaction
            </Button>
          </>
        }
      />

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200"
        >
          {feedback}
        </div>
      )}

      {showSubmit && (
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Submit Live Sandbox Transaction</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                ["external_reference", "External Reference"],
                ["customer_reference", "Customer Reference"],
                ["amount_minor", "Amount (Minor Units, e.g. 95000000 = ₦950k)"],
                ["currency", "Currency (ISO-4217)"],
                ["channel", "Channel (MOBILE_BANKING/API/POS/WALLET)"],
                ["country", "Country (ISO-2)"],
                ["device_reference", "Device Reference"],
                ["beneficiary_reference", "Beneficiary Reference"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {label}
                </label>
                <input
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              disabled={createMut.isPending}
              onClick={() => createMut.mutate()}
            >
              {createMut.isPending ? "Scoring..." : "Submit & Score Transaction"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowSubmit(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            aria-label="Search transaction or customer reference"
            placeholder="Search reference or customer..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            aria-label="Filter by risk level"
            value={riskLevel}
            onChange={(e) => {
              setRiskLevel(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Risk Levels</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
          <select
            aria-label="Filter by channel"
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Channels</option>
            <option value="MOBILE_BANKING">MOBILE_BANKING</option>
            <option value="INTERNET_BANKING">INTERNET_BANKING</option>
            <option value="POS">POS</option>
            <option value="API">API</option>
            <option value="WALLET">WALLET</option>
            <option value="CARD">CARD</option>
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
          onRowClick={(row) => navigate(`/transactions/${row.id}`)}
          columns={[
            {
              key: "ref",
              header: "Reference",
              render: (r) => (
                <div>
                  <div className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {r.external_reference}
                  </div>
                  <div className="text-[11px] text-slate-500">{r.customer_reference}</div>
                </div>
              ),
            },
            {
              key: "amount",
              header: "Amount",
              render: (r) => (
                <span className="font-mono font-semibold">
                  {formatMinorCurrency(r.amount_minor, r.currency)}
                </span>
              ),
            },
            { key: "channel", header: "Channel", render: (r) => `${r.channel} (${r.country})` },
            {
              key: "score",
              header: "Risk Score",
              render: (r) => (
                <span className="font-mono font-bold">
                  {r.risk_score !== null && r.risk_score !== undefined
                    ? Number(r.risk_score).toFixed(1)
                    : "—"}
                </span>
              ),
            },
            { key: "level", header: "Risk Level", render: (r) => <RiskBadge level={r.risk_level} /> },
            {
              key: "rec",
              header: "Recommendation",
              render: (r) => <StatusBadge status={r.recommendation || r.status} />,
            },
            {
              key: "occurred",
              header: "Occurred (UTC)",
              render: (r) => <span className="text-xs">{formatDateTime(r.occurred_at)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
