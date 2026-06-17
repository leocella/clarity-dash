import { DateRangePicker } from "@/components/DateRangePicker";
import { getAdsetInsights } from "@/lib/meta-api";
import {
  formatCurrency,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import type { DatePreset } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdsetsPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const period = (searchParams.period as DatePreset) || "last_30d";

  let adsets, error: string | null = null;
  try {
    adsets = await getAdsetInsights(period);
  } catch (e: any) {
    error = e.message;
  }

  return (
    <div className="px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Conjuntos de anúncios</h1>
          <p className="mt-1 text-sm text-text-muted">
            Desempenho por conjunto (adset)
          </p>
        </div>
        <DateRangePicker />
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          Não foi possível carregar os dados: {error}
        </div>
      )}

      {adsets && (
        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="px-4 py-3 text-left font-medium">Conjunto</th>
                  <th className="px-4 py-3 text-left font-medium">Campanha</th>
                  <th className="px-4 py-3 text-right font-medium">Gasto</th>
                  <th className="px-4 py-3 text-right font-medium">Impressões</th>
                  <th className="px-4 py-3 text-right font-medium">Cliques</th>
                  <th className="px-4 py-3 text-right font-medium">CTR</th>
                  <th className="px-4 py-3 text-right font-medium">Conversões</th>
                </tr>
              </thead>
              <tbody>
                {adsets.map((a) => (
                  <tr
                    key={a.adsetId}
                    className="border-b border-border/50 transition-colors last:border-0 hover:bg-surface-hover"
                  >
                    <td className="max-w-[220px] truncate px-4 py-3 text-text-primary">
                      {a.adsetName}
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-text-muted">
                      {a.campaignName}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-text-muted">
                      {formatCurrency(a.spend)}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-text-muted">
                      {formatNumber(a.impressions)}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-text-muted">
                      {formatNumber(a.clicks)}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-text-muted">
                      {formatPercent(a.ctr)}
                    </td>
                    <td className="px-4 py-3 text-right tabular text-text-muted">
                      {formatNumber(a.conversions)}
                    </td>
                  </tr>
                ))}
                {adsets.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-text-dim">
                      Nenhum conjunto com dados no período selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
