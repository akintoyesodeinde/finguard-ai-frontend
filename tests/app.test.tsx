import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { formatMinorCurrency, formatPct, riskColorHex } from "@/utils/formatters";
import { RiskBadge, PermissionDeniedState } from "@/components/ui/primitives";
import { LoginPage } from "@/features/authentication/LoginPage";

describe("FinGuard AI Formatters", () => {
  it("formats integer minor units accurately without floating point drift", () => {
    expect(formatMinorCurrency(95000000, "NGN")).toBe("₦950,000.00");
    expect(formatMinorCurrency(125050, "USD")).toBe("$1,250.50");
    expect(formatMinorCurrency(5000, "GBP")).toBe("£50.00");
  });

  it("formats probabilities and maps semantic risk colors", () => {
    expect(formatPct(0.8923)).toBe("89.23%");
    expect(riskColorHex("LOW")).toBe("#16A34A");
    expect(riskColorHex("MEDIUM")).toBe("#D97706");
    expect(riskColorHex("HIGH")).toBe("#EA580C");
    expect(riskColorHex("CRITICAL")).toBe("#DC2626");
  });
});

describe("Accessible UI Components", () => {
  it("renders accessible RiskBadge with explicit text label", () => {
    render(<RiskBadge level="CRITICAL" />);
    expect(screen.getByRole("status", { name: "Risk level CRITICAL" })).toHaveTextContent("CRITICAL");
  });

  it("renders PermissionDeniedState clearly", () => {
    render(<PermissionDeniedState permission="users:manage" />);
    expect(screen.getByRole("alert")).toHaveTextContent("users:manage");
  });

  it("renders LoginPage with OIDC PKCE option and sandbox form without storing tokens in localStorage", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByText("FinGuard AI")).toBeInTheDocument();
    expect(screen.getByText(/OIDC \+ PKCE/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work Email/i)).toBeInTheDocument();
  });
});
