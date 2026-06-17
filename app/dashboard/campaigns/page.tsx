import { DateRangePicker } from "@/components/DateRangePicker";
import { CampaignTable } from "@/components/CampaignTable";
import { getCampaignInsights } from "@/lib/meta-api";
import type { DatePreset } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const period = (searchParams.period as DatePreset) || "last_30d";

  let campaigns, error: string | null = null;
  try {
    campaigns = await getCampaignInsights(period);
  } catch (e: any) {
    error = e.message;
  }

  return (
    <div className="px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Campanhas</h1>
          <p className="mt-1 text-sm text-text-muted">
            Todas as campanhas e suas métricas. Clique no cabeçalho para ordenar.
          </p>
        </div>
        <DateRangePicker />
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          Não foi possível carregar os dados: {error}
        </div>
      )}

      {campaigns && (
        <div className="mt-6">
          <CampaignTable data={campaigns} />
        </div>
      )}
    </div>
  );
}
