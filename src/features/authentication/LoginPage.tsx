import { useState } from "react";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Shield, ExternalLink } from "lucide-react";
import { api, ApiProblemError } from "@/api/client";
import { Button, Card } from "@/components/ui/primitives";

const loginSchema = z.object({
  email: z.string().email("Enter a valid institutional email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  mfa_code: z.string().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_IDENTITIES = [
  { email: "admin@finguard.example", role: "Institution Admin" },
  { email: "risk@finguard.example", role: "Risk Manager" },
  { email: "analyst@finguard.example", role: "Fraud Analyst" },
  { email: "compliance@finguard.example", role: "Compliance Officer" },
  { email: "ml@finguard.example", role: "ML Engineer" },
  { email: "auditor@finguard.example", role: "Auditor" },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [oidcLoading, setOidcLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "risk@finguard.example", password: "", mfa_code: "" },
  });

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
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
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
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Sandbox Demo Identities (Click to Fill Email)
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {DEMO_IDENTITIES.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => setValue("email", d.email)}
                  className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1.5 text-left text-[11px] text-slate-300 hover:border-blue-600 hover:text-white"
                >
                  <div className="font-medium text-blue-400">{d.role}</div>
                  <div className="truncate text-slate-400">{d.email}</div>
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Sessions use HttpOnly cookies with CSRF protection. No tokens are stored in localStorage.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
