// Helpers de formatação para exibir números de forma legível no painel.

const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "BRL";
const LOCALE = CURRENCY === "BRL" ? "pt-BR" : "en-US";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits: 0,
  }).format(value || 0);
}

// Números grandes ficam compactos: 12.4 mil, 1.2 mi
export function formatCompact(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value || 0);
}

export function formatPercent(value: number): string {
  return `${(value || 0).toFixed(2)}%`;
}

// Variação percentual entre período atual e anterior.
export function calcDelta(current: number, previous: number): number {
  if (!previous) return 0;
  return ((current - previous) / previous) * 100;
}
