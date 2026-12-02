import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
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

const ALL_ROLES = [
  "INSTITUTION_ADMIN",
  "RISK_MANAGER",
  "FRAUD_ANALYST",
  "COMPLIANCE_OFFICER",
  "ML_ENGINEER",
  "AUDITOR",
  "DEMO_VIEWER",
];

export function UserManagementPage() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("FRAUD_ANALYST");
  const [notice, setNotice] = useState<string | null>(null);

  const usersQ = useQuery({ queryKey: ["users"], queryFn: () => api.listUsers(), retry: false });

  const inviteMut = useMutation({
    mutationFn: () => api.inviteUser({ email, full_name: fullName, roles: [role] }),
    onSuccess: (u) => {
      setEmail("");
      setFullName("");
      setNotice(`Invited ${u.email} with role ${u.roles.join(", ")}.`);
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  const roleMut = useMutation({
    mutationFn: ({ id, nextRole }: { id: string; nextRole: string }) =>
      api.updateUserRoles(id, [nextRole]),
    onSuccess: () => {
      setNotice("User role updated and recorded in audit log.");
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e) => setNotice(e instanceof ApiProblemError ? e.detail : (e as Error).message),
  });

  if (usersQ.isError && usersQ.error instanceof ApiProblemError && usersQ.error.status === 403) {
    return <PermissionDeniedState permission="users:manage" />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management & RBAC Memberships"
        subtitle="Manage organization users, invitations, MFA status, and least-privilege role assignments."
      />

      {notice && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          {notice}
        </div>
      )}

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Invite User to Active Organization</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            placeholder="user@institution.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <Button onClick={() => inviteMut.mutate()} disabled={!email || !fullName || inviteMut.isPending}>
            <UserPlus className="h-4 w-4" />
            Invite User
          </Button>
        </div>
      </Card>

      {usersQ.isError ? (
        <ErrorState message={(usersQ.error as Error).message} />
      ) : (
        <DataTable
          loading={usersQ.isLoading}
          rows={usersQ.data?.items || []}
          rowKey={(r) => String(r.id)}
          columns={[
            {
              key: "user",
              header: "User",
              render: (r) => (
                <div>
                  <div className="font-semibold">{r.full_name}</div>
                  <div className="text-xs text-slate-500">{r.email}</div>
                </div>
              ),
            },
            {
              key: "roles",
              header: "Assigned Role",
              render: (r) => (
                <select
                  aria-label={`Change role for ${r.email}`}
                  value={(r.roles || [])[0] || "DEMO_VIEWER"}
                  onChange={(e) => roleMut.mutate({ id: r.id, nextRole: e.target.value })}
                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  {ALL_ROLES.map((rn) => (
                    <option key={rn} value={rn}>{rn}</option>
                  ))}
                </select>
              ),
            },
            { key: "mfa", header: "MFA", render: (r) => <StatusBadge status={r.mfa_enabled ? "ENABLED" : "OPTIONAL"} /> },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            { key: "last", header: "Last Login", render: (r) => formatDateTime(r.last_login_at) },
          ]}
        />
      )}
    </div>
  );
}
