// Vagas, candidaturas, conversa e chamadas no servidor (supabase/migrations/0004). O banco confere as regras e decide quem ficou com o trabalho;
// aqui o que a pessoa pode ver é copiado para o banco local, e as telas seguem lendo dele.
// Se a migração ainda não foi rodada (ou no modo demonstração), tudo continua só neste aparelho.
import type { Candidatura, Curriculo, Vaga, Verificacao } from '../data/types';
import { etapaChamada, recebendo } from '../lib/chamada';
import { quandoVaga } from '../lib/compromissos';
import { supabase } from '../lib/supabase';
import { ler, mudar, type DB } from './db';

export type Resultado = { ok: true; id?: string } | { ok: false; erro: string };
const falha = (erro: string): Resultado => ({ ok: false, erro });
const SEM_REDE = 'Não deu certo agora. Confira sua conexão e tente de novo.';

type LinhaVaga = {
  id: string; dono_id: string; status: Vaga['status']; tipo: Vaga['tipo']; nicho: string; profissao: string; profissao_livre: string | null; titulo: string; descricao: string;
  contratante: string; bairro: string; lat: number; lng: number; pagamento: number; unidade: Vaga['unidade']; inicio: string | null; fim: string | null; regime: Vaga['regime'] | null;
  jornada: string | null; quantidade: number; chamar_ao_aprovar: boolean; chamada_inicio: string | null; chamada_parada: boolean; criado_em: string; preenchidas: number; recusei: boolean;
};
type Resposta = {
  eu: string; agora: string; vagas: LinhaVaga[];
  candidaturas: { id: string; vaga_id: string; user_id: string; mensagem: string; status: Candidatura['status']; aceitou_km: number | null; criado_em: string; conversa: { de: string; txt: string; t: string }[] }[];
  pessoas: { id: string; nome: string; foto: string | null; bio: string | null; verificacao: Verificacao; criadoEm: string; curriculo: Curriculo | null }[];
  freela: { funcoes: string[]; desde: string | null; lat: number | null; lng: number | null } | null;
  notificacoes: { id: string; txt: string; link: string | null; lida: boolean; criado_em: string }[];
};

/** null: ainda não sabemos. "fora": sem conexão desde que o app abriu. */
let modo: 'servidor' | 'local' | 'fora' | null = supabase ? null : 'local';

/** Sobe a cada ação: uma resposta pedida antes dela já nasceu velha e é descartada. */
let geracao = 0;
let ultima = '';
let ultimoPedido = 0;
/** Diferença entre o relógio do aparelho e o do servidor (o raio da chamada depende do tempo). */
let desvio = 0;

const ms = (t: string) => Date.parse(t);
const paraVaga = (r: LinhaVaga, eu: string): Vaga => ({
  id: r.id, donoId: r.dono_id, status: r.status, tipo: r.tipo, nicho: r.nicho, profissao: r.profissao, profissaoLivre: r.profissao_livre ?? undefined, titulo: r.titulo, descricao: r.descricao,
  contratante: r.contratante, bairro: r.bairro, lat: r.lat, lng: r.lng, pagamento: r.pagamento, unidade: r.unidade, regime: r.regime ?? undefined, jornada: r.jornada ?? undefined, quantidade: r.quantidade,
  ...(r.inicio && r.fim ? { inicio: ms(r.inicio), fim: ms(r.fim), quando: quandoVaga(ms(r.inicio), ms(r.fim)) } : {}),
  chamarAoAprovar: r.chamar_ao_aprovar, criadoEm: ms(r.criado_em), preenchidas: r.preenchidas,
  chamada: r.chamada_inicio ? { inicio: ms(r.chamada_inicio) + desvio, parada: r.chamada_parada, recusas: r.recusei ? [eu] : [] } : undefined,
});

function tirarPessoas(d: DB) {
  for (const u of Object.values(d.usuarios)) if (u.doServidor && u.id !== d.sessao) delete d.usuarios[u.id];
}

function aplicar(d: DB, r: Resposta) {
  d.vagas = r.vagas.map((v) => paraVaga(v, r.eu));
  d.candidaturas = r.candidaturas.map((c) => ({
    id: c.id, vagaId: c.vaga_id, userId: c.user_id, mensagem: c.mensagem, t: ms(c.criado_em), status: c.status, aceitouAKm: c.aceitou_km ?? undefined,
    conversa: c.conversa.map((m) => ({ ...m, t: ms(m.t) })),
  }));
  tirarPessoas(d);
  for (const p of r.pessoas) d.usuarios[p.id] = {
    id: p.id, nome: p.nome, foto: p.foto ?? undefined, bio: p.bio ?? undefined, verificacao: p.verificacao, curriculo: p.curriculo ?? undefined, criadoEm: ms(p.criadoEm),
    email: '', senhaHash: '', nascimento: '', equipeCelus: false, albumPublico: false, privacidade: { comunidades: false, eventos: false, lugares: false }, doServidor: true,
  };
  const eu = d.usuarios[r.eu];
  if (!eu) return;
  const f = r.freela;
  eu.freela = f ? { funcoes: f.funcoes, desde: f.desde ? ms(f.desde) + desvio : null, ...(f.lat !== null && f.lng !== null ? { local: { lat: f.lat, lng: f.lng } } : {}) } : undefined;
  const lidas = new Set(d.notificacoes.filter((n) => n.lida).map((n) => n.id));
  const novas = new Set(r.notificacoes.map((n) => n.id));
  d.notificacoes = [
    ...r.notificacoes.map((n) => ({ id: n.id, userId: eu.id, t: ms(n.criado_em), txt: n.txt, link: n.link ?? undefined, lida: n.lida || lidas.has(n.id) })),
    ...d.notificacoes.filter((n) => !novas.has(n.id)),
  ].sort((a, b) => b.t - a.t);
}

/** As vagas publicadas antes do servidor existir saem do mapa, mas ficam guardadas no aparelho. */
function guardarAntigas() {
  const CHAVE = 'celus-vagas-antigas';
  const minhas = ler().vagas.filter((v) => !v.donoId.startsWith('demo-') && v.preenchidas === undefined);
  try { if (minhas.length && !localStorage.getItem(CHAVE)) localStorage.setItem(CHAVE, JSON.stringify(minhas)); } catch { /* sem espaço */ }
}

/** Busca no servidor tudo o que a pessoa pode ver. */
export async function sincronizarVagas(): Promise<void> {
  if (!supabase || modo === 'local' || !ler().sessao) return;
  const g = geracao;
  ultimoPedido = Date.now();
  const { data, error } = await supabase.rpc('vagas_sincronizar');
  if (error) {
    if (error.code === 'PGRST202' && modo !== 'servidor') modo = 'local'; // migração ainda não rodada
    else modo ??= 'fora';
    return;
  }
  modo = 'servidor';
  const r = data as Resposta;
  if (g !== geracao || r.eu !== ler().sessao) return;
  const dif = Date.now() - ms(r.agora);
  if (Math.abs(dif - desvio) > 3000) desvio = Math.abs(dif) > 3000 ? dif : 0;
  const { agora: _a, ...resto } = r;
  const cara = JSON.stringify([geracao, desvio, resto]);
  if (cara !== ultima) { guardarAntigas(); mudar((d) => aplicar(d, r)); ultima = cara; }
  // Avisos já abertos neste aparelho: conta para o servidor.
  if (r.notificacoes.some((n) => !n.lida && ler().notificacoes.find((x) => x.id === n.id)?.lida)) await supabase.rpc('notificacoes_lidas');
}

let fila: Promise<unknown> = Promise.resolve();
/**
 * Faz a ação no servidor (uma por vez, na ordem dos toques) e atualiza as telas; sem servidor, faz neste aparelho.
 * `antes`: mudança que já aparece na tela enquanto o servidor responde.
 */
export async function noBanco(funcao: string, args: Record<string, unknown> | (() => Record<string, unknown>), local: () => Resultado | void, antes?: () => void): Promise<Resultado> {
  if (modo === null || modo === 'fora') await sincronizarVagas();
  if (modo === 'local') return local() ?? { ok: true };
  if (modo !== 'servidor') return falha(SEM_REDE);
  geracao++;
  antes?.();
  const dados = typeof args === 'function' ? args() : args; // já com a mudança de agora
  const vez = fila.then(async (): Promise<Resultado> => {
    const { data, error } = await supabase!.rpc(funcao, dados);
    if (error) return falha(error.code === 'P0001' ? error.message : SEM_REDE); // P0001: recado escrito por nós no banco
    return { ok: true, id: typeof data === 'string' ? data : undefined };
  });
  fila = vez.catch(() => {});
  const r = await vez.catch(() => falha(SEM_REDE));
  await sincronizarVagas();
  return r;
}

/** Quantas pessoas a chamada alcança agora (só o número; null quando não é do servidor). */
export async function alcanceServidor(vagaId: string): Promise<number | null> {
  if (modo !== 'servidor') return null;
  const { data } = await supabase!.rpc('vaga_alcance', { alvo: vagaId });
  return typeof data === 'number' ? data : null;
}

/** Quem recebe chamadas, quem está chamando e quem está numa vaga precisam da resposta logo. */
function temPressa(): boolean {
  const d = ler();
  const u = d.usuarios[d.sessao ?? ''];
  return !!u && (recebendo(u) || location.pathname.startsWith('/vaga/') || d.vagas.some((v) => v.donoId === u.id && etapaChamada(v)));
}

/** Saiu da conta: nada do que veio do servidor sobre outras pessoas fica no aparelho. */
const limparDoServidor = () => mudar((d) => {
  d.usuarios = Object.fromEntries(Object.entries(d.usuarios).filter(([, u]) => !u.doServidor));
  d.candidaturas = [];
  d.vagas = [];
});

/** Mantém as vagas em dia enquanto o app está na tela: a cada 8 s quando há chamada em jogo, senão a cada 45 s. Chamado uma vez, quando o app abre. */
export function manterVagasEmDia() {
  if (!supabase) return;
  let quem: string | null = ler().sessao;
  const id = setInterval(() => {
    if (modo === 'local') return clearInterval(id);
    const { sessao } = ler();
    if (sessao !== quem) { quem = sessao; ultimoPedido = 0; geracao++; }
    if (!sessao && ler().vagas.some((v) => v.preenchidas !== undefined)) limparDoServidor();
    if (sessao && document.visibilityState === 'visible' && Date.now() - ultimoPedido >= (temPressa() ? 8_000 : 45_000)) sincronizarVagas();
  }, 1_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ler().sessao) sincronizarVagas(); });
}
