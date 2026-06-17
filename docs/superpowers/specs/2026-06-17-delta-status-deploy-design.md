# Design: Delta nos Cards, Filtro de Status e Deploy

**Data:** 2026-06-17  
**Projeto:** Clarity Dash — Meta Ads Dashboard  
**Escopo:** Três melhorias independentes entregues juntas

---

## Contexto

O dashboard está funcional com três páginas (visão geral, campanhas, adsets). Este spec cobre a próxima camada de valor:

- **A** — Mostrar variação vs. período anterior em todos os 6 MetricCards
- **B** — Filtro de status (Todas / Ativas / Pausadas) na tabela de campanhas
- **C** — Git + GitHub + deploy na Vercel com env vars configuradas

---

## A — Delta nos MetricCards

### Objetivo

Cada card do topo exibe a variação percentual entre o período selecionado e o período imediatamente anterior de mesmo tamanho. Ex: se o período ativo é `last_30d`, compara com os 30 dias anteriores.

### Mudanças em `lib/meta-api.ts`

**Nova função auxiliar `priorPeriodRange(preset: DatePreset)`**

Mapeia cada preset para `{ since: string, until: string }` (formato `YYYY-MM-DD`) representando o período anterior equivalente:

| Preset | Período anterior |
|---|---|
| `today` | ontem |
| `yesterday` | anteontem |
| `last_7d` | 7 dias antes do intervalo atual |
| `last_14d` | 14 dias antes do intervalo atual |
| `last_30d` | 30 dias antes do intervalo atual |
| `this_month` | mês anterior (`last_month` preset) |
| `last_month` | o mês antes do mês passado (data explícita) |

Os cálculos de data são feitos com aritmética sobre `new Date()` no servidor (Next.js RSC, sem problema com SSR).

**Nova função `getAccountOverviewByRange(since: string, until: string)`**

Idêntica à `getAccountOverview` mas usa parâmetros `since`/`until` em vez de `date_preset`. A Meta Graph API aceita os dois formatos no mesmo endpoint.

### Mudanças em `app/dashboard/page.tsx`

```
Promise.all([
  getAccountOverview(period),          // atual
  getDailySpend(period),
  getCampaignInsights(period),
  getAccountOverviewByRange(since, until),  // período anterior
])
```

`since`/`until` são calculados via `priorPeriodRange(period)` antes do `Promise.all`.

### Mudanças em `components/MetricCard.tsx`

Novas props opcionais:

```typescript
delta?: number        // valor retornado por calcDelta() — já existe em lib/format.ts
invertDelta?: boolean // true apenas para CPC
```

Regra de cor:
- `invertDelta = false` (padrão): delta positivo → verde (`success`), negativo → vermelho (`danger`)
- `invertDelta = true` (CPC): delta positivo → vermelho, negativo → verde

Renderização do badge: `↑ 12,3%` ou `↓ 8,1%` em fonte pequena abaixo do valor principal. Se `delta` for `undefined` ou `0` (período sem dados anteriores), o badge não aparece.

---

## B — Filtro de Status nas Campanhas

### Objetivo

A tabela de campanhas exibe abas **Todas / Ativas / Pausadas** para filtrar as linhas por status.

### Por que join no servidor

`getCampaignInsights` retorna métricas mas não status. `getCampaigns` retorna status mas não métricas. A junção acontece no servidor por `campaignId` para não expor lógica de negócio no cliente.

### Mudanças em `app/dashboard/campaigns/page.tsx`

Busca paralela:

```
Promise.all([
  getCampaignInsights(period),
  getCampaigns(),
])
```

Cria mapa `statusMap: Record<campaignId, Campaign['status']>`, enriquece cada `CampaignInsight` com `status`.

Passa `EnrichedCampaignInsight[]` para `<CampaignTable>`.

### Mudanças em `components/CampaignTable.tsx`

Vira **Client Component** (`"use client"`) para gerenciar o estado da aba ativa com `useState<'all' | 'ACTIVE' | 'PAUSED'>`.

Abas renderizadas no topo da tabela. Filtro aplicado localmente sobre os dados recebidos via prop — zero chamadas extras à API.

Campanhas sem status correspondente (ex: arquivadas, sem insights) ficam visíveis apenas na aba "Todas".

### Novo tipo em `lib/types.ts`

```typescript
export interface EnrichedCampaignInsight extends CampaignInsight {
  status?: Campaign['status']
}
```

---

## C — Git, GitHub e Deploy na Vercel

### Estrutura do repositório

Git inicializado na raiz `DASHBOARD_BRU_V4/`. O `clarity-dash/` já tem `.gitignore` adequado. Será criado um `.gitignore` na raiz para ignorar `.env.local` e `node_modules`.

### Sequência de execução

1. `git init` + `git add` + commit inicial na raiz
2. `gh repo create clarity-dash --public --source=. --push` — cria repo no GitHub e faz o primeiro push
3. `vercel link` — associa o diretório local ao projeto Vercel; root directory configurado para `clarity-dash/`
4. `vercel env add` para cada variável:
   - `META_ACCESS_TOKEN` (Production + Preview)
   - `META_AD_ACCOUNT_ID` (Production + Preview)
   - `META_API_VERSION` (Production + Preview, valor padrão `v25.0`)
   - `NEXT_PUBLIC_CURRENCY` (Production + Preview, valor padrão `BRL`)
5. `vercel --prod` — deploy de produção

### `vercel.json` (mínimo necessário)

```json
{
  "framework": "nextjs",
  "rootDirectory": "clarity-dash"
}
```

Criado na raiz do repositório para que a Vercel identifique corretamente onde está o projeto Next.js.

### Integração contínua

Após o `vercel link` com o repo GitHub, cada push para `main` dispara um deploy de produção automaticamente via integração nativa Vercel–GitHub.

---

## Ordem de implementação

1. **A** — delta (muda `meta-api.ts`, `MetricCard`, `dashboard/page.tsx`)
2. **B** — filtro de status (muda `campaigns/page.tsx`, `CampaignTable`, `types.ts`)
3. **C** — git + GitHub + Vercel (comandos no terminal, `vercel.json`)

As três frentes são independentes e podem ser implementadas sem conflito entre si.
