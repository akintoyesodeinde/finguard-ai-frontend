import React from "react";
import { AlertCircle, Inbox, Loader2, ShieldAlert } from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: Array<string | undefined | null | false>) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
}) {
  const styles = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-400",
    secondary:
      "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
    danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-400",
    ghost: "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:cursor-not-allowed",
        styles[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Accessible Risk Level Badge with explicit text label alongside semantic risk color (WCAG 2.2 AA). */
export function RiskBadge({ level }: { level: string | null | undefined }) {
  const norm = (level || "UNKNOWN").toUpperCase();
  const map: Record<string, string> = {
    LOW: "bg-green-100 text-green-800 border-green-300 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800",
    MEDIUM:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    HIGH: "bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
    CRITICAL:
      "bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
  };
  return (
    <span
      role="status"
      aria-label={`Risk level ${norm}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide",
        map[norm] || "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          norm === "LOW" && "bg-green-600",
          norm === "MEDIUM" && "bg-amber-600",
          norm === "HIGH" && "bg-orange-600",
          norm === "CRITICAL" && "bg-red-600",
          !["LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(norm) && "bg-slate-500",
        )}
      />
      {norm}
    </span>
  );
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const norm = (status || "UNKNOWN").toUpperCase();
  const tone =
    ["ACTIVE", "SCORED", "COMPLETED", "CONFIRMED", "VERIFIED", "ALLOW", "READY", "ALIVE"].includes(norm)
      ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800"
      : ["OPEN", "PENDING", "PENDING_APPROVAL", "PENDING_REVIEW", "STEP_UP", "INVESTIGATING", "ASSIGNED", "CANDIDATE"].includes(norm)
        ? "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800"
        : ["DECLINE", "ESCALATED", "FAILED", "SCORING_FAILED", "REJECTED", "UNAVAILABLE"].includes(norm)
          ? "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800"
          : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        tone,
      )}
    >
      {norm}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  accent,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: "default" | "danger" | "warning" | "success";
}) {
  const accentCls = {
    default: "text-slate-900 dark:text-white",
    danger: "text-red-600 dark:text-red-400",
    warning: "text-amber-600 dark:text-amber-400",
    success: "text-emerald-600 dark:text-emerald-400",
  }[accent || "default"];

  return (
    <Card className="p-4">
      <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className={cn("mt-2 text-2xl font-bold", accentCls)}>{value}</div>
      {subtext && (
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtext}</div>
      )}
    </Card>
  );
}

export function LoadingState({ label = "Loading live data..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-slate-500 dark:border-slate-800 dark:bg-slate-900"
    >
      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <Inbox className="h-7 w-7 text-slate-400" />
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</p>
      <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle className="h-5 w-5" />
        <span>Unable to load data</span>
      </div>
      <p className="text-sm">{message}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function PermissionDeniedState({ permission }: { permission: string }) {
  return (
    <div
      role="alert"
      className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-8 text-center dark:border-amber-900 dark:bg-amber-950/30"
    >
      <ShieldAlert className="h-8 w-8 text-amber-600" />
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
        Permission Required
      </h2>
      <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
        Your assigned role does not grant <code className="font-mono text-xs">{permission}</code>{" "}
        in this organization. Authorization is strictly enforced by the backend API.
      </p>
    </div>
  );
}
