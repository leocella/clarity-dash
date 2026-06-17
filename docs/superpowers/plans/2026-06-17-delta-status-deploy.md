# Delta nos Cards, Filtro de Status e Deploy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar comparação com período anterior nos 6 MetricCards, filtro de status (Todas/Ativas/Pausadas) na tabela de campanhas, e fazer deploy do projeto no Vercel via GitHub.

**Architecture:** Feature A acrescenta duas funções em `meta-api.ts` e passa deltas calculados pelo servidor ao `MetricCard` (componente já preparado com suporte a `delta` e `invertColors`). Feature B converte a página de campanhas para buscar insights + status em paralelo, faz join no servidor e adiciona abas ao `CampaignTable` (já é Client Component). Feature C cria o repositório git/GitHub e faz o deploy pelo Vercel CLI.

**Tech Stack:** Next.js 14 App Router, TypeScript, Tailwind CSS, Meta Graph API v25, GitHub CLI (`gh`), Vercel CLI

## Global Constraints

- **Diretório de trabalho padrão: `clarity-dash/`** — todos os comandos (`npm`, `git`, `vercel`, `gh`) rodam de dentro de `clarity-dash/` salvo indicação explícita
- Token de cor do Tailwind: nunca usar hex, sempre usar tokens (`text-success`, `text-danger`, `border-accent`, etc.)
- Prop de inversão de cor no `MetricCard` chama-se `invertColors` (não `invertDelta`)
- A Meta API aceita `time_range={"since":"YYYY-MM-DD","until":"YYYY-MM-DD"}` como alternativa ao `date_preset`
- Cache de 5 min (`REVALIDATE = 300`) — não alterar

---

## Pré-requisito: Git init

> Fazer **uma única vez** antes de qualquer task. Se `clarity-dash/` já tiver `.git/`, pular.

- [ ] **Inicializar repositório git dentro de `clarity-dash/`**

```bash
git init
git add .
git commit -m "chore: initial commit — Clarity Dash"
```

---

## Mapa de arquivos

| Arquivo | Ação | O que muda |
|---|---|---|
| `lib/meta-api.ts` | Modificar | + `priorPeriodRange` (exportada) + `getAccountOverviewByRange` (exportada) |
| `lib/types.ts` | Modificar | + interface `EnrichedCampaignInsight` |
| `app/dashboard/page.tsx` | Modificar | Busca período anterior, calcula deltas, passa para `MetricCard` |
| `app/dashboard/campaigns/page.tsx` | Modificar | `Promise.all` com `getCampaigns`, join por campaignId |
| `components/CampaignTable.tsx` | Modificar | Aceita `EnrichedCampaignInsight[]`, adiciona abas Todas/Ativas/Pausadas |
| `vercel.json` | Criar | Dentro de `clarity-dash/`, framework hint para o Vercel CLI |

---

## Task 1: Funções de período anterior em `meta-api.ts`

**Files:**
- Modify: `lib/meta-api.ts`

**Interfaces:**
- Produces: `priorPeriodRange(preset: DatePreset): { since: string; until: string }` (exportada, usada em Task 2)
- Produces: `getAccountOverviewByRange(since: string, until: string): Promise<AccountOverview>` (exportada, usada em Task 2)

- [ ] **Step 1: Adicionar `priorPeriodRange` antes do comentário `// FUNÇÕES PÚBLICAS` em `lib/meta-api.ts`**

```typescript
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
```

- [ ] **Step 2: Adicionar `getAccountOverviewByRange` logo após `getAccountOverview` em `lib/meta-api.ts`**

```typescript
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
```

- [ ] **Step 3: Verificar build**

```bash
npm run build
```

Esperado: zero erros de TypeScript.

- [ ] **Step 4: Commit**

```bash
git add lib/meta-api.ts
git commit -m "feat: add priorPeriodRange and getAccountOverviewByRange"
```

---

## Task 2: Delta nos MetricCards — `dashboard/page.tsx`

**Files:**
- Modify: `app/dashboard/page.tsx`

**Interfaces:**
- Consumes: `priorPeriodRange(preset: DatePreset)` de `lib/meta-api.ts` → `{ since: string; until: string }`
- Consumes: `getAccountOverviewByRange(since, until)` de `lib/meta-api.ts` → `Promise<AccountOverview>`
- Consumes: `calcDelta(current: number, previous: number)` de `lib/format.ts` → `number`
- Consumes: props `delta?: number` e `invertColors?: boolean` de `MetricCard` (já existentes no componente)

- [ ] **Step 1: Atualizar imports em `app/dashboard/page.tsx`**

Substituir os dois blocos de import existentes por:

```typescript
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
```

- [ ] **Step 2: Substituir o bloco de fetch (dentro da função `DashboardPage`) pelo seguinte**

```typescript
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
```

- [ ] **Step 3: Substituir os 6 `<MetricCard>` pelo bloco abaixo**

```tsx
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
```

- [ ] **Step 4: Verificar no browser**

```bash
npm run dev
```

Abrir http://localhost:3000/dashboard. Esperado:
- Cada card mostra `↑ X%` ou `↓ X%` em verde/vermelho abaixo do valor principal
- CPC: queda = verde, alta = vermelho (invertido em relação aos outros)
- Se a conta não tiver dados no período anterior, os badges simplesmente não aparecem

- [ ] **Step 5: Commit**

```bash
git add app/dashboard/page.tsx
git commit -m "feat: show period-over-period delta on metric cards"
```

---

## Task 3: Tipo `EnrichedCampaignInsight` em `types.ts`

**Files:**
- Modify: `lib/types.ts`

**Interfaces:**
- Produces: `EnrichedCampaignInsight` (usada em Tasks 4 e 5)

- [ ] **Step 1: Adicionar ao final de `lib/types.ts`**

```typescript
// CampaignInsight enriquecido com o status da campanha após join no servidor.
export interface EnrichedCampaignInsight extends CampaignInsight {
  status?: Campaign["status"];
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add EnrichedCampaignInsight type"
```

---

## Task 4: Join de status na página de campanhas

**Files:**
- Modify: `app/dashboard/campaigns/page.tsx`

**Interfaces:**
- Consumes: `getCampaigns()` de `lib/meta-api.ts` → `Campaign[]`
- Consumes: `getCampaignInsights(period)` → `CampaignInsight[]`
- Consumes: `EnrichedCampaignInsight` de `lib/types.ts`
- Produces: prop `data: EnrichedCampaignInsight[]` para `<CampaignTable>`

- [ ] **Step 1: Substituir `app/dashboard/campaigns/page.tsx` inteiro por**

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add app/dashboard/campaigns/page.tsx
git commit -m "feat: join campaign status with insights on campaigns page"
```

---

## Task 5: Abas de status em `CampaignTable`

**Files:**
- Modify: `components/CampaignTable.tsx`

**Interfaces:**
- Consumes: `EnrichedCampaignInsight` de `lib/types.ts` em vez de `CampaignInsight`

- [ ] **Step 1: Substituir `components/CampaignTable.tsx` inteiro por**

```typescript
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { EnrichedCampaignInsight } from "@/lib/types";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import clsx from "clsx";

type SortKey = "spend" | "impressions" | "clicks" | "ctr" | "cpc" | "conversions";
type Tab = "all" | "ACTIVE" | "PAUSED";

const COLUMNS: { key: SortKey | "campaignName"; label: string; numeric: boolean }[] = [
  { key: "campaignName", label: "Campanha", numeric: false },
  { key: "spend", label: "Gasto", numeric: true },
  { key: "impressions", label: "Impressões", numeric: true },
  { key: "clicks", label: "Cliques", numeric: true },
  { key: "ctr", label: "CTR", numeric: true },
  { key: "cpc", label: "CPC", numeric: true },
  { key: "conversions", label: "Conversões", numeric: true },
];

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "ACTIVE", label: "Ativas" },
  { key: "PAUSED", label: "Pausadas" },
];

export function CampaignTable({ data }: { data: EnrichedCampaignInsight[] }) {
  const [sortKey, setSortKey] = useState<SortKey>("spend");
  const [desc, setDesc] = useState(true);
  const [tab, setTab] = useState<Tab>("all");

  const filtered =
    tab === "all" ? data : data.filter((c) => c.status === tab);

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    return desc ? bv - av : av - bv;
  });

  function toggleSort(key: SortKey) {
    if (key === sortKey) setDesc(!desc);
    else {
      setSortKey(key);
      setDesc(true);
    }
  }

  function renderCell(c: EnrichedCampaignInsight, key: string) {
    switch (key) {
      case "spend":       return formatCurrency(c.spend);
      case "cpc":         return formatCurrency(c.cpc);
      case "impressions": return formatNumber(c.impressions);
      case "clicks":      return formatNumber(c.clicks);
      case "conversions": return formatNumber(c.conversions);
      case "ctr":         return formatPercent(c.ctr);
      default:            return "";
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {/* Abas de filtro por status */}
      <div className="flex gap-1 border-b border-border px-4 pt-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={clsx(
              "px-3 py-2.5 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-b-2 border-accent text-text-primary"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  className={clsx(
                    "px-4 py-3 font-medium",
                    col.numeric ? "text-right" : "text-left"
                  )}
                >
                  {col.key === "campaignName" ? (
                    col.label
                  ) : (
                    <button
                      onClick={() => toggleSort(col.key as SortKey)}
                      className="inline-flex items-center gap-1 hover:text-text-primary"
                    >
                      {col.label}
                      {sortKey === col.key &&
                        (desc ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ))}
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr
                key={c.campaignId}
                className="border-b border-border/50 transition-colors last:border-0 hover:bg-surface-hover"
              >
                <td className="max-w-[260px] truncate px-4 py-3 text-text-primary">
                  {c.campaignName}
                </td>
                {COLUMNS.slice(1).map((col) => (
                  <td
                    key={col.key}
                    className="px-4 py-3 text-right tabular text-text-muted"
                  >
                    {renderCell(c, col.key)}
                  </td>
                ))}
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="px-4 py-10 text-center text-text-dim"
                >
                  Nenhuma campanha com dados no período selecionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verificar no browser**

```bash
npm run dev
```

Abrir http://localhost:3000/dashboard/campaigns. Esperado:
- Abas "Todas / Ativas / Pausadas" aparecem no topo da tabela
- "Ativas" filtra para campanhas com `status === "ACTIVE"`
- "Pausadas" filtra para campanhas com `status === "PAUSED"`
- Ordenação por coluna continua funcionando após trocar de aba
- Campanhas sem status (sem correspondência no join) ficam visíveis apenas em "Todas"

- [ ] **Step 3: Verificar build limpo**

```bash
npm run build
```

Esperado: zero erros de TypeScript.

- [ ] **Step 4: Commit**

```bash
git add components/CampaignTable.tsx
git commit -m "feat: add Todas/Ativas/Pausadas tab filter to campaign table"
```

---

## Task 6: `vercel.json` + push para GitHub

**Files:**
- Create: `vercel.json` (dentro de `clarity-dash/`)

> Todos os comandos desta task rodam de dentro de `clarity-dash/`.

- [ ] **Step 1: Criar `vercel.json` em `clarity-dash/`**

```json
{
  "framework": "nextjs"
}
```

(Desnecessário apontar `rootDirectory` porque o git estará na própria `clarity-dash/`.)

- [ ] **Step 2: Commitar**

```bash
git add vercel.json
git commit -m "chore: add vercel.json"
```

- [ ] **Step 3: Criar repositório no GitHub e fazer push**

```bash
gh repo create clarity-dash --public --source=. --remote=origin --push
```

Se preferir repositório **privado**: `--private` em vez de `--public`.

Esperado: URL do repositório impressa no terminal (ex: `https://github.com/<usuario>/clarity-dash`).

- [ ] **Step 4: Confirmar push**

```bash
git log --oneline -5
```

Esperado: todos os commits das Tasks 1-5 visíveis e sincronizados com o remote.

---

## Task 7: Vercel deploy

> Todos os comandos desta task rodam de dentro de `clarity-dash/`.

- [ ] **Step 1: Vincular diretório ao projeto Vercel**

```bash
vercel link
```

Quando perguntado:
- "Set up and deploy?" → **Y**
- "Which scope?" → selecionar sua conta pessoal
- "Link to existing project?" → **N** (criar novo)
- "Project name?" → `clarity-dash` (ou o nome que preferir)
- "In which directory is your code located?" → `./` (ponto — estamos dentro de `clarity-dash/`)

- [ ] **Step 2: Adicionar variáveis de ambiente**

Rodar um comando por variável. A CLI solicita o valor interativamente e pergunta em quais environments aplicar — selecionar **Production** e **Preview** para todas, exceto `NEXT_PUBLIC_CURRENCY` que deve incluir também **Development**.

```bash
vercel env add META_ACCESS_TOKEN
vercel env add META_AD_ACCOUNT_ID
vercel env add META_API_VERSION
```
Valor padrão para `META_API_VERSION`: `v25.0`

```bash
vercel env add NEXT_PUBLIC_CURRENCY
```
Valor padrão para `NEXT_PUBLIC_CURRENCY`: `BRL`

- [ ] **Step 3: Deploy de produção**

```bash
vercel --prod
```

Esperado: URL de produção impressa (ex: `https://clarity-dash.vercel.app`). O build leva ~1-2 minutos.

- [ ] **Step 4: Verificar deploy**

Abrir a URL de produção no browser. Verificar:
- Dashboard carrega corretamente
- Cards mostram deltas (ou ficam sem badge se a conta não tiver dados no período anterior)
- Abas Todas/Ativas/Pausadas funcionam na página de campanhas

- [ ] **Step 5: Integração contínua ativa**

A partir deste momento, qualquer `git push origin main` de dentro de `clarity-dash/` dispara um deploy de produção automaticamente via integração Vercel–GitHub. Nenhuma configuração adicional necessária.
