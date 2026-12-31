// Minha agenda: junta num só lugar tudo o que a pessoa tem marcado, de quem anuncia e de quem usa.
import type { Anuncio, Candidatura, Compromisso, Reserva, Usuario, Vaga } from '../data/types';
import { fimPrevisto } from '../store/acoes';
import { parteAnfitriao } from './regras';

export type TipoItem = 'recebida' | 'minha' | 'evento' | 'pessoal' | 'fechado';
export type ItemMeuDia = {
  id: string; tipo: TipoItem; titulo: string; sub: string; inicio: number; fim: number;
  anuncioId?: string; diaInteiro?: boolean; estadia?: boolean; link?: string; compromisso?: Compromisso;
  /** Primeiro nome do cliente, para a barra do calendário. */
  quem?: string;
  /** O que a pessoa recebe, já sem a comissão. */
  valor?: number;
  /** A pessoa precisa estar lá: dois destes ao mesmo tempo são choque de horário. */
  presenca?: boolean;
};

export const inicioDia = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const somarDias = (t: number, n: number) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
export const inicioSemana = (t: number) => somarDias(inicioDia(t), -new Date(t).getDay());
export const horaMin = (t: number) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
/** AAAA-MM-DD no horário do aparelho, para os campos de data. */
export const diaInput = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const deInput = (dia: string, hora = '00:00') => new Date(`${dia}T${hora}`).getTime();

export function itensDaAgenda(uid: string, anuncios: Anuncio[], reservas: Reserva[], compromissos: Compromisso[], usuarios: Record<string, Usuario>, vagas: Vaga[] = [], candidaturas: Candidatura[] = []): ItemMeuDia[] {
  const por = new Map(anuncios.map((a) => [a.id, a]));
  const itens: ItemMeuDia[] = [];

  for (const r of reservas) {
    const a = por.get(r.anuncioId);
    if (!a || r.status === 'cancelada' || r.status === 'recusado') continue;
    const dono = a.donoId === uid;
    if (!dono && r.userId !== uid) continue;
    if (dono && r.tipo === 'ingresso') continue; // o evento já aparece uma vez, com o total de vendidos
    const base = { id: r.id, anuncioId: a.id, titulo: a.titulo, inicio: r.inicio, fim: r.fimEvento ?? fimPrevisto(r, a), estadia: r.tipo === 'diaria' };
    if (dono) {
      const nome = usuarios[r.userId]?.nome.split(' ')[0] ?? 'Cliente';
      const pessoas = r.pessoas > 1 ? `, ${r.pessoas} pessoas` : '';
      const sub = r.status === 'solicitado' ? `Chamado de ${nome}. Falta aceitar` : r.status === 'concluida' ? `${nome}${pessoas}. Concluída` : `${r.tipo === 'servico' ? 'Serviço para' : 'Reserva de'} ${nome}${pessoas}`;
      itens.push({ ...base, tipo: 'recebida', quem: nome, sub, link: '/renda', valor: parteAnfitriao(r), presenca: r.tipo === 'servico' });
    } else {
      itens.push({ ...base, tipo: 'minha', sub: `Você reservou, ${a.bairro}`, link: r.status === 'em_uso' ? `/uso/${r.id}` : `/reserva/${r.id}`, presenca: r.tipo === 'hora' || r.tipo === 'ingresso' });
    }
  }

  for (const a of anuncios) {
    if (a.donoId !== uid) continue;
    if (a.evento && !a.evento.cancelado && a.status !== 'recusado') {
      const n = (a.lotes ?? []).reduce((s, l) => s + l.vendidos, 0);
      itens.push({ id: `ev-${a.id}`, anuncioId: a.id, tipo: 'evento', titulo: a.titulo, sub: `Seu evento, ${n} ingresso${n === 1 ? '' : 's'} vendido${n === 1 ? '' : 's'}`, inicio: a.evento.inicio, fim: a.evento.fim, link: `/renda/portaria/${a.id}`, presenca: true });
    }
    for (const b of a.agenda.bloqueios) {
      const t = deInput(b);
      itens.push({ id: `bl-${a.id}-${b}`, anuncioId: a.id, tipo: 'fechado', titulo: a.titulo, sub: 'Fechado para reservas', inicio: t, fim: somarDias(t, 1), diaInteiro: true, link: `/renda/agenda/${a.id}` });
    }
  }

  // Freelas que a pessoa pegou, com dia e hora.
  for (const c of candidaturas) {
    const v = c.userId === uid && c.status === 'escolhida' ? vagas.find((x) => x.id === c.vagaId) : undefined;
    if (v?.inicio && v.fim) itens.push({ id: c.id, tipo: 'recebida', titulo: v.titulo, quem: v.titulo, sub: `Freela para ${v.contratante}`, inicio: v.inicio, fim: v.fim, link: `/vaga/${v.id}`, presenca: true });
  }

  for (const c of compromissos) {
    if (c.userId !== uid) continue;
    const fecha = c.anuncioId ? por.get(c.anuncioId) : undefined;
    itens.push({ id: c.id, anuncioId: c.anuncioId, tipo: 'pessoal', titulo: c.titulo, sub: [c.nota, fecha && `Fecha ${fecha.titulo}`].filter(Boolean).join('. ') || 'Compromisso seu', inicio: c.inicio, fim: c.fim, diaInteiro: c.diaInteiro, compromisso: c, presenca: !c.diaInteiro });
  }

  return itens.sort((x, y) => x.inicio - y.inicio);
}

export const itensDoDia = (itens: ItemMeuDia[], dia: number) => { const fim = somarDias(dia, 1); return itens.filter((i) => i.inicio < fim && i.fim > dia); };

/** Itens que se sobrepõem a outro em que a pessoa também precisa estar. */
export function choques(itens: ItemMeuDia[]): Set<string> {
  const p = itens.filter((i) => i.presenca);
  return new Set(p.filter((i) => p.some((o) => o !== i && o.inicio < i.fim && o.fim > i.inicio)).map((i) => i.id));
}

/** Como o horário aparece naquele dia. Estadia e virada de noite ocupam mais de um dia. */
export function horarioNoDia(i: ItemMeuDia, dia: number): [string, string] {
  if (i.diaInteiro) return ['Dia', 'todo'];
  const comeca = i.inicio >= dia, termina = i.fim <= somarDias(dia, 1);
  if (i.estadia) return comeca ? [horaMin(i.inicio), 'entrada'] : termina ? [horaMin(i.fim), 'saída'] : ['Dia', 'ocupado'];
  if (!comeca) return termina ? ['até', horaMin(i.fim)] : ['Dia', 'todo'];
  return [horaMin(i.inicio), horaMin(i.fim)];
}

/* ---------- Calendário do mês ---------- */
export type EstadoDia = 'livre' | 'parcial' | 'alugado' | 'fechado';

/** Como está um espaço num dia. Em diárias, conta a noite; por hora, quanto do horário aberto já foi. */
export function estadoDoDia(a: Anuncio, dia: number, reservas: Reserva[], compromissos: Compromisso[]): EstadoDia {
  if (a.agenda.bloqueios.includes(diaInput(dia))) return 'fechado';
  const h = a.tipoPreco === 'pacote' ? a.agenda.dias[new Date(dia).getDay()] : [0, 1440];
  if (!h || h[1] <= h[0]) return 'fechado';
  const abre = dia + h[0] * 60_000, fecha = dia + h[1] * 60_000;
  const parte = (ini: number, fim: number) => Math.max(0, Math.min(fim, fecha) - Math.max(ini, abre)) / (fecha - abre);
  const fechado = compromissos.reduce((s, c) => s + (c.anuncioId === a.id ? parte(c.inicio, c.fim) : 0), 0);
  if (fechado > 0.99) return 'fechado';
  let uso = fechado;
  for (const r of reservas) {
    if (r.anuncioId !== a.id || r.status === 'cancelada' || r.status === 'recusado') continue;
    const fim = fimPrevisto(r, a);
    const vagas = a.porPessoa ? r.pessoas / Math.max(1, a.capacidade) : 1;
    uso += vagas * (r.tipo === 'diaria' ? Number(inicioDia(r.inicio) <= dia && dia < inicioDia(fim)) : parte(r.inicio, fim));
  }
  return uso > 0.99 ? 'alugado' : uso > 0 ? 'parcial' : 'livre';
}

export const inicioMes = (t: number) => { const d = new Date(inicioDia(t)); d.setDate(1); return d.getTime(); };
export const somarMeses = (t: number, n: number) => { const d = new Date(inicioMes(t)); d.setMonth(d.getMonth() + n); return d.getTime(); };
/** Semanas do mês (domingo a sábado), com os dias vizinhos que completam a primeira e a última. */
export function semanasDoMes(mes: number): number[][] {
  const semanas: number[][] = [];
  for (let d = inicioSemana(mes); d < somarMeses(mes, 1); d = somarDias(d, 7)) semanas.push(Array.from({ length: 7 }, (_, i) => somarDias(d, i)));
  return semanas;
}

export type Barra = { i: ItemMeuDia; de: number; ate: number; linha: number; comeca: boolean; termina: boolean };
export const LINHAS = 2;
/**
 * Barras de uma semana, em colunas de 0 a 7. Estadia começa no meio do dia da entrada e acaba no meio do dia da saída,
 * então quem sai e quem entra no mesmo dia cabem lado a lado.
 */
export function barrasDaSemana(itens: ItemMeuDia[], dias: number[]): { barras: Barra[]; mais: number[] } {
  const coluna = (t: number) => Math.round((inicioDia(t) - dias[0]) / 86_400_000);
  const barras: Barra[] = [], mais = [0, 0, 0, 0, 0, 0, 0];
  const livreAte: number[] = [];
  const pos = itens.map((i) => {
    const a = coluna(i.inicio);
    // Trabalho que vira a noite fica só no dia em que começa.
    const z = i.estadia ? coluna(i.fim) : Math.max(a, i.fim - i.inicio < 86_400_000 ? a : coluna(i.fim - 1));
    return { i, de: i.estadia ? a + 0.5 : a, ate: i.estadia ? z + 0.5 : z + 1 };
  }).filter((p) => p.de < 7 && p.ate > 0).sort((x, y) => x.de - y.de || y.ate - x.ate);
  for (const p of pos) {
    const de = Math.max(0, p.de), ate = Math.min(7, p.ate);
    let linha = livreAte.findIndex((t) => t <= de);
    if (linha < 0) linha = livreAte.length;
    if (linha >= LINHAS) { for (let c = Math.floor(de); c < Math.ceil(ate); c++) mais[c]++; continue; }
    livreAte[linha] = ate;
    barras.push({ i: p.i, de, ate, linha, comeca: p.de >= 0, termina: p.ate <= 7 });
  }
  return { barras, mais };
}

/** "sex., 01/01, das 19:00 às 01:00" */
export const quandoVaga = (inicio: number, fim: number) => `${new Date(inicio).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}, das ${horaMin(inicio)} às ${horaMin(fim)}`;
