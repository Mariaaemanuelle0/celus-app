export type Categoria =
  | 'banheiro' | 'descanso' | 'trabalho' | 'ficar'
  | 'eventos' | 'imoveis' | 'estacionamento' | 'servicos';

export type Pacote = { horas: number; preco: number };
/** Lote de ingressos de um evento. Meia-entrada sai pela metade do preço. */
export type Lote = { id: string; nome: string; preco: number; qtd: number; vendidos: number; meia: boolean };
export type Ingresso = { codigo: string; loteId: string; loteNome: string; meia: boolean; valor: number; usadoEm?: number };
export type Extra = { nome: string; preco: number };

/** Horário de funcionamento por dia da semana (0 = domingo): [abre, fecha] em minutos do dia, ou null = fechado. */
export type Agenda = { dias: ([number, number] | null)[]; bloqueios: string[] };

/** Compromisso anotado pela própria pessoa. Só ela vê. Com anuncioId, fecha aquele espaço para reservas no período. */
export type Compromisso = { id: string; userId: string; titulo: string; inicio: number; fim: number; diaInteiro?: boolean; nota?: string; anuncioId?: string; criadoEm: number };

export type StatusAnuncio = 'pendente' | 'aprovado' | 'recusado' | 'pausado' | 'convite';

/** Cadastro assistido: a equipe Journal B cadastra no local e o anfitrião assume o anúncio com um código. */
export type Convite = { nome: string; email: string; codigo: string; porId: string; t: number; aceitoEm?: number };

export type Anuncio = {
  id: string;
  donoId: string;
  status: StatusAnuncio;
  categoria: Categoria;
  subcategoria: string;
  profissao?: string;
  /** Quando a profissão é "Outra": o nome que a pessoa escreveu. */
  profissaoLivre?: string;
  /** O que a pessoa faz, em palavras-chave que a busca encontra. */
  palavras?: string[];
  titulo: string;
  descricao: string;
  bairro: string;
  lat: number;
  lng: number;
  tipoPreco: 'pacote' | 'diaria' | 'valor' | 'servico' | 'ingresso';
  pacotes?: Pacote[];
  preco?: number;
  unidadePreco?: string;
  porPessoa?: boolean;
  capacidade: number;
  metragemM2?: number;
  comodidades: string[];
  extras: Extra[];
  tipoAcesso?: 'fechadura' | 'responsavel' | 'presencial' | 'portaria';
  responsavelLocal?: string;
  manualBonsModos: string;
  limpezaInclusa: boolean;
  fotos: string[];
  agenda: Agenda;
  notaQualidade: number;
  notaCustoBeneficio: number;
  totalAvaliacoes: number;
  totalSonhos: number;
  criadoEm: number;
  /** Profissional: início da jornada atual (null = indisponível) e fim da pausa obrigatória. */
  disponivelDesde?: number | null;
  pausaAte?: number;
  /** Benefícios do anfitrião pagos em bês. */
  destaqueAte?: number;
  campanhaAte?: number;
  /** Catraca livre: locações seguidas sem supervisão desde a última conferência. */
  semSupervisao?: number;
  /** Mudança de título, foto ou descrição esperando a curadoria conferir (o anúncio segue no ar). */
  revisar?: boolean;
  convite?: Convite;
  /** Evento com ingresso: data, hora e lotes. */
  evento?: {
    inicio: number; fim: number; cancelado?: boolean;
    /** Antes desta data o evento está em divulgação: dá para marcar interesse, ainda não dá para comprar. */
    vendasAbrem?: number;
    /** Avisos já enviados aos interessados. */
    avisos?: { abertura?: boolean; vespera?: boolean; ultimoManual?: number };
    /** Só nos dados de demonstração: interessados fictícios para o contador não começar em zero. */
    interesseBase?: number;
  };
  lotes?: Lote[];
};

export type Verificacao = 'nao_enviado' | 'em_analise' | 'verificado' | 'recusado';

export type Usuario = {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  nascimento: string; // AAAA-MM-DD
  verificacao: Verificacao;
  equipeCelus: boolean;
  albumPublico: boolean;
  criadoEm: number;
  foto?: string;
  bio?: string;
  /** Benefício de anfitrião: comissão de 13% até esta data. */
  comissaoReduzidaAte?: number;
  /** Última forma de pagamento usada: vira a escolha padrão na próxima (pagar rápido). */
  ultimoPagamento?: 'pix' | 'cartao';
  /** Bônus únicos já pagos (ex.: perfil completo) e mês do último bônus de boa nota (AAAA-MM). */
  bonus?: string[];
  bonusNotaMes?: string;
  /** Semana (AAAA-Sn) e mês (AAAA-MM) dos últimos bônus de constância em saúde. */
  saudeSemana?: string;
  saudeMes?: string;
  /** Blocos do perfil que outras pessoas podem ver. */
  privacidade?: { comunidades: boolean; eventos: boolean; lugares: boolean };
  /** Quem convidou (link compartilhado) e se o bônus de convite já foi pago. */
  convidadoPor?: string;
  conviteCreditado?: boolean;
  /** Buscar amizade: como a pessoa se identifica e o que procura. */
  sexo?: Sexo;
  amizade?: PrefsAmizade;
  /** Currículo profissional: experiências, formação e o que sabe fazer. */
  curriculo?: Curriculo;
  /** Pessoa trazida do servidor só para mostrar (candidato, quem publicou). Não é conta deste aparelho. */
  doServidor?: boolean;
  /** Receber chamadas de freela: o que a pessoa faz ("nicho/profissao"), desde quando está de plantão e onde. O local some ao desligar. */
  freela?: { funcoes: string[]; desde: number | null; local?: { lat: number; lng: number } };
  /** Onde quem anuncia recebe os repasses. */
  recebimento?: { tipo: 'cpf' | 'cnpj' | 'email' | 'celular' | 'aleatoria'; chave: string; titular: string };
};

/** Datas do currículo em AAAA-MM. Sem fim = trabalha lá até hoje. */
export type Experiencia = { id: string; cargo: string; onde: string; inicio: string; fim?: string; descricao: string };
export type Formacao = { id: string; curso: string; onde: string; ano?: string };
export type Curriculo = {
  /** Uma linha: o que a pessoa é ("Eletricista residencial e predial"). */
  titulo: string;
  resumo: string;
  habilidades: string[];
  experiencias: Experiencia[];
  formacao: Formacao[];
  /** Aceita trabalhos avulsos (freela) e/ou está aberta a vaga de emprego. */
  freelance: boolean;
  vaga: boolean;
  /** Visível para quem abre o perfil e encontrado na busca. Rascunho fica só com a pessoa. */
  publico: boolean;
  atualizadoEm: number;
};

export type StatusReserva = 'confirmada' | 'em_uso' | 'concluida' | 'cancelada' | 'solicitado' | 'aceito' | 'a_caminho' | 'em_andamento' | 'recusado';

export type Reserva = {
  id: string;
  anuncioId: string;
  userId: string;
  tipo: 'hora' | 'diaria' | 'servico' | 'ingresso';
  status: StatusReserva;
  inicio: number;          // timestamp do início previsto
  pacote?: Pacote;         // hora
  pessoas: number;
  noites?: number;         // diária
  horasServico?: number;   // serviço
  extras: Extra[];
  extensoes: number;       // horas extras compradas
  minutosTeste: number;    // atalho de teste para avançar o timer
  usoInicio?: number;      // quando começou de fato
  fim?: number;            // quando encerrou
  subtotal: number;        // valor do anfitrião antes da comissão (sem taxa)
  taxaUsuario: number;
  multa: number;
  total: number;           // o que o usuário pagou
  reembolso?: number;
  codigo: string;
  avaliadaPeloUsuario: boolean;
  avaliadaPeloAnfitriao: boolean;
  criadoEm: number;
  /** Comissão do Journal B no momento da reserva (padrão 15%). */
  comissao?: number;
  pagamento?: 'pix' | 'cartao';
  avisoFimEnviado?: boolean;
  /** Código de chegada (como o da Uber): conferido por quem recebe ou pelo profissional. */
  chegadaConfirmada?: number;
  tentativasCodigo?: number;
  codigoTravado?: boolean;
  /** Cliente relatou pedido de pagamento por fora (dinheiro, maquininha, Pix direto). */
  pagamentoPorFora?: number;
  /** Chamado de serviço: onde o cliente está (o profissional vai até lá). */
  destino?: { lat: number; lng: number };
  ingressos?: Ingresso[];
  fimEvento?: number;
};

export type Notificacao = { id: string; userId: string; t: number; txt: string; link?: string; lida: boolean };

export type Avaliacao = {
  id: string; reservaId: string; autorId: string;
  alvo: 'anuncio' | 'usuario'; alvoId: string;
  qualidade?: number; custoBeneficio?: number; nota?: number; devolveu?: boolean;
  criadoEm: number;
};

export type Story = {
  id: string; anuncioId: string; autorId: string; autorNome: string;
  criado: number; legenda: string; img?: string; noPerfil: boolean;
};

export type MensagemChat = { id: string; quad: string; autorId: string; autorNome: string; t: number; txt: string };

export type MarcaSemaforo = { cell: string; slot: string; nivel: 1 | 2 | 3; t: number; userId: string };

/** k = de onde veio (chave do ganho, 'premio' do ranking, 'loteria'). Só ganhos contam no ranking. */
export type Lancamento = { t: number; txt: string; v: number; k?: string };
/** Bilhete da Loteria do Mar: 3 elementos para o concurso de um dia. */
export type Bilhete = { id: string; userId: string; dia: string; escolha: string[]; valor: number; t: number; status: 'aguardando' | 'ganhou' | 'perdeu'; acertos?: number; premio?: number };
/** Resultado de um concurso. premio3 é o valor para cada ganhador do principal. */
export type Concurso = { dia: string; saiu: string[]; bilhetes: number; premioTotal: number; ganhadores3: number; premio3: number; ganhadores2: number; acumulou: boolean };
export type EstadoLoteria = { acumulado: number; ultimoApurado: string; concursos: Concurso[] };
export type Vale = { nome: string; onde: string; codigo: string; t: number };
export type Carteira = { saldo: number; hist: Lancamento[]; hoje: { dia: string; contagem: Record<string, number> }; vales: Vale[]; /** Journal B guardados (caução de encontro, troca em andamento): ainda são da pessoa, mas não dá para usar. */ reservado?: number };

export type Beneficio = { id: string; grupo: 'local' | 'evento' | 'celus' | 'anfitriao'; anuncioId?: string; nome: string; desc: string; custo: number };

export type Denuncia = { id: string; storyId: string; por: 'Usuário' | 'Anfitrião'; motivo: string; t: number };

/** Problema relatado numa reserva ("Tive um problema"). A equipe Journal B responde e decide reembolso. */
export type Suporte = {
  id: string; reservaId: string; userId: string; anuncioId: string;
  motivo: string; texto: string; t: number;
  status: 'aberto' | 'resolvido'; resposta?: string; reembolso?: number; resolvidoEm?: number;
};

/** Comunidade: grupo de interesse de um lugar (ex.: corrida na Enseada). */
export type Comunidade = {
  id: string; nome: string; atividade: string; descricao: string; regras: string;
  lat: number; lng: number; bairro: string; criadorId: string; membros: string[]; membrosBase?: number; criadoEm: number;
};
export type Presenca = { userId: string; t: number; codigo: string; status: 'confirmado' | 'presente' | 'faltou' | 'cancelado' };
/** Encontro de uma comunidade, com caução opcional em bês. */
export type Encontro = {
  id: string; comunidadeId: string; organizadorId: string; titulo: string; descricao: string; local: string;
  inicio: number; fim: number; vagas: number; caucao: number; prazoCancelH: number; presencas: Presenca[]; encerrado?: boolean;
};
/** Troca: item que ia para o lixo ou não tem mais uso, trocado por bês (sem doação, mínimo 5 bês). */
export type Troca = {
  id: string; donoId: string; titulo: string; descricao: string; estado: 'novo' | 'usado'; preco: number; fotos: string[];
  lat: number; lng: number; bairro: string; criadoEm: number;
  status: 'disponivel' | 'reservado' | 'entregue' | 'removido'; compradorId?: string; codigo?: string; reservadoEm?: number; entregueEm?: number; denuncias?: number;
};

/** Local parceiro de saúde (academia, estúdio, box...). Na recepção, uma tela mostra um QR que muda a cada 30 s. */
export type TipoSaude = 'academia' | 'estudio' | 'box' | 'piscina' | 'quadra' | 'luta' | 'outro';
export type LocalSaude = { id: string; nome: string; tipo: TipoSaude; bairro: string; lat: number; lng: number; donoId: string; segredo: string; status: 'pendente' | 'aprovado' | 'recusado' | 'pausado'; criadoEm: number };
export type CheckinSaude = { id: string; userId: string; localId: string; t: number };

/* ---------- Buscar amizade ---------- */
export type Sexo = 'mulher' | 'homem' | 'outro';
export type PrefsAmizade = { mostrar: 'todos' | 'mulheres' | 'homens'; idadeMin: number; idadeMax: number; raioKm: number };
/** Pessoa buscando amizade agora (no modo demonstração, fictícia). Distância sempre aproximada, nunca o local exato. */
export type Buscando = { id: string; nome: string; idade: number; sexo: Sexo; distanciaKm: number; foto?: string; nota?: number };
export type MsgAmizade = { autorId: string; t: number; txt: string };
/** Conversa de amizade: nasce do match e é apagada quando acaba (nada fica salvo). */
export type Conexao = { id: string; userId: string; outro: Buscando; criadoEm: number; msgs: MsgAmizade[]; encerrada?: boolean };
export type DenunciaPessoa = { id: string; de: string; para: string; nome: string; motivo: string; t: number };

/* ---------- Vagas: freela (trabalho avulso) e emprego fixo ---------- */
export type TipoVaga = 'freela' | 'fixa';
export type RegimeVaga = 'clt' | 'pj' | 'estagio' | 'temporario';
export type Vaga = {
  id: string;
  donoId: string;
  status: 'pendente' | 'aprovado' | 'recusado' | 'encerrada';
  tipo: TipoVaga;
  /** Nicho e profissão, da mesma lista dos freelancers. "outro" usa profissaoLivre. */
  nicho: string;
  profissao: string;
  profissaoLivre?: string;
  titulo: string;
  descricao: string;
  /** Quem contrata (empresa, comércio ou a própria pessoa). */
  contratante: string;
  bairro: string;
  lat: number;
  lng: number;
  /** Valor em reais. Freela: por hora, dia ou serviço. Fixa: salário por mês (0 = a combinar). */
  pagamento: number;
  unidade: 'hora' | 'dia' | 'servico' | 'mes';
  /** Freela: quando é o trabalho, em texto livre ("sábado, 18h às 23h"). */
  quando?: string;
  /** Freela: começo e fim do trabalho (vai para a agenda de quem aceita). */
  inicio?: number;
  fim?: number;
  /** Freela: chamar quem está perto assim que a curadoria aprovar. */
  chamarAoAprovar?: boolean;
  /** Chamada por proximidade: o raio sai do tempo desde o início (src/lib/chamada.ts). */
  chamada?: { inicio: number; parada?: boolean; recusas: string[] };
  /** Fixa: regime e jornada. */
  regime?: RegimeVaga;
  jornada?: string;
  quantidade: number;
  /** Quantas pessoas já foram escolhidas, contado pelo servidor (quem não publicou não vê os candidatos). */
  preenchidas?: number;
  criadoEm: number;
};
export type Candidatura = {
  id: string; vagaId: string; userId: string; mensagem: string; t: number;
  status: 'enviada' | 'escolhida' | 'recusada';
  /** Veio da chamada por proximidade: a que distância a pessoa estava ao aceitar. */
  aceitouAKm?: number;
  /** Conversa entre quem contratou e a pessoa escolhida (sem telefone nem link, como no resto do app). */
  conversa?: { de: string; txt: string; t: number }[];
};

/* ---------- Edição viva: matérias da redação, colmeia, posts e comentários ---------- */
export type Editoria = 'news' | 'business' | 'culture' | 'tech' | 'society' | 'ideas' | 'world';
export type Materia = {
  id: string;
  editoria: Editoria;
  titulo: string;
  linhaFina: string;
  /** Parágrafos separados por linha em branco. */
  corpo: string;
  bairro: string;
  autorId: string;
  /** Nome que assina (ex.: "Redação JOURNAL B."). */
  assinatura: string;
  t: number;
  atualizadaEm: number;
  /** Destaque pago ou editorial: fica no topo da edição até esta data. */
  destaqueAte?: number;
  /** Quando é conteúdo pago: quem patrocina. */
  patrocinio?: string;
  /** Matéria que nasceu de um post de alguém da cidade. */
  dePost?: string;
};
export type TipoContribuicao = 'info' | 'relato' | 'correcao' | 'pergunta';
export type Contribuicao = {
  id: string; materiaId: string; userId: string; nome: string; tipo: TipoContribuicao; txt: string; t: number;
  /** Quem confirmou ("eu também vi", "isso procede"). */
  apoios: string[];
  /** Quando a redação incorporou ao texto da matéria. */
  incorporada?: number;
};
export type PostCidade = { id: string; autorId: string; nome: string; txt: string; foto?: string; bairro: string; t: number };
export type Comentario = { id: string; alvo: string; userId: string; nome: string; txt: string; t: number };
