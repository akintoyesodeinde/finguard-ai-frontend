import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { api } from "@/api/client";
import { EChartCanvas } from "@/components/charts/EChartCanvas";
import { DataTable } from "@/components/tables/DataTable";
import {
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  RiskBadge,
  StatCard,
} from "@/components/ui/primitives";
import { formatDateTime, formatMinorCurrency } from "@/utils/formatters";

export function CustomerRiskProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("");

  const listQ = useQuery({
    queryKey: ["customers", search, riskFilter],
    queryFn: () => api.listCustomers(search || undefined, riskFilter || undefined),
  });

  const selectedId = id || listQ.data?.items?.[0]?.id;
  const profileQ = useQuery({
    queryKey: ["customer-profile", selectedId],
    queryFn: () => api.getCustomerProfile(String(selectedId)),
    enabled: Boolean(selectedId),
  });

  const profile = profileQ.data;
  const recentTxns = (profile?.recent_transactions || []).slice().reverse();

  const historyOption: EChartsOption = {
    tooltip: { trigger: "axis" },
    grid: { left: 48, right: 20, top: 15, bottom: 30 },
    xAxis: {
      type: "category",
      data: recentTxns.map((t: Record<string, any>) => String(t.external_reference).slice(-8)),
    },
    yAxis: { type: "value", max: 100, name: "Risk Score" },
    series: [
      {
        name: "Risk Score",
        type: "line",
        smooth: true,
        itemStyle: { color: "#2563EB" },
        data: recentTxns.map((t: Record<string, any>) => t.risk_score ?? 0),
      },
    ],
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Risk Profiles"
        subtitle="Behavioral spending baselines, device familiarity, beneficiaries, and historical risk patterns."
      />

      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <input
            placeholder="Search customer reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            aria-label="Filter customer risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="">All Risk Levels</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
      </Card>

      {listQ.isError ? (
        <ErrorState message={(listQ.error as Error).message} />
      ) : (
        <DataTable
          loading={listQ.isLoading}
          rows={(listQ.data?.items || []).slice(0, 10)}
          rowKey={(r) => String(r.id)}
          onRowClick={(r) => navigate(`/customers/${r.id}`)}
          columns={[
            { key: "ref", header: "Customer Ref", render: (r) => <span className="font-mono font-semibold text-blue-600">{r.external_reference}</span> },
            { key: "country", header: "Country", render: (r) => r.country },
            { key: "risk", header: "Risk Level", render: (r) => <RiskBadge level={r.risk_level} /> },
            { key: "txns", header: "Transactions", render: (r) => r.transaction_count },
            { key: "avg", header: "Avg Amount", render: (r) => formatMinorCurrency(r.average_amount, "NGN") },
            { key: "anom", header: "Hist. Anomaly", render: (r) => `${r.historical_anomaly_score}` },
          ]}
        />
      )}

      {profileQ.isLoading && <LoadingState label="Loading customer behavioral intelligence..." />}

      {profile && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <StatCard
              label="Customer"
              value={profile.customer.external_reference}
              subtext={`Country: ${profile.customer.country} | Status: ${profile.customer.status}`}
            />
            <StatCard
              label="Historical Average"
              value={formatMinorCurrency(profile.behavioral_profile.average_amount, "NGN")}
              subtext={`Max: ${formatMinorCurrency(profile.behavioral_profile.max_amount, "NGN")}`}
            />
            <StatCard
              label="Known Devices / Beneficiaries"
              value={`${profile.devices.length} / ${profile.beneficiaries.length}`}
              subtext={`Total txns: ${profile.behavioral_profile.transaction_count}`}
            />
            <StatCard
              label="Behavioral Anomaly Score"
              value={profile.behavioral_profile.historical_anomaly_score}
              subtext={`Last channel: ${profile.behavioral_profile.last_channel || "—"}`}
              accent={profile.behavioral_profile.historical_anomaly_score >= 60 ? "danger" : "default"}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Recent Transaction Risk Trajectory</h2>
              <EChartCanvas option={historyOption} height={240} ariaLabel="Customer risk score history" />
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Registered Devices &amp; Beneficiaries</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div>
                  <div className="mb-1.5 font-semibold text-slate-500">Devices</div>
                  <div className="space-y-1.5">
                    {profile.devices.slice(0, 6).map((d: Record<string, any>) => (
                      <div key={d.id} className="rounded-md bg-slate-50 p-2 dark:bg-slate-800/60">
                        <div className="font-mono font-medium">{d.device_label}</div>
                        <div className="text-[10px] text-slate-500">
                          Last seen: {formatDateTime(d.last_seen_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 font-semibold text-slate-500">Beneficiaries</div>
                  <div className="space-y-1.5">
                    {profile.beneficiaries.slice(0, 6).map((b: Record<string, any>) => (
                      <div key={b.id} className="rounded-md bg-slate-50 p-2 dark:bg-slate-800/60">
                        <div className="font-mono font-medium">{b.beneficiary_alias}</div>
                        <div className="text-[10px] text-slate-500">Country: {b.country}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
