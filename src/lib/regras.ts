// Regras de negócio do Journal B (ver docs/DECISOES.md)
import type { Anuncio, Reserva } from '../data/types';
import type { Ponto } from './geo';

export const COMISSAO = 0.15;
export const COMISSAO_REDUZIDA = 0.13;
/** Ingressos (proposta): quem compra paga 10% de taxa de serviço; o organizador recebe o valor do ingresso inteiro. */
export const TAXA_INGRESSO = 0.1;
export const MAX_INGRESSOS_COMPRA = 6;
/** Referência combinada: 1 bês vale R$ 1 como parâmetro de valor (não é troca por dinheiro). */
export const CELUS_EM_REAIS = 1;
export const JORNADA_H = 12;
export const PAUSA_H = 6;
export const LIMITE_SEM_SUPERVISAO = 5;
const DIA = 86_400_000;
export const TAXA_HORA = 0.5;
export const TAXA_SERVICO = 2;
export const CARENCIA_MIN = 5;
export const AVISO_MIN = 20;
export const STORY_MS = 3 * 3600_000;
export const CHAT_MS = 10 * 60_000;
export const SEMAFORO_DIAS = 30;
export const MIN_MARCACOES = 3;
export const IDADE_MINIMA = 18;

export function idade(nascimento: string, hoje = new Date()): number {
  const [a, m, d] = nascimento.split('-').map(Number);
  let anos = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) anos--;
  return anos;
}

export const precoHora = (a: Anuncio) => (a.pacotes?.length ? a.pacotes[0].preco / a.pacotes[0].horas : 0);

/** Situação do uso de um espaço por hora: tempo contratado, excedente, multa com carência e teto. */
export function cobranca(r: Reserva, a: Anuncio, agora = Date.now()) {
  const ph = precoHora(a) * r.pessoas;
  const contratadoMin = (r.pacote?.horas ?? 0) * 60 + r.extensoes * 60;
  const inicio = r.usoInicio ?? r.inicio;
  const usadoMin = Math.max(0, (agora - inicio) / 60_000 + r.minutosTeste);
  const excedente = Math.max(0, usadoMin - contratadoMin);
  const cobravel = Math.max(0, excedente - CARENCIA_MIN);
  const teto = 2 * ph;
  const bruta = cobravel * (ph / 60);
  const multa = Math.min(bruta, teto);
  const subtotal = (r.pacote?.preco ?? 0) * r.pessoas + r.extensoes * ph + r.extras.reduce((s, e) => s + e.preco, 0) + multa;
  return { contratadoMin, usadoMin, restanteMin: contratadoMin - usadoMin, excedente, cobravel, multa, teto, bateuTeto: cobravel > 0 && bruta >= teto, subtotal, total: subtotal + r.taxaUsuario };
}

/** Reembolso ao cancelar (proposta a validar): hora e serviço grátis até o início; diária grátis até 48 h antes, depois 50%. */
export function reembolso(r: Reserva, agora = Date.now()): { valor: number; regra: string } {
  if (r.tipo === 'ingresso') {
    const dentro7 = agora - r.criadoEm <= 7 * DIA, longe = r.inicio - agora >= 48 * 3600_000;
    if (r.ingressos?.some((i) => i.usadoEm)) return { valor: 0, regra: 'Algum ingresso desta compra já foi usado.' };
    return dentro7 && longe ? { valor: r.total, regra: 'Até 7 dias depois da compra e com mais de 48 h para o evento, devolvemos tudo.' }
      : { valor: 0, regra: 'Passou o prazo de cancelamento (7 dias da compra ou 48 h antes do evento). Se o organizador cancelar o evento, você recebe tudo de volta.' };
  }
  if (r.tipo === 'diaria') {
    const horas = (r.inicio - agora) / 3600_000;
    return horas >= 48 ? { valor: r.total, regra: 'Cancelamento grátis até 48 h antes do check-in.' } : { valor: r.total / 2, regra: 'Menos de 48 h antes do check-in: devolvemos 50%.' };
  }
  return agora < r.inicio || r.status === 'confirmada' || r.status === 'solicitado'
    ? { valor: r.total, regra: 'Antes de começar, o cancelamento é grátis.' }
    : { valor: 0, regra: 'Depois de começar, não há reembolso.' };
}

/** Taxa fixa de quem usa: R$ 0,50 por hora em espaço, R$ 2 por chamado; Ficar e Eventos sem taxa (preço final). */
export const taxaUsuarioDe = (a: Anuncio, tipo: Reserva['tipo']) =>
  tipo === 'servico' ? TAXA_SERVICO : a.categoria === 'ficar' || a.categoria === 'eventos' ? 0 : TAXA_HORA;

export const comissaoDe = (r: Reserva) => r.comissao ?? COMISSAO;
/** O que fica para quem ofereceu. Reembolso dado depois de um relato sai daqui (reserva concluída). */
export const parteAnfitriao = (r: Reserva) => Math.max(0, r.subtotal * (1 - comissaoDe(r)) - (r.status === 'cancelada' ? 0 : r.reembolso ?? 0));

/** Quando o dinheiro do anfitrião é liberado: hora e serviço D+1 depois do uso; estadia 24 h após o check-in. */
export function repasse(r: Reserva, agora = Date.now()): { estado: 'retido' | 'agendado' | 'liberado' | 'nenhum'; quando?: number } {
  if (r.status === 'cancelada' || r.status === 'recusado' || r.status === 'solicitado') return { estado: 'nenhum' };
  if (r.tipo === 'ingresso') {
    const quando = (r.fimEvento ?? r.inicio) + DIA;
    return { estado: agora >= quando ? 'liberado' : agora >= (r.fimEvento ?? r.inicio) ? 'agendado' : 'retido', quando };
  }
  if (r.tipo === 'diaria') {
    const quando = r.inicio + DIA;
    if (r.status !== 'concluida' && agora < r.inicio) return { estado: 'retido' };
    return { estado: agora >= quando ? 'liberado' : 'agendado', quando };
  }
  if (r.status !== 'concluida' || !r.fim) return { estado: 'retido' };
  const quando = r.fim + DIA;
  return { estado: agora >= quando ? 'liberado' : 'agendado', quando };
}

/** Jornada do profissional freelancer: até 12 h seguidas disponível, depois 6 h de pausa. */
export function jornada(a: Pick<Anuncio, 'donoId' | 'disponivelDesde' | 'pausaAte'>, agora = Date.now()): { disponivel: boolean; restanteMin: number; pausaMin: number } {
  if (a.donoId === 'celus-demo') return { disponivel: true, restanteMin: JORNADA_H * 60, pausaMin: 0 };
  if (a.disponivelDesde) {
    const fim = a.disponivelDesde + JORNADA_H * 3600_000;
    if (agora < fim) return { disponivel: true, restanteMin: (fim - agora) / 60_000, pausaMin: 0 };
    const pausaAte = fim + PAUSA_H * 3600_000;
    return { disponivel: false, restanteMin: 0, pausaMin: Math.max(0, (pausaAte - agora) / 60_000) };
  }
  return { disponivel: false, restanteMin: 0, pausaMin: a.pausaAte && agora < a.pausaAte ? (a.pausaAte - agora) / 60_000 : 0 };
}

/** Catraca livre: só conta quando ninguém do local acompanha a entrada. */
export const precisaSupervisao = (a: Anuncio) => a.tipoAcesso === 'fechadura' || a.tipoAcesso === 'responsavel' || a.tipoAcesso === 'portaria';
export const bloqueadoPorConferencia = (a: Anuncio) => precisaSupervisao(a) && (a.semSupervisao ?? 0) >= LIMITE_SEM_SUPERVISAO;

/** Moderação do chat aberto. */
const BLOQ = ['idiota', 'burro', 'porra', 'caralho', 'merda', 'puta', 'otario', 'otário', 'vagabund', 'viado', 'arrombad'];
export function moderar(txt: string): string | null {
  const t = txt.toLowerCase();
  if (BLOQ.some((w) => t.includes(w))) return 'Mensagem bloqueada: linguagem ofensiva.';
  if (/(\d[\s.-]?){8,}/.test(t)) return 'Por segurança, não compartilhe telefone no chat aberto.';
  if (/(https?:\/\/|www\.|\.com\b|\.br\b|@\w+\.\w+)/.test(t)) return 'Por segurança, links e e-mails não são permitidos no chat aberto.';
  if (/(por fora|chave pix|meu pix|pix direto|maquininha)/.test(t)) return 'No Journal B, pagamento só pelo app. Combinar pagamento por fora não é permitido.';
  return null;
}

/** Grade geográfica: semáforo em células de ~800 m, chat em quadrantes de ~2 km. */
const KM_LAT = 1 / 110.574;
export function celula(p: Ponto, km: number): string {
  const dLat = km * KM_LAT;
  const dLng = km / (111.32 * Math.cos((p.lat * Math.PI) / 180));
  return `${Math.floor(p.lat / dLat)}_${Math.floor(p.lng / dLng)}`;
}
export const celulaSemaforo = (p: Ponto) => celula(p, 0.8);
export const quadranteChat = (p: Ponto) => celula(p, 2);

export const SLOTS: Record<string, string> = { madrugada: 'Madrugada', manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
export function slotDe(t = new Date()): string {
  const h = t.getHours();
  return h < 6 ? 'madrugada' : h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite';
}

/** Ganhos de bês. limite = por dia; unico = uma vez por conta; mensal = uma vez por mês. */
export type Ganho = { chave: string; txt: string; v: number; limite?: number; unico?: boolean; mensal?: boolean; semanal?: boolean };
export const GANHOS: Ganho[] = [
  { chave: 'boasvindas', txt: 'Criar a conta', v: 100, unico: true },
  { chave: 'perfil', txt: 'Completar o perfil (selfie, identidade verificada e bio)', v: 50, unico: true },
  { chave: 'adesao', txt: 'Ter seu comércio, espaço ou academia aprovado no Journal B', v: 100, unico: true },
  { chave: 'feira', txt: 'Anunciar um item na Feira do Rolo', v: 5, limite: 3 },
  { chave: 'semaforo', txt: 'Marcar a sensação de segurança no mapa', v: 2, limite: 5 },
  { chave: 'reserva', txt: 'Usar espaços e serviços, a cada R$ 10', v: 1 },
  { chave: 'treino', txt: 'Treinar num parceiro de saúde (QR da recepção)', v: 5, limite: 1 },
  { chave: 'semana3', txt: 'Treinar 3 dias na mesma semana', v: 15, semanal: true },
  { chave: 'mes12', txt: 'Treinar 12 dias no mês', v: 40, mensal: true },
  { chave: 'evento', txt: 'Ir a um evento (ingresso conferido na entrada)', v: 10, limite: 3 },
  { chave: 'encontro', txt: 'Ir a um encontro de comunidade', v: 5, limite: 3 },
  { chave: 'organizar', txt: 'Criar eventos e encontros, por pessoa presente', v: 2, limite: 50 },
  { chave: 'avaliar', txt: 'Avaliar um lugar depois de usar', v: 10, limite: 5 },
  { chave: 'aval5', txt: 'Ser avaliado com 5 estrelas', v: 20 },
  { chave: 'aval4', txt: 'Ser avaliado com 4 estrelas', v: 10 },
  { chave: 'boanota', txt: 'Manter nota 4,5 ou mais (com 3 avaliações ou mais)', v: 30, mensal: true },
  { chave: 'story', txt: 'Postar story no local', v: 5, limite: 3 },
  { chave: 'compartilhar', txt: 'Divulgar o Journal B no Instagram ou onde quiser', v: 3, limite: 3 },
  { chave: 'convite', txt: 'Amigo que entrou pelo seu link e verificou a identidade', v: 50 },
  { chave: 'curtida', txt: 'Receber curtida no story', v: 1, limite: 20 },
  { chave: 'colmeia', txt: 'Contribuir com uma matéria na colmeia', v: 2, limite: 5 },
  { chave: 'incorporada', txt: 'Ter sua contribuição incorporada a uma matéria', v: 20 },
];
/** Na Feira do Rolo nada sai de graça: o menor valor é 5 bês. */
export const FEIRA_MIN = 5;
export const FEIRA_MAX = 5000;

/** Pagamento só pelo app, antecipado, por cartão ou Pix. Nunca em dinheiro, maquininha ou Pix direto ao anfitrião. */
const POR_FORA = /(em dinheiro|dinheiro vivo|aceito dinheiro|maquininha|maquina de cart|m[aá]quina de cart|pague? (no|na hora|no local|na entrada)|pagamento (no|na) (local|hora|entrada)|por fora|chave pix|meu pix|pix direto)/i;
export const pedePagamentoPorFora = (txt: string) => POR_FORA.test(txt);

/* ---------- Saúde ---------- */
export const TIPOS_SAUDE: Record<import('../data/types').TipoSaude, string> = { academia: 'Academia', estudio: 'Estúdio (pilates, yoga, dança)', box: 'Box de treino funcional', piscina: 'Natação', quadra: 'Quadra e esportes', luta: 'Lutas', outro: 'Outro' };
/** O QR da recepção muda a cada 30 s; aceitamos o código atual e o anterior. */
export const JANELA_QR_S = 30;
/** Distância máxima entre a pessoa e o local na hora do check-in. */
export const RAIO_CHECKIN_M = 200;
/** Código de 6 dígitos do QR para uma janela de tempo (no app real, gerado e conferido pelo servidor). */
export function codigoQR(segredo: string, janela: number): string {
  let h = 2166136261;
  for (const ch of `${segredo}:${janela}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return String((h >>> 0) % 1_000_000).padStart(6, '0');
}
export const janelaAtual = (agora = Date.now()) => Math.floor(agora / (JANELA_QR_S * 1000));
/** Chave da semana: a data da segunda-feira (AAAA-MM-DD). */
export function chaveSemana(t = Date.now()): string {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return diaLocal(d.getTime());
}
export const diaLocal = (t: number) => new Date(t).toLocaleDateString('sv-SE');

/* ---------- Ranking ---------- */
export type Periodo = 'semana' | 'mes' | 'ano';
export const PERIODOS: Record<Periodo, string> = { semana: 'Semana', mes: 'Mês', ano: 'Ano' };
/** Prêmio em bês para o 1º, 2º e 3º lugar de cada ranking (pessoas e comércios), pago pelo Journal B quando o período fecha. Proposta. */
export const PREMIOS_RANKING: Record<Periodo, [number, number, number]> = { semana: [50, 30, 20], mes: [200, 100, 50], ano: [1000, 500, 250] };

/** Início do período que contém t, e início do seguinte. */
export function periodoDe(p: Periodo, t = Date.now()): { ini: number; fim: number; chave: string } {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  if (p === 'semana') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (p === 'mes') d.setDate(1);
  if (p === 'ano') d.setMonth(0, 1);
  const ini = d.getTime();
  const f = new Date(d);
  if (p === 'semana') f.setDate(f.getDate() + 7);
  if (p === 'mes') f.setMonth(f.getMonth() + 1);
  if (p === 'ano') f.setFullYear(f.getFullYear() + 1);
  return { ini, fim: f.getTime(), chave: `${p}:${diaLocal(ini)}` };
}
/** O período que acabou de fechar (o da coroação). */
export const periodoAnterior = (p: Periodo, t = Date.now()) => periodoDe(p, periodoDe(p, t).ini - 1);

/* ---------- Loteria do Mar (como a Mega-Sena, com elementos do mar) ---------- */
export const NOME_LOTERIA = 'Loteria do Mar';
export const ELEMENTOS_MAR = [
  { id: 'polvo', nome: 'Polvo', e: '🐙' }, { id: 'tubarao', nome: 'Tubarão', e: '🦈' }, { id: 'golfinho', nome: 'Golfinho', e: '🐬' },
  { id: 'baleia', nome: 'Baleia', e: '🐋' }, { id: 'jubarte', nome: 'Jubarte', e: '🐳' }, { id: 'tartaruga', nome: 'Tartaruga', e: '🐢' },
  { id: 'caranguejo', nome: 'Caranguejo', e: '🦀' }, { id: 'lula', nome: 'Lula', e: '🦑' }, { id: 'palhaco', nome: 'Peixe-palhaço', e: '🐠' },
  { id: 'sardinha', nome: 'Sardinha', e: '🐟' }, { id: 'baiacu', nome: 'Baiacu', e: '🐡' }, { id: 'lagosta', nome: 'Lagosta', e: '🦞' },
  { id: 'foca', nome: 'Foca', e: '🦭' }, { id: 'camarao', nome: 'Camarão', e: '🦐' }, { id: 'ostra', nome: 'Ostra', e: '🦪' },
  { id: 'concha', nome: 'Concha', e: '🐚' }, { id: 'pinguim', nome: 'Pinguim', e: '🐧' }, { id: 'lontra', nome: 'Lontra', e: '🦦' },
  { id: 'sereia', nome: 'Sereia', e: '🧜‍♀️' }, { id: 'ancora', nome: 'Âncora', e: '⚓' }, { id: 'onda', nome: 'Onda', e: '🌊' },
  { id: 'veleiro', nome: 'Veleiro', e: '⛵' }, { id: 'navio', nome: 'Navio', e: '🚢' }, { id: 'ilha', nome: 'Ilha', e: '🏝️' },
  { id: 'coqueiro', nome: 'Coqueiro', e: '🌴' }, { id: 'tridente', nome: 'Tridente', e: '🔱' }, { id: 'bussola', nome: 'Bússola', e: '🧭' },
  { id: 'redemoinho', nome: 'Redemoinho', e: '🌀' }, { id: 'surfista', nome: 'Surfista', e: '🏄' }, { id: 'lua', nome: 'Lua cheia', e: '🌕' },
] as const;
export const elementoMar = (id: string) => ELEMENTOS_MAR.find((x) => x.id === id) ?? ELEMENTOS_MAR[0];
/** Escolhe 3, saem 3. Prêmio principal para quem acerta os 3 (1 em 4.060). */
export const LOT_ESCOLHE = 3;
/** Terça, quinta e sábado às 20 h. As apostas fecham 5 minutos antes. */
export const LOT_DIAS = [2, 4, 6];
export const LOT_HORA = 20;
export const LOT_FECHA_MIN = 5;
/** Duração da apresentação ao vivo e o segundo em que cada elemento sai. */
export const LOT_SHOW_S = 60;
export const LOT_REVELA_S = [12, 28, 44];
export const LOT_BILHETE = 10;
export const LOT_POR_CONCURSO = 5;
/** Parte de cada bilhete que vai para o prêmio principal; o resto fica com o Journal B. */
export const LOT_PARA_PREMIO = 0.7;
/** Prêmio inicial de um ciclo e quanto o Journal B coloca em todo concurso. */
export const LOT_INICIAL = 1000;
export const LOT_APORTE = 200;
/** Quem acerta 2 recebe um valor fixo, pago pelo Journal B. */
export const LOT_PREMIO_2 = 20;

const diaDe = (t: number) => diaLocal(t);
export const quandoConcurso = (dia: string) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, LOT_HORA).getTime(); };
export const fechaConcurso = (dia: string) => quandoConcurso(dia) - LOT_FECHA_MIN * 60_000;

/** Próximo concurso que ainda aceita apostas (pula os já apurados, como num sorteio adiantado no teste). */
export function proximoConcurso(t = Date.now(), ultimoApurado = ''): { dia: string; quando: number; fecha: number } {
  const d = new Date(t); d.setHours(12, 0, 0, 0);
  for (let i = 0; i < 14; i++, d.setDate(d.getDate() + 1)) {
    const dia = diaDe(d.getTime());
    if (LOT_DIAS.includes(d.getDay()) && fechaConcurso(dia) > t && dia > ultimoApurado) return { dia, quando: quandoConcurso(dia), fecha: fechaConcurso(dia) };
  }
  throw new Error('sem concurso');
}
/** Concursos (dias) entre dois dias, exclusivo no início e inclusivo no fim. */
export function concursosEntre(depois: string, ate: string): string[] {
  const [a, m, dd] = depois.split('-').map(Number); const d = new Date(a, m - 1, dd, 12); const r: string[] = [];
  for (d.setDate(d.getDate() + 1); diaDe(d.getTime()) <= ate; d.setDate(d.getDate() + 1)) if (LOT_DIAS.includes(d.getDay())) r.push(diaDe(d.getTime()));
  return r;
}
/** Número do concurso, contado desde o primeiro de 2026. */
export const numeroConcurso = (dia: string) => concursosEntre('2025-12-31', dia).length;
/** Os 3 elementos que saem num concurso. No modo demonstração saem de uma conta fixa; no app real, o servidor sorteia e transmite. */
export function resultadoConcurso(dia: string): string[] {
  const saiu: string[] = [];
  for (let k = 0; saiu.length < LOT_ESCOLHE; k++) {
    const e = ELEMENTOS_MAR[Number(codigoQR('loteria-do-mar:' + dia, k)) % ELEMENTOS_MAR.length].id;
    if (!saiu.includes(e)) saiu.push(e);
  }
  return saiu;
}
export const acertos = (escolha: string[], saiu: string[]) => escolha.filter((x) => saiu.includes(x)).length;

/* ---------- Buscar amizade ---------- */
/** Sem resposta em 1 minuto, a sugestão (ou o match sem conversa) some e a busca segue. */
export const AMIZADE_ESPERA_S = 60;
/** Depois que a conversa começa, 2 minutos sem mensagem e ela cai. Nada fica salvo. */
export const CONVERSA_PARADA_S = 120;
export const RAIOS_AMIZADE = [1, 3, 5, 10];
export const PREFS_AMIZADE_PADRAO: import('../data/types').PrefsAmizade = { mostrar: 'todos', idadeMin: 18, idadeMax: 60, raioKm: 3 };
export const SEXOS: Record<import('../data/types').Sexo, string> = { mulher: 'Mulher', homem: 'Homem', outro: 'Prefiro não dizer / outro' };
/** Distância mostrada sempre arredondada: nunca revela o ponto exato da pessoa. */
export const distanciaAprox = (km: number) => (km < 0.5 ? 'a menos de 500 m' : km < 1 ? 'a menos de 1 km' : `a uns ${Math.round(km)} km`);

/* ---------- Quantidade nos serviços ---------- */
/** Serviços cobrados por hora ou por dia perguntam a quantidade; os outros contam 1 (visita, passeio, atendimento). */
export function quantidadeServico(unidade?: string): { pergunta: string; opcoes: number[]; txt: (n: number) => string; ms: number } | null {
  if (unidade === '/h') return { pergunta: 'Por quantas horas?', opcoes: [1, 2, 3, 4, 5, 6, 8], txt: (n) => `${n} h`, ms: 3600_000 };
  if (unidade === '/dia') return { pergunta: 'Por quantos dias?', opcoes: [1, 2, 3, 4, 5, 6, 7, 10, 14], txt: (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`, ms: 86_400_000 };
  return null;
}
