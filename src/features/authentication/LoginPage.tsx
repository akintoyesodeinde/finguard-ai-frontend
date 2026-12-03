import { useState } from "react";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Shield, ExternalLink, Copy, Check, KeyRound } from "lucide-react";
import { api, ApiProblemError, type SandboxDemoAccount } from "@/api/client";
import { Button, Card } from "@/components/ui/primitives";

const loginSchema = z.object({
  email: z.string().email("Enter a valid institutional email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  mfa_code: z.string().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const FALLBACK_DEMO_IDENTITIES: SandboxDemoAccount[] = [
  { email: "admin@finguard.example", role_label: "Institution Admin", role_code: "INSTITUTION_ADMIN", password: "" },
  { email: "risk@finguard.example", role_label: "Risk Manager", role_code: "RISK_MANAGER", password: "" },
  { email: "analyst@finguard.example", role_label: "Fraud Analyst", role_code: "FRAUD_ANALYST", password: "" },
  { email: "compliance@finguard.example", role_label: "Compliance Officer", role_code: "COMPLIANCE_OFFICER", password: "" },
  { email: "ml@finguard.example", role_label: "ML Engineer", role_code: "ML_ENGINEER", password: "" },
  { email: "auditor@finguard.example", role_label: "Auditor", role_code: "AUDITOR", password: "" },
  { email: "demo@finguard.example", role_label: "Demo Viewer", role_code: "DEMO_VIEWER", password: "" },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [oidcLoading, setOidcLoading] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const demoQuery = useQuery({
    queryKey: ["sandbox-demo-accounts"],
    queryFn: () => api.sandboxDemoAccounts(),
    retry: false,
    staleTime: 60_000,
  });

  const demoAccounts: SandboxDemoAccount[] =
    demoQuery.data?.enabled && demoQuery.data.accounts.length > 0
      ? demoQuery.data.accounts
      : FALLBACK_DEMO_IDENTITIES;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "risk@finguard.example", password: "", mfa_code: "" },
  });

  const fillAccount = (acct: SandboxDemoAccount) => {
    setValue("email", acct.email, { shouldValidate: true });
    if (acct.password) {
      setValue("password", acct.password, { shouldValidate: true });
    }
    setErrorMsg(null);
  };

  const copyPassword = async (acct: SandboxDemoAccount) => {
    if (!acct.password || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(acct.password);
      setCopiedEmail(acct.email);
      window.setTimeout(() => setCopiedEmail(null), 1800);
    } catch {
      // Clipboard write unavailable in non-secure context; password remains visible in UI
    }
  };

  const onSubmit = async (values: LoginFormValues) => {
    setErrorMsg(null);
    try {
      await api.sandboxLogin({
        email: values.email,
        password: values.password,
        mfa_code: values.mfa_code || undefined,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof ApiProblemError
          ? err.detail
          : "Authentication failed. Verify your sandbox credentials.",
      );
    }
  };

  const handleOidcLogin = async () => {
    setOidcLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.oidcLoginUrl();
      window.location.assign(res.authorization_url);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiProblemError ? err.detail : "OIDC provider is unavailable locally.",
      );
      setOidcLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-10">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-lg">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">FinGuard AI</h1>
          <p className="mt-1 text-sm text-slate-300">
            Financial Fraud Detection, Explainable ML &amp; Risk Intelligence
          </p>
          <span className="mt-2 inline-block rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-semibold text-amber-300">
            SANDBOX ADVISORY ENVIRONMENT
          </span>
        </div>

        <Card className="border-slate-800 bg-slate-900 text-slate-100">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-slate-300">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                {...register("email")}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-slate-300">
                Sandbox Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register("password")}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="mfa_code" className="block text-xs font-medium text-slate-300">
                MFA TOTP Code (if enabled)
              </label>
              <input
                id="mfa_code"
                type="text"
                inputMode="numeric"
                placeholder="Optional 6-digit code"
                {...register("mfa_code")}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-800 bg-red-950/60 p-3 text-xs text-red-200"
              >
                {errorMsg}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              <Lock className="h-4 w-4" />
              {isSubmitting ? "Authenticating..." : "Sign In (Server Session Cookie)"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-[11px] uppercase tracking-wider text-slate-500">OR SSO</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
            onClick={() => void handleOidcLogin()}
            disabled={oidcLoading}
          >
            <ExternalLink className="h-4 w-4" />
            {oidcLoading ? "Redirecting to IdP..." : "Sign In with OIDC + PKCE (Keycloak / Cognito)"}
          </Button>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <KeyRound className="h-3.5 w-3.5" />
                Seeded AWS Sandbox Demo Accounts (Click Any Role to Auto-Fill)
              </div>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                7 RBAC Roles
              </span>
            </div>

            <div className="mt-2.5 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="px-3 py-2 font-semibold">Role</th>
                    <th className="px-3 py-2 font-semibold">Username (Email)</th>
                    <th className="px-3 py-2 font-semibold">Sandbox Password</th>
                    <th className="px-3 py-2 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {demoAccounts.map((acct) => (
                    <tr
                      key={acct.email}
                      className="transition-colors hover:bg-slate-900/90"
                    >
                      <td className="px-3 py-2 align-middle">
                        <div className="font-medium text-blue-400">{acct.role_label}</div>
                        <div className="font-mono text-[10px] text-slate-500">{acct.role_code}</div>
                      </td>
                      <td className="px-3 py-2 align-middle font-mono text-[11px] text-slate-200">
                        {acct.email}
                      </td>
                      <td className="px-3 py-2 align-middle">
                        {acct.password ? (
                          <div className="flex items-center gap-1.5">
                            <code className="select-all rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
                              {acct.password}
                            </code>
                            <button
                              type="button"
                              aria-label={`Copy password for ${acct.email}`}
                              onClick={() => void copyPassword(acct)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                              title="Copy password"
                            >
                              {copiedEmail === acct.email ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500">Sandbox API offline</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => fillAccount(acct)}
                          className="rounded-md border border-blue-700/70 bg-blue-600/20 px-2.5 py-1 text-[11px] font-medium text-blue-300 hover:bg-blue-600 hover:text-white"
                        >
                          Use Account
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-2.5 text-[11px] text-slate-500">
              Sessions use HttpOnly cookies with CSRF protection. No tokens are stored in localStorage.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
