# Decisões de produto (outubro de 2026)

Decisões tomadas com a fundadora, Emanuelle Macedo. Prevalecem sobre o pacote original.

## Marca e visual
- Visual sóbrio, tecnológico, de credibilidade: preto e azul-marinho, acento azul. Nada de estilo cartoon ou "app barato".
- Símbolo provisório: polvo geométrico em traço. O logo final ainda será desenhado.
- A moeda de pontos se chama **celus** (unidade: "100 celus").

## Navegação
- Topo: alternância entre **Procurar** e **Rentabilizar**.
- Rodapé de Procurar: **Mapa, Feed, Chat, Perfil**. O app abre no Mapa. Não existe aba Início.
- Comunidades e Feira do Rolo (trocas) ficam dentro do Perfil, cada uma com entrada própria.
- Rodapé de Rentabilizar: **Painel, Agenda, Anunciar, Curadoria**.
- Livro dos sonhos e reservas ficam dentro do Perfil.

## Mapa e busca
- Busca por **uma categoria de cada vez, ou tudo**. Nunca várias categorias juntas.
- Categorias: Banheiro (banheiro, vestiário, ducha), Descanso (rede, cabine), Trabalho (sala, só Wi-Fi, computador com internet, sala de reunião), Ficar (casa inteira, motorhome), Eventos (festa, inauguração, show), Imóveis (venda, aluguel), Estacionamento (carro, moto, bicicleta), Serviços.
- **Nome e marca (2026-12-20):** o app Celus passa a ser o JOURNAL B., "o jornal vivo da sua cidade", com a estética do veículo JOURNAL B. (papel, tinta, Fraunces, ponto vermelho, cores das editorias). Mesmo funcionamento e mesmo endereço. A moeda "celus" passa a se chamar **bês**. Neste documento, "Celus" = JOURNAL B. e "celus" (moeda) = bês.
- **Jornal vivo, classificados vivos (2026-12-20):** no mapa, logo ao lado de "Tudo", ficam **Freelancers** (o antigo "Serviços": profissionais e vagas freela) e **Empregos** (vagas fixas: CLT, PJ, estágio, temporário). Pessoas e empresas publicam vagas pelo Rentabilizar > Vagas, usando a mesma lista de profissões (com "Outra" livre). Toda vaga passa pela curadoria. Quem procura se candidata com o currículo do perfil e uma mensagem; quem publicou vê os candidatos, escolhe ou recusa, e conversa com a pessoa escolhida dentro da vaga (sem telefone, e-mail ou link). Ninguém cobra para se candidatar. Por enquanto as vagas ficam no banco do aparelho, como os anúncios; falta levar ao Supabase.
- **Amarelinho (2026-12-30):** no Feed, ao lado de "Classificados", um link amarelo abre a página só de emprego fixo (`/amarelinho`): busca, regime e as vagas da mais perto para a mais longe. São as mesmas vagas do botão Empregos do mapa. Conferir o uso do nome antes de abrir ao público: já existe um jornal de empregos chamado Amarelinho.
- **Feed = a edição viva (2026-12-20):** o Feed vira "A edição de hoje", no estilo do JOURNAL B. Traz a manchete (destaque editorial ou pago), as matérias da redação (com as editorias News, Business, Culture, Tech, Society, Ideas e World), os posts comuns de quem está na cidade, os stories e os classificados (anúncios do mapa). Pode filtrar por Matérias, Da cidade e Classificados.
  - Cada matéria tem uma **colmeia**: as pessoas mandam informação nova, "eu vi", correção ou pergunta, e confirmam o que os outros trouxeram. A redação leva o melhor para a matéria ("Atualizações da colmeia"). Quem contribui ganha 2 bês (até 5 por dia) e, se a contribuição entra na matéria, mais 20 bês.
  - A redação (equipe) publica matérias, transforma um post da cidade em matéria e põe matérias no topo por 1, 3 ou 7 dias. Destaque pago sai sempre marcado "Patrocinado por". A cobrança do destaque pago ainda é combinada por fora do app.
  - Posts, comentários e contribuições passam pelo mesmo filtro: sem telefone, link, e-mail ou ofensa.
- Eventos ganhou Florista, Auxiliar de florista e Limpeza de evento.
- **Pausados por enquanto (2026-12-20):** Loteria do Mar e Saúde (check-in de treino) saem das telas; o código fica, e religa em `src/lib/recursos.ts`. A bolha flutuante de amizade também saiu (Amizade segue no Perfil).
- A Feira do Polvo passa a se chamar **Feira do Rolo**.
- Serviços se dividem em nichos e profissões: Restaurante, Eventos, Pet, Carro e moto, Encomendas, Casa e reforma, Limpeza, Beleza, Saúde e bem-estar, Cuidar de gente, Aulas, Tecnologia, Fretes e mudança e Outros.
  - Toda lista de profissões termina em "Outra": a pessoa escreve a profissão dela (até 40 letras). Passa pela curadoria como o resto do anúncio.
  - Currículo no perfil (Perfil > Meu currículo): uma linha do que faz, sobre você, o que sabe fazer (até 20), experiências com início e fim (mês e ano, ou "até hoje"), formação e cursos, e se busca freelas, vaga de emprego ou os dois. Visível ou oculto, a pessoa escolhe; oculto fica só com ela (no servidor, tabela própria que só a dona lê). Aparece no perfil público e como link no anúncio de serviço, e a busca do mapa encontra o profissional pelo currículo. Telefone, e-mail e link são recusados: contato e pagamento sempre pela Celus. Objetivo: freelas e, numa próxima etapa, vagas de emprego anunciadas por empresas.
  - "O que você faz": até 10 palavras-chave no anúncio de serviço. A busca do mapa procura nelas, no título, na descrição, em "como você trabalha" e em jeitos comuns de pedir (ex.: "unha" acha manicure, "faxina" acha diarista). Acha quando todas as palavras digitadas aparecem, sem ligar para acento.
  - Pet: passeador (dog walker), pet sitter, hotelzinho e creche (cobrado por dia), banho e tosa, adestrador, táxi pet.
  - Encomendas: vizinho que recebe por você, ponto de retirada em comércio e quem leva até você. Cobrado por encomenda. Retirada conferida com o código do app.
  - Carro e moto (socorro na rua): guincho, socorro mecânico, SOS combustível, borracheiro, carga de bateria, chaveiro automotivo. O profissional vai até onde a pessoa está.
- Raio de busca ajustável e ponto de busca que a pessoa pode mudar no mapa.
- Comodidades são filtros e informação da ficha (ar, ventilador, Wi-Fi, tomada, banheiro no local, acessível, estacionamento, coberta, monitorada). "Banheiro no local" é comodidade; para alugar o banheiro separado, o dono cria outro anúncio na categoria Banheiro.
- Anúncio tem metragem, capacidade e **extras** com preço definidos pelo anfitrião (toalha, café, som).

## Ficar: curto e longo no mesmo anúncio
- A Celus é de "lance rápido", mas o Ficar oferece as duas pontas: **algumas horas** (pacotes como 3 h, 6 h, pernoite de 12 h) e **diárias**. O anfitrião escolhe uma ou as duas.
- Ficar curto só com entrada independente; comunicação pelo uso real (descansar, esperar voo, trocar de roupa, viagem a trabalho) para não lembrar motel.
- Reservar no Ficar exige identidade verificada.

## Ingressos de eventos
- Eventos ganham venda de ingressos pelo app: foco em organizadores e festas universitárias (atléticas, calouradas).
- Em Eventos, "Ingressos à venda" convive com "Espaço para festa/inauguração/show" (aluguel de espaço).
- Organizador cria o evento com data, duração e lotes (nome, preço, quantidade, com ou sem meia-entrada). A curadoria aprova.
- Quem compra paga taxa de serviço de 10% (proposta a validar); o organizador recebe o valor inteiro dos ingressos, D+1 após o evento.
- Até 6 ingressos por compra. Cada ingresso tem código único que vale uma entrada; a portaria do evento valida no app (código repetido é barrado).
- Meia-entrada: comprador declara que apresenta o documento; organizador confere na entrada.
- Cancelamento pelo comprador: até 7 dias após a compra, com mais de 48 h para o evento. Evento cancelado pelo organizador: reembolso total, incluindo a taxa.
- Eventos passados saem do mapa e as compras viram concluídas, liberando avaliação.
- **Interesse e prévia de público:** o evento pode ser publicado antes de abrir as vendas (divulgação). As pessoas marcam "Tenho interesse"; quem compra passa a contar como "vai". O evento mostra "X vão" e "Y têm interesse".
- Interessados que não compraram recebem aviso automático quando as vendas abrem e na véspera. O organizador pode mandar um aviso por dia (sem contato, link ou pagamento por fora).
- O organizador vê quantos vão, quantos têm interesse e quantos interessados compraram.

## Mapa
- Mapa vetorial (MapLibre) com estilo próprio da Celus, inclinação e prédios em 3D, dados do OpenStreetMap via OpenFreeMap (gratuito). Mapbox pode substituir depois só trocando a configuração.
- Navegação curva a curva fica com Waze e Google Maps (botões "Como chegar").

## Suporte e conta
- "Tive um problema" em toda reserva: motivos prontos por tipo (espaço, serviço, ingresso); "me senti inseguro" mostra o 190. Vai para a curadoria, que responde e pode reembolsar parte ou tudo; reembolso por falha de quem ofereceu sai do repasse dele.
- Quem anuncia cadastra uma chave Pix no próprio nome ou da empresa para receber os repasses.
- Excluir conta (LGPD): apaga perfil, foto, celus, stories, mensagens; pausa anúncios; mantém registros de pagamento e avaliações sem nome. Bloqueado com reserva em andamento.
- Endereço do anúncio por busca de endereço ou pin arrastável (Nominatim/OpenStreetMap, uso leve; trocar por serviço pago quando houver volume). O mapa também busca por endereço.

## Cadastro assistido (lançamento)
- No início, a fundadora visita os locais, oferece a Celus e cadastra no local, com o celular, para o anfitrião.
- No app: modo "Cadastro assistido" para a equipe Celus. O pin fica onde a pessoa está; o anfitrião recebe um código (por WhatsApp) e assume o anúncio ao criar a conta com o e-mail informado.
- Ao assumir, o anfitrião declara que é o responsável, que o imóvel e o condomínio permitem a atividade e aceita pagamento só pelo app e a comissão. Como a equipe esteve no local, o anúncio entra no mapa direto.

## Camping
- Camping entra no Ficar: casas com quintal ou terreno amplo parados (ex.: litoral, como Guarujá) viram área de barraca.
- Preço por pessoa por noite; opção de "passar o dia" (day use) com pacote por horas.
- Comodidades típicas: banheiro, chuveiro, churrasqueira, sombra, ponto de luz, aceita pet. Extras como aluguel de barraca e lenha.
- Atenção do anfitrião: regras do condomínio e da prefeitura sobre camping e hospedagem.

## Foto de perfil é o rosto
- A foto do perfil é sempre o rosto da pessoa: a selfie da verificação vira a foto do perfil, e trocar exige nova selfie pela câmera.
- Sem foto de rosto não dá para reservar, chamar profissional, anunciar nem assumir anúncio.
- Quem recebe vê a foto de quem vai chegar e confere rosto + código.
- No app real, o serviço de verificação compara a selfie com o documento (prova de vida) e a troca de foto passa pela mesma checagem.

## Código de chegada (como o da Uber)
- Toda reserva e todo chamado têm um código de 4 dígitos que só quem reservou vê.
- Espaço com alguém no local (presencial, responsável, portaria): quem recebe digita o código no app e só então o tempo começa.
- Profissional: ao chegar, digita o código do cliente para iniciar o serviço.
- Fechadura digital: o código é a senha da porta.
- 5 códigos errados travam a conferência e vão para a curadoria.

## Semáforo de segurança
- Pequeno semáforo fixo no canto do mapa. A luz acesa é a cor da região no horário atual.
- O usuário marca verde, amarelo ou vermelho onde está. Sem texto.
- Menos de 3 marcações = "sem dados". Marcações valem 30 dias. Anônimo para os outros.
- Sempre comunicado como percepção, nunca como garantia de segurança.

## Stories
- Foto do local, prato, hospedagem. Duram **3 horas**, no local e no perfil de quem postou (opcional no perfil).
- Só posta quem tem reserva ou check-in no local.
- Filtro automático bloqueia nudez e conteúdo explícito antes de publicar.
- O dono do local **não apaga** story de cliente; ele denuncia e a curadoria Celus decide.

## Chat do quadrante
- Sala aberta com quem está na mesma região. Mensagens somem em **no máximo 10 minutos**.
- Todos identificados, só maiores de 18 com documento verificado.
- Filtro bloqueia palavrão, telefone e link. Uma mensagem a cada 10 segundos. Denúncia em cada mensagem.

## Avaliações
- **Só estrelas, sem comentários**, como a Uber. Dois eixos: qualidade e custo-benefício. Avaliação bilateral.
- Espaço sem limpeza contratada: pergunta "deixou como recebeu?" (sim/não).

## Celus (moeda)
- Pontos: não se compra com dinheiro e não se saca. Referência de valor: **1 celus = R$ 1** (parâmetro mostrado na carteira, não é conversão).
- Passam de uma pessoa para outra só em três casos: caução de encontro (vai para quem organiza se a pessoa faltar) e troca no Feira do Rolo (vai para quem entrega, depois do código conferido), sempre guardados antes; e o prêmio da Loteria do Mar, formado pelos bilhetes.
- Ganha (lançamento): criar a conta +100 (uma vez); perfil completo com selfie, identidade verificada e bio +50 (uma vez); comércio, espaço ou academia aprovado pela curadoria +100 (uma vez por conta, chamado de bônus de adesão); anunciar item na Feira do Rolo +5 (até 3/dia); marcar a sensação de segurança no mapa +2 (até 5/dia); usar espaços e serviços +1 a cada R$ 10; treinar num parceiro de saúde +5 (1/dia), 3 treinos na semana +15, 12 no mês +40; ir a um evento com ingresso conferido +10 (até 3/dia); ir a encontro de comunidade +5 (até 3/dia); organizar evento ou encontro +2 por pessoa presente (até 50/dia); avaliar um lugar +10 (até 5/dia); ser avaliado com 5 estrelas +20, com 4 +10; manter nota 4,5 ou mais com 3 avaliações ou mais +30 por mês; story +5 (até 3/dia); divulgar a Celus (compartilhar story no Instagram ou outro app) +3 (até 3/dia); amigo que entrou pelo seu link e verificou a identidade +50; curtida recebida +1 (até 20/dia, uma por pessoa e post no dia).
- Organizador só ganha por gente que realmente foi (código conferido), nunca por criar o evento: evita evento falso para gerar celus.
- Usa: Loteria do Mar (ver abaixo), brindes e descontos oferecidos pelos próprios locais, eventos Celus (ex.: ingresso 100 celus, bola na praia 20 celus/hora), campanhas, e para anfitriões: destaque pago, campanha do mês, comissão 2 pontos menor por 30 dias (máx. 1x/mês).
- Parceiros externos (games etc.) só depois de validação jurídica, e oferecendo benefícios, não aceitando celus como pagamento.

## Receita
- Comissão padrão de **15%** paga por quem oferece.
- Taxa fixa do usuário: R$ 0,50 por reserva de espaço por hora; R$ 2 por chamado de serviço.
- Ficar e eventos: sem taxa para o usuário, preço final.
- Imóveis: sem comissão sobre venda; plano mensal do anunciante. Corretagem conduzida pelo sócio advogado com CRECI.
- Extras e tempo excedente seguem a mesma porcentagem.
- **Pagamento só pelo app, antes do uso, por cartão ou Pix.** Nunca em dinheiro, maquininha ou Pix direto ao anfitrião ou profissional, nem para extras e tempo a mais. O app bloqueia pedidos de pagamento por fora em anúncios e no chat, e o cliente pode avisar a Celus; cobrar por fora leva à suspensão.
- Pagamento entra pela Celus, gateway faz o split, parte do anfitrião fica retida até o uso. Repasse: hora D+1 após o uso; ficar/eventos 24 h após check-in; serviços D+1 após concluir.
- Estorno de cartão é descontado do próximo repasse do anfitrião (contrato de adesão).
- Nota fiscal: anfitrião e profissional emitem sobre os próprios ganhos; a Celus emite sobre a comissão.
- Reservas de valor muito baixo fazem parte da marca. Pix como meio padrão; o app lembra a última forma usada para o próximo pagamento ser rápido (cartão salvo paga com um toque).

## Profissionais
- Sempre freelancers. Depois de 12 h seguidas disponível, pausa obrigatória de 6 h.
- **Chamada freela por proximidade (dezembro de 2026, no modelo do Uber):** a vaga freela aprovada toca na tela de quem está perto, faz aquela função e ligou "Receber chamadas de freela". Começa em 1 km e, sem resposta, amplia a cada 1 min: 2, 4, 8 e 15 km. Para depois de 15 min, e a vaga segue no mapa. (Tempos e raios são proposta, em `src/lib/chamada.ts`.)
  - Quem aceita primeiro fica com o trabalho; a conversa abre na hora e o freela entra na agenda da pessoa. Se ela não puder mais ir, a vaga volta a chamar.
  - Só recebe quem tem identidade verificada e foto do rosto. A localização fica guardada só enquanto as chamadas estão ligadas; quem contrata vê a distância, não o endereço.
  - A vaga continua passando pela curadoria antes de chamar.
  - **Servidor (migração `0004_vagas_e_chamadas.sql`):** vagas, candidaturas, conversa, avisos e chamadas ficam no Supabase e chegam ao celular das outras pessoas com o app aberto. Enquanto o arquivo não for rodado no painel, o app segue guardando tudo só no aparelho.
    - Ninguém lê as tabelas direto: tudo passa por funções do banco que conferem quem pede. Se dois aceitam juntos, o banco decide quem foi o primeiro.
    - A localização de quem recebe chamadas nunca sai do banco para outras pessoas. É apagada ao desligar; se a pessoa só fechar o app, é apagada na primeira atividade no app depois de 12 h.
    - Quem contrata só vê currículo oculto de quem se candidatou por conta própria, não de quem aceitou a chamada.
    - Com o servidor ligado, as vagas de exemplo saem do mapa: só aparecem vagas reais.
    - Antes de abrir ao público: revisão humana dos dados pessoais (LGPD). Falta avisar com o app fechado.

## Timer e cobrança (do pacote original, mantido)
- Aviso 20 min antes do fim, extensão com um toque, tolerância de 5 min, cobrança por minuto com teto de 2x o valor da hora.

## Ordem de construção
1. Base do projeto e mapa real com espaços cadastrados (dados fictícios até o Supabase estar configurado).
2. Login, cadastro de anfitrião, agenda e disponibilidade.
3. Reserva e timer.
4. Pagamento em ambiente de teste.
5. Avaliações bilaterais.
6. Feed e stories.
7. Chat, semáforo e celus.
Depois: fluxo completo do profissional, cancelamento e reembolso, busca por texto, notificações, painel de curadoria, gestão do anfitrião (reservas recebidas, repasses).

## Pontos para os termos e contratos (revisão com o advogado no final)
Lista que cresce conforme decidimos. Serve de base para os termos de uso, a política de privacidade e os contratos de adesão.
- Uso só por maiores de 18 anos, com identidade verificada para chat, stories e Ficar.
- Pagamento só pelo app, antecipado (cartão ou Pix). Cobrar por fora, em dinheiro, maquininha ou Pix direto, leva à suspensão do anfitrião ou profissional.
- Comissão de 15% (13% com benefício em celus), taxa fixa do usuário, prazos de repasse e retenção até o uso.
- Estorno de cartão descontado do próximo repasse do anfitrião.
- Regras de cancelamento e reembolso (hora e serviço; diária 48 h / 50%).
- Timer: tolerância, cobrança por minuto e teto de 2x a hora.
- Código de chegada obrigatório; trava após 5 tentativas erradas.
- Foto de perfil obrigatória e sempre do próprio rosto; uso de foto de terceiros leva a bloqueio.
- Catraca livre: conferência do espaço depois de 5 locações seguidas sem supervisão.
- Profissionais como freelancers, sem vínculo; jornada máxima de 12 h e pausa de 6 h.
- Nenhum espaço pode deixar duas pessoas desconhecidas sozinhas num ambiente íntimo fechado.
- Stories: só de quem está no local, somem em 3 h, anfitrião não apaga; curadoria decide denúncias; proibido expor pessoas sem autorização e crianças.
- Chat do quadrante: mensagens somem em 10 min; proibido telefone, links e combinar pagamento.
- Semáforo é percepção de usuários, não garantia de segurança.
- Celus são pontos: não se compram nem se sacam; referência 1 celus = R$ 1; passam entre pessoas só em caução de encontro e troca de itens (validar enquadramento: meio de pagamento, tributação, Código de Defesa do Consumidor).
- Caução de encontros: "responsabilidade com o fornecedor". Quem confirma e falta sem cancelar no prazo perde a caução para quem organiza. Prazo definido pelo organizador e mostrado antes de confirmar.
- Feira do Rolo: itens proibidos (armas, remédios, bebidas, cigarros, animais, documentos); quem anuncia responde pelo item (origem e estado); a Celus não entrega nem garante o produto; 3 denúncias tiram o item do ar.
- Perfil público: comunidades e eventos visíveis por padrão, lugares ocultos por padrão; nada em tempo real.
- Nota fiscal: anfitrião e profissional sobre os próprios ganhos; Celus sobre a comissão.
- Imóveis: sem comissão sobre venda; corretagem com o sócio que tem CRECI.
- Ingressos: regras de meia-entrada e cota obrigatória (lei federal), direito de arrependimento em compra online, responsabilidade do organizador por alvarás, segurança, capacidade e proibição de menores; taxa de serviço destacada no preço.
- Camping: anfitrião declara que o imóvel e o condomínio permitem a atividade.
- Pet: hotelzinho e creche respondem pelo bem-estar do animal (vacinas, limite de animais, regras do condomínio); prever termo de responsabilidade do tutor.
- Encomendas: quem recebe responde pela guarda até a retirada; prever limite de valor e de peso, itens proibidos (comida perecível, remédio controlado, valores) e o que acontece em extravio ou dano.
- Carro e moto: SOS combustível envolve transporte de combustível em recipiente (normas da ANP e de trânsito); guincho e mecânico respondem por danos ao veículo. Validar exigências (cadastro, seguro) antes de abrir essas profissões ao público.
- Ranking: todas as pessoas aparecem, sem opção de sair (decisão da fundadora), com primeiro nome, inicial do sobrenome e foto. Validar com o advogado à luz da LGPD (base legal, transparência nos termos).
- Loteria do Mar: validar o enquadramento antes de abrir ao público (Lei de Contravenções Penais, regras de sorteios e apostas, autorização de sorteios). Mesmo com celus como dinheiro fantasia, celus têm referência de valor e são ganhos com consumo pago.
- LGPD: dados de documento, selfie, localização e fotos (finalidade, guarda e exclusão). Frequência em parceiros de saúde: tratar com cuidado (pode revelar rotina e, junto com o tipo de local, informação de saúde); nunca pública, nunca compartilhada com o parceiro além da contagem.
- Parceiros de saúde: termo de parceria (QR na recepção, proibido check-in sem treino real, a Celus pode pausar o local em caso de fraude).

## Comunidades (decidido em outubro de 2026)
- Grupos de interesse ligados a um lugar, como as comunidades do Orkut (ex.: "Corrida na Enseada"). Quem entra sabe o que o grupo faz e onde.
- Chat é outra coisa: alerta do que está acontecendo ao redor (cheiro de gás, barulho). Os dois não se misturam.
- Membros marcam encontros e divulgam eventos. Encontro pode ter caução em celus (0 a 500), com prazo de cancelamento e código de chegada conferido por quem organiza.
- Encontro passado encerra sozinho: quem confirmou e não teve o código conferido conta como falta.

## Feira do Rolo (trocas, decidido em outubro de 2026)
- Seção para o que não tem mais uso (mudas, geladeira antiga, cama, brinquedo). Só troca por celus: **sem doação**, porque o que é de graça perde valor e foge do ecossistema. Valor mínimo 5 celus.
- Foto obrigatória, identidade verificada, de 5 a 5.000 celus. Endereço exato só depois da reserva.
- Quem quer reserva os celus; na retirada, quem entrega digita o código de quem recebe e só então os celus passam.
- Nome escolhido pela fundadora. "Fenda do Biquíni" descartado por ser marca registrada de terceiros. Antes de lançar, consultar o INPI para "Feira do Rolo".

## Perfil sem seguidores
- Mostra comunidades, eventos (ingressos e encontros com presença) e lugares usados. Cada bloco visível ou oculto pela própria pessoa.

## Saúde (decidido em outubro de 2026)
- Academias, estúdios, boxes e afins viram **parceiros de saúde** (cadastro em Rentabilizar, aprovado pela curadoria, que confere se o local existe).
- Na recepção fica uma tela com QR que **muda a cada 30 segundos** e um código de 6 dígitos. A pessoa aponta a câmera do celular; o check-in só vale com a localização a até 200 m do local. Foto do QR não funciona.
- Ganhos: treino +5 (um por dia, em qualquer parceiro); 3 dias de treino na semana +15; 12 dias no mês +40. Dono do local não faz check-in no próprio local.
- Frequência de treino é privada: não aparece no perfil público.
- No lançamento, a Celus banca esses celus como marketing. Depois, o modelo é o parceiro comprar pacotes de celus para dar aos alunos (modelo de coalizão, ver "Ideias para depois").
- No app de demonstração o código do QR é gerado no próprio aparelho. Com o servidor (Supabase), o código passa a ser gerado e conferido no servidor.

## Divulgação e convites (decidido em outubro de 2026)
- Eventos, anúncios, comunidades, ranking, loteria e o Perfil têm botão de compartilhar. O app gera uma imagem no formato de story (marca Celus, título, data e QR) e abre a tela de compartilhar do celular (Instagram, WhatsApp etc.).
- O link leva o convite de quem compartilhou. O Instagram não confirma a postagem, então compartilhar vale pouco (+3, até 3 por dia) e o que vale muito é o amigo entrar e verificar a identidade (+50, uma vez por amigo).
- Com o servidor, o bônus de convite passa a ser pago pelo servidor, mesmo com as duas pessoas em aparelhos diferentes.

## Ranking (decidido em outubro de 2026)
- Dois rankings: **pessoas** e **comércios** (conta que tem anúncio ou parceiro de saúde aprovado; aparece com o nome do local).
- Conta celus **ganhos** no período: não entram prêmios do ranking, loteria, devoluções, nem celus recebidos em trocas e cauções.
- Placar ao vivo. No fim de cada **semana, mês e ano** o pódio é coroado (tela "Campeões") e o 1º, 2º e 3º ganham celus pagos pela Celus: semana 50/30/20, mês 200/100/50, ano 1000/500/250 (proposta).
- Todas as pessoas aparecem, sem opção de sair.
- Modo demonstração: participantes fictícios para o ranking não começar vazio.

## Loteria do Mar (decidido em outubro de 2026)
- Sistema próprio, no estilo da Mega-Sena, com **30 elementos do mar** (bichos como polvo, tubarão e tartaruga, e elementos como âncora, onda, veleiro e sereia).
- A pessoa escolhe **3**; saem 3. Acertou os 3, leva o prêmio principal (chance de 1 em 4.060). Precisa ser difícil, para ninguém "cobrir" o jogo.
- Sorteio **ao vivo pela plataforma** na terça, quinta e sábado, às 20 h: os 3 elementos saem um a um na tela, e cada pessoa vê os acertos dos seus bilhetes na hora. Apostas fecham às 19h55.
- Bilhete de 10 celus, até 5 por concurso, sem repetir combinação. Só maiores de 18 com identidade verificada.
- Prêmio principal: 70% dos bilhetes + 200 celus que a Celus coloca em todo concurso; começa em 1.000 celus. **Ninguém acertou, acumula.** Mais de um ganhador, divide. 2 acertos: 20 celus fixos, pagos pela Celus. (Valores são proposta.)
- Os celus dos bilhetes formam o prêmio de quem ganha: é um terceiro caso de celus passando entre pessoas (além de caução e Feira do Rolo). Ganhos na loteria não contam no ranking.
- Só celus, como dinheiro fantasia. Nunca dinheiro de verdade.
- No modo demonstração o resultado sai de uma conta fixa no aparelho. Com o servidor, o sorteio é feito e transmitido pelo servidor, igual para todos.
- Nome provisório; validar com o advogado antes de abrir ao público (ver pontos para os termos).

## Logo e abertura (decidido em dezembro de 2026)
- A logo nova é o "b" minúsculo feito de 14 favos de colmeia, com contorno duplo cor de mel e as cores do Brasil misturadas (verde, amarelo, azul e branco). Ela é o ícone do app instalado, o favicon e a arte da imagem de compartilhar. O nome escrito continua "JOURNAL B." em Fraunces com o ponto vermelho.
- Abertura: os favos começam na forma da referência aprovada, abelhas (uma por editoria) pousam e mudam de cor, vão embora e os favos se juntam no "b". O nome e o slogan ficam abaixo.
- Para regerar a logo e os ícones: `node scripts/gerar-logo.cjs`.

## Minha agenda (decidido em dezembro de 2026)
- Para quem trabalha e para quem aluga espaço se organizar. Fica na aba **Agenda** de Rentabilizar, com atalho no Perfil e resumo de hoje no Painel. Só a própria pessoa vê.
- Entram sozinhos: reservas e serviços recebidos (com o valor já sem a comissão), eventos dela, o que ela reservou de outros e as datas bloqueadas dos espaços.
- É um **calendário do mês**, no padrão de anfitriões que as pessoas já conhecem (referência citada pela fundadora: Airbnb): estadia é uma barra que atravessa os dias, dia livre mostra o preço, dia alugado fica verde e dia fechado fica hachurado. Dá para filtrar por espaço e fechar ou abrir um dia ou vários de uma vez.
- A pessoa anota compromissos, por horário ou dia inteiro. O compromisso pode **fechar um espaço** naquele horário; não dá para fechar em cima de reserva confirmada.
- Aviso de **choque de horário** quando ela precisa estar em dois lugares ao mesmo tempo.
- O botão de cada anúncio para horário de funcionamento e datas bloqueadas passou a se chamar **Horários**.

## Ideias em discussão
- **Currículo de freelancer:** histórico de trabalhos e estrelas visível só para quem está contratando; locais também ganham nota de "bom para trabalhar como freelancer". Próxima etapa.

## Ideias para depois (registradas, não construir agora)
- **Desafios e circuitos no mapa:** percursos de corrida desenhados no mapa; quem faz o melhor tempo ganha celus (conferência por GPS, ranking do circuito).
- **Plataforma de pontos própria, no modelo de coalizão (referência citada pela fundadora: Stix).** Uma plataforma só para os celus, separada do app: empresas compram pacotes de celus para dar aos clientes (lojas físicas e também comércios digitais), as pessoas acumulam em vários parceiros e trocam num catálogo de produtos, como um "Mercado Livre de pontos".
  - Primeiro passo possível dentro do app: "locais geram celus" com modo Caixa para o lojista, venda de pacotes e validade dos pontos.
  - Transferência livre entre pessoas (fora de caução e trocas) segue fora até validação jurídica; se liberada, no formato "presentear" com limite mensal e só entre contas verificadas.
  - Condição para virar plataforma separada: base de usuários grande o bastante para os parceiros quererem comprar pontos.
  - Técnico: manter o extrato de celus como um registro próprio (ledger), para poder separar em outro sistema sem refazer o app.
