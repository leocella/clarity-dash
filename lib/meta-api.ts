// ============================================================
// lib/meta-api.ts
// Camada de acesso à Meta Marketing API (Graph API).
// Toda chamada à Meta passa por aqui. Roda apenas no servidor.
// ============================================================

import type {
  AccountOverview,
  Campaign,
  CampaignInsight,
  DailySpend,
  DatePreset,
  RawInsight,
} from "./types";

const VERSION = process.env.META_API_VERSION || "v25.0";
const BASE_URL = `https://graph.facebook.com/${VERSION}`;
const TOKEN = process.env.META_ACCESS_TOKEN;
const AD_ACCOUNT = process.env.META_AD_ACCOUNT_ID; // formato: act_123456

// Tempo de cache das respostas (em segundos). 300 = 5 minutos.
// Importante para não estourar o rate limit da Meta (200 chamadas/hora).
const REVALIDATE = 300;

function assertEnv() {
  if (!TOKEN) {
    throw new Error(
      "META_ACCESS_TOKEN não definido. Preencha o .env.local (veja GUIA_META_SETUP.md)."
    );
  }
  if (!AD_ACCOUNT) {
    throw new Error(
      "META_AD_ACCOUNT_ID não definido. Deve começar com 'act_' (veja GUIA_META_SETUP.md)."
    );
  }
}

// Faz a chamada à Graph API e trata erros de forma legível.
async function graphFetch(path: string, params: Record<string, string>) {
  assertEnv();

  const url = `${BASE_URL}/${path}?${new URLSearchParams({
    ...params,
    access_token: TOKEN!,
  })}`;

  const res = await fetch(url, { next: { revalidate: REVALIDATE } });
  const json = await res.json();

  if (json.error) {
    // A Meta devolve erros num objeto "error". Repassamos a mensagem.
    throw new Error(
      `Meta API: ${json.error.message} (código ${json.error.code})`
    );
  }
  return json;
}

// Soma o valor das conversões a partir do array "actions".
// Conta os tipos mais comuns de conversão. Ajuste os tipos conforme a meta da campanha.
const CONVERSION_TYPES = [
  "purchase",
  "lead",
  "complete_registration",
  "offsite_conversion.fb_pixel_purchase",
  "offsite_conversion.fb_pixel_lead",
];

function sumConversions(insight: RawInsight): number {
  if (!insight.actions) return 0;
  return insight.actions
    .filter((a) => CONVERSION_TYPES.includes(a.action_type))
    .reduce((acc, a) => acc + Number(a.value || 0), 0);
}

// Converte um insight cru (strings) em números tipados.
function normalizeInsight(raw: RawInsight): CampaignInsight {
  const spend = Number(raw.spend || 0);
  const conversions = sumConversions(raw);
  return {
    campaignId: raw.campaign_id || "",
    campaignName: raw.campaign_name || "(sem nome)",
    impressions: Number(raw.impressions || 0),
    clicks: Number(raw.clicks || 0),
    spend,
    reach: Number(raw.reach || 0),
    ctr: Number(raw.ctr || 0),
    cpc: Number(raw.cpc || 0),
    cpm: Number(raw.cpm || 0),
    frequency: Number(raw.frequency || 0),
    conversions,
    costPerConversion: conversions > 0 ? spend / conversions : 0,
  };
}

const INSIGHT_FIELDS = [
  "campaign_id",
  "campaign_name",
  "impressions",
  "clicks",
  "spend",
  "reach",
  "ctr",
  "cpc",
  "cpm",
  "frequency",
  "actions",
].join(",");

// Calcula o intervalo de datas do período anterior equivalente ao preset.
// Retorna { since, until } no formato YYYY-MM-DD para uso no parâmetro
// time_range da Graph API.
export function priorPeriodRange(
  preset: DatePreset
): { since: string; until: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function fmt(d: Date): string {
    return d.toISOString().split("T")[0];
  }
  function daysAgo(n: number): Date {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d;
  }

  switch (preset) {
    case "today":
      return { since: fmt(daysAgo(1)), until: fmt(daysAgo(1)) };
    case "yesterday":
      return { since: fmt(daysAgo(2)), until: fmt(daysAgo(2)) };
    case "last_7d":
      return { since: fmt(daysAgo(14)), until: fmt(daysAgo(8)) };
    case "last_14d":
      return { since: fmt(daysAgo(28)), until: fmt(daysAgo(15)) };
    case "last_30d":
      return { since: fmt(daysAgo(60)), until: fmt(daysAgo(31)) };
    case "this_month": {
      const first = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const last = new Date(today.getFullYear(), today.getMonth(), 0);
      return { since: fmt(first), until: fmt(last) };
    }
    case "last_month": {
      const first = new Date(today.getFullYear(), today.getMonth() - 2, 1);
      const last = new Date(today.getFullYear(), today.getMonth() - 1, 0);
      return { since: fmt(first), until: fmt(last) };
    }
  }
}

// ----------------------------------------------------------
// FUNÇÕES PÚBLICAS
// ----------------------------------------------------------

// Insights por campanha no período escolhido.
export async function getCampaignInsights(
  datePreset: DatePreset = "last_30d"
): Promise<CampaignInsight[]> {
  const json = await graphFetch(`${AD_ACCOUNT}/insights`, {
    fields: INSIGHT_FIELDS,
    level: "campaign",
    date_preset: datePreset,
    limit: "200",
  });
  const rows: RawInsight[] = json.data || [];
  return rows.map(normalizeInsight);
}

// Totais agregados da conta (para os cards do topo).
export async function getAccountOverview(
  datePreset: DatePreset = "last_30d"
): Promise<AccountOverview> {
  const json = await graphFetch(`${AD_ACCOUNT}/insights`, {
    fields: "impressions,clicks,spend,reach,ctr,cpc,cpm,actions",
    level: "account",
    date_preset: datePreset,
  });

  const row: RawInsight = (json.data && json.data[0]) || {};
  return {
    spend: Number(row.spend || 0),
    impressions: Number(row.impressions || 0),
    clicks: Number(row.clicks || 0),
    reach: Number(row.reach || 0),
    ctr: Number(row.ctr || 0),
    cpc: Number(row.cpc || 0),
    cpm: Number(row.cpm || 0),
    conversions: sumConversions(row),
  };
}

// Totais agregados da conta para um intervalo de datas explícito.
// Usado para buscar o período anterior e calcular deltas.
export async function getAccountOverviewByRange(
  since: string,
  until: string
): Promise<AccountOverview> {
  const json = await graphFetch(`${AD_ACCOUNT}/insights`, {
    fields: "impressions,clicks,spend,reach,ctr,cpc,cpm,actions",
    level: "account",
    time_range: JSON.stringify({ since, until }),
  });

  const row: RawInsight = (json.data && json.data[0]) || {};
  return {
    spend: Number(row.spend || 0),
    impressions: Number(row.impressions || 0),
    clicks: Number(row.clicks || 0),
    reach: Number(row.reach || 0),
    ctr: Number(row.ctr || 0),
    cpc: Number(row.cpc || 0),
    cpm: Number(row.cpm || 0),
    conversions: sumConversions(row),
  };
}

// Série diária de gasto (para o gráfico de linha).
export async function getDailySpend(
  datePreset: DatePreset = "last_30d"
): Promise<DailySpend[]> {
  const json = await graphFetch(`${AD_ACCOUNT}/insights`, {
    fields: "spend,clicks",
    level: "account",
    date_preset: datePreset,
    time_increment: "1", // quebra o resultado dia a dia
  });

  const rows: RawInsight[] = json.data || [];
  return rows.map((r) => ({
    date: r.date_start || "",
    spend: Number(r.spend || 0),
    clicks: Number(r.clicks || 0),
  }));
}

// Lista de campanhas com status, objetivo e orçamento.
export async function getCampaigns(): Promise<Campaign[]> {
  const json = await graphFetch(`${AD_ACCOUNT}/campaigns`, {
    fields:
      "id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time",
    limit: "200",
  });

  const rows = json.data || [];
  return rows.map((c: any) => ({
    id: c.id,
    name: c.name,
    status: c.status,
    objective: c.objective || "",
    // orçamentos vêm em centavos (string) -> dividir por 100
    dailyBudget: c.daily_budget ? Number(c.daily_budget) / 100 : null,
    lifetimeBudget: c.lifetime_budget ? Number(c.lifetime_budget) / 100 : null,
    startTime: c.start_time || null,
    stopTime: c.stop_time || null,
  }));
}

// Insights por conjunto de anúncios (adset).
export async function getAdsetInsights(datePreset: DatePreset = "last_30d") {
  const json = await graphFetch(`${AD_ACCOUNT}/insights`, {
    fields:
      "adset_id,adset_name,campaign_name,impressions,clicks,spend,reach,ctr,cpc,cpm,actions",
    level: "adset",
    date_preset: datePreset,
    limit: "200",
  });

  const rows: RawInsight[] = json.data || [];
  return rows.map((r: any) => ({
    adsetId: r.adset_id || "",
    adsetName: r.adset_name || "(sem nome)",
    campaignName: r.campaign_name || "",
    impressions: Number(r.impressions || 0),
    clicks: Number(r.clicks || 0),
    spend: Number(r.spend || 0),
    reach: Number(r.reach || 0),
    ctr: Number(r.ctr || 0),
    cpc: Number(r.cpc || 0),
    cpm: Number(r.cpm || 0),
    conversions: sumConversions(r),
  }));
}
