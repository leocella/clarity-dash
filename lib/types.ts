// Tipos centrais usados em toda a dashboard.

export type DatePreset =
  | "today"
  | "yesterday"
  | "last_7d"
  | "last_14d"
  | "last_30d"
  | "this_month"
  | "last_month";

export interface MetaAction {
  action_type: string;
  value: string;
}

// Resposta crua de insights vinda da Graph API (nível campanha).
export interface RawInsight {
  campaign_id?: string;
  campaign_name?: string;
  date_start?: string;
  date_stop?: string;
  impressions?: string;
  clicks?: string;
  spend?: string;
  reach?: string;
  ctr?: string;
  cpc?: string;
  cpm?: string;
  frequency?: string;
  actions?: MetaAction[];
  cost_per_action_type?: MetaAction[];
}

// Insight já tratado e tipado em números, pronto para a UI.
export interface CampaignInsight {
  campaignId: string;
  campaignName: string;
  impressions: number;
  clicks: number;
  spend: number;
  reach: number;
  ctr: number;
  cpc: number;
  cpm: number;
  frequency: number;
  conversions: number;
  costPerConversion: number;
}

export interface Campaign {
  id: string;
  name: string;
  status: "ACTIVE" | "PAUSED" | "DELETED" | "ARCHIVED";
  objective: string;
  dailyBudget: number | null;
  lifetimeBudget: number | null;
  startTime: string | null;
  stopTime: string | null;
}

// Totais agregados para os cards de visão geral.
export interface AccountOverview {
  spend: number;
  impressions: number;
  clicks: number;
  reach: number;
  ctr: number;
  cpc: number;
  cpm: number;
  conversions: number;
}

// Ponto da série temporal (gasto por dia).
export interface DailySpend {
  date: string;
  spend: number;
  clicks: number;
}

// CampaignInsight enriquecido com o status da campanha após join no servidor.
export interface EnrichedCampaignInsight extends CampaignInsight {
  status?: Campaign["status"];
}
