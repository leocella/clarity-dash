# Guia: configurar o app no Meta for Developers e pegar os dados certos

Este guia leva você do zero até ter o **token** e o **ID da conta** que a dashboard precisa.
Tempo estimado: 20–30 minutos. Faça com calma, é a parte mais chata, mas só se faz uma vez.

> **Importante sobre acesso**: você precisa ter acesso ao Business Manager (BM) onde estão as
> campanhas. Se as campanhas são de um cliente da V4, ou a Bruna te dá acesso de parceiro à BM
> dela, ou ela mesma gera o token e te entrega. O ideal é ela te adicionar como pessoa na BM.

---

## Passo 1 — Criar uma conta de desenvolvedor

1. Acesse https://developers.facebook.com
2. Clique em **Começar** / **Get Started** (canto superior direito).
3. Faça login com a conta do Facebook que tem acesso à BM (a sua, se você tiver acesso, ou
   acompanhe a Bruna fazendo isso na conta dela).
4. Confirme o e-mail e aceite os termos de desenvolvedor.

---

## Passo 2 — Criar o App

1. No topo, vá em **Meus Apps** → **Criar App**.
2. Em "Caso de uso", escolha **Outro** → **Avançar**.
3. Tipo de app: selecione **Empresa / Business** → **Avançar**.
4. Dê um nome (ex: `Clarity Dash`), confirme o e-mail de contato.
5. Se pedir para vincular a um Portfólio Empresarial / Business Manager, vincule à **BM da
   Bruna / do cliente**. Isso é o que dá ao app acesso às contas de anúncio daquela BM.
6. Clique em **Criar App**.

Você cai no painel do app. Anote o **ID do App** e o **Chave Secreta do App** (em
**Configurações → Básico**). Eles vão para o `.env.local` se você optar por OAuth no futuro —
para o método de token de sistema (recomendado abaixo) você não precisa deles na dashboard.

---

## Passo 3 — Adicionar o produto "Marketing API"

1. No menu lateral do app, procure **Adicionar produto** / **Add Product**.
2. Encontre **Marketing API** e clique em **Configurar / Set Up**.
3. Pronto — o app agora pode falar com a API de anúncios.

---

## Passo 4 — Entender qual token usar

Existem três tipos de token. Para uma dashboard que **só lê** dados e roda sozinha, o melhor é o
**Token de Usuário do Sistema (System User Token)**, porque:

- Não expira a cada 60 dias (você gera um de longa duração / sem expiração).
- Não está atrelado ao SEU login pessoal — é um "usuário robô" da BM.
- É a forma correta e segura para automações.

> Os outros tipos (token de usuário temporário gerado no Graph API Explorer) servem para testar
> rápido, mas expiram em poucas horas. Use só para um teste inicial, não para produção.

---

## Passo 5 — Gerar o Token de Usuário do Sistema (o token principal)

Isso é feito dentro do **Business Manager**, não no painel do app.

1. Acesse https://business.facebook.com
2. Vá em **Configurações do negócio** (ícone de engrenagem) →
   **Usuários** → **Usuários do sistema**.
3. Clique em **Adicionar** e crie um usuário do sistema:
   - Nome: `clarity-dash-bot`
   - Função: **Funcionário** (Employee) já basta para leitura.
4. Com o usuário criado, clique em **Atribuir ativos / Assign assets**:
   - Selecione **Contas de anúncios**.
   - Marque a conta de anúncios das campanhas.
   - Ative a permissão **Ver desempenho** (View Performance) — para leitura é o suficiente.
     Se for mexer/criar campanhas no futuro, marque **Gerenciar campanhas**.
5. Agora clique em **Gerar novo token / Generate New Token**:
   - Selecione o **App** que você criou no Passo 2.
   - Em **Expiração do token**, escolha **Nunca / Never** (token de longa duração).
   - Marque os escopos (permissões):
     - `ads_read`  ✅ (obrigatório — ler campanhas e insights)
     - `read_insights`  ✅ (obrigatório — métricas de desempenho)
     - `business_management`  ✅ (acessar ativos da BM)
   - Clique em **Gerar token**.
6. **COPIE O TOKEN AGORA** e guarde em lugar seguro. A Meta só mostra uma vez.
   Esse é o valor de `META_ACCESS_TOKEN`.

---

## Passo 6 — Pegar o ID da conta de anúncios

1. Ainda no Business Manager → **Configurações do negócio** → **Contas** →
   **Contas de anúncios**.
2. Selecione a conta das campanhas. O **ID** aparece logo abaixo do nome.
3. Na dashboard o valor precisa do prefixo `act_`. Exemplo:
   - Se o ID exibido é `1234567890`
   - O valor de `META_AD_ACCOUNT_ID` é `act_1234567890`

> Alternativa rápida: dentro do Gerenciador de Anúncios, o ID aparece na URL
> (`...?act=1234567890...`).

---

## Passo 7 — Testar o token antes de codar (opcional mas recomendado)

Cole no navegador (troque TOKEN e act_ID):

```
https://graph.facebook.com/v25.0/act_SEU_ID/insights?fields=spend,impressions,clicks&date_preset=last_30d&access_token=SEU_TOKEN
```

- Se voltar um JSON com `data: [...]` → tudo certo, pode preencher o `.env.local`.
- Se voltar `error` → leia a mensagem:
  - `(#190) ... token` → token errado ou expirado, gere de novo.
  - `(#100) ... act_` → ID da conta errado (faltou o `act_`?).
  - `(#10) / permissions` → faltou atribuir a conta ao usuário do sistema (volte ao Passo 5.4).

---

## Passo 8 — Preencher o .env.local

Na raiz do projeto, copie `.env.example` para `.env.local` e preencha:

```env
META_ACCESS_TOKEN=EAAB... (o token do Passo 5)
META_AD_ACCOUNT_ID=act_1234567890 (o ID do Passo 6)
META_API_VERSION=v25.0
NEXT_PUBLIC_CURRENCY=BRL
```

Pronto. `npm install` → `npm run dev` → abra http://localhost:3000

---

## Sobre as conversões (importante para a Bruna)

O que conta como "conversão" depende do **objetivo da campanha** e de qual evento do **Pixel** a
Bruna usa. No arquivo `lib/meta-api.ts`, a lista `CONVERSION_TYPES` define quais eventos somar.
Os mais comuns já estão lá: `purchase`, `lead`, `complete_registration` e os equivalentes do
Pixel. Se a Bruna usa um evento personalizado (ex: `offsite_conversion.custom.XXXX`),
adicione-o nessa lista — ela sabe dizer qual evento é a meta de cada campanha.

---

## Limites e cuidados

- **Rate limit**: a Meta limita chamadas por hora por token. A dashboard já tem cache de 5
  minutos (`REVALIDATE = 300` em `lib/meta-api.ts`) para não estourar. Se precisar de dados mais
  "ao vivo", reduza esse número com consciência.
- **Versão da API**: a Meta lança uma versão nova a cada ~3 meses e aposenta as antigas depois de
  ~2 anos. Se um dia a dashboard parar com erro de versão, troque `META_API_VERSION` pela mais
  recente em https://developers.facebook.com/docs/graph-api/changelog
- **Modo de desenvolvimento vs produção**: para uso interno (você + Bruna), o app pode ficar em
  **modo de desenvolvimento** — não precisa passar por App Review da Meta, já que o token de
  usuário do sistema tem acesso aos ativos da própria BM. App Review só é necessário se você for
  publicar isso para terceiros logarem com a conta deles.
- **Segurança**: o token é uma senha. Nunca suba o `.env.local` para o Git (já está no
  `.gitignore`). Se vazar, revogue no Business Manager e gere outro.
