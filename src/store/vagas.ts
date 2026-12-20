// Vagas: freela (trabalho avulso) e emprego fixo. Quem publica é pessoa ou empresa;
// quem procura se candidata com o currículo do perfil. Tudo passa pela curadoria antes de ir ao mapa.
import type { Candidatura, Vaga } from '../data/types';
import { moderar } from '../lib/regras';
import { ler, mudar, notificar, novoId } from './db';

type Resultado = { ok: true; id?: string } | { ok: false; erro: string };
const falha = (erro: string): { ok: false; erro: string } => ({ ok: false, erro });

export type DadosVaga = Omit<Vaga, 'id' | 'donoId' | 'status' | 'criadoEm'>;

/** Telefone, link, e-mail ou pagamento por fora não entram: o contato acontece pelo app. */
function conferirTexto(...txts: (string | undefined)[]): string | null {
  for (const t of txts) {
    if (!t) continue;
    const e = moderar(t);
    if (e) return e.includes('telefone') || e.includes('link') || e.includes('e-mail') ? 'Tire telefone, e-mail e links da vaga. A conversa com quem se candidata acontece pelo app.' : e;
  }
  return null;
}

export function publicarVaga(dados: DadosVaga): Resultado {
  const d0 = ler();
  const uid = d0.sessao;
  if (!uid) return falha('Entre na sua conta para publicar uma vaga.');
  const v: DadosVaga = {
    ...dados,
    titulo: dados.titulo.trim().slice(0, 70),
    descricao: dados.descricao.trim().slice(0, 600),
    contratante: dados.contratante.trim().slice(0, 50),
    bairro: dados.bairro.trim().slice(0, 40),
    profissaoLivre: dados.profissao === 'outro' ? dados.profissaoLivre?.trim().slice(0, 40) : undefined,
    quando: dados.tipo === 'freela' ? dados.quando?.trim().slice(0, 80) : undefined,
    jornada: dados.tipo === 'fixa' ? dados.jornada?.trim().slice(0, 80) : undefined,
    regime: dados.tipo === 'fixa' ? dados.regime ?? 'clt' : undefined,
    quantidade: Math.min(50, Math.max(1, Math.round(dados.quantidade || 1))),
    pagamento: Math.max(0, Math.round(dados.pagamento || 0)),
  };
  if (v.titulo.length < 5) return falha('Dê um título para a vaga (ex.: Garçom para festa de sábado).');
  if (v.descricao.length < 20) return falha('Conte um pouco mais sobre o trabalho: o que a pessoa vai fazer.');
  if (v.contratante.length < 2) return falha('Diga quem contrata: o nome da empresa ou o seu.');
  if (v.profissao === 'outro' && (v.profissaoLivre?.length ?? 0) < 3) return falha('Escreva qual é a profissão da vaga.');
  if (v.tipo === 'freela' && (v.quando?.length ?? 0) < 3) return falha('Diga quando é o trabalho (ex.: sábado, das 18h às 23h).');
  if (v.tipo === 'freela' && !v.pagamento) return falha('Informe quanto paga o freela.');
  const erro = conferirTexto(v.titulo, v.descricao, v.contratante, v.profissaoLivre, v.quando, v.jornada);
  if (erro) return falha(erro);
  const id = novoId();
  mudar((d) => { d.vagas.unshift({ ...v, id, donoId: uid, status: 'pendente', criadoEm: Date.now() }); });
  return { ok: true, id };
}

export function candidatar(vagaId: string, mensagem: string): Resultado {
  const d0 = ler();
  const uid = d0.sessao;
  if (!uid) return falha('Entre na sua conta para se candidatar.');
  const v = d0.vagas.find((x) => x.id === vagaId);
  if (!v || v.status !== 'aprovado') return falha('Esta vaga não está mais aberta.');
  if (v.donoId === uid) return falha('Esta vaga é sua.');
  if (d0.candidaturas.some((c) => c.vagaId === vagaId && c.userId === uid)) return falha('Você já se candidatou a esta vaga.');
  const msg = mensagem.trim().slice(0, 400);
  const erro = conferirTexto(msg);
  if (erro) return falha(erro.startsWith('Tire') ? 'Tire telefone, e-mail e links da mensagem. Se você for escolhido, a conversa segue pelo app.' : erro);
  mudar((d) => {
    d.candidaturas.unshift({ id: novoId(), vagaId, userId: uid, mensagem: msg, t: Date.now(), status: 'enviada' });
    notificar(d, v.donoId, `Nova candidatura para "${v.titulo}"`, `/vaga/${v.id}`);
  });
  return { ok: true };
}

export function desistir(vagaId: string) {
  const uid = ler().sessao;
  if (uid) mudar((d) => { d.candidaturas = d.candidaturas.filter((c) => !(c.vagaId === vagaId && c.userId === uid && c.status === 'enviada')); });
}

export function decidirCandidato(candId: string, status: Candidatura['status']): Resultado {
  const d0 = ler();
  const c = d0.candidaturas.find((x) => x.id === candId);
  const v = c && d0.vagas.find((x) => x.id === c.vagaId);
  if (!c || !v || v.donoId !== d0.sessao) return falha('Só quem publicou a vaga escolhe.');
  mudar((d) => {
    const cc = d.candidaturas.find((x) => x.id === candId)!;
    cc.status = status;
    if (status === 'escolhida') notificar(d, c.userId, `Você foi escolhido para "${v.titulo}". Combine os detalhes na conversa da vaga.`, `/vaga/${v.id}`);
    if (status === 'recusada') notificar(d, c.userId, `A vaga "${v.titulo}" seguiu com outra pessoa. Obrigado por se candidatar.`, `/vaga/${v.id}`);
  });
  return { ok: true };
}

export function encerrarVaga(vagaId: string) {
  const uid = ler().sessao;
  mudar((d) => {
    const v = d.vagas.find((x) => x.id === vagaId);
    if (!v || v.donoId !== uid) return;
    v.status = 'encerrada';
    d.candidaturas.filter((c) => c.vagaId === vagaId && c.status === 'enviada').forEach((c) => { c.status = 'recusada'; notificar(d, c.userId, `A vaga "${v.titulo}" foi encerrada.`, `/vaga/${v.id}`); });
  });
}

/** Curadoria (equipe Journal B). */
export function decidirVaga(vagaId: string, aprovar: boolean) {
  const uid = ler().sessao;
  mudar((d) => {
    if (!uid || !d.usuarios[uid]?.equipeCelus) return;
    const v = d.vagas.find((x) => x.id === vagaId);
    if (!v) return;
    v.status = aprovar ? 'aprovado' : 'recusado';
    notificar(d, v.donoId, aprovar ? `Sua vaga "${v.titulo}" está no mapa.` : `Sua vaga "${v.titulo}" não foi aprovada. Confira o texto e publique de novo.`, `/vaga/${v.id}`);
  });
}

/** Conversa da vaga: só entre quem publicou e a pessoa escolhida. */
export function mensagemVaga(candId: string, txt: string): Resultado {
  const d0 = ler();
  const uid = d0.sessao;
  const c = d0.candidaturas.find((x) => x.id === candId);
  const v = c && d0.vagas.find((x) => x.id === c.vagaId);
  if (!uid || !c || !v || c.status !== 'escolhida' || (uid !== v.donoId && uid !== c.userId)) return falha('Esta conversa não está aberta.');
  const t = txt.trim().slice(0, 500);
  if (!t) return falha('Escreva a mensagem.');
  const erro = moderar(t);
  if (erro) return falha(erro.replace('no chat aberto', 'na conversa'));
  mudar((d) => {
    const cc = d.candidaturas.find((x) => x.id === candId)!;
    (cc.conversa ??= []).push({ de: uid, txt: t, t: Date.now() });
    notificar(d, uid === v.donoId ? c.userId : v.donoId, `Mensagem sobre "${v.titulo}"`, `/vaga/${v.id}`);
  });
  return { ok: true };
}
