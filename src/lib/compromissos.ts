// Minha agenda: junta num só lugar tudo o que a pessoa tem marcado, de quem anuncia e de quem usa.
import type { Anuncio, Compromisso, Reserva, Usuario } from '../data/types';
import { fimPrevisto } from '../store/acoes';
import { parteAnfitriao } from './regras';

export type TipoItem = 'recebida' | 'minha' | 'evento' | 'pessoal' | 'fechado';
export type ItemMeuDia = {
  id: string; tipo: TipoItem; titulo: string; sub: string; inicio: number; fim: number;
  diaInteiro?: boolean; estadia?: boolean; link?: string; compromisso?: Compromisso;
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

export function itensDaAgenda(uid: string, anuncios: Anuncio[], reservas: Reserva[], compromissos: Compromisso[], usuarios: Record<string, Usuario>): ItemMeuDia[] {
  const por = new Map(anuncios.map((a) => [a.id, a]));
  const itens: ItemMeuDia[] = [];

  for (const r of reservas) {
    const a = por.get(r.anuncioId);
    if (!a || r.status === 'cancelada' || r.status === 'recusado') continue;
    const dono = a.donoId === uid;
    if (!dono && r.userId !== uid) continue;
    if (dono && r.tipo === 'ingresso') continue; // o evento já aparece uma vez, com o total de vendidos
    const base = { id: r.id, titulo: a.titulo, inicio: r.inicio, fim: r.fimEvento ?? fimPrevisto(r, a), estadia: r.tipo === 'diaria' };
    if (dono) {
      const nome = usuarios[r.userId]?.nome.split(' ')[0] ?? 'Cliente';
      const pessoas = r.pessoas > 1 ? `, ${r.pessoas} pessoas` : '';
      const sub = r.status === 'solicitado' ? `Chamado de ${nome}. Falta aceitar` : r.status === 'concluida' ? `${nome}${pessoas}. Concluída` : `${r.tipo === 'servico' ? 'Serviço para' : 'Reserva de'} ${nome}${pessoas}`;
      itens.push({ ...base, tipo: 'recebida', sub, link: '/renda', valor: parteAnfitriao(r), presenca: r.tipo === 'servico' });
    } else {
      itens.push({ ...base, tipo: 'minha', sub: `Você reservou, ${a.bairro}`, link: r.status === 'em_uso' ? `/uso/${r.id}` : `/reserva/${r.id}`, presenca: r.tipo === 'hora' || r.tipo === 'ingresso' });
    }
  }

  for (const a of anuncios) {
    if (a.donoId !== uid) continue;
    if (a.evento && !a.evento.cancelado && a.status !== 'recusado') {
      const n = (a.lotes ?? []).reduce((s, l) => s + l.vendidos, 0);
      itens.push({ id: `ev-${a.id}`, tipo: 'evento', titulo: a.titulo, sub: `Seu evento, ${n} ingresso${n === 1 ? '' : 's'} vendido${n === 1 ? '' : 's'}`, inicio: a.evento.inicio, fim: a.evento.fim, link: `/renda/portaria/${a.id}`, presenca: true });
    }
    for (const b of a.agenda.bloqueios) {
      const t = deInput(b);
      itens.push({ id: `bl-${a.id}-${b}`, tipo: 'fechado', titulo: a.titulo, sub: 'Fechado para reservas', inicio: t, fim: somarDias(t, 1), diaInteiro: true, link: `/renda/agenda/${a.id}` });
    }
  }

  for (const c of compromissos) {
    if (c.userId !== uid) continue;
    const fecha = c.anuncioId ? por.get(c.anuncioId) : undefined;
    itens.push({ id: c.id, tipo: 'pessoal', titulo: c.titulo, sub: [c.nota, fecha && `Fecha ${fecha.titulo}`].filter(Boolean).join('. ') || 'Compromisso seu', inicio: c.inicio, fim: c.fim, diaInteiro: c.diaInteiro, compromisso: c, presenca: !c.diaInteiro });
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
