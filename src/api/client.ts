/**
 * Typed HTTP client for FinGuard AI Backend (/api/v1).
 * Uses server-managed HttpOnly session cookies (credentials: 'include') + CSRF header.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/$/, "");

export class ApiProblemError extends Error {
  status: number;
  title: string;
  detail: string;
  type: string;
  correlationId?: string;

  constructor(payload: {
    status: number;
    title?: string;
    detail?: string;
    type?: string;
    correlation_id?: string;
  }) {
    super(payload.detail || payload.title || `HTTP ${payload.status}`);
    this.name = "ApiProblemError";
    this.status = payload.status;
    this.title = payload.title || "Request Error";
    this.detail = payload.detail || this.message;
    this.type = payload.type || "about:blank";
    this.correlationId = payload.correlation_id;
  }
}

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null | undefined) {
  if (token) {
    inMemoryCsrfToken = token;
  }
}

function getCsrfCookie(): string | null {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith("finguard_csrf="));
  return match ? decodeURIComponent(match.split("=")[1] ?? "") : null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { rawResponse?: boolean } = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = getCsrfCookie();
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const resp = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (!resp.ok) {
    let body: Record<string, unknown> = {};
    try {
      body = (await resp.json()) as Record<string, unknown>;
    } catch {
      body = { detail: resp.statusText };
    }
    throw new ApiProblemError({
      status: resp.status,
      title: String(body.title || resp.statusText),
      detail: String(body.detail || body.message || "Request failed"),
      type: String(body.type || "about:blank"),
      correlation_id: body.correlation_id ? String(body.correlation_id) : undefined,
    });
  }

  if (options.rawResponse) {
    return resp as unknown as T;
  }

  if (resp.status === 204) {
    return {} as T;
  }
  const data = (await resp.json()) as T;
  if (data && typeof data === "object" && "csrf_token" in data) {
    setCsrfToken(String((data as Record<string, unknown>).csrf_token || ""));
  }
  return data;
}

export interface AuthMeResponse {
  user: {
    id: string;
    email: string;
    full_name: string;
    actor_type: string;
    is_platform_super_admin: boolean;
    mfa_verified: boolean;
  };
  active_organization: {
    id: string;
    name: string;
    slug: string;
    default_currency: string;
  };
  organizations: Array<{
    id: string;
    name: string;
    slug: string;
    default_currency: string;
  }>;
  roles: string[];
  permissions: Record<string, string>;
  csrf_token?: string;
  environment: string;
}

export interface SandboxDemoAccount {
  email: string;
  role_label: string;
  role_code: string;
  password: string;
}

export interface SandboxDemoAccountsResponse {
  enabled: boolean;
  environment?: string;
  accounts: SandboxDemoAccount[];
}

export const api = {
  // Auth
  me: () => apiRequest<AuthMeResponse>("/auth/me"),
  oidcLoginUrl: () =>
    apiRequest<{ provider: string; authorization_url: string; pkce_method: string }>("/auth/login"),
  sandboxDemoAccounts: () => apiRequest<SandboxDemoAccountsResponse>("/auth/sandbox-demo-accounts"),
  sandboxLogin: (payload: { email: string; password: string; mfa_code?: string }) =>
    apiRequest<{ authenticated: boolean; csrf_token: string; email: string }>("/auth/sandbox-login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => apiRequest<{ logged_out: boolean }>("/auth/logout", { method: "POST" }),
  switchOrg: (organization_id: string) =>
    apiRequest<{ active_organization_id: string }>("/auth/switch-organization", {
      method: "POST",
      body: JSON.stringify({ organization_id }),
    }),

  // Analytics
  analyticsOverview: (days: number, currency?: string) =>
    apiRequest<Record<string, any>>(
      `/analytics/overview?days=${days}${currency ? `&currency=${encodeURIComponent(currency)}` : ""}`,
    ),
  analyticsTrends: (days: number) =>
    apiRequest<{ days: number; series: Array<Record<string, any>> }>(
      `/analytics/fraud-trends?days=${days}`,
    ),
  analyticsRiskDist: (days: number) =>
    apiRequest<{ days: number; distribution: Record<string, number> }>(
      `/analytics/risk-distribution?days=${days}`,
    ),

  // Transactions
  listTransactions: (params: URLSearchParams) =>
    apiRequest<{ items: Array<Record<string, any>>; total: number; page: number; page_size: number }>(
      `/transactions?${params.toString()}`,
    ),
  getTransaction: (id: string) => apiRequest<Record<string, any>>(`/transactions/${id}`),
  getTransactionAssessments: (id: string) =>
    apiRequest<{ items: Array<Record<string, any>> }>(`/transactions/${id}/risk-assessments`),
  getTransactionExplanations: (id: string) =>
    apiRequest<Record<string, any>>(`/transactions/${id}/explanations`),
  rescoreTransaction: (id: string) =>
    apiRequest<Record<string, any>>(`/transactions/${id}/rescore`, { method: "POST" }),
  createTransaction: (payload: Record<string, unknown>, idempotencyKey: string) =>
    apiRequest<Record<string, any>>("/transactions", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(payload),
    }),
  importTransactionsCsv: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<Record<string, any>>("/transactions/import", {
      method: "POST",
      body: fd,
    });
  },

  // Customers
  listCustomers: (search?: string, riskLevel?: string) => {
    const p = new URLSearchParams();
    if (search) p.set("search", search);
    if (riskLevel) p.set("risk_level", riskLevel);
    return apiRequest<{ items: Array<Record<string, any>>; total: number }>(
      `/customers?${p.toString()}`,
    );
  },
  getCustomerProfile: (id: string) =>
    apiRequest<Record<string, any>>(`/customers/${id}/risk-profile`),

  // Alerts
  listAlerts: (params: URLSearchParams) =>
    apiRequest<{ items: Array<Record<string, any>>; total: number }>(`/alerts?${params.toString()}`),
  acknowledgeAlert: (id: string) =>
    apiRequest<Record<string, any>>(`/alerts/${id}/acknowledge`, { method: "POST" }),

  // Investigation Cases
  listCases: (params: URLSearchParams) =>
    apiRequest<{ items: Array<Record<string, any>>; total: number }>(`/cases?${params.toString()}`),
  getCase: (id: string) => apiRequest<Record<string, any>>(`/cases/${id}`),
  createCase: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/cases", { method: "POST", body: JSON.stringify(payload) }),
  assignCase: (id: string, assigned_to: string, notes?: string) =>
    apiRequest<Record<string, any>>(`/cases/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ assigned_to, notes }),
    }),
  addCaseComment: (id: string, comment: string) =>
    apiRequest<Record<string, any>>(`/cases/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ comment }),
    }),
  uploadCaseEvidence: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<Record<string, any>>(`/cases/${id}/evidence`, {
      method: "POST",
      body: fd,
    });
  },
  escalateCase: (id: string, notes: string) =>
    apiRequest<Record<string, any>>(`/cases/${id}/escalate`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),
  resolveCase: (id: string, payload: { outcome: string; notes: string; submit_fraud_label: boolean }) =>
    apiRequest<Record<string, any>>(`/cases/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Fraud Rules & Policies
  listFraudRules: () => apiRequest<{ items: Array<Record<string, any>> }>("/fraud-rules"),
  getRuleSchema: () =>
    apiRequest<{ allowed_fields: string[]; allowed_operators: string[]; combinators: string[] }>(
      "/fraud-rules/schema",
    ),
  createFraudRule: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/fraud-rules", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  testFraudRule: (id: string, sample_context: Record<string, unknown>) =>
    apiRequest<Record<string, any>>(`/fraud-rules/${id}/test`, {
      method: "POST",
      body: JSON.stringify({ sample_context }),
    }),
  publishFraudRule: (id: string) =>
    apiRequest<Record<string, any>>(`/fraud-rules/${id}/publish`, { method: "POST" }),
  listRiskPolicies: () => apiRequest<{ items: Array<Record<string, any>> }>("/risk-policies"),
  createRiskPolicy: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/risk-policies", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  activateRiskPolicy: (id: string) =>
    apiRequest<Record<string, any>>(`/risk-policies/${id}/activate`, { method: "POST" }),
  simulateRiskPreview: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/risk-policies/simulate-preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listApprovals: () => apiRequest<{ items: Array<Record<string, any>> }>("/approvals"),
  approveRequest: (id: string, notes?: string) =>
    apiRequest<Record<string, any>>(`/approvals/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),

  // Machine Learning
  listModels: () =>
    apiRequest<{ items: Array<Record<string, any>>; loaded_inference_version: string }>("/ml/models"),
  getModelMetrics: (id: string) => apiRequest<Record<string, any>>(`/ml/models/${id}/metrics`),
  listTrainingRuns: () => apiRequest<{ items: Array<Record<string, any>> }>("/ml/training-runs"),
  startTrainingRun: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/ml/training-runs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  promoteModelVersion: (id: string) =>
    apiRequest<Record<string, any>>(`/ml/model-versions/${id}/promote`, {
      method: "POST",
      body: JSON.stringify({ environment: "SANDBOX" }),
    }),
  rollbackModelVersion: (id: string) =>
    apiRequest<Record<string, any>>(`/ml/model-versions/${id}/rollback`, { method: "POST" }),
  listDriftReports: () => apiRequest<{ items: Array<Record<string, any>> }>("/ml/drift-reports"),
  runDriftCheck: () => apiRequest<Record<string, any>>("/ml/drift-reports/run", { method: "POST" }),

  // Simulations, Reports, Integrations, Orgs, Users, Audit, Health, Notifications
  listSimulations: () => apiRequest<{ items: Array<Record<string, any>> }>("/simulations"),
  startSimulation: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/simulations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listReports: () => apiRequest<{ items: Array<Record<string, any>> }>("/reports"),
  createReport: (payload: { report_type: string; output_format: string; days: number }) =>
    apiRequest<Record<string, any>>("/reports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listIntegrations: () =>
    apiRequest<{ items: Array<Record<string, any>>; recent_events: Array<Record<string, any>> }>(
      "/integrations",
    ),
  createIntegration: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/integrations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listOrganizations: () => apiRequest<{ items: Array<Record<string, any>> }>("/organizations"),
  createOrganization: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/organizations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listApiClients: () => apiRequest<{ items: Array<Record<string, any>> }>("/api-clients"),
  createApiClient: (payload: { name: string }) =>
    apiRequest<Record<string, any>>("/api-clients", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listUsers: () => apiRequest<{ items: Array<Record<string, any>> }>("/users"),
  inviteUser: (payload: Record<string, unknown>) =>
    apiRequest<Record<string, any>>("/users/invitations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateUserRoles: (id: string, roles: string[]) =>
    apiRequest<Record<string, any>>(`/users/${id}/roles`, {
      method: "PATCH",
      body: JSON.stringify({ roles }),
    }),
  listAuditLogs: (params: URLSearchParams) =>
    apiRequest<{ items: Array<Record<string, any>>; total: number }>(
      `/audit-logs?${params.toString()}`,
    ),
  verifyAuditChain: () => apiRequest<Record<string, any>>("/audit-logs/verify-integrity"),
  listNotifications: () => apiRequest<{ items: Array<Record<string, any>> }>("/notifications"),
  markNotificationRead: (id: string) =>
    apiRequest<Record<string, any>>(`/notifications/${id}/read`, { method: "POST" }),
  healthLive: () => apiRequest<Record<string, any>>("/health/live"),
  healthReady: () => apiRequest<Record<string, any>>("/health/ready"),
};
