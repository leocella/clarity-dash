import {
  DollarSign,
  Eye,
  MousePointerClick,
  Percent,
  Coins,
  Target,
} from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { DateRangePicker } from "@/components/DateRangePicker";
import { SpendLineChart } from "@/components/SpendLineChart";
import { TopCampaignsChart } from "@/components/TopCampaignsChart";
import {
  getAccountOverview,
  getCampaignInsights,
  getDailySpend,
  getAccountOverviewByRange,
  priorPeriodRange,
} from "@/lib/meta-api";
import { formatCurrency, formatNumber, formatPercent, calcDelta } from "@/lib/format";
import type { DatePreset, AccountOverview, DailySpend, CampaignInsight } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { period?: string };
}) {
  const period = (searchParams.period as DatePreset) || "last_30d";
  const { since, until } = priorPeriodRange(period);

  let overview: AccountOverview | undefined;
  let daily: DailySpend[] | undefined;
  let campaigns: CampaignInsight[] | undefined;
  let prior: AccountOverview | null = null;
  let error: string | null = null;

  try {
    [overview, daily, campaigns] = await Promise.all([
      getAccountOverview(period),
      getDailySpend(period),
      getCampaignInsights(period),
    ]);
  } catch (e: any) {
    error = e.message;
  }

  // Busca separada: se o período anterior falhar (rate limit, etc.),
  // o dashboard continua funcional sem os badges de variação.
  if (!error) {
    try {
      prior = await getAccountOverviewByRange(since, until);
    } catch {
      // silencioso
    }
  }

  return (
    <div className="px-8 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Visão geral</h1>
          <p className="mt-1 text-sm text-text-muted">
            Desempenho das campanhas de Meta Ads
          </p>
        </div>
        <DateRangePicker />
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
          Não foi possível carregar os dados: {error}
        </div>
      )}

      {overview && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <MetricCard
              label="Gasto total"
              value={formatCurrency(overview.spend)}
              icon={DollarSign}
              delta={prior ? calcDelta(overview.spend, prior.spend) : undefined}
            />
            <MetricCard
              label="Impressões"
              value={formatNumber(overview.impressions)}
              icon={Eye}
              delta={prior ? calcDelta(overview.impressions, prior.impressions) : undefined}
            />
            <MetricCard
              label="Cliques"
              value={formatNumber(overview.clicks)}
              icon={MousePointerClick}
              delta={prior ? calcDelta(overview.clicks, prior.clicks) : undefined}
            />
            <MetricCard
              label="CTR"
              value={formatPercent(overview.ctr)}
              icon={Percent}
              delta={prior ? calcDelta(overview.ctr, prior.ctr) : undefined}
            />
            <MetricCard
              label="CPC"
              value={formatCurrency(overview.cpc)}
              icon={Coins}
              delta={prior ? calcDelta(overview.cpc, prior.cpc) : undefined}
              invertColors
            />
            <MetricCard
              label="Conversões"
              value={formatNumber(overview.conversions)}
              icon={Target}
              delta={prior ? calcDelta(overview.conversions, prior.conversions) : undefined}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {daily && <SpendLineChart data={daily} />}
            {campaigns && <TopCampaignsChart data={campaigns} />}
          </div>
        </>
      )}
    </div>
  );
}
