import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, MessageSquarePlus, Plus, ShieldAlert } from "lucide-react";
import { api, API_BASE_URL, ApiProblemError } from "@/api/client";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  RiskBadge,
  StatusBadge,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/utils/formatters";

export function InvestigationsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [commentText, setCommentText] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const params = new URLSearchParams({ page: "1", page_size: "30" });
  if (statusFilter) params.set("status", statusFilter);

  const casesQ = useQuery({
    queryKey: ["cases", statusFilter],
    queryFn: () => api.listCases(params),
  });

  const activeId = selectedId || casesQ.data?.items?.[0]?.id || null;
  const detailQ = useQuery({
    queryKey: ["case-detail", activeId],
    queryFn: () => api.getCase(String(activeId)),
    enabled: Boolean(activeId),
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["cases"] });
    if (activeId) void qc.invalidateQueries({ queryKey: ["case-detail", activeId] });
  };

  const createMut = useMutation({
    mutationFn: () =>
      api.createCase({
        title: newTitle || "Manual Fraud Investigation",
        description: "Created from Investigation Workspace",
        priority: "HIGH",
      }),
    onSuccess: (c) => {
      setNewTitle("");
      setSelectedId(c.id);
      setNotice(`Case ${c.case_number} created.`);
      refresh();
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const commentMut = useMutation({
    mutationFn: () => api.addCaseComment(String(activeId), commentText),
    onSuccess: () => {
      setCommentText("");
      setNotice("Investigation comment appended.");
      refresh();
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const evidenceMut = useMutation({
    mutationFn: (file: File) => api.uploadCaseEvidence(String(activeId), file),
    onSuccess: (ev) => {
      setNotice(`Evidence '${ev.file_name}' stored securely (SHA-256: ${String(ev.checksum).slice(0, 16)}...).`);
      refresh();
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const resolveMut = useMutation({
    mutationFn: (outcome: "CONFIRMED" | "DISMISSED") =>
      api.resolveCase(String(activeId), {
        outcome,
        notes: resolutionNotes || `Resolved as ${outcome} via Investigation Workspace.`,
        submit_fraud_label: true,
      }),
    onSuccess: (res) => {
      setResolutionNotes("");
      setNotice(res.message || `Case resolved as ${res.status}.`);
      refresh();
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const escalateMut = useMutation({
    mutationFn: () =>
      api.escalateCase(String(activeId), resolutionNotes || "Escalated to Compliance Officer."),
    onSuccess: () => {
      setNotice("Case escalated to CRITICAL priority.");
      refresh();
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  if (casesQ.isLoading) return <LoadingState label="Loading investigation workspace..." />;
  if (casesQ.isError) return <ErrorState message={(casesQ.error as Error).message} />;

  const cases = casesQ.data?.items || [];
  const detail = detailQ.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fraud Investigation Workspace"
        subtitle="Manage full case lifecycle, evidence integrity, comments, escalation, and verified fraud labels."
        actions={
          <div className="flex items-center gap-2">
            <input
              placeholder="New case title..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <Button size="sm" onClick={() => createMut.mutate()} disabled={createMut.isPending}>
              <Plus className="h-3.5 w-3.5" />
              Open Case
            </Button>
          </div>
        }
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left Case Queue */}
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Case Queue ({cases.length})</h2>
            <select
              aria-label="Filter cases by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="">All</option>
              <option value="OPEN">OPEN</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="INVESTIGATING">INVESTIGATING</option>
              <option value="PENDING_REVIEW">PENDING_REVIEW</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="DISMISSED">DISMISSED</option>
            </select>
          </div>

          <div className="max-h-[600px] space-y-2 overflow-y-auto">
            {cases.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  activeId === c.id
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30"
                    : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold">{c.case_number}</span>
                  <RiskBadge level={c.priority} />
                </div>
                <div className="mt-1 truncate text-xs font-medium">{c.title}</div>
                <div className="mt-1.5 flex items-center justify-between">
                  <StatusBadge status={c.status} />
                  <span className="text-[11px] text-slate-500">{formatDateTime(c.created_at)}</span>
                </div>
              </button>
            ))}
          </div>
        </Card>

        {/* Right Case Detail Workspace */}
        <div className="space-y-4 lg:col-span-2">
          {!activeId || !detail ? (
            <EmptyState
              title="Select an Investigation Case"
              description="Choose a case from the queue to inspect alerts, evidence, comments, and resolve."
            />
          ) : (
            <>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-blue-600">{detail.case_number}</div>
                    <h2 className="text-lg font-bold">{detail.title}</h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {detail.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <RiskBadge level={detail.priority} />
                    <StatusBadge status={detail.status} />
                  </div>
                </div>

                {/* Resolution & Escalation Controls */}
                {!["CONFIRMED", "DISMISSED"].includes(detail.status) && (
                  <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <textarea
                      rows={2}
                      placeholder="Enter investigation resolution or escalation notes..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => resolveMut.mutate("CONFIRMED")}
                        disabled={resolveMut.isPending}
                      >
                        Confirm Fraud
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => resolveMut.mutate("DISMISSED")}
                        disabled={resolveMut.isPending}
                      >
                        Dismiss (False Positive)
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => escalateMut.mutate()}
                        disabled={escalateMut.isPending}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Escalate
                      </Button>
                    </div>
                  </div>
                )}
              </Card>

              {/* Evidence & Comments */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                      Evidence Files ({(detail.evidence || []).length})
                    </h3>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
                      <FileUp className="h-3.5 w-3.5" />
                      Upload
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) evidenceMut.mutate(f);
                        }}
                      />
                    </label>
                  </div>
                  <div className="space-y-2">
                    {(detail.evidence || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No evidence uploaded yet.</p>
                    ) : (
                      (detail.evidence || []).map((ev: Record<string, any>) => (
                        <div
                          key={ev.id}
                          className="rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                        >
                          <a
                            href={`${API_BASE_URL}/cases/${detail.id}/evidence/${ev.id}/download`}
                            className="font-semibold text-blue-600 hover:underline"
                          >
                            {ev.file_name}
                          </a>
                          <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                            SHA-256: {String(ev.checksum).slice(0, 24)}...
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                <Card>
                  <h3 className="mb-3 text-sm font-semibold">
                    Analyst Comments ({(detail.comments || []).length})
                  </h3>
                  <div className="max-h-48 space-y-2 overflow-y-auto">
                    {(detail.comments || []).map((cm: Record<string, any>) => (
                      <div
                        key={cm.id}
                        className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60"
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{cm.author_name}</span>
                          <span className="text-[10px] text-slate-500">
                            {formatDateTime(cm.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">{cm.comment}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      placeholder="Add forensic note..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    />
                    <Button
                      size="sm"
                      onClick={() => commentMut.mutate()}
                      disabled={!commentText.trim() || commentMut.isPending}
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      Post
                    </Button>
                  </div>
                </Card>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
