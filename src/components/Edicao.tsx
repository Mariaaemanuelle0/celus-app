// Peças da edição viva: cartões de matéria e de post, colmeia ativa e comentários.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EDITORIAS } from '../data/catalogo';
import type { Materia, PostCidade } from '../data/types';
import { useDB } from '../store/db';
import { comentar, emDestaqueMateria } from '../store/edicao';
import { curtir } from '../store/acoes';

export function haQuanto(t: number): string {
  const m = Math.max(1, Math.round((Date.now() - t) / 60_000));
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

/** A colmeia está "zumbindo" quando chegou contribuição nas últimas 3 horas. */
export function useColmeia(materiaId: string) {
  const contribs = useDB((d) => d.contribuicoes);
  const comentarios = useDB((d) => d.comentarios);
  const lista = contribs.filter((c) => c.materiaId === materiaId);
  const ultima = lista.reduce((t, c) => Math.max(t, c.t), 0);
  return { n: lista.length, comentarios: comentarios.filter((c) => c.alvo === 'm:' + materiaId).length, ativa: Date.now() - ultima < 3 * 3600_000 };
}

function Rodape({ m }: { m: Materia }) {
  const col = useColmeia(m.id);
  return (
    <div className="ed-rodape">
      <span className={`ed-colmeia ${col.ativa ? 'ativa' : ''}`}><IconeColmeia /> {col.n} na colmeia</span>
      <span>{col.comentarios} {col.comentarios === 1 ? 'comentário' : 'comentários'}</span>
      <span className="sp" />
      <span>{m.atualizadaEm > m.t + 60_000 ? `atualizada ${haQuanto(m.atualizadaEm)}` : haQuanto(m.t)}</span>
    </div>
  );
}

export function IconeColmeia({ tamanho = 14 }: { tamanho?: number }) {
  return <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M8 3h8l4 7-4 7H8l-4-7z" /><path d="M12 10v.01M9 7.5h6" /></svg>;
}

function Rotulo({ m }: { m: Materia }) {
  const ed = EDITORIAS[m.editoria];
  return (
    <div className="ed-rotulo">
      <span style={{ color: ed.cor }}>{ed.nome}</span>
      <span>{m.bairro}</span>
      {m.patrocinio && <span className="ed-pago">Patrocinado por {m.patrocinio}</span>}
      {!m.patrocinio && emDestaqueMateria(m) && <span className="ed-pago">Destaque</span>}
    </div>
  );
}

/** Manchete: a matéria do topo da edição. */
export function Manchete({ m }: { m: Materia }) {
  return (
    <Link to={`/materia/${m.id}`} className="ed-manchete" style={{ ['--c' as string]: EDITORIAS[m.editoria].cor }}>
      <Rotulo m={m} />
      <h2>{m.titulo}</h2>
      <p>{m.linhaFina}</p>
      <Rodape m={m} />
    </Link>
  );
}

export function CartaoMateria({ m }: { m: Materia }) {
  return (
    <Link to={`/materia/${m.id}`} className="ed-materia" style={{ ['--c' as string]: EDITORIAS[m.editoria].cor }}>
      <Rotulo m={m} />
      <h3>{m.titulo}</h3>
      <p>{m.linhaFina}</p>
      <Rodape m={m} />
    </Link>
  );
}

export function CartaoPost({ p, aberto }: { p: PostCidade; aberto?: boolean }) {
  const uid = useDB((d) => d.sessao);
  const curtidas = useDB((d) => d.curtidas);
  const comentarios = useDB((d) => d.comentarios);
  const pid = 'u-' + p.id;
  const curti = curtidas.some((c) => c.userId === uid && c.postId === pid);
  const n = curtidas.filter((c) => c.postId === pid).length;
  const nc = comentarios.filter((c) => c.alvo === 'p:' + p.id).length;
  const corpo = <>
    <div className="phead"><span className="pav">{p.nome.slice(0, 1)}</span>
      <div className="sp" style={{ minWidth: 0 }}><b>{p.nome}</b><div className="hint">{p.bairro}, {haQuanto(p.t)}</div></div>
      <span className="ed-tag">Da cidade</span></div>
    <p className="ptext ed-post-txt">{p.txt}</p>
    {p.foto && <img className="ed-post-foto" src={p.foto} alt="" />}
  </>;
  return (
    <article className="box ed-post">
      {aberto ? corpo : <Link to={`/post/${p.id}`} className="ed-post-link">{corpo}</Link>}
      <div className="pact">
        <button className="ab" aria-pressed={curti} onClick={() => curtir(pid)} aria-label="Curtir">
          <svg viewBox="0 0 24 24" fill={curti ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg><span className="num">{n}</span></button>
        <Link className="ab" to={`/post/${p.id}`} aria-label="Comentários">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v11H9l-5 4z" /></svg><span className="num">{nc}</span></Link>
      </div>
    </article>
  );
}

export function Comentarios({ alvo }: { alvo: string }) {
  const todos = useDB((d) => d.comentarios);
  const lista = todos.filter((c) => c.alvo === alvo);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  return (
    <section className="ed-coment">
      <h2>Comentários <span className="num hint">{lista.length}</span></h2>
      {lista.map((c) => <div key={c.id} className="ed-com"><b>{c.nome}</b> <span className="hint">{haQuanto(c.t)}</span><p>{c.txt}</p></div>)}
      {!lista.length && <p className="hint">Ninguém comentou ainda. Comece a conversa.</p>}
      <div className="row" style={{ flexWrap: 'nowrap', gap: 8, marginTop: 8 }}>
        <input id="ed-comentario" className="sp" aria-label="Comentário" value={txt} maxLength={400} onChange={(e) => setTxt(e.target.value)} placeholder="Escreva um comentário" />
        <button className="btn sm" onClick={() => { const r = comentar(alvo, txt); if (r.ok) { setTxt(''); setErro(''); } else setErro(r.erro); }}>Enviar</button>
      </div>
      {erro && <p className="erro">{erro}</p>}
    </section>
  );
}
