# FinGuard AI — Frontend Risk Intelligence Dashboard

**Enterprise React 19 + TypeScript Investigation, Explainable AI & Risk Governance Console**

Companion standalone frontend repository for [`finguard-ai-backend`](https://github.com/akintoyesodeinde/finguard-ai-backend). Operates strictly against real FastAPI endpoints with OpenAPI-generated TypeScript contracts and **zero bearer tokens stored in `localStorage` or `sessionStorage`**.

---

## Technology Stack

- **Core:** React 19, TypeScript (strict), Vite 6, Node.js 24, `pnpm 10`
- **Styling & UI:** Tailwind CSS, accessible shadcn/ui-pattern primitives (WCAG-friendly explicit risk badges & labels)
- **State & Forms:** TanStack Query v5 (server state), Zustand (client UI state), React Hook Form + Zod
- **Visualizations:** Apache ECharts (risk gauges, SHAP local & global attribution bars, PSI/KS drift trends, multi-currency volume & exposure charts)
- **API Contract:** `openapi-typescript` generating `src/api/generated/schema.d.ts` directly from backend `openapi/openapi.json`
- **Testing:** Vitest + React Testing Library + Playwright E2E

---

## Implemented Enterprise Pages (All 20 Mandatory Screens)

1. **Login (`/login`)** — OIDC Authorization Code + PKCE redirect, sandbox session login, TOTP MFA verification (zero tokens in `localStorage`)
2. **Executive Risk Dashboard (`/`)** — Live MySQL KPIs, per-currency volume/exposure/confirmed loss breakdown, risk trends, channel distribution, case workload
3. **Transactions Explorer (`/transactions`)** — Server-side pagination & filters, live single-transaction ingestion modal, bulk CSV uploader
4. **Transaction Risk Detail (`/transactions/:id`)** — 0–100 ECharts risk gauge, per-transaction SHAP explanation chart, rule evaluations, rescore action, immutable assessment history
5. **Fraud Alerts Queue (`/alerts`)** — Severity/status filtering, alert acknowledgment, one-click case escalation
6. **Investigation Cases (`/investigations`)** — Case queue, analyst comments, SHA-256 verified evidence upload/download, escalation, resolution with pending fraud label staging
7. **Customer Risk Profile (`/customers/:id`)** — Behavioral baseline, devices, beneficiaries, historical risk trajectory chart
8. **Fraud Rule Builder (`/rules`)** — Declarative JSON AST builder, non-persistent sandbox dry-run tester, immutable version publishing
9. **Risk Policy Management (`/policies`)** — Policy weights/thresholds, maker-checker approval queue, **Interactive Sandbox Risk Scoring Simulator**
10. **Model Registry (`/ml/models`)** — Registered versions, SHA-256 artifact checksums, maker-checker promotion & instant rollback
11. **Model Training (`/ml/training`)** — Launch real benchmark training jobs & inspect MLflow-backed training run history
12. **Model Evaluation (`/ml/evaluation`)** — Measured holdout metrics, confusion matrices, global SHAP importance & **Interactive Model Evaluation Simulator**
13. **Model Monitoring (`/ml/monitoring`)** — PSI & Kolmogorov-Smirnov (KS) drift trend visualizations + on-demand drift computation
14. **Fraud Simulation Lab (`/simulations`)** — Trigger controlled synthetic fraud waves (ATO, velocity bursts, structuring, mule chains)
15. **Compliance Reports (`/reports`)** — Generate & download CSV and ReportLab PDF regulatory reports
16. **Integration Settings (`/integrations`)** — Paystack Test Mode configuration & deduplicated webhook delivery log
17. **Organization Settings (`/organizations`)** — Multi-tenant onboarding & API client bearer token provisioning
18. **User Management (`/users`)** — Tenant user directory, invitations, and 9-role RBAC assignment
19. **Audit Logs (`/audit-logs`)** — Searchable hash-chained audit trail + one-click **Verify Chain Integrity** action
20. **System Health (`/system-health`)** — Live API, MySQL, Redis, Transactional Outbox lag, and ML artifact readiness probes

---

## Quick Start (Windows PowerShell)

```powershell
Set-Location c:\Users\LENOVO\FinguardAI\finguard-ai-frontend

# Install locked dependencies
pnpm install --frozen-lockfile

# Regenerate TypeScript API schema from canonical backend OpenAPI spec
pnpm run generate:api

# Start Vite dev server (proxies /api to http://127.0.0.1:8000)
pnpm run dev
```

### Verification & Production Build

```powershell
pnpm run typecheck     # TypeScript strict check (tsc --noEmit)
pnpm run lint          # ESLint static analysis
pnpm run test          # Vitest + React Testing Library unit/component tests
pnpm run build         # Production tsc -b + Vite bundle
pnpm run test:e2e      # Playwright full browser workflow E2E against live stack
```

### Production Container & Independent AWS CI/CD

Built via multi-stage Node 24 → non-root Nginx (`Dockerfile` + `nginx.conf`) with SPA history fallback and strict security headers (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).

- **Continuous Integration:** `.github/workflows/frontend-ci.yml` (OpenAPI type generation, strict TypeScript check, ESLint, Vitest/RTL, Vite build, container runtime smoke test, Trivy scan & immutable `sha-<12>` Docker Hub publish).
- **Continuous Deployment:** `.github/workflows/frontend-cd.yml` (authenticates via GitHub OIDC to `FinGuardAI-Frontend-DeploymentRole` — zero static AWS keys — and invokes `/opt/finguard-ai/deployment/deploy-frontend.sh` via AWS SSM without ever restarting the backend or touching Amazon RDS). Shared AWS Terraform infrastructure is owned solely by [`finguard-ai-backend`](https://github.com/akintoyesodeinde/finguard-ai-backend).
