// Vagas: a página de cada vaga (candidatura, candidatos e conversa) e o formulário de publicar.
// Só componentes sem props aqui: as rotas carregam este arquivo sob demanda.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CATEGORIAS, EMPREGOS, PROFISSOES, REGIMES, UNIDADES_VAGA, nomeVaga, pagamentoVaga } from '../data/catalogo';
import type { Candidatura, RegimeVaga, TipoVaga, Vaga } from '../data/types';
import { EscolherLocal } from '../components/EscolherLocal';
import { BlocoCurriculo } from '../components/BlocoCurriculo';
import { IconeVaga, corVaga, rotuloTipoVaga } from '../components/Vagas';
import { Voltar, toast, useLocalizacao } from '../components/ui';
import { centroPiloto, type Ponto } from '../lib/geo';
import { nomeCurto } from '../lib/ranking';
import { useDB, useUsuario } from '../store/db';
import { candidatar, decidirCandidato, desistir, encerrarVaga, mensagemVaga, publicarVaga } from '../store/vagas';

const quando = (t: number) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function VagaPage() {
  const { id } = useParams();
  const u = useUsuario()!;
  const v = useDB((d) => d.vagas.find((x) => x.id === id));
  const cands = useDB((d) => d.candidaturas).filter((c) => c.vagaId === id);
  if (!v) return <><Voltar /><div className="empty">Vaga não encontrada.</div></>;
  const dono = v.donoId === u.id;
  const minha = cands.find((c) => c.userId === u.id);
  const cor = corVaga(v);
  return (
    <>
      <Voltar />
      <div className="vaga-topo" style={{ ['--c' as string]: cor }}>
        <span className="eyebrow" style={{ color: cor }}><IconeVaga tamanho={14} /> {rotuloTipoVaga(v)}</span>
        <h1>{v.titulo}</h1>
        <div className="meta">{v.contratante}, {v.bairro}</div>
      </div>
      <div className="vaga-fatos">
        <div><span>Paga</span><b className="num">{pagamentoVaga(v)}</b>{v.pagamento ? <i>{UNIDADES_VAGA[v.unidade]}</i> : null}</div>
        <div><span>Função</span><b>{nomeVaga(v)}</b><i>{CATEGORIAS.servicos.subs[v.nicho]}</i></div>
        <div><span>{v.tipo === 'freela' ? 'Quando' : 'Jornada'}</span><b>{(v.tipo === 'freela' ? v.quando : v.jornada) || 'A combinar'}</b></div>
        <div><span>Vagas</span><b className="num">{v.quantidade}</b></div>
      </div>
      <p style={{ whiteSpace: 'pre-line' }}>{v.descricao}</p>
      {v.status !== 'aprovado' && <div className="alerta">{{ pendente: 'Esta vaga está com a curadoria. Ela aparece no mapa assim que for aprovada.', recusado: 'Esta vaga não foi aprovada.', encerrada: 'Esta vaga foi encerrada.', aprovado: '' }[v.status]}</div>}
      {dono ? <Candidatos v={v} cands={cands} /> : <Candidatar v={v} minha={minha} />}
    </>
  );
}

function Candidatar({ v, minha }: { v: Vaga; minha?: Candidatura }) {
  const u = useUsuario()!;
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  if (minha) return (
    <div className="box" style={{ padding: 14, marginTop: 14 }}>
      <b>{{ enviada: 'Candidatura enviada', escolhida: 'Você foi escolhido!', recusada: 'A vaga seguiu com outra pessoa' }[minha.status]}</b>
      <p className="hint" style={{ margin: '4px 0 0' }}>{minha.status === 'enviada' ? `Enviada em ${quando(minha.t)}. Avisamos você quando ${v.contratante} responder.` : minha.status === 'escolhida' ? 'Combine os detalhes na conversa abaixo.' : 'Obrigado por se candidatar. Tem mais vagas no mapa.'}</p>
      {minha.status === 'enviada' && <button className="btn sm ghost" style={{ marginTop: 10 }} onClick={() => { desistir(v.id); toast('Candidatura retirada'); }}>Retirar candidatura</button>}
      {minha.status === 'escolhida' && <Conversa c={minha} />}
    </div>
  );
  if (v.status !== 'aprovado') return null;
  const temCv = !!u.curriculo;
  return (
    <div className="box vaga-candidatar" style={{ padding: 14, marginTop: 14 }}>
      <h2 style={{ marginTop: 0 }}>Quero essa vaga</h2>
      {temCv
        ? <p className="hint" style={{ marginTop: -6 }}>{v.contratante} vai ver seu currículo: <b>{u.curriculo!.titulo || 'sem título'}</b>. <Link to="/perfil/curriculo">Revisar</Link></p>
        : <p className="hint" style={{ marginTop: -6 }}>Quem tem currículo é escolhido mais vezes. <Link to="/perfil/curriculo">Montar meu currículo</Link></p>}
      <label className="campo">Mensagem para quem contrata (opcional)<textarea id="vaga-msg" rows={3} maxLength={400} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ex.: Já trabalhei em buffet por 2 anos e tenho a roupa preta." /></label>
      {erro && <p className="erro">{erro}</p>}
      <button className="btn" onClick={() => { const r = candidatar(v.id, msg); if (r.ok) { toast('Candidatura enviada'); setErro(''); } else setErro(r.erro); }}>Candidatar-me</button>
      <p className="hint" style={{ marginTop: 8 }}>Ninguém cobra para você se candidatar. Se pedirem dinheiro, denuncie.</p>
    </div>
  );
}

function Candidatos({ v, cands }: { v: Vaga; cands: Candidatura[] }) {
  const usuarios = useDB((d) => d.usuarios);
  const [aberto, setAberto] = useState<string | null>(null);
  return (
    <>
      <h2>Candidatos <span className="num hint">{cands.length}</span></h2>
      {!cands.length && <div className="empty">{v.status === 'aprovado' ? 'Ninguém se candidatou ainda. Avisamos você quando chegar alguém.' : 'Os candidatos aparecem aqui quando a vaga estiver no mapa.'}</div>}
      <div className="stack">{cands.map((c) => {
        const p = usuarios[c.userId];
        const cv = p?.curriculo;
        return (
          <div key={c.id} className="box vaga-cand" style={{ padding: 14 }}>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <div className="sp"><b>{p ? nomeCurto(p.nome) : 'Pessoa'}</b><div className="hint">{cv?.titulo || 'Sem currículo'}. {quando(c.t)}</div></div>
              <span className={`vaga-st ${c.status}`}>{{ enviada: 'Nova', escolhida: 'Escolhida', recusada: 'Recusada' }[c.status]}</span>
            </div>
            {c.mensagem && <p style={{ margin: '8px 0 0' }}>“{c.mensagem}”</p>}
            <div className="row" style={{ marginTop: 10 }}>
              {cv && <button className="btn sm ghost" onClick={() => setAberto(aberto === c.id ? null : c.id)}>{aberto === c.id ? 'Fechar currículo' : 'Ver currículo'}</button>}
              <Link className="btn sm ghost" to={`/pessoa/${c.userId}`}>Perfil</Link>
              {c.status === 'enviada' && <>
                <button className="btn sm" onClick={() => { decidirCandidato(c.id, 'escolhida'); toast('Pessoa escolhida. Avisamos ela.'); }}>Escolher</button>
                <button className="btn sm ghost" onClick={() => decidirCandidato(c.id, 'recusada')}>Recusar</button>
              </>}
            </div>
            {aberto === c.id && cv && <div style={{ marginTop: 12 }}><BlocoCurriculo c={cv} /></div>}
            {c.status === 'escolhida' && <Conversa c={c} />}
          </div>
        );
      })}</div>
      {v.status !== 'encerrada' && <button className="btn ghost" style={{ marginTop: 16 }} onClick={() => { encerrarVaga(v.id); toast('Vaga encerrada'); }}>Encerrar vaga</button>}
    </>
  );
}

function Conversa({ c }: { c: Candidatura }) {
  const u = useUsuario()!;
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  return (
    <div className="vaga-conversa">
      <div className="flabel">Conversa da vaga</div>
      {(c.conversa ?? []).map((m, i) => <div key={i} className={`am-msg ${m.de === u.id ? 'eu' : ''}`}>{m.txt}</div>)}
      {!c.conversa?.length && <p className="hint" style={{ margin: '0 0 8px' }}>Combinem horário, local e o que levar. Telefone e links ficam de fora.</p>}
      <div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}>
        <input className="sp" aria-label="Mensagem" value={txt} maxLength={500} onChange={(e) => setTxt(e.target.value)} placeholder="Escreva aqui" />
        <button className="btn sm" onClick={() => { const r = mensagemVaga(c.id, txt); if (r.ok) { setTxt(''); setErro(''); } else setErro(r.erro); }}>Enviar</button>
      </div>
      {erro && <p className="erro">{erro}</p>}
    </div>
  );
}

type Rascunho = {
  tipo: TipoVaga; nicho: string; profissao: string; profissaoLivre: string; titulo: string; descricao: string; contratante: string;
  bairro: string; local: Ponto | null; pagamento: string; unidade: Vaga['unidade']; quando: string; regime: RegimeVaga; jornada: string; quantidade: string;
};

export function PublicarVaga() {
  const u = useUsuario()!;
  const gps = useLocalizacao();
  const nav = useNavigate();
  const [f, setF] = useState<Rascunho>({
    tipo: 'freela', nicho: 'restaurante', profissao: Object.keys(PROFISSOES.restaurante)[0], profissaoLivre: '', titulo: '', descricao: '', contratante: u.nome,
    bairro: '', local: null, pagamento: '', unidade: 'servico', quando: '', regime: 'clt', jornada: '', quantidade: '1',
  });
  const [erro, setErro] = useState('');
  const set = <K extends keyof Rascunho>(k: K, val: Rascunho[K]) => setF((x) => ({ ...x, [k]: val }));
  const fixa = f.tipo === 'fixa';
  const enviar = () => {
    const onde = f.local ?? gps ?? centroPiloto();
    const r = publicarVaga({
      tipo: f.tipo, nicho: f.nicho, profissao: f.profissao, profissaoLivre: f.profissaoLivre, titulo: f.titulo, descricao: f.descricao, contratante: f.contratante,
      bairro: f.bairro, lat: onde.lat, lng: onde.lng, pagamento: Number(f.pagamento.replace(/\D/g, '')) || 0, unidade: fixa ? 'mes' : f.unidade,
      quando: f.quando, regime: f.regime, jornada: f.jornada, quantidade: Number(f.quantidade) || 1,
    });
    if (!r.ok) { setErro(r.erro); return; }
    toast('Vaga enviada para a curadoria');
    nav(`/vaga/${r.id}`);
  };
  return (
    <>
      <Voltar para="/renda" />
      <h1>Publicar vaga</h1>
      <p className="lead">Para pessoas e empresas. A vaga aparece no mapa, em Freelancers ou em Empregos, depois que a curadoria aprovar.</p>
      <div className="stack" style={{ gap: 16 }}>
        <div><div className="flabel">Tipo de vaga</div><div className="chips">
          <button type="button" className="chip" aria-pressed={!fixa} onClick={() => set('tipo', 'freela')}>Freela (trabalho avulso)</button>
          <button type="button" className="chip" aria-pressed={fixa} onClick={() => set('tipo', 'fixa')} style={{ ['--c' as string]: EMPREGOS.cor }}>Emprego fixo</button>
        </div></div>
        <div><div className="flabel">Área</div><div className="chips">{Object.entries(CATEGORIAS.servicos.subs).map(([k, n]) => (
          <button type="button" key={k} className="chip" aria-pressed={f.nicho === k} onClick={() => setF((x) => ({ ...x, nicho: k, profissao: Object.keys(PROFISSOES[k])[0] }))}>{n}</button>
        ))}</div></div>
        <div><div className="flabel">Profissão</div><div className="chips">{Object.entries(PROFISSOES[f.nicho]).map(([k, n]) => (
          <button type="button" key={k} className="chip" aria-pressed={f.profissao === k} onClick={() => set('profissao', k)}>{n}</button>
        ))}</div></div>
        {f.profissao === 'outro' && <label className="campo">Qual é a profissão?<input id="vg-prof-livre" maxLength={40} value={f.profissaoLivre} onChange={(e) => set('profissaoLivre', e.target.value)} placeholder="Ex.: Auxiliar administrativo, repositor, vendedor" /></label>}
        <label className="campo">Título da vaga<input id="vg-titulo" maxLength={70} value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder={fixa ? 'Ex.: Atendente de café' : 'Ex.: Garçom para festa de sábado'} /></label>
        <label className="campo">O que a pessoa vai fazer<textarea id="vg-desc" rows={4} maxLength={600} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Tarefas, experiência que ajuda, o que vocês oferecem." /></label>
        <label className="campo">Quem contrata<input id="vg-contratante" maxLength={50} value={f.contratante} onChange={(e) => set('contratante', e.target.value)} placeholder="Nome da empresa ou o seu" /></label>
        <div className="grid2">
          <label className="campo">{fixa ? 'Salário por mês (R$)' : 'Quanto paga (R$)'}<input id="vg-pag" inputMode="numeric" value={f.pagamento} onChange={(e) => set('pagamento', e.target.value)} placeholder={fixa ? 'Vazio = a combinar' : 'Ex.: 180'} /></label>
          {fixa
            ? <label className="campo">Regime<select id="vg-regime" value={f.regime} onChange={(e) => set('regime', e.target.value as RegimeVaga)}>{Object.entries(REGIMES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            : <label className="campo">Por<select id="vg-unidade" value={f.unidade} onChange={(e) => set('unidade', e.target.value as Vaga['unidade'])}>{(['servico', 'hora', 'dia'] as const).map((k) => <option key={k} value={k}>{UNIDADES_VAGA[k].replace('por ', '').replace('pelo ', '')}</option>)}</select></label>}
        </div>
        {fixa
          ? <label className="campo">Jornada<input id="vg-jornada" maxLength={80} value={f.jornada} onChange={(e) => set('jornada', e.target.value)} placeholder="Ex.: 6x1, das 7h às 15h20" /></label>
          : <label className="campo">Quando é o trabalho<input id="vg-quando" maxLength={80} value={f.quando} onChange={(e) => set('quando', e.target.value)} placeholder="Ex.: Sábado, das 18h às 23h" /></label>}
        <div className="grid2">
          <label className="campo">Bairro<input id="vg-bairro" maxLength={40} value={f.bairro} onChange={(e) => set('bairro', e.target.value)} placeholder="Ex.: Centro" /></label>
          <label className="campo">Quantas pessoas<input id="vg-qtd" inputMode="numeric" value={f.quantidade} onChange={(e) => set('quantidade', e.target.value.replace(/\D/g, '').slice(0, 2))} /></label>
        </div>
        <div><div className="flabel">Onde é o trabalho</div>
          <EscolherLocal valor={f.local ?? gps ?? centroPiloto()} gps={gps} onChange={(p) => set('local', p)} /></div>
        <p className="hint">Sem telefone, e-mail ou link no texto: quem se candidata fala com você pelo app. Nunca cobre nada de quem se candidata.</p>
        {erro && <p className="erro">{erro}</p>}
        <button className="btn" onClick={enviar}>Enviar para aprovação</button>
      </div>
    </>
  );
}
