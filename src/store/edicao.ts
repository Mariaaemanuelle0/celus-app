// Edição viva do JOURNAL B.: matérias da redação, colmeia (contribuições de quem está na cidade),
// posts comuns e comentários. Tudo passa pelo mesmo filtro do resto do app (sem telefone, link ou ofensa).
import type { Editoria, Materia, TipoContribuicao } from '../data/types';
import { nomeCurto } from '../lib/ranking';
import { moderar } from '../lib/regras';
import { ganhar, ler, mudar, notificar, novoId } from './db';

type Resultado = { ok: true; id?: string; ganhou?: number } | { ok: false; erro: string };
const falha = (erro: string): { ok: false; erro: string } => ({ ok: false, erro });
const DIA = 86_400_000;

function quem(): { id: string; nome: string; equipe: boolean } | null {
  const d = ler();
  const u = d.sessao ? d.usuarios[d.sessao] : null;
  return u ? { id: u.id, nome: nomeCurto(u.nome), equipe: !!u.equipeCelus } : null;
}
const filtrar = (t: string) => { const e = moderar(t); return e ? e.replace(' no chat aberto', '').replace(' não são permitidos no chat aberto', ' não entram na edição') : null; };

export function postarNaCidade(txt: string, bairro: string, foto?: string): Resultado {
  const u = quem(); if (!u) return falha('Entre na sua conta para postar.');
  const t = txt.trim().slice(0, 500);
  if (t.length < 3) return falha('Escreva o que está acontecendo.');
  const e = filtrar(t); if (e) return falha(e);
  const id = novoId();
  mudar((d) => { d.postsCidade.unshift({ id, autorId: u.id, nome: u.nome, txt: t, foto, bairro: bairro.trim().slice(0, 40) || 'Na cidade', t: Date.now() }); });
  return { ok: true, id };
}

export function apagarPost(id: string) {
  const u = quem();
  mudar((d) => { d.postsCidade = d.postsCidade.filter((p) => !(p.id === id && (p.autorId === u?.id || u?.equipe))); d.comentarios = d.comentarios.filter((c) => c.alvo !== 'p:' + id); });
}

/** alvo: 'm:<matéria>' ou 'p:<post>'. */
export function comentar(alvo: string, txt: string): Resultado {
  const u = quem(); if (!u) return falha('Entre na sua conta para comentar.');
  const t = txt.trim().slice(0, 400);
  if (!t) return falha('Escreva o comentário.');
  const e = filtrar(t); if (e) return falha(e);
  mudar((d) => {
    d.comentarios.push({ id: novoId(), alvo, userId: u.id, nome: u.nome, txt: t, t: Date.now() });
    if (alvo.startsWith('p:')) { const p = d.postsCidade.find((x) => x.id === alvo.slice(2)); if (p && p.autorId !== u.id) notificar(d, p.autorId, `${u.nome} comentou seu post`, `/post/${p.id}`); }
  });
  return { ok: true };
}

export function contribuir(materiaId: string, tipo: TipoContribuicao, txt: string): Resultado {
  const u = quem(); if (!u) return falha('Entre na sua conta para contribuir.');
  const t = txt.trim().slice(0, 500);
  if (t.length < 10) return falha('Conte um pouco mais: o que você sabe ou viu?');
  const e = filtrar(t); if (e) return falha(e);
  let ganhou = 0;
  mudar((d) => {
    d.contribuicoes.push({ id: novoId(), materiaId, userId: u.id, nome: u.nome, tipo, txt: t, t: Date.now(), apoios: [] });
    if (tipo !== 'pergunta') ganhou = ganhar(d, u.id, 'colmeia', 'Contribuição na colmeia de uma matéria');
  });
  return { ok: true, ganhou };
}

/** "Confirmo": quem também viu ou sabe que procede. Tocar de novo desfaz. */
export function apoiar(contribId: string) {
  const u = quem(); if (!u) return;
  mudar((d) => {
    const c = d.contribuicoes.find((x) => x.id === contribId);
    if (!c || c.userId === u.id) return;
    c.apoios = c.apoios.includes(u.id) ? c.apoios.filter((x) => x !== u.id) : [...c.apoios, u.id];
  });
}

/* ---------- Redação (equipe JOURNAL B.) ---------- */

export function incorporar(contribId: string): Resultado {
  const u = quem(); if (!u?.equipe) return falha('Só a redação incorpora contribuições.');
  mudar((d) => {
    const c = d.contribuicoes.find((x) => x.id === contribId);
    if (!c || c.incorporada) return;
    c.incorporada = Date.now();
    const m = d.materias.find((x) => x.id === c.materiaId);
    if (m) m.atualizadaEm = Date.now();
    ganhar(d, c.userId, 'incorporada', `Sua contribuição entrou na matéria "${m?.titulo ?? ''}"`);
    notificar(d, c.userId, `Sua contribuição entrou na matéria "${m?.titulo ?? ''}". Você ganhou bês.`, `/materia/${c.materiaId}`);
  });
  return { ok: true };
}

export type DadosMateria = { editoria: Editoria; titulo: string; linhaFina: string; corpo: string; bairro: string; destaqueDias: number; patrocinio: string; dePost?: string };

export function publicarMateria(f: DadosMateria): Resultado {
  const u = quem(); if (!u?.equipe) return falha('Só a redação publica matérias. Ative "Sou da equipe" no Perfil para testar.');
  const titulo = f.titulo.trim().slice(0, 110), linhaFina = f.linhaFina.trim().slice(0, 220), corpo = f.corpo.trim().slice(0, 8000);
  if (titulo.length < 8) return falha('Escreva um título.');
  if (corpo.length < 40) return falha('O texto da matéria está curto demais.');
  const agora = Date.now(), id = novoId();
  const m: Materia = {
    id, editoria: f.editoria, titulo, linhaFina, corpo, bairro: f.bairro.trim().slice(0, 40) || 'Na cidade', autorId: u.id, assinatura: 'Redação JOURNAL B.',
    t: agora, atualizadaEm: agora, destaqueAte: f.destaqueDias > 0 ? agora + f.destaqueDias * DIA : undefined, patrocinio: f.patrocinio.trim().slice(0, 50) || undefined, dePost: f.dePost,
  };
  mudar((d) => {
    d.materias.unshift(m);
    if (f.dePost) { const p = d.postsCidade.find((x) => x.id === f.dePost); if (p) notificar(d, p.autorId, `Seu post virou matéria: "${titulo}"`, `/materia/${id}`); }
  });
  return { ok: true, id };
}

/** Pôr ou tirar do topo da edição (destaque editorial ou pago). */
export function destacar(materiaId: string, dias: number, patrocinio?: string) {
  const u = quem(); if (!u?.equipe) return;
  mudar((d) => {
    const m = d.materias.find((x) => x.id === materiaId); if (!m) return;
    m.destaqueAte = dias > 0 ? Date.now() + dias * DIA : undefined;
    if (patrocinio !== undefined) m.patrocinio = patrocinio.trim() || undefined;
  });
}

export const emDestaqueMateria = (m: Materia) => !!m.destaqueAte && m.destaqueAte > Date.now();
