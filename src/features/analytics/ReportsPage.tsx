import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FilePlus2 } from "lucide-react";
import { api, API_BASE_URL, ApiProblemError } from "@/api/client";
import { DataTable } from "@/components/tables/DataTable";
import { Button, Card, PageHeader, StatusBadge } from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function ReportsPage() {
  const qc = useQueryClient();
  const [reportType, setReportType] = useState("FRAUD_SUMMARY");
  const [outputFormat, setOutputFormat] = useState("PDF");
  const [days, setDays] = useState(30);
  const [notice, setNotice] = useState<string | null>(null);

  const reportsQ = useQuery({ queryKey: ["reports"], queryFn: () => api.listReports() });

  const createMut = useMutation({
    mutationFn: () => api.createReport({ report_type: reportType, output_format: outputFormat, days }),
    onSuccess: (r) => {
      setNotice(`Report ${r.report_type} (${r.output_format}) generated (SHA-256: ${String(r.checksum).slice(0, 14)}...).`);
      void qc.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operational Reports & Exports"
        subtitle="Generate integrity-hashed CSV and PDF financial risk reports with tenant-scoped downloads."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-500">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="FRAUD_SUMMARY">Fraud Monitoring Summary</option>
              <option value="FLAGGED_TRANSACTIONS">Flagged Transactions Register</option>
              <option value="INVESTIGATION_WORKLOAD">Investigation Workload Report</option>
              <option value="AUDIT_COMPLIANCE">Audit &amp; Compliance Trail</option>
              <option value="ML_EVALUATION">ML Model Evaluation Summary</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Format</label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="PDF">PDF Document</option>
              <option value="CSV">CSV Spreadsheet</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Window (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>
        <div className="mt-4">
          <Button onClick={() => createMut.mutate()} disabled={createMut.isPending}>
            <FilePlus2 className="h-4 w-4" />
            {createMut.isPending ? "Generating..." : "Generate Report"}
          </Button>
        </div>
      </Card>

      <DataTable
        loading={reportsQ.isLoading}
        rows={reportsQ.data?.items || []}
        rowKey={(r) => String(r.id)}
        columns={[
          { key: "type", header: "Report Type", render: (r) => <strong>{r.report_type}</strong> },
          { key: "fmt", header: "Format", render: (r) => r.output_format },
          { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          { key: "sha", header: "SHA-256", render: (r) => <code className="text-xs">{String(r.checksum || "").slice(0, 16)}...</code> },
          { key: "created", header: "Created", render: (r) => formatDateTime(r.created_at) },
          {
            key: "dl",
            header: "Download",
            render: (r) =>
              r.status === "COMPLETED" ? (
                <a
                  href={`${API_BASE_URL}/reports/${r.id}/download`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
              ) : (
                "—"
              ),
          },
        ]}
      />
    </div>
  );
}
