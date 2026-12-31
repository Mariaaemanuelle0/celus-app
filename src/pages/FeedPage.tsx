import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CATEGORIAS, nomeTipo } from '../data/catalogo';
import type { Anuncio, Materia, PostCidade, Story } from '../data/types';
import { StoryRing } from '../components/Stories';
import { CartaoMateria, CartaoPost, Manchete } from '../components/Edicao';
import { Miniatura, Voltar, lerImagem, toast, useLocalizacao } from '../components/ui';
import { rotuloPreco } from '../lib/format';
import { centroPiloto, distanciaKm, formatarDistancia } from '../lib/geo';
import { alternarSonho, curtir, podePostar, postarStory, storiesVisiveis } from '../store/acoes';
import { useDB, useUsuario } from '../store/db';
import { emDestaqueMateria, postarNaCidade } from '../store/edicao';

type Item = { k: 'materia'; m: Materia; t: number } | { k: 'post'; p: PostCidade; t: number } | { k: 'anuncio'; a: Anuncio; t: number };
const FILTROS = { tudo: 'Tudo', materias: 'Matérias', cidade: 'Da cidade', classificados: 'Classificados' } as const;

/**
 * Feed = a edição viva do JOURNAL B.: manchete (destaque editorial ou pago), matérias com colmeia,
 * posts de quem está na cidade e classificados (os anúncios do mapa).
 */
export function FeedPage() {
  const onde = useLocalizacao() ?? centroPiloto();
  const u = useUsuario()!;
  const anuncios = useDB((d) => d.anuncios);
  const stories = useDB((d) => d.stories);
  const denuncias = useDB((d) => d.denuncias);
  const materias = useDB((d) => d.materias);
  const posts = useDB((d) => d.postsCidade);
  const [filtro, setFiltro] = useState<keyof typeof FILTROS>('tudo');

  const porLocal = useMemo(() => {
    const m = new Map<string, Story[]>();
    storiesVisiveis(stories, denuncias).forEach((s) => m.set(s.anuncioId, [...(m.get(s.anuncioId) ?? []), s]));
    return [...m.entries()].map(([id, l]) => ({ a: anuncios.find((x) => x.id === id)!, l: l.sort((x, y) => x.criado - y.criado) }))
      .filter((x) => x.a).sort((x, y) => distanciaKm(onde, x.a) - distanciaKm(onde, y.a));
  }, [stories, denuncias, anuncios, onde]);

  const destaques = useMemo(() => materias.filter(emDestaqueMateria).sort((x, y) => Number(!!y.patrocinio) - Number(!!x.patrocinio) || y.atualizadaEm - x.atualizadaEm), [materias]);
  const manchete = filtro === 'tudo' || filtro === 'materias' ? destaques[0] : undefined;

  const itens = useMemo<Item[]>(() => {
    const ms: Item[] = filtro === 'tudo' || filtro === 'materias' ? materias.filter((m) => m.id !== manchete?.id).map((m) => ({ k: 'materia', m, t: emDestaqueMateria(m) ? Infinity : m.atualizadaEm })) : [];
    const ps: Item[] = filtro === 'tudo' || filtro === 'cidade' ? posts.map((p) => ({ k: 'post', p, t: p.t })) : [];
    const lista = [...ms, ...ps].sort((x, y) => y.t - x.t);
    if (filtro === 'tudo' || filtro === 'classificados') {
      const cls = anuncios.filter((a) => a.status === 'aprovado' && a.categoria !== 'imoveis')
        .sort((x, y) => y.criadoEm - x.criadoEm || distanciaKm(onde, x) - distanciaKm(onde, y)).slice(0, filtro === 'tudo' ? 12 : 20);
      if (filtro === 'classificados') return cls.map((a) => ({ k: 'anuncio', a, t: a.criadoEm }));
      // Um classificado a cada três itens da edição, como num jornal.
      const out: Item[] = []; let j = 0;
      lista.forEach((it, i) => { out.push(it); if (i % 3 === 2 && cls[j]) out.push({ k: 'anuncio', a: cls[j++], t: 0 }); });
      while (j < cls.length) out.push({ k: 'anuncio', a: cls[j++], t: 0 });
      return out;
    }
    return lista;
  }, [filtro, materias, posts, anuncios, manchete, onde]);

  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <>
      <div className="ed-cabeca">
        <span className="eyebrow"><span className="ao-vivo" aria-hidden="true" /> Jornal vivo</span>
        <span className="eyebrow ed-data">{hoje}</span>
      </div>
      <h1 className="ed-titulo">A edição de hoje</h1>
      {u.equipeCelus && <Link to="/redacao/nova" className="btn sm ghost ed-redacao">Redação: nova matéria</Link>}

      <Escrever />

      <div className="chips ed-filtros" role="group" aria-label="Seções">
        {Object.entries(FILTROS).map(([k, n]) => <button key={k} className="chip" aria-pressed={filtro === k} onClick={() => setFiltro(k as keyof typeof FILTROS)}>{n}</button>)}
        <Link to="/amarelinho" className="chip amarelinho-link">Amarelinho</Link>
      </div>

      {manchete && <Manchete m={manchete} />}

      {(filtro === 'tudo' || filtro === 'cidade') && <>
        <div className="flabel ed-sec">Ao vivo nos lugares</div>
        <div className="stories">
          {porLocal.length ? porLocal.map(({ a, l }) => <StoryRing key={a.id} lista={l} rotulo={a.titulo} cor={CATEGORIAS[a.categoria].cor} />)
            : <span className="hint">Nenhum story no ar por perto agora.</span>}
        </div>
      </>}

      <div className="stack ed-lista">
        {itens.map((it) => it.k === 'materia' ? <CartaoMateria key={'m' + it.m.id} m={it.m} />
          : it.k === 'post' ? <CartaoPost key={'p' + it.p.id} p={it.p} />
          : <Classificado key={'a' + it.a.id} a={it.a} />)}
        {!itens.length && <div className="empty">Nada por aqui ainda.</div>}
      </div>
    </>
  );
}

/** Caixa para escrever na edição: o post comum de quem está na cidade. */
function Escrever() {
  const [aberto, setAberto] = useState(false);
  const [txt, setTxt] = useState('');
  const [bairro, setBairro] = useState('');
  const [foto, setFoto] = useState<string | undefined>();
  const [erro, setErro] = useState('');
  if (!aberto) return <button className="ed-escrever" onClick={() => setAberto(true)}>O que está acontecendo aí?</button>;
  return (
    <div className="box ed-escrever-aberto">
      <textarea id="ed-post" rows={3} maxLength={500} autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Conte para a cidade: um aviso, uma pergunta, algo que você viu." />
      {foto && <img className="ed-post-foto" src={foto} alt="" />}
      <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
        <input className="sp" aria-label="Bairro" value={bairro} maxLength={40} onChange={(e) => setBairro(e.target.value)} placeholder="Bairro (opcional)" />
        <label className="btn sm ghost" style={{ cursor: 'pointer' }}>Foto<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setFoto(await lerImagem(f)); }} /></label>
      </div>
      {erro && <p className="erro">{erro}</p>}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn sm ghost" onClick={() => { setAberto(false); setErro(''); }}>Cancelar</button>
        <button className="btn sm" onClick={() => { const r = postarNaCidade(txt, bairro, foto); if (r.ok) { setTxt(''); setFoto(undefined); setAberto(false); setErro(''); toast('Publicado na edição'); } else setErro(r.erro); }}>Publicar</button>
      </div>
    </div>
  );
}

/** Classificado: os anúncios do mapa no meio da edição. */
function Classificado({ a }: { a: Anuncio }) {
  const onde = useLocalizacao() ?? centroPiloto();
  const uid = useDB((d) => d.sessao)!;
  const curtidas = useDB((d) => d.curtidas);
  const sonhos = useDB((d) => d.sonhos);
  const pid = `p-${a.id}`;
  const curti = curtidas.some((c) => c.userId === uid && c.postId === pid);
  const n = curtidas.filter((c) => c.postId === pid).length;
  const salvo = sonhos.some((s) => s.userId === uid && s.anuncioId === a.id);
  return (
    <article className="box post ed-classificado">
      <div className="phead"><span className="pav" style={{ ['--c' as string]: CATEGORIAS[a.categoria].cor }}>{a.titulo.slice(0, 1)}</span>
        <div className="sp" style={{ minWidth: 0 }}><span className="ed-tag">Classificado</span><b>{a.titulo}</b><div className="hint">{nomeTipo(a)} a {formatarDistancia(distanciaKm(onde, a))}</div></div>
        <span className="preco">{rotuloPreco(a, true)}</span></div>
      <Link to={`/anuncio/${a.id}`} className="postimg"><Miniatura a={a} grande /></Link>
      <p className="ptext">{a.descricao}</p>
      <div className="pact">
        <button className="ab" aria-pressed={curti} onClick={() => curtir(pid)} aria-label="Curtir">
          <svg viewBox="0 0 24 24" fill={curti ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg><span className="num">{n}</span></button>
        <button className="ab" aria-pressed={salvo} onClick={() => alternarSonho(a.id)} aria-label="Guardar no livro dos sonhos">
          <svg viewBox="0 0 24 24" fill={salvo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"><path d="M6 4h12v17l-6-4-6 4z" /></svg><span className="num">{a.totalSonhos}</span></button>
        <span className="sp" />
        <Link className="btn sm ghost" to={`/anuncio/${a.id}`}>{a.categoria === 'servicos' ? 'Ver perfil' : 'Ver espaço'}</Link>
      </div>
    </article>
  );
}

export function PostarStory() {
  const { id } = useParams();
  const nav = useNavigate();
  const a = useDB((d) => d.anuncios.find((x) => x.id === id));
  const [img, setImg] = useState<string | undefined>();
  const [legenda, setLegenda] = useState('');
  const [noPerfil, setNoPerfil] = useState(true);
  if (!a) return <div className="empty">Local não encontrado.</div>;
  if (!podePostar(a.id)) return <><Voltar /><div className="empty">Para postar daqui, faça check-in no local ou tenha uma reserva ativa.</div></>;
  return (
    <>
      <Voltar />
      <div className="eyebrow">Novo story</div>
      <h1>{a.titulo}</h1>
      <label className="upload alto">{img ? <img src={img} alt="Sua foto" /> : <span>Toque para tirar ou escolher a foto</span>}
        <input id="s-foto" type="file" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setImg(await lerImagem(f)); }} /></label>
      <div className="stack" style={{ marginTop: 14 }}>
        <label className="campo">Legenda<input id="s-legenda" maxLength={120} value={legenda} onChange={(e) => setLegenda(e.target.value)} placeholder="O prato, o lugar, o momento" /></label>
        <label className="check"><input type="checkbox" checked={noPerfil} onChange={(e) => setNoPerfil(e.target.checked)} /><span>Mostrar também no meu perfil</span></label>
        <div className="dica"><p style={{ margin: 0 }}>O story fica ligado ao local, não à sua localização em tempo real, e some sozinho em 3 horas. Não mostre o rosto de quem não autorizou, nem crianças.</p></div>
        <button className="btn" disabled={!img} onClick={() => { const g = postarStory(a.id, legenda.trim(), img, noPerfil); toast(g ? `Story publicado. Você ganhou ${g} bês` : 'Story publicado'); nav(`/anuncio/${a.id}`); }}>Publicar story</button>
        <p className="hint">No app real, um filtro automático confere a imagem antes de publicar.</p>
      </div>
    </>
  );
}
