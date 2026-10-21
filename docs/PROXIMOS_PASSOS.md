# Onde paramos (08/10/2026)

App no ar: https://celus-app.vercel.app (cada push na main publica sozinho na Vercel).

## Pronto
- Mapa (MapLibre), Procurar e Rentabilizar, reservas por hora, diárias, profissionais, ingressos com interesse, camping, código de chegada, catraca livre, suporte, cadastro assistido.
- Comunidades com encontros e caução em celus (dentro do Perfil).
- Feira do Polvo: troca de itens por celus, sem doação, mínimo 5 celus (dentro do Perfil).
- Perfil sem seguidores, com blocos visíveis ou ocultos.
- Carteira com celus guardados, referência 1 celus = R$ 1 e a tabela de ganhos de `src/lib/regras.ts`.
- Saúde: parceiros (academias etc.) com QR que muda a cada 30 s, check-in com GPS, bônus de constância.
- Bônus de adesão: comércio, espaço ou academia aprovado ganha 100 celus.
- Ranking de pessoas e comércios (semana, mês, ano), ao vivo, com pódio e prêmios no fechamento (dentro do Perfil).
- Loteria do Mar: escolhe 3 entre 30 elementos do mar, prêmio acumulado, sorteio ao vivo terça, quinta e sábado às 20 h (dentro do Perfil).
- Testes de ponta a ponta em `tests/fluxos/` (todos passando).

## Ajustes pedidos pela fundadora (10/10/2026), fazer antes da etapa 2 do Supabase
1. Mapa ao abrir: mostrar de cara o que está acontecendo ou vai acontecer de interessante (eventos, encontros etc.).
2. Categoria Eventos: entrada "Vai rolar" com a lista dos próximos eventos.
3. Modo claro e escuro, à escolha da pessoa.
4. Comunidades: onde aparecem as que a pessoa entrou, onde ficam as novas, e poder tirar da lista as que não interessam (arrastar para o lado ou "Não tenho interesse").
5. Versão para computador (próxima sessão, 11/10/2026): mesmo app, layout próprio em tela grande. Mapa em tela cheia com lista ao lado, menu no topo ou na lateral, telas em colunas mais largas. Começar por mapa, Rentabilizar e Curadoria. No celular nada muda.

Feito em 10/10/2026 e enviado ao GitHub em 21/10: modo claro (branco pastel) e escuro em Perfil > Aparência; Buscar amizade com a bolha do "A" passeando pela tela.

## Ajustes nos serviços (anotado em 21/10/2026)
- Hotelzinho e encomendas usam hoje o fluxo de "chamar profissional" (ele vai até o cliente). Criar o fluxo de "levar até o local / retirar": o cliente leva o pet ou retira a encomenda, conferido com o código.
- Restaurante: decidir se entram mais profissões (barista, atendente de bar) ou bares, botecos e cafés como lugares no mapa.

## Próximos passos
1. Currículo de freelancer (histórico e estrelas visíveis só para quem contrata).
2. Mostrar comunidades e parceiros de saúde no mapa e no Feed.
3. Supabase, por etapas. Projeto criado (região São Paulo); migrações 0001 e 0002 rodadas no SQL Editor.
   - Etapa 1 pronta: contas, login, esqueci a senha, perfil, selfie e documento no armazenamento, verificação aprovada pela equipe na Curadoria, excluir conta. Equipe marcada por SQL.
   - Falta: chaves na Vercel (depois da revisão do login), e-mail de confirmação em português com serviço de envio próprio.
   - Próximas etapas: carteira de celus no servidor, anúncios e reservas, loteria/ranking/QR de saúde, chat/stories/comunidades.
   - Nunca usar a chave service_role no app.
4. Pagamento real com split (precisa de CNPJ).
5. Termos de uso com o advogado (lista em `docs/DECISOES.md`), incluindo loteria e ranking.
6. Desafios e circuitos de corrida no mapa.

## Como trabalhar
Ler `CLAUDE.md` e `docs/DECISOES.md` antes de tudo. Rodar `npm run build` e os testes (`npm run teste:fluxos` com `npm run preview` rodando) antes de cada push.
