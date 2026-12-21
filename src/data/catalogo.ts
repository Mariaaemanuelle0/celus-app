import type { Anuncio, Categoria, Curriculo, Editoria, Vaga } from './types';

export const CATEGORIAS: Record<Categoria, { nome: string; curto?: string; cor: string; subs: Record<string, string> }> = {
  // Cores das editorias do JOURNAL B. (Tech, Society, Business, Culture, News, Ideas, World).
  banheiro: { nome: 'Banheiro', cor: '#2F5BFF', subs: { banheiro: 'Banheiro', vestiario: 'Vestiário', ducha: 'Ducha' } },
  descanso: { nome: 'Descanso', cor: '#D94F8C', subs: { rede: 'Rede', cabine: 'Cabine' } },
  trabalho: { nome: 'Trabalho', cor: '#1F8A5B', subs: { sala: 'Sala de trabalho', wifi: 'Só Wi-Fi', computador: 'Computador com internet', reuniao: 'Sala de reunião' } },
  ficar: { nome: 'Ficar', cor: '#F08A24', subs: { suite: 'Suíte independente', casa: 'Casa inteira', camping: 'Camping', motorhome: 'Motorhome' } },
  eventos: { nome: 'Eventos', cor: '#E63B2E', subs: { ingressos: 'Ingressos à venda', festa: 'Espaço para eventos' } },
  imoveis: { nome: 'Imóveis', cor: '#C99A00', subs: { venda: 'Venda', aluguel: 'Aluguel' } },
  estacionamento: { nome: 'Estacionamento', curto: 'Estacionar', cor: '#7A756B', subs: { carro: 'Carro', moto: 'Moto', bike: 'Bicicleta' } },
  servicos: { nome: 'Freelancers', cor: '#139A9A', subs: { restaurante: 'Restaurante', evento: 'Eventos', pet: 'Pet', veiculo: 'Carro e moto', encomendas: 'Encomendas', reforma: 'Casa e reforma', limpeza: 'Limpeza', beleza: 'Beleza', bemestar: 'Saúde e bem-estar', cuidado: 'Cuidar de gente', aulas: 'Aulas', tecnologia: 'Tecnologia', transporte: 'Fretes e mudança', outros: 'Outros' } },
};

/** Profissões de cada nicho. Toda lista termina em "Outra": a pessoa escreve a dela. */
export const PROFISSOES: Record<string, Record<string, string>> = {
  restaurante: { garcom: 'Garçom', cozinheiro: 'Cozinheiro', chapeiro: 'Chapeiro', auxcozinha: 'Auxiliar de cozinha', pizzaiolo: 'Pizzaiolo', confeiteiro: 'Confeiteiro', churrasqueiro: 'Churrasqueiro', personalchef: 'Chef em casa', outro: 'Outra' },
  evento: { barman: 'Barman', fotografo: 'Fotógrafo', filmagem: 'Filmagem', dj: 'DJ', musico: 'Músico', recepcao: 'Recepcionista', seguranca: 'Segurança', decoracao: 'Decoração', animador: 'Animador infantil', buffet: 'Buffet e salgados', cerimonialista: 'Cerimonialista', florista: 'Florista', auxflorista: 'Auxiliar de florista', limpezaevento: 'Limpeza de evento', outro: 'Outra' },
  pet: { passeador: 'Passeador (dog walker)', petsitter: 'Pet sitter (cuida na sua casa)', hotelzinho: 'Hotelzinho e creche', tosador: 'Banho e tosa', adestrador: 'Adestrador', taxipet: 'Táxi pet', veterinario: 'Veterinário em casa', outro: 'Outra' },
  encomendas: { receber: 'Recebe por você (vizinho)', ponto: 'Ponto de retirada (comércio)', levar: 'Leva até você', outro: 'Outra' },
  veiculo: { guincho: 'Guincho', mecanico: 'Socorro mecânico', combustivel: 'SOS combustível', borracheiro: 'Borracheiro (troca de pneu)', bateria: 'Carga de bateria', chaveiro: 'Chaveiro automotivo', lavagem: 'Lavagem e estética', motorista: 'Motorista particular', outro: 'Outra' },
  reforma: { eletricista: 'Eletricista', encanador: 'Encanador', pintor: 'Pintor', pedreiro: 'Pedreiro', montador: 'Montador de móveis', marido: 'Marido de aluguel (pequenos reparos)', ar: 'Ar-condicionado', jardineiro: 'Jardineiro', chaveiro: 'Chaveiro', vidraceiro: 'Vidraceiro', serralheiro: 'Serralheiro', marceneiro: 'Marceneiro', gesseiro: 'Gesseiro', dedetizacao: 'Dedetização', outro: 'Outra' },
  limpeza: { diarista: 'Diarista', passadeira: 'Passadeira', posobra: 'Limpeza pós-obra', estofado: 'Limpeza de sofá e tapete', piscina: 'Limpeza de piscina', vidros: 'Limpeza de vidros e fachada', outro: 'Outra' },
  beleza: { manicure: 'Manicure e pedicure', cabeleireiro: 'Cabeleireiro', barbeiro: 'Barbeiro', maquiador: 'Maquiador', sobrancelha: 'Sobrancelha e cílios', depilacao: 'Depilação', trancista: 'Trancista', esteticista: 'Esteticista', outro: 'Outra' },
  bemestar: { massagista: 'Massagista', personal: 'Personal trainer', yoga: 'Yoga e pilates', fisioterapeuta: 'Fisioterapeuta', nutricionista: 'Nutricionista', psicologo: 'Psicólogo', outro: 'Outra' },
  cuidado: { baba: 'Babá', idosos: 'Cuidador de idosos', acompanhante: 'Acompanhante hospitalar', enfermeiro: 'Técnico de enfermagem', outro: 'Outra' },
  aulas: { reforco: 'Reforço escolar', idiomas: 'Idiomas', musica: 'Música', informatica: 'Informática', danca: 'Dança', natacao: 'Natação', outro: 'Outra' },
  tecnologia: { computador: 'Técnico de computador', celular: 'Conserto de celular', redes: 'Wi-Fi e redes', tv: 'Instalação de TV e antena', cameras: 'Câmeras e alarme', eletro: 'Conserto de eletrodoméstico', outro: 'Outra' },
  transporte: { frete: 'Frete e carreto', mudanca: 'Mudança', motoboy: 'Motoboy', outro: 'Outra' },
  outros: { outro: 'Outra' },
};

/** Palavras que as pessoas usam na busca e que levam à profissão (ex.: "unha" acha manicure). */
const SINONIMOS: Record<string, string> = {
  garcom: 'atendente', cozinheiro: 'comida cozinha', confeiteiro: 'bolo doce torta', personalchef: 'jantar cozinheiro',
  fotografo: 'foto fotos ensaio', filmagem: 'video', musico: 'banda voz violao', decoracao: 'balao baloes festa', animador: 'crianca recreacao palhaco', buffet: 'salgadinho comida festa',
  passeador: 'cachorro cao passear', petsitter: 'gato cachorro', hotelzinho: 'cachorro hospedagem', tosador: 'banho cachorro', veterinario: 'vacina bicho',
  guincho: 'reboque', mecanico: 'carro quebrou pane', borracheiro: 'pneu furado', bateria: 'chupeta', lavagem: 'lava jato polimento', motorista: 'carona',
  eletricista: 'tomada luz chuveiro disjuntor fiacao', encanador: 'vazamento cano pia privada esgoto', pintor: 'pintura parede', pedreiro: 'obra reforma muro', montador: 'movel guarda-roupa',
  marido: 'conserto reparo prateleira cortina', ar: 'climatizacao split', jardineiro: 'jardim grama poda', chaveiro: 'chave fechadura trancado', marceneiro: 'madeira movel',
  dedetizacao: 'barata cupim rato inseto',
  florista: 'flores flor arranjo buque casamento', auxflorista: 'flores flor arranjo ajudante', limpezaevento: 'faxina limpeza festa salao',
  diarista: 'faxina faxineira limpeza casa', passadeira: 'passar roupa', estofado: 'sofa tapete colchao higienizacao',
  manicure: 'unha unhas pe mao', cabeleireiro: 'cabelo corte escova', barbeiro: 'barba cabelo corte', maquiador: 'maquiagem make noiva', sobrancelha: 'cilios', trancista: 'tranca trancas box braids', esteticista: 'pele limpeza facial',
  massagista: 'massagem relaxante', personal: 'treino academia exercicio', fisioterapeuta: 'fisio dor coluna', psicologo: 'terapia',
  baba: 'crianca bebe filho', idosos: 'idoso vovo cuidadora', enfermeiro: 'curativo injecao',
  reforco: 'professor professora escola matematica', idiomas: 'ingles espanhol professor', musica: 'violao piano canto professor',
  computador: 'notebook pc formatar', celular: 'tela quebrada', redes: 'internet roteador', eletro: 'geladeira maquina de lavar microondas',
  frete: 'carreto transporte', mudanca: 'carreto', motoboy: 'entrega',
};

/** Nome da profissão ou do tipo do anúncio, como aparece para quem procura. */
export function nomeTipo(a: Anuncio): string {
  if (a.categoria === 'servicos' && a.profissao) {
    if (a.profissao === 'outro') return a.profissaoLivre?.trim() || CATEGORIAS.servicos.subs[a.subcategoria] || 'Serviço';
    return PROFISSOES[a.subcategoria]?.[a.profissao] ?? '';
  }
  return CATEGORIAS[a.categoria].subs[a.subcategoria] ?? '';
}

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Texto em que a busca procura: título, descrição, tipo, palavras-chave e jeitos comuns de pedir o serviço. */
function textoBusca(a: Anuncio): string {
  const extra = a.categoria === 'servicos' ? `${a.manualBonsModos} ${CATEGORIAS.servicos.subs[a.subcategoria] ?? ''} ${SINONIMOS[a.profissao ?? ''] ?? ''}` : '';
  return semAcento(`${a.titulo} ${a.descricao} ${a.bairro} ${nomeTipo(a)} ${CATEGORIAS[a.categoria].nome} ${(a.palavras ?? []).join(' ')} ${extra}`);
}

/** O que a busca lê do currículo de quem anuncia (só quando está visível). */
export function textoCurriculo(c?: Curriculo): string {
  if (!c?.publico) return '';
  return `${c.titulo} ${c.habilidades.join(' ')} ${c.experiencias.map((e) => e.cargo).join(' ')} ${c.formacao.map((f) => f.curso).join(' ')}`;
}

/** Acha quando todas as palavras digitadas aparecem, em qualquer ordem ("eletricista chuveiro"). */
export function combina(a: Anuncio, termo: string, extra = ''): boolean {
  const palavras = semAcento(termo).split(/\s+/).filter((p) => p.length > 1);
  if (!palavras.length) return true;
  const txt = textoBusca(a) + ' ' + semAcento(extra);
  return palavras.every((p) => txt.includes(p) || (p.length > 3 && p.endsWith('s') && txt.includes(p.slice(0, -1))));
}

/** Transforma "faxina, passar roupa; organizar armário" em palavras-chave limpas (até `max`). */
export function lerPalavras(txt: string, max = 10): string[] {
  const vistas = new Set<string>();
  return txt.split(/[,;\n]/).map((p) => p.trim().replace(/\s+/g, ' ').slice(0, 30)).filter((p) => {
    const k = semAcento(p);
    if (p.length < 2 || vistas.has(k)) return false;
    vistas.add(k);
    return true;
  }).slice(0, max);
}

export const COMODIDADES: Record<string, string> = {
  ar: 'Ar-condicionado', ventilador: 'Ventilador', wifi: 'Wi-Fi', tomada: 'Tomada',
  banheiro: 'Banheiro no local', acessivel: 'Acessível', estacionamento: 'Estacionamento',
  coberta: 'Coberta', monitorada: 'Monitorada 24h',
  chuveiro: 'Chuveiro', churrasqueira: 'Churrasqueira', sombra: 'Sombra', pet: 'Aceita pet',
};

export const ACESSO = { fechadura: 'Fechadura digital', portaria: 'Portaria do prédio', responsavel: 'Responsável local', presencial: 'Presencial' } as const;

export const ORDEM_CATEGORIAS: Categoria[] = ['servicos', 'banheiro', 'descanso', 'trabalho', 'ficar', 'eventos', 'imoveis', 'estacionamento'];

/* ---------- Vagas ---------- */
/** Empregos fixos: o botão ao lado de Freelancers no mapa. */
export const EMPREGOS = { nome: 'Empregos', cor: '#5A3FC0' };
export const REGIMES: Record<string, string> = { clt: 'CLT', pj: 'PJ', estagio: 'Estágio', temporario: 'Temporário' };
export const UNIDADES_VAGA: Record<string, string> = { hora: 'por hora', dia: 'por dia', servico: 'pelo serviço', mes: 'por mês' };

/** Profissão da vaga, como aparece para quem procura. */
export function nomeVaga(v: Vaga): string {
  if (v.profissao === 'outro') return v.profissaoLivre?.trim() || CATEGORIAS.servicos.subs[v.nicho] || 'Vaga';
  return PROFISSOES[v.nicho]?.[v.profissao] ?? CATEGORIAS.servicos.subs[v.nicho] ?? 'Vaga';
}

/** Pagamento curto: "R$ 25/h", "R$ 2.100/mês" ou "A combinar". */
export function pagamentoVaga(v: Vaga, curto = false): string {
  if (!v.pagamento) return 'A combinar';
  const n = v.pagamento >= 1000 && curto ? `R$ ${(v.pagamento / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${v.pagamento.toLocaleString('pt-BR')}`;
  const u = { hora: '/h', dia: '/dia', servico: '', mes: '/mês' }[v.unidade];
  return n + u;
}

/** Busca por palavra também nas vagas (todas as palavras precisam aparecer). */
export function combinaVaga(v: Vaga, termo: string): boolean {
  const palavras = semAcento(termo).split(/\s+/).filter((p) => p.length > 1);
  if (!palavras.length) return true;
  const txt = semAcento(`${v.titulo} ${v.descricao} ${v.contratante} ${v.bairro} ${nomeVaga(v)} ${CATEGORIAS.servicos.subs[v.nicho] ?? ''} ${SINONIMOS[v.profissao] ?? ''} ${v.tipo === 'fixa' ? 'emprego vaga fixa ' + (REGIMES[v.regime ?? ''] ?? '') : 'freela freelancer bico'}`);
  return palavras.every((p) => txt.includes(p) || (p.length > 3 && p.endsWith('s') && txt.includes(p.slice(0, -1))));
}

/* ---------- Edição viva ---------- */
/** Editorias do JOURNAL B., com a cor de cada uma (as mesmas do site). */
export const EDITORIAS: Record<Editoria, { nome: string; sobre: string; cor: string }> = {
  news: { nome: 'News', sobre: 'Cidade e serviço', cor: '#E63B2E' },
  business: { nome: 'Business', sobre: 'Trabalho e dinheiro', cor: '#1F8A5B' },
  culture: { nome: 'Culture', sobre: 'Arte, música e rolês', cor: '#F08A24' },
  tech: { nome: 'Tech', sobre: 'Tecnologia', cor: '#2F5BFF' },
  society: { nome: 'Society', sobre: 'Gente e comportamento', cor: '#D94F8C' },
  ideas: { nome: 'Ideas', sobre: 'Opinião e ideias', cor: '#C99A00' },
  world: { nome: 'World', sobre: 'Fora daqui', cor: '#139A9A' },
};
export const TIPOS_CONTRIBUICAO: Record<string, { nome: string; dica: string }> = {
  info: { nome: 'Informação nova', dica: 'Um dado, horário ou fato que a matéria ainda não tem.' },
  relato: { nome: 'Eu vi', dica: 'O que você viu ou viveu ali, com suas palavras.' },
  correcao: { nome: 'Correção', dica: 'Algo na matéria que não confere.' },
  pergunta: { nome: 'Pergunta', dica: 'O que você quer que a redação apure.' },
};
