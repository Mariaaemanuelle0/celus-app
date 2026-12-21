// Edição viva: a matéria com a colmeia, o post da cidade e a redação.
// Só componentes sem props aqui: as rotas carregam este arquivo sob demanda.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EDITORIAS, TIPOS_CONTRIBUICAO } from '../data/catalogo';
import type { Contribuicao, Editoria, Materia, TipoContribuicao } from '../data/types';
import { CartaoPost, Comentarios, IconeColmeia, haQuanto } from '../components/Edicao';
import { Compartilhar } from '../components/Compartilhar';
import { Voltar, toast } from '../components/ui';
import { useDB, useUsuario } from '../store/db';
import { apagarPost, apoiar, contribuir, destacar, emDestaqueMateria, incorporar, publicarMateria } from '../store/edicao';

const dataLonga = (t: number) => new Date(t).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function MateriaPage() {
  const { id } = useParams();
  const u = useUsuario()!;
  const m = useDB((d) => d.materias.find((x) => x.id === id));
  const todas = useDB((d) => d.contribuicoes);
  const contribs = useMemo(() => todas.filter((c) => c.materiaId === id), [todas, id]);
  if (!m) return <><Voltar /><div className="empty">Matéria não encontrada.</div></>;
  const ed = EDITORIAS[m.editoria];
  const incorporadas = contribs.filter((c) => c.incorporada).sort((x, y) => x.incorporada! - y.incorporada!);
  return (
    <article className="materia" style={{ ['--c' as string]: ed.cor }}>
      <Voltar para="/feed" />
      <div className="ed-rotulo"><span style={{ color: ed.cor }}>{ed.nome}</span><span>{ed.sobre}</span><span>{m.bairro}</span></div>
      {m.patrocinio && <div className="ed-pago materia-pago">Conteúdo patrocinado por {m.patrocinio}</div>}
      <h1 className="materia-titulo">{m.titulo}</h1>
      <p className="materia-fina">{m.linhaFina}</p>
      <div className="materia-assina"><b>{m.assinatura}</b><span>{dataLonga(m.t)}{m.atualizadaEm > m.t + 60_000 ? `. Atualizada ${haQuanto(m.atualizadaEm)}` : ''}</span></div>
      <div className="materia-corpo">{m.corpo.split(/\n\s*\n/).map((par, i) => <p key={i}>{par}</p>)}</div>

      {incorporadas.length > 0 && (
        <section className="materia-atual">
          <div className="flabel"><IconeColmeia /> Atualizações da colmeia</div>
          {incorporadas.map((c) => <div key={c.id} className="materia-atual-item"><span className="hint">{haQuanto(c.incorporada!)}, com {c.nome}</span><p>{c.txt}</p></div>)}
        </section>
      )}

      {u.equipeCelus && <PainelRedacao m={m} />}

      <Colmeia m={m} contribs={contribs} />
      <Comentarios alvo={'m:' + m.id} />
      <div style={{ marginTop: 18 }}><Compartilhar d={{ rotulo: ed.nome, titulo: m.titulo, sub: m.linhaFina, caminho: `/materia/${m.id}`, cor: ed.cor }} rotulo="Compartilhar a matéria" /></div>
    </article>
  );
}

function Colmeia({ m, contribs }: { m: Materia; contribs: Contribuicao[] }) {
  const u = useUsuario()!;
  const [tipo, setTipo] = useState<TipoContribuicao>('info');
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const lista = [...contribs].sort((x, y) => y.apoios.length - x.apoios.length || y.t - x.t);
  return (
    <section className="colmeia">
      <h2><IconeColmeia tamanho={18} /> Colmeia <span className="num hint">{contribs.length}</span></h2>
      <p className="hint" style={{ marginTop: -6 }}>Esta matéria é viva. Acrescente o que você sabe ou viu. Confirme o que os outros trouxeram. A redação confere e leva o melhor para o texto, e quem contribuiu ganha bês.</p>
      <div className="colmeia-nova box">
        <div className="chips">{Object.entries(TIPOS_CONTRIBUICAO).map(([k, t]) => <button key={k} className="chip" aria-pressed={tipo === k} onClick={() => setTipo(k as TipoContribuicao)}>{t.nome}</button>)}</div>
        <textarea id="colmeia-txt" rows={3} maxLength={500} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={TIPOS_CONTRIBUICAO[tipo].dica} />
        {erro && <p className="erro">{erro}</p>}
        <button className="btn sm" onClick={() => { const r = contribuir(m.id, tipo, txt); if (r.ok) { setTxt(''); setErro(''); toast(r.ganhou ? `Contribuição enviada. Você ganhou ${r.ganhou} bês` : 'Contribuição enviada'); } else setErro(r.erro); }}>Enviar para a colmeia</button>
      </div>
      <div className="stack" style={{ marginTop: 12 }}>
        {lista.map((c) => {
          const apoiei = c.apoios.includes(u.id);
          return (
            <div key={c.id} className={`colmeia-item ${c.tipo} ${c.incorporada ? 'incorporada' : ''}`}>
              <div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}>
                <span className="colmeia-tipo">{TIPOS_CONTRIBUICAO[c.tipo].nome}</span>
                <span className="sp hint">{c.nome}, {haQuanto(c.t)}</span>
                {c.incorporada && <span className="colmeia-ok">Na matéria</span>}
              </div>
              <p>{c.txt}</p>
              <div className="row" style={{ gap: 8 }}>
                <button className="chip colmeia-apoio" aria-pressed={apoiei} disabled={c.userId === u.id} onClick={() => apoiar(c.id)}>{c.tipo === 'pergunta' ? 'Também quero saber' : 'Confirmo'} <span className="num">{c.apoios.length}</span></button>
                {u.equipeCelus && !c.incorporada && c.tipo !== 'pergunta' && <button className="btn sm ghost" onClick={() => { incorporar(c.id); toast('Levado para a matéria'); }}>Levar para a matéria</button>}
              </div>
            </div>
          );
        })}
        {!lista.length && <div className="empty">A colmeia desta matéria ainda está vazia. Seja a primeira pessoa a contribuir.</div>}
      </div>
    </section>
  );
}

function PainelRedacao({ m }: { m: Materia }) {
  const [pat, setPat] = useState(m.patrocinio ?? '');
  const ativo = emDestaqueMateria(m);
  return (
    <div className="box redacao-painel">
      <div className="flabel">Redação</div>
      <p className="hint" style={{ margin: '0 0 8px' }}>{ativo ? `No topo da edição até ${new Date(m.destaqueAte!).toLocaleDateString('pt-BR')}.` : 'Fora do destaque.'}</p>
      <label className="campo">Patrocinado por (vazio = editorial)<input value={pat} maxLength={50} onChange={(e) => setPat(e.target.value)} placeholder="Ex.: Café da Varanda" /></label>
      <div className="row" style={{ gap: 8, marginTop: 8 }}>
        {[1, 3, 7].map((dd) => <button key={dd} className="btn sm ghost" onClick={() => { destacar(m.id, dd, pat); toast(`Em destaque por ${dd} ${dd === 1 ? 'dia' : 'dias'}`); }}>Destacar {dd} {dd === 1 ? 'dia' : 'dias'}</button>)}
        {ativo && <button className="btn sm ghost" onClick={() => { destacar(m.id, 0, pat); toast('Saiu do destaque'); }}>Tirar do destaque</button>}
      </div>
    </div>
  );
}

export function PostPage() {
  const { id } = useParams();
  const u = useUsuario()!;
  const nav = useNavigate();
  const p = useDB((d) => d.postsCidade.find((x) => x.id === id));
  if (!p) return <><Voltar /><div className="empty">Post não encontrado.</div></>;
  return (
    <>
      <Voltar para="/feed" />
      <CartaoPost p={p} aberto />
      <div className="row" style={{ gap: 8, marginTop: 10 }}>
        {u.equipeCelus && <Link className="btn sm ghost" to={`/redacao/nova?post=${p.id}`}>Virar matéria</Link>}
        {(p.autorId === u.id || u.equipeCelus) && <button className="btn sm ghost" onClick={() => { apagarPost(p.id); toast('Post apagado'); nav('/feed'); }}>Apagar</button>}
      </div>
      <Comentarios alvo={'p:' + p.id} />
    </>
  );
}

export function NovaMateria() {
  const u = useUsuario()!;
  const nav = useNavigate();
  const [q] = useSearchParams();
  const post = useDB((d) => d.postsCidade.find((x) => x.id === q.get('post')));
  const [f, setF] = useState({ editoria: 'news' as Editoria, titulo: '', linhaFina: '', corpo: post ? `${post.txt}\n\n` : '', bairro: post?.bairro ?? '', destaqueDias: 0, patrocinio: '' });
  const [erro, setErro] = useState('');
  if (!u.equipeCelus) return <><Voltar /><div className="empty">Só a redação publica matérias. Para testar, ative "Sou da equipe" no seu Perfil.</div></>;
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <>
      <Voltar para="/feed" />
      <div className="eyebrow">Redação</div>
      <h1>Nova matéria</h1>
      {post && <p className="hint">A partir do post de {post.nome}. Avisamos a pessoa quando a matéria sair.</p>}
      <div className="stack" style={{ gap: 14 }}>
        <div><div className="flabel">Editoria</div><div className="chips">{Object.entries(EDITORIAS).map(([k, e]) => <button key={k} className="chip" style={{ ['--c' as string]: e.cor }} aria-pressed={f.editoria === k} onClick={() => set('editoria', k as Editoria)}>{e.nome}</button>)}</div></div>
        <label className="campo">Título<input id="mt-titulo" maxLength={110} value={f.titulo} onChange={(e) => set('titulo', e.target.value)} /></label>
        <label className="campo">Linha fina<input id="mt-fina" maxLength={220} value={f.linhaFina} onChange={(e) => set('linhaFina', e.target.value)} placeholder="Uma frase que resume e puxa a leitura" /></label>
        <label className="campo">Texto (deixe uma linha em branco entre parágrafos)<textarea id="mt-corpo" rows={10} value={f.corpo} onChange={(e) => set('corpo', e.target.value)} /></label>
        <label className="campo">Bairro<input id="mt-bairro" maxLength={40} value={f.bairro} onChange={(e) => set('bairro', e.target.value)} /></label>
        <div className="grid2">
          <label className="campo">Destaque no topo<select id="mt-destaque" value={f.destaqueDias} onChange={(e) => set('destaqueDias', Number(e.target.value))}>{[0, 1, 3, 7, 15].map((dd) => <option key={dd} value={dd}>{dd ? `${dd} ${dd === 1 ? 'dia' : 'dias'}` : 'Sem destaque'}</option>)}</select></label>
          <label className="campo">Patrocinado por<input id="mt-pat" maxLength={50} value={f.patrocinio} onChange={(e) => set('patrocinio', e.target.value)} placeholder="Vazio = editorial" /></label>
        </div>
        <p className="hint">Conteúdo pago sai sempre marcado como "Patrocinado por", para o leitor saber.</p>
        {erro && <p className="erro">{erro}</p>}
        <button className="btn" onClick={() => { const r = publicarMateria({ ...f, dePost: post?.id }); if (r.ok) { toast('Matéria publicada'); nav(`/materia/${r.id}`); } else setErro(r.erro); }}>Publicar na edição</button>
      </div>
    </>
  );
}
