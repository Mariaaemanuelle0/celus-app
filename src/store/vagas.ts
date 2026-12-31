// Vagas: freela (trabalho avulso) e emprego fixo. Quem publica é pessoa ou empresa;
// quem procura se candidata com o currículo do perfil. Tudo passa pela curadoria antes de ir ao mapa.
// As funções "...Local" valem no modo demonstração. Com o servidor, as mesmas regras são conferidas no banco (migração 0004).
import type { Candidatura, Vaga } from '../data/types';
import { moderar } from '../lib/regras';
import { etapaChamada, jornadaFreela, recebendo, vagaCheia } from '../lib/chamada';
import { distanciaKm, formatarDistancia, type Ponto } from '../lib/geo';
import { ler, mudar, notificar, novoId } from './db';
import { noBanco, type Resultado } from './vagasServidor';

const falha = (erro: string): { ok: false; erro: string } => ({ ok: false, erro });

export type DadosVaga = Omit<Vaga, 'id' | 'donoId' | 'status' | 'criadoEm' | 'chamada' | 'preenchidas'>;

/** Telefone, link, e-mail ou pagamento por fora não entram: o contato acontece pelo app. */
function conferirTexto(...txts: (string | undefined)[]): string | null {
  for (const t of txts) {
    if (!t) continue;
    const e = moderar(t);
    if (e) return e.includes('telefone') || e.includes('link') || e.includes('e-mail') ? 'Tire telefone, e-mail e links da vaga. A conversa com quem se candidata acontece pelo app.' : e;
  }
  return null;
}

export async function publicarVaga(dados: DadosVaga): Promise<Resultado> {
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
  if (v.tipo === 'freela' && v.inicio && v.fim && !(v.fim > v.inicio && v.fim > Date.now())) return falha('Confira o dia e o horário do trabalho: ele já passou.');
  if (v.tipo === 'freela' && !v.pagamento) return falha('Informe quanto paga o freela.');
  const erro = conferirTexto(v.titulo, v.descricao, v.contratante, v.profissaoLivre, v.quando, v.jornada);
  if (erro) return falha(erro);
  return noBanco('vaga_publicar', { d: v }, () => {
    const id = novoId();
    mudar((d) => { d.vagas.unshift({ ...v, id, donoId: uid, status: 'pendente', criadoEm: Date.now() }); });
    return { ok: true, id };
  });
}

function candidatarLocal(vagaId: string, mensagem: string): Resultado {
  const d0 = ler();
  const uid = d0.sessao;
  if (!uid) return falha('Entre na sua conta para se candidatar.');
  const v = d0.vagas.find((x) => x.id === vagaId);
  if (!v || v.status !== 'aprovado') return falha('Esta vaga não está mais aberta.');
  if (v.donoId === uid) return falha('Esta vaga é sua.');
  if (vagaCheia(v, d0.candidaturas)) return falha('Esta vaga já foi preenchida.');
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

function desistirLocal(vagaId: string) {
  const uid = ler().sessao;
  if (uid) mudar((d) => { d.candidaturas = d.candidaturas.filter((c) => !(c.vagaId === vagaId && c.userId === uid && c.status === 'enviada')); });
}

function decidirCandidatoLocal(candId: string, status: Candidatura['status']): Resultado {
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

function encerrarVagaLocal(vagaId: string) {
  const uid = ler().sessao;
  mudar((d) => {
    const v = d.vagas.find((x) => x.id === vagaId);
    if (!v || v.donoId !== uid) return;
    v.status = 'encerrada';
    d.candidaturas.filter((c) => c.vagaId === vagaId && c.status === 'enviada').forEach((c) => { c.status = 'recusada'; notificar(d, c.userId, `A vaga "${v.titulo}" foi encerrada.`, `/vaga/${v.id}`); });
  });
}

/** Curadoria (equipe Journal B). */
function decidirVagaLocal(vagaId: string, aprovar: boolean) {
  const uid = ler().sessao;
  mudar((d) => {
    if (!uid || !d.usuarios[uid]?.equipeCelus) return;
    const v = d.vagas.find((x) => x.id === vagaId);
    if (!v) return;
    v.status = aprovar ? 'aprovado' : 'recusado';
    if (aprovar && v.tipo === 'freela' && v.chamarAoAprovar) v.chamada = { inicio: Date.now(), recusas: [] };
    notificar(d, v.donoId, aprovar ? `Sua vaga "${v.titulo}" está no mapa${v.chamada ? ' e já está chamando quem está perto' : ''}.` : `Sua vaga "${v.titulo}" não foi aprovada. Confira o texto e publique de novo.`, `/vaga/${v.id}`);
  });
}

/** Conversa da vaga: só entre quem publicou e a pessoa escolhida. */
function mensagemVagaLocal(candId: string, txt: string): Resultado {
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

/* ---------- Chamada por proximidade ---------- */
/** Começa (ou recomeça) a chamar quem está perto, do raio menor para o maior. Quem disse "agora não" antes volta a ser chamado. */
function iniciarChamadaLocal(vagaId: string): Resultado {
  const d0 = ler();
  const v = d0.vagas.find((x) => x.id === vagaId);
  if (!v || v.donoId !== d0.sessao) return falha('Só quem publicou a vaga pode chamar.');
  if (v.tipo !== 'freela' || v.status !== 'aprovado') return falha('Só vagas freela aprovadas podem chamar quem está perto.');
  if (v.fim && v.fim <= Date.now()) return falha('O horário deste trabalho já passou. Publique uma vaga nova.');
  if (vagaCheia(v, d0.candidaturas)) return falha('Esta vaga já foi preenchida.');
  mudar((d) => { d.vagas.find((x) => x.id === vagaId)!.chamada = { inicio: Date.now(), recusas: [] }; });
  return { ok: true };
}
const pararChamadaLocal = (vagaId: string) => mudar((d) => { const v = d.vagas.find((x) => x.id === vagaId); if (v?.chamada && v.donoId === d.sessao) v.chamada.parada = true; });
const dispensarChamadaLocal = (vagaId: string) => mudar((d) => { const v = d.vagas.find((x) => x.id === vagaId); if (v?.chamada && d.sessao && !v.chamada.recusas.includes(d.sessao)) v.chamada.recusas.push(d.sessao); });

/** Quem aceita primeiro fica com o trabalho. A candidatura já nasce escolhida, com a conversa aberta. */
function aceitarChamadaLocal(vagaId: string, aqui: Ponto): Resultado {
  const d0 = ler();
  const u = d0.usuarios[d0.sessao ?? ''];
  const v = d0.vagas.find((x) => x.id === vagaId);
  if (!u) return falha('Entre na sua conta.');
  if (!v || v.donoId === u.id) return falha('Esta vaga não está mais aberta.');
  if (vagaCheia(v, d0.candidaturas)) return falha('Outra pessoa aceitou antes. Fique de olho, já já toca outra.');
  const e = etapaChamada(v);
  const km = distanciaKm(aqui, v);
  if (!e || !recebendo(u) || km > e.raio) return falha('Esta chamada já parou.');
  mudar((d) => {
    const ja = d.candidaturas.find((c) => c.vagaId === vagaId && c.userId === u.id);
    if (ja) { ja.status = 'escolhida'; ja.aceitouAKm = km; }
    else d.candidaturas.unshift({ id: novoId(), vagaId, userId: u.id, mensagem: '', t: Date.now(), status: 'escolhida', aceitouAKm: km });
    const x = d.vagas.find((y) => y.id === vagaId)!;
    notificar(d, x.donoId, `${u.nome.split(' ')[0]} aceitou "${x.titulo}" e está a ${formatarDistancia(km)}.`, `/vaga/${x.id}`);
    if (vagaCheia(x, d.candidaturas)) {
      x.chamada!.parada = true;
      d.candidaturas.filter((c) => c.vagaId === vagaId && c.status === 'enviada').forEach((c) => { c.status = 'recusada'; notificar(d, c.userId, `A vaga "${x.titulo}" seguiu com outra pessoa. Obrigado por se candidatar.`, `/vaga/${x.id}`); });
    }
  });
  return { ok: true };
}

/** Quem pegou o freela não pode mais ir: a vaga abre de novo e volta a chamar quem está perto. */
function desistirFreelaLocal(vagaId: string) {
  mudar((d) => {
    const v = d.vagas.find((x) => x.id === vagaId);
    const c = d.candidaturas.find((x) => x.vagaId === vagaId && x.userId === d.sessao && x.status === 'escolhida');
    if (!v || !c) return;
    const nome = d.usuarios[c.userId]?.nome.split(' ')[0] ?? 'A pessoa';
    d.candidaturas = d.candidaturas.filter((x) => x !== c);
    const chama = v.status === 'aprovado' && v.tipo === 'freela' && !!v.chamada && !(v.fim && v.fim <= Date.now());
    if (chama) v.chamada = { inicio: Date.now(), recusas: [c.userId] };
    notificar(d, v.donoId, `${nome} não pode mais ir em "${v.titulo}".${chama ? ' Já estamos chamando outra pessoa perto.' : ''}`, `/vaga/${v.id}`);
  });
}

/** Marca ou desmarca uma função em que a pessoa aceita ser chamada. */
const alternarFuncaoLocal = (f: string) => mudar((d) => {
  const u = d.usuarios[d.sessao ?? '']; if (!u) return;
  const antes = u.freela?.funcoes ?? [];
  const funcoes = antes.includes(f) ? antes.filter((x) => x !== f) : [...antes, f];
  u.freela = { ...u.freela, desde: funcoes.length ? u.freela?.desde ?? null : null, funcoes };
  if (!u.freela.desde) delete u.freela.local;
});

/** Liga ou desliga as chamadas. A localização só fica guardada enquanto está ligado. */
function ligarFreelaLocal(ligar: boolean, local: Ponto | null): Resultado {
  const u = ler().usuarios[ler().sessao ?? ''];
  if (!u) return falha('Entre na sua conta.');
  if (ligar) {
    if (u.verificacao !== 'verificado' || !u.foto) return falha('Para receber chamadas, verifique sua identidade e coloque a foto do seu rosto.');
    if (!u.freela?.funcoes.length) return falha('Escolha primeiro o que você faz.');
    if (jornadaFreela(u).pausaMin > 0) return falha('Você está na pausa obrigatória de 6 h.');
    if (!local) return falha('Libere a localização do aparelho: é ela que mostra os trabalhos perto de você.');
  }
  mudar((d) => { const x = d.usuarios[u.id]; x.freela = { funcoes: x.freela?.funcoes ?? [], desde: ligar ? Date.now() : null, ...(ligar && local ? { local } : {}) }; });
  return { ok: true };
}
const atualizarLocalFreelaLocal = (local: Ponto) => mudar((d) => { const f = d.usuarios[d.sessao ?? '']?.freela; if (f?.desde) f.local = local; });

/* ---------- O que as telas usam ---------- */
export const candidatar = (vagaId: string, mensagem: string) => noBanco('vaga_candidatar', { alvo: vagaId, texto: mensagem }, () => candidatarLocal(vagaId, mensagem));
export const desistir = (vagaId: string) => noBanco('vaga_desistir', { alvo: vagaId }, () => desistirLocal(vagaId));
export const decidirCandidato = (candId: string, status: Candidatura['status']) => noBanco('vaga_escolher', { cand: candId, novo: status }, () => decidirCandidatoLocal(candId, status));
export const encerrarVaga = (vagaId: string) => noBanco('vaga_encerrar', { alvo: vagaId }, () => encerrarVagaLocal(vagaId));
export const decidirVaga = (vagaId: string, aprovar: boolean) => noBanco('vaga_decidir', { alvo: vagaId, aprovar }, () => decidirVagaLocal(vagaId, aprovar));
export const mensagemVaga = (candId: string, txt: string) => noBanco('vaga_mensagem', { cand: candId, texto: txt }, () => mensagemVagaLocal(candId, txt));
export const iniciarChamada = (vagaId: string) => noBanco('vaga_chamar', { alvo: vagaId }, () => iniciarChamadaLocal(vagaId));
export const pararChamada = (vagaId: string) => noBanco('vaga_parar', { alvo: vagaId }, () => pararChamadaLocal(vagaId));
export const dispensarChamada = (vagaId: string) => noBanco('vaga_dispensar', { alvo: vagaId }, () => dispensarChamadaLocal(vagaId), () => dispensarChamadaLocal(vagaId));
export const aceitarChamada = (vagaId: string, aqui: Ponto) => noBanco('vaga_aceitar', { alvo: vagaId, la: aqui.lat, ln: aqui.lng }, () => aceitarChamadaLocal(vagaId, aqui));
export const desistirFreela = (vagaId: string) => noBanco('vaga_desistir', { alvo: vagaId }, () => desistirFreelaLocal(vagaId));
export const alternarFuncao = (f: string) => noBanco('freela_funcoes', () => ({ lista: ler().usuarios[ler().sessao ?? '']?.freela?.funcoes ?? [] }), () => alternarFuncaoLocal(f), () => alternarFuncaoLocal(f));
export const ligarFreela = (ligar: boolean, local: Ponto | null) => noBanco('freela_ligar', { ligar, la: local?.lat ?? null, ln: local?.lng ?? null }, () => ligarFreelaLocal(ligar, local));
export const atualizarLocalFreela = (local: Ponto) => noBanco('freela_local', { la: local.lat, ln: local.lng }, () => atualizarLocalFreelaLocal(local), () => atualizarLocalFreelaLocal(local));
