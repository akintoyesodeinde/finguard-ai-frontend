import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { AppShell } from "@/app/layouts/AppShell";
import { LoadingState } from "@/components/ui/primitives";
import { LoginPage } from "@/features/authentication/LoginPage";
import { ExecutiveDashboardPage } from "@/features/dashboard/ExecutiveDashboardPage";
import { SystemHealthPage } from "@/features/dashboard/SystemHealthPage";
import { TransactionsPage } from "@/features/transactions/TransactionsPage";
import { TransactionDetailPage } from "@/features/transactions/TransactionDetailPage";
import { AlertsPage } from "@/features/fraud-alerts/AlertsPage";
import { InvestigationsPage } from "@/features/investigations/InvestigationsPage";
import { CustomerRiskProfilePage } from "@/features/customers/CustomerRiskProfilePage";
import { FraudRuleBuilderPage } from "@/features/risk-policies/FraudRuleBuilderPage";
import { RiskPolicyManagementPage } from "@/features/risk-policies/RiskPolicyManagementPage";
import { ModelRegistryPage } from "@/features/machine-learning/ModelRegistryPage";
import { ModelTrainingPage } from "@/features/machine-learning/ModelTrainingPage";
import { ModelEvaluationPage } from "@/features/machine-learning/ModelEvaluationPage";
import { ModelMonitoringPage } from "@/features/machine-learning/ModelMonitoringPage";
import { SimulationLabPage } from "@/features/simulation/SimulationLabPage";
import { ReportsPage } from "@/features/analytics/ReportsPage";
import { IntegrationSettingsPage } from "@/features/organizations/IntegrationSettingsPage";
import { OrganizationSettingsPage } from "@/features/organizations/OrganizationSettingsPage";
import { UserManagementPage } from "@/features/users/UserManagementPage";
import { AuditLogsPage } from "@/features/audit/AuditLogsPage";

function ProtectedLayout() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => api.me(),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <LoadingState label="Verifying authenticated server session..." />
      </div>
    );
  }
  if (isError || !data) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell auth={data} />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<ExecutiveDashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/transactions/:id" element={<TransactionDetailPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/investigations" element={<InvestigationsPage />} />
          <Route path="/customers" element={<CustomerRiskProfilePage />} />
          <Route path="/customers/:id" element={<CustomerRiskProfilePage />} />
          <Route path="/fraud-rules" element={<FraudRuleBuilderPage />} />
          <Route path="/risk-policies" element={<RiskPolicyManagementPage />} />
          <Route path="/ml/models" element={<ModelRegistryPage />} />
          <Route path="/ml/training" element={<ModelTrainingPage />} />
          <Route path="/ml/evaluation" element={<ModelEvaluationPage />} />
          <Route path="/ml/monitoring" element={<ModelMonitoringPage />} />
          <Route path="/simulation" element={<SimulationLabPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/integrations" element={<IntegrationSettingsPage />} />
          <Route path="/organizations" element={<OrganizationSettingsPage />} />
          <Route path="/users" element={<UserManagementPage />} />
          <Route path="/audit-logs" element={<AuditLogsPage />} />
          <Route path="/system-health" element={<SystemHealthPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
