import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Brain,
  Building2,
  ClipboardList,
  Cpu,
  FileBarChart2,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plug,
  Scale,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { api, type AuthMeResponse } from "@/api/client";
import { useUiStore } from "@/stores/uiStore";
import { cn } from "@/components/ui/primitives";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "Executive Dashboard", icon: LayoutDashboard, section: "Risk Intelligence" },
  { to: "/transactions", label: "Transaction Monitoring", icon: Activity, section: "Risk Intelligence" },
  { to: "/alerts", label: "Fraud Alerts", icon: AlertTriangle, section: "Risk Intelligence" },
  { to: "/investigations", label: "Investigations", icon: ClipboardList, section: "Risk Intelligence" },
  { to: "/customers", label: "Customer Profiles", icon: UserCheck, section: "Risk Intelligence" },
  { to: "/fraud-rules", label: "Fraud Rule Builder", icon: SlidersHorizontal, section: "Rules & Policy" },
  { to: "/risk-policies", label: "Risk Policies & Sim", icon: Scale, section: "Rules & Policy" },
  { to: "/ml/models", label: "ML Model Registry", icon: Brain, section: "AI & MLOps" },
  { to: "/ml/training", label: "Model Training", icon: Cpu, section: "AI & MLOps" },
  { to: "/ml/evaluation", label: "Model Evaluation", icon: BarChart3, section: "AI & MLOps" },
  { to: "/ml/monitoring", label: "Model Monitoring", icon: TrendingUp, section: "AI & MLOps" },
  { to: "/simulation", label: "Simulation Lab", icon: FlaskConical, section: "Operations" },
  { to: "/reports", label: "Reports", icon: FileBarChart2, section: "Operations" },
  { to: "/integrations", label: "Integrations", icon: Plug, section: "Administration" },
  { to: "/organizations", label: "Organization Settings", icon: Building2, section: "Administration" },
  { to: "/users", label: "User Management", icon: Users, section: "Administration" },
  { to: "/audit-logs", label: "Audit Logs", icon: ShieldCheck, section: "Administration" },
  { to: "/system-health", label: "System Health", icon: Gauge, section: "Administration" },
];

export function AppShell({ auth }: { auth: AuthMeResponse }) {
  const { theme, toggleTheme, sidebarOpen, toggleSidebar } = useUiStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: notifData } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.listNotifications(),
    refetchInterval: 30000,
  });

  const handleOrgSwitch = async (orgId: string) => {
    await api.switchOrg(orgId);
    await queryClient.invalidateQueries();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } finally {
      queryClient.clear();
      navigate("/login");
    }
  };

  const sections = Array.from(new Set(NAV_ITEMS.map((i) => i.section)));

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Enterprise Deep Navy Sidebar (#0F172A) */}
      <aside
        aria-label="Primary Navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex flex-col bg-[#0F172A] text-slate-200 transition-all duration-200 lg:static",
          sidebarOpen ? "w-64" : "w-0 overflow-hidden lg:w-16",
        )}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <Shield className="h-5 w-5" />
          </div>
          {sidebarOpen && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white">FinGuard AI</div>
              <div className="text-[11px] font-medium text-blue-300">Risk Intelligence</div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
          {sections.map((section) => (
            <div key={section}>
              {sidebarOpen && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {section}
                </div>
              )}
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                          isActive
                            ? "bg-[#2563EB] text-white shadow-xs"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white",
                        )
                      }
                      title={item.label}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {sidebarOpen && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {sidebarOpen && (
          <div className="border-t border-slate-800 p-3 text-[11px] text-slate-400">
            <div className="font-semibold text-amber-400">SANDBOX ADVISORY MODE</div>
            <div className="mt-0.5">No live payment settlement.</div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle navigation sidebar"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>

            <label className="sr-only" htmlFor="org-switcher">
              Active Organization
            </label>
            <select
              id="org-switcher"
              value={auth.active_organization.id}
              onChange={(e) => void handleOrgSwitch(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {auth.organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.default_currency})
                </option>
              ))}
            </select>

            <span className="hidden rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 sm:inline-flex dark:bg-amber-950/70 dark:text-amber-300">
              {auth.environment}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden text-xs text-slate-500 md:inline dark:text-slate-400">
              Notifications: <strong>{notifData?.items.length ?? 0}</strong>
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden text-right sm:block">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {auth.user.full_name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {auth.roles.join(", ")}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
