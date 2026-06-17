import { DateRangePicker } from "@/components/DateRangePicker";
import { CampaignTable } from "@/components/CampaignTable";
import { getCampaignInsights, getCampaigns } from "@/lib/meta-api";
import type { DatePreset, EnrichedCampaignInsight } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const period = (searchParams.period as DatePreset) || "last_30d";

  let enriched: EnrichedCampaignInsight[] | undefined;
  let error: string | null = null;

  try {
    const [insights, campaignList] = await Promise.all([
      getCampaignInsights(period),
      getCampaigns(),
    ]);
    const statusMap = new Map(campaignList.map((c) => [c.id, c.status]));
    enriched = insights.map((c) => ({
      ...c,
      status: statusMap.get(c.campaignId),
    }));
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

      {enriched && (
        <div className="mt-6">
          <CampaignTable data={enriched} />
        </div>
      )}
    </div>
  );
}
