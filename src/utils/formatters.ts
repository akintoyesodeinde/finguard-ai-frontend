/**
 * Currency (minor units -> display), date, and risk formatting utilities.
 */

const CURRENCY_SYMBOLS: Record<string, string> = {
  NGN: "₦",
  USD: "$",
  GBP: "£",
  EUR: "€",
};

export function formatMinorCurrency(amountMinor: number, currency: string = "NGN"): string {
  const major = amountMinor / 100;
  const sym = CURRENCY_SYMBOLS[currency.toUpperCase()] ?? `${currency.toUpperCase()} `;
  return `${sym}${major.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatPct(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

export function riskColorHex(level: string | null | undefined): string {
  switch ((level || "").toUpperCase()) {
    case "LOW":
      return "#16A34A";
    case "MEDIUM":
      return "#D97706";
    case "HIGH":
      return "#EA580C";
    case "CRITICAL":
      return "#DC2626";
    default:
      return "#64748B";
  }
}
