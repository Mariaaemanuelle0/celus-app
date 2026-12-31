# JOURNAL B. (antes Celus) — instruções do projeto

JOURNAL B. é o jornal vivo da cidade: uma plataforma com mapa que conecta pessoas a espaços e serviços por perto: espaço por hora (banheiro, descanso, trabalho, estacionamento), estadias, eventos, imóveis e profissionais freelancers. Duas camadas no mesmo app: **Procurar** (quem usa) e **Rentabilizar** (quem anuncia).

Em 2026-12-20 o app Celus passou a se chamar JOURNAL B., com a estética do veículo JOURNAL B. (site em Projetos/journal-b). O funcionamento é o mesmo. A moeda do app se chama **bês** (antes "celus"). Nos documentos de `docs/`, leia "Celus" como JOURNAL B. e "celus" (moeda) como bês. Nomes internos do código (ex.: `equipeCelus`, chaves `celus-*` no aparelho, rota `/celus` da carteira, pasta `celus-app`) ficaram iguais de propósito, para não perder dados nem quebrar links.

Leia antes de qualquer tarefa:
- `docs/DECISOES.md` — decisões de produto já tomadas com a fundadora. **Prevalece sobre o pacote original quando houver conflito.**
- `docs/01_VISAO_E_MARCA.md` a `docs/05_NOTAS_TECNICAS.md` — pacote original do projeto.
- `docs/prototipo-celus.html` — protótipo navegável aprovado (referência de telas, fluxos e regras). Abra no navegador.

## Regras de trabalho
- Construir por etapas, na ordem de `docs/DECISOES.md` > "Ordem de construção". Uma etapa por vez, testável no celular.
- Mobile-first. O app é uma PWA (web app instalável) antes de ir para as lojas.
- Código simples e funcional. Sem dependência nova sem motivo claro.
- Textos da interface em português do Brasil, tom direto e caloroso, sem travessões.
- Nunca commitar chaves. Variáveis em `.env` (modelo em `.env.example`).
- Pagamentos, login e dados pessoais (LGPD) passam por revisão humana antes de abrir ao público.

## Stack
- Front: React + TypeScript + Vite, React Router, PWA (vite-plugin-pwa).
- Mapa: MapLibre GL (vetorial, gira e inclina), estilo próprio em `src/lib/estiloMapa.ts` com dados do OpenStreetMap via OpenFreeMap. Para Mapbox, definir `VITE_MAP_STYLE_URL`.
- Back: Supabase (auth, Postgres com PostGIS, storage). Schema em `supabase/migrations/`.
- Sem Supabase configurado, o app usa dados fictícios de `src/data/seed.ts`.
- Pagamento (etapa 4): Pagar.me ou Stripe com split. Ainda não integrado.

## Comandos
- `npm run dev` — servidor local
- `npm run build` — checagem de tipos + build de produção
- `npm run teste:fluxos` — testes de ponta a ponta. Rodar antes de cada publicação: `npm run build:teste` (sempre no modo demonstração, nunca toca no Supabase de verdade) e `npm run preview` rodando; outro endereço via `CELUS_URL`. Na primeira vez: `npx playwright install chromium`.
- `tests/banco/`: `vagas.mjs` testa as migrações e as permissões num Postgres em memória; `servidor.mjs` + `app.cjs` testam o app com várias pessoas. Precisam do PGlite, instalado fora do projeto (`PGLITE=caminho/do/dist/index.js`).
- Supabase: rodar os arquivos de `supabase/migrations/` em ordem no SQL Editor do painel. Com `.env` preenchido, o app usa o servidor para contas; sem ele, fica no modo demonstração.

## Identidade visual
A do JOURNAL B.: papel (#F4F1EA) e tinta (#0B0B0B), com o ponto vermelho (#E63B2E) do "B.". O padrão é a edição do dia (papel); o modo escuro é a edição noturna. Logo só tipográfica: "JOURNAL B." em Fraunces 900 com o ponto vermelho. Cada categoria usa a cor de uma editoria (News vermelho, Business verde, Culture laranja, Tech azul, Society rosa, Ideas amarelo, World petróleo). Tokens em `src/styles/tokens.css`. Fontes: Fraunces (títulos), Inter Tight (texto), IBM Plex Mono (números, preços, rótulos). Slogan: "O mundo por outra perspectiva."
