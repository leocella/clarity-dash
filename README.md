# Clarity Dash — Dashboard de Meta Ads

Painel limpo e organizado para acompanhar campanhas de Meta Ads (Business Manager) sem precisar
entrar no Gerenciador de Anúncios. Feito para uma gestora de mídia visualizar gasto, alcance,
cliques, CTR, CPC e conversões de forma rápida e bonita.

## Stack

- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** (tema escuro profissional)
- **Recharts** (gráficos)
- **Meta Marketing API** (Graph API v25)

## Começando

### 1. Configurar o acesso à Meta

Antes de tudo, siga o **`GUIA_META_SETUP.md`** para criar o app no Meta for Developers e pegar:
- `META_ACCESS_TOKEN` (token de usuário do sistema)
- `META_AD_ACCOUNT_ID` (ID da conta, no formato `act_...`)

### 2. Instalar e rodar

```bash
npm install
cp .env.example .env.local   # depois preencha o .env.local
npm run dev
```

Abra http://localhost:3000 — você será redirecionado para `/dashboard`.

## Estrutura

```
app/
  layout.tsx                  layout raiz
  page.tsx                    redireciona para /dashboard
  globals.css                 estilos + tema
  dashboard/
    layout.tsx                sidebar + área principal
    page.tsx                  VISÃO GERAL (cards + gráficos)
    campaigns/page.tsx        tabela de campanhas (sortável)
    adsets/page.tsx           tabela de conjuntos de anúncios
  api/meta/
    insights/route.ts         GET /api/meta/insights?period=last_30d
    campaigns/route.ts        GET /api/meta/campaigns
lib/
  meta-api.ts                 *** wrapper central da Meta API ***
  types.ts                    tipos TypeScript
  format.ts                   formatação de moeda/números
components/
  Sidebar.tsx
  MetricCard.tsx
  DateRangePicker.tsx         filtro de período (7d, 30d, este mês...)
  SpendLineChart.tsx          gasto por dia
  TopCampaignsChart.tsx       top campanhas por gasto
  CampaignTable.tsx           tabela ordenável
```

## Por onde continuar no Claude Code

Ideias de evolução, em ordem de utilidade:

1. **Comparação com período anterior** — preencher o `delta` dos `MetricCard` buscando o período
   anterior e calculando a variação com `calcDelta()` (já existe em `lib/format.ts`).
2. **Filtro de status** na página de campanhas (Ativas / Pausadas / Todas) — cruzar
   `getCampaigns()` com os insights para mostrar o badge de status.
3. **Exportar para CSV/PDF** — botão para a Bruna baixar o relatório.
4. **Acesso multi-conta** — se a Bruna gerencia várias contas/clientes, um seletor de conta no
   topo trocando o `META_AD_ACCOUNT_ID`.
5. **Atualização automática** — revalidação ou um botão "atualizar agora".
6. **Deploy na Vercel** — colocar as env vars no painel da Vercel e publicar com link protegido.

## Notas

- O cache das chamadas é de 5 min (ver `REVALIDATE` em `lib/meta-api.ts`) para respeitar o rate
  limit da Meta.
- A definição de "conversão" está em `CONVERSION_TYPES` no `lib/meta-api.ts` — ajuste conforme o
  evento de Pixel que a Bruna usa em cada campanha.
- Moeda é definida por `NEXT_PUBLIC_CURRENCY` (a API retorna na moeda da conta de anúncios).
