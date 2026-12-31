// Chamada freela, no jeito do Uber: a vaga toca primeiro para quem está perto e, sem resposta, o raio aumenta.
// O raio sai do tempo desde o começo da chamada: qualquer aparelho chega à mesma conta, sem depender de relógio no servidor.
import type { Candidatura, Usuario, Vaga } from '../data/types';
import { distanciaKm, type Ponto } from './geo';
import { jornada } from './regras';

export const RAIOS_KM = [1, 2, 4, 8, 15];
/** Quanto tempo a chamada toca em cada raio antes de ampliar. */
export const ETAPA_S = 60;
/** No raio maior ela ainda toca por mais tempo; depois para, e a vaga segue no mapa. */
export const CHAMADA_MAX_S = 15 * 60;

export const escolhidos = (v: Vaga, cands: Candidatura[]) => cands.filter((c) => c.vagaId === v.id && c.status === 'escolhida').length;
export const vagaCheia = (v: Vaga, cands: Candidatura[]) => v.tipo === 'freela' && (v.preenchidas ?? escolhidos(v, cands)) >= v.quantidade;

export type Etapa = { i: number; raio: number; /** Segundos até ampliar (null no raio maior). */ proxima: number | null };
/** Em que raio a chamada está agora, ou null se não está tocando. */
export function etapaChamada(v: Vaga, agora = Date.now()): Etapa | null {
  if (v.tipo !== 'freela' || v.status !== 'aprovado' || !v.chamada || v.chamada.parada || (v.fim && v.fim <= agora)) return null;
  const s = (agora - v.chamada.inicio) / 1000;
  if (s >= CHAMADA_MAX_S) return null;
  const i = Math.max(0, Math.min(RAIOS_KM.length - 1, Math.floor(s / ETAPA_S)));
  return { i, raio: RAIOS_KM[i], proxima: i < RAIOS_KM.length - 1 ? Math.max(1, Math.ceil((i + 1) * ETAPA_S - s)) : null };
}

/** Freelancer recebendo chamadas agora (jornada de até 12 h, como nos serviços). */
export const jornadaFreela = (u: Usuario, agora = Date.now()) => jornada({ donoId: u.id, disponivelDesde: u.freela?.desde }, agora);
export const recebendo = (u: Usuario, agora = Date.now()) => !!u.freela?.local && jornadaFreela(u, agora).disponivel;

/** A função da vaga bate com o que a pessoa faz. "Outra" vale para quem marcou qualquer função da mesma área. */
export const fazAFuncao = (u: Usuario, v: Vaga) =>
  !!u.freela?.funcoes.some((f) => f === `${v.nicho}/${v.profissao}` || (v.profissao === 'outro' && f.startsWith(`${v.nicho}/`)));

const podeReceber = (u: Usuario, v: Vaga, cands: Candidatura[], agora: number) =>
  u.id !== v.donoId && recebendo(u, agora) && fazAFuncao(u, v) && !v.chamada?.recusas.includes(u.id)
  && !cands.some((c) => c.vagaId === v.id && c.userId === u.id && c.status !== 'enviada');

/** Quantos freelancers a chamada alcança neste raio. */
export const alcance = (v: Vaga, raio: number, usuarios: Record<string, Usuario>, cands: Candidatura[], agora = Date.now()) =>
  Object.values(usuarios).filter((u) => podeReceber(u, v, cands, agora) && distanciaKm(u.freela!.local!, v) <= raio).length;

/** Chamadas tocando para esta pessoa, da mais perto para a mais longe. */
export function chamadasPara(u: Usuario, aqui: Ponto, vagas: Vaga[], cands: Candidatura[], agora = Date.now()): { v: Vaga; d: number }[] {
  return vagas.flatMap((v) => {
    const e = etapaChamada(v, agora);
    const d = distanciaKm(aqui, v);
    return e && d <= e.raio && !vagaCheia(v, cands) && podeReceber(u, v, cands, agora) ? [{ v, d }] : [];
  }).sort((a, b) => a.d - b.d);
}
