// O que está rolando agora e o que vai rolar: eventos com ingresso e encontros de comunidades.
// Aparece no mapa ao abrir o app e na página "Vai rolar".
import type { Anuncio, Comunidade, Encontro } from '../data/types';
import { distanciaKm, type Ponto } from './geo';

export type ItemAgenda = {
  id: string; tipo: 'evento' | 'encontro'; titulo: string; sub: string; inicio: number; fim: number; link: string;
  agora: boolean; distanciaKm?: number;
};
const DIA = 86_400_000;

/** Próximos 14 dias: o que já está acontecendo primeiro, depois por horário. */
export function agendaProxima(anuncios: Anuncio[], encontros: Encontro[], comunidades: Comunidade[], perto?: Ponto, agora = Date.now(), dias = 14): ItemAgenda[] {
  const ate = agora + dias * DIA;
  const itens: ItemAgenda[] = [];
  for (const a of anuncios) {
    const e = a.evento;
    if (!e || e.cancelado || a.status !== 'aprovado' || e.fim < agora || e.inicio > ate) continue;
    itens.push({ id: a.id, tipo: 'evento', titulo: a.titulo, sub: e.vendasAbrem && e.vendasAbrem > agora ? 'Evento, vendas em breve' : 'Evento, ingressos à venda', inicio: e.inicio, fim: e.fim, link: `/anuncio/${a.id}`, agora: e.inicio <= agora, distanciaKm: perto ? distanciaKm(perto, a) : undefined });
  }
  for (const x of encontros) {
    if (x.encerrado || x.fim < agora || x.inicio > ate) continue;
    const c = comunidades.find((y) => y.id === x.comunidadeId);
    itens.push({ id: x.id, tipo: 'encontro', titulo: x.titulo, sub: c ? `Comunidade ${c.nome}` : 'Encontro de comunidade', inicio: x.inicio, fim: x.fim, link: `/comunidade/${x.comunidadeId}`, agora: x.inicio <= agora, distanciaKm: perto && c ? distanciaKm(perto, c) : undefined });
  }
  return itens.sort((a, b) => Number(b.agora) - Number(a.agora) || a.inicio - b.inicio);
}

/** "Agora", "Hoje 22:00", "Amanhã 07:00" ou "sáb., 25/10 17:00". */
export function quandoAgenda(i: ItemAgenda, agora = Date.now()): string {
  if (i.agora) return 'Agora';
  const d = new Date(i.inicio), hoje = new Date(agora);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const diaDe = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  const dif = Math.round((diaDe(d) - diaDe(hoje)) / DIA);
  if (dif === 0) return `Hoje ${hora}`;
  if (dif === 1) return `Amanhã ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} ${hora}`;
}

/** Título do grupo do dia na lista completa. */
export function grupoDia(i: ItemAgenda, agora = Date.now()): string {
  if (i.agora) return 'Rolando agora';
  const q = quandoAgenda(i, agora);
  if (q.startsWith('Hoje')) return 'Hoje';
  if (q.startsWith('Amanhã')) return 'Amanhã';
  return new Date(i.inicio).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
}
