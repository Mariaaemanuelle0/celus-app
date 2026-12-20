// Peças das vagas usadas em várias telas: cartão no mapa, "Suas vagas" no painel e a curadoria.
import { Link } from 'react-router-dom';
import { CATEGORIAS, EMPREGOS, REGIMES, nomeVaga, pagamentoVaga } from '../data/catalogo';
import type { Vaga } from '../data/types';
import { formatarDistancia } from '../lib/geo';
import { useDB, useUsuario } from '../store/db';
import { decidirVaga } from '../store/vagas';
import { toast } from './ui';

export const corVaga = (v: Vaga) => (v.tipo === 'fixa' ? EMPREGOS.cor : CATEGORIAS.servicos.cor);
export const rotuloTipoVaga = (v: Vaga) => (v.tipo === 'fixa' ? `Emprego ${REGIMES[v.regime ?? 'clt']}` : 'Vaga freela');

/** Ícone de maleta, o mesmo no cartão, no botão Empregos e no painel. */
export function IconeVaga({ tamanho = 18 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />
    </svg>
  );
}

export function CartaoVaga({ v, d }: { v: Vaga; d: number }) {
  const cor = corVaga(v);
  return (
    <Link id={`v-${v.id}`} to={`/vaga/${v.id}`} className="cartao vaga-cartao">
      <span className="vaga-mini" style={{ ['--c' as string]: cor }}><IconeVaga tamanho={22} /></span>
      <div className="cartao-txt">
        <span className="vaga-tipo" style={{ color: cor }}>{rotuloTipoVaga(v)}</span>
        <span className="t">{v.titulo}</span>
        <span className="meta">{v.contratante}, {nomeVaga(v).toLowerCase()} a {formatarDistancia(d)}</span>
        <span className="row" style={{ gap: 10 }}>
          <span className="preco">{pagamentoVaga(v)}</span>
          <span className="hint" style={{ fontSize: 12 }}>{v.tipo === 'freela' ? v.quando : v.jornada}</span>
        </span>
      </div>
    </Link>
  );
}

const STATUS: Record<Vaga['status'], string> = { pendente: 'Aguardando aprovação', aprovado: 'No mapa', recusado: 'Recusada', encerrada: 'Encerrada' };

/** Painel do Rentabilizar: as vagas que a pessoa publicou e quantos se candidataram. */
export function MinhasVagas() {
  const u = useUsuario();
  const vagas = useDB((d) => d.vagas);
  const cands = useDB((d) => d.candidaturas);
  const minhas = vagas.filter((v) => v.donoId === u?.id);
  return (
    <div className="vagas-painel">
      <h2>Vagas</h2>
      <p className="hint" style={{ margin: '-6px 0 10px' }}>Precisa de gente? Publique uma vaga freela ou de emprego fixo. Quem tem currículo no Journal B se candidata.</p>
      {minhas.length > 0 && <div className="stack" style={{ marginBottom: 10 }}>{minhas.map((v) => {
        const n = cands.filter((c) => c.vagaId === v.id).length;
        return (
          <Link key={v.id} to={`/vaga/${v.id}`} className="box linha" style={{ color: 'var(--text)', textDecoration: 'none' }}>
            <div className="sp"><b>{v.titulo}</b><div className="hint">{rotuloTipoVaga(v)}. {STATUS[v.status]}. {n} {n === 1 ? 'candidato' : 'candidatos'}</div></div><span>›</span>
          </Link>
        );
      })}</div>}
      <Link className="btn ghost" to="/renda/vaga">Publicar vaga</Link>
    </div>
  );
}

/** Curadoria: vagas esperando aprovação. */
export function VagasParaAprovar() {
  const vagas = useDB((d) => d.vagas).filter((v) => v.status === 'pendente');
  const usuarios = useDB((d) => d.usuarios);
  return (
    <>
      <h2>Vagas para aprovar {vagas.length ? <span className="coin">{vagas.length}</span> : null}</h2>
      {vagas.length ? <div className="stack">{vagas.map((v) => (
        <div key={v.id} className="box" style={{ padding: 14 }}>
          <b>{v.titulo}</b>
          <div className="meta">{rotuloTipoVaga(v)}, {nomeVaga(v)}. {v.contratante}, {v.bairro}. {pagamentoVaga(v)}. Publicada por {usuarios[v.donoId]?.nome ?? 'alguém'}.</div>
          <p className="hint">{v.descricao}</p>
          <p className="hint">Confira se a vaga é real, se o pagamento faz sentido e se não pede dinheiro de quem se candidata.</p>
          <div className="row"><button className="btn sm" onClick={() => { decidirVaga(v.id, true); toast('Vaga aprovada'); }}>Aprovar</button><button className="btn sm ghost" onClick={() => { decidirVaga(v.id, false); toast('Vaga recusada'); }}>Recusar</button></div>
        </div>
      ))}</div> : <div className="empty">Nenhuma vaga para aprovar.</div>}
    </>
  );
}
