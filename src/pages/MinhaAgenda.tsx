import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast, useAgora } from '../components/ui';
import type { Compromisso } from '../data/types';
import { choques, deInput, diaInput, horaMin, horarioNoDia, inicioDia, inicioSemana, itensDaAgenda, itensDoDia, somarDias, type ItemMeuDia } from '../lib/compromissos';
import { brl } from '../lib/format';
import { apagarCompromisso, salvarCompromisso } from '../store/acoes';
import { useDB, useUsuario } from '../store/db';

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const LEGENDA = [['recebida', 'Reservas e serviços'], ['minha', 'Você reservou'], ['evento', 'Seu evento'], ['pessoal', 'Compromisso'], ['fechado', 'Fechado']] as const;
const diaLongo = (t: number) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const diaCurto = (t: number) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

function useItens(): ItemMeuDia[] {
  const u = useUsuario()!;
  const anuncios = useDB((d) => d.anuncios);
  const reservas = useDB((d) => d.reservas);
  const compromissos = useDB((d) => d.compromissos);
  const usuarios = useDB((d) => d.usuarios);
  return useMemo(() => itensDaAgenda(u.id, anuncios, reservas, compromissos, usuarios), [u.id, anuncios, reservas, compromissos, usuarios]);
}

/** Resumo de hoje, no topo do Painel. */
export function ResumoAgenda() {
  const agora = useAgora(60_000);
  const itens = useItens();
  const hoje = itensDoDia(itens, inicioDia(agora)).filter((i) => i.tipo !== 'fechado');
  const prox = itens.find((i) => i.tipo !== 'fechado' && !i.diaInteiro && i.inicio > agora);
  return (
    <Link to="/renda/agenda" className="box mag-resumo">
      <span className="mag-num num">{new Date(agora).getDate()}</span>
      <span className="sp" style={{ minWidth: 0 }}>
        <b>{hoje.length ? `Hoje: ${hoje.length} na agenda` : 'Hoje: agenda livre'}</b>
        <span className="hint" style={{ display: 'block' }}>{prox ? `Próximo: ${prox.titulo}, ${inicioDia(prox.inicio) === inicioDia(agora) ? '' : `${diaCurto(prox.inicio)}, `}${horaMin(prox.inicio)}` : 'Anote compromissos e veja suas reservas'}</span>
      </span>
      <span aria-hidden="true">›</span>
    </Link>
  );
}

export function MinhaAgenda() {
  const agora = useAgora(60_000);
  const hoje = inicioDia(agora);
  const itens = useItens();
  const [dia, setDia] = useState(hoje);
  const [form, setForm] = useState<Compromisso | 'novo' | null>(null);

  const semana = inicioSemana(dia);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(semana, i));
  const doDia = itensDoDia(itens, dia);
  const emChoque = useMemo(() => choques(itens), [itens]);
  const temChoque = doDia.some((i) => emChoque.has(i.id));
  const ganhos = doDia.filter((i) => i.inicio >= dia).reduce((s, i) => s + (i.valor ?? 0), 0);
  const depois = itens.filter((i) => i.tipo !== 'fechado' && i.inicio >= somarDias(dia, 1) && i.fim > agora).slice(0, 5);
  const ir = (t: number) => { setDia(inicioDia(t)); setForm(null); };

  return (
    <>
      <h1>Minha agenda</h1>
      <div className="mag-topo">
        <button className="btn sm ghost" onClick={() => ir(somarDias(dia, -7))} aria-label="Semana anterior">‹</button>
        <b className="sp mag-mes">{new Date(dia).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b>
        {dia !== hoje && <button className="btn sm ghost" onClick={() => ir(hoje)}>Hoje</button>}
        <button className="btn sm ghost" onClick={() => ir(somarDias(dia, 7))} aria-label="Próxima semana">›</button>
      </div>
      <div className="mag-semana" role="group" aria-label="Dias da semana">{dias.map((d, i) => {
        const tipos = [...new Set(itensDoDia(itens, d).map((x) => x.tipo))];
        return (
          <button key={d} className={d === hoje ? 'hoje' : ''} aria-pressed={d === dia} onClick={() => ir(d)} aria-label={`${diaLongo(d)}${tipos.length ? ', com itens' : ', livre'}`}>
            <span>{LETRAS[i]}</span><b className="num">{new Date(d).getDate()}</b>
            <span className="mag-pontos">{tipos.map((t) => <i key={t} className={`mag-${t}`} />)}</span>
          </button>
        );
      })}</div>

      <h2 className="mag-dia">{dia === hoje ? 'Hoje, ' : ''}{diaLongo(dia)}</h2>
      {ganhos > 0 && <p className="hint" style={{ margin: '-6px 0 10px' }}>Você recebe <b className="num">{brl(ganhos)}</b> pelo que começa neste dia, já sem a comissão.</p>}
      {temChoque && <div className="alerta warn" style={{ marginBottom: 10 }}><b>Choque de horário.</b> Você tem duas coisas marcadas ao mesmo tempo.</div>}
      {doDia.length
        ? <div className="stack mag-lista">{doDia.map((i) => <Item key={i.id} i={i} dia={dia} agora={agora} choque={emChoque.has(i.id)} editar={setForm} />)}</div>
        : !form && <div className="empty">Dia livre. Nada marcado por enquanto.</div>}

      {form
        ? <Formulario key={form === 'novo' ? 'novo' : form.id} atual={form === 'novo' ? null : form} dia={dia} fechar={(t) => { setForm(null); if (t) setDia(inicioDia(t)); }} />
        : <button className="btn" style={{ marginTop: 14 }} onClick={() => setForm('novo')}>Anotar compromisso</button>}

      {depois.length > 0 && !form && (
        <>
          <h2>Depois disso</h2>
          <div className="box" style={{ padding: '2px 14px' }}>{depois.map((i) => (
            <button key={i.id} className="mag-depois" onClick={() => { ir(i.inicio); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
              <i className={`mag-${i.tipo}`} /><span className="sp">{i.titulo}</span><span className="hint num">{diaCurto(i.inicio)}{i.diaInteiro ? '' : ` ${horaMin(i.inicio)}`}</span>
            </button>
          ))}</div>
        </>
      )}
      <div className="mag-legenda">{LEGENDA.map(([t, n]) => <span key={t}><i className={`mag-${t}`} />{n}</span>)}</div>
      <p className="hint" style={{ marginTop: 8 }}>Só você vê sua agenda. Reservas, serviços e eventos entram sozinhos. O horário de funcionamento de cada espaço fica no <Link to="/renda">Painel</Link>, em Horários.</p>
    </>
  );
}

function Item({ i, dia, agora, choque, editar }: { i: ItemMeuDia; dia: number; agora: number; choque: boolean; editar: (c: Compromisso) => void }) {
  const [h1, h2] = horarioNoDia(i, dia);
  const agoraMesmo = !i.diaInteiro && !i.estadia && i.inicio <= agora && i.fim > agora;
  const miolo = (
    <>
      <span className="mag-hora num"><b>{h1}</b><span>{h2}</span></span>
      <span className="sp" style={{ minWidth: 0 }}>
        <b className="mag-titulo">{i.titulo}</b>
        <span className="hint" style={{ display: 'block' }}>{i.sub}</span>
        {(agoraMesmo || choque) && <span className="row" style={{ gap: 6, marginTop: 4 }}>{agoraMesmo && <span className="status aprovado">Agora</span>}{choque && <span className="status pendente">Choque de horário</span>}</span>}
      </span>
      {i.valor ? <span className="preco">{brl(i.valor)}</span> : i.compromisso ? <span className="hint">Editar</span> : null}
    </>
  );
  const classe = `box mag-item mag-${i.tipo} ${i.fim <= agora ? 'passou' : ''}`;
  return i.compromisso ? <button className={classe} onClick={() => editar(i.compromisso!)}>{miolo}</button> : <Link className={classe} to={i.link ?? '/renda'}>{miolo}</Link>;
}

function Formulario({ atual, dia, fechar }: { atual: Compromisso | null; dia: number; fechar: (inicio?: number) => void }) {
  const uid = useDB((d) => d.sessao);
  const anuncios = useDB((d) => d.anuncios);
  const espacos = anuncios.filter((a) => a.donoId === uid && a.status !== 'recusado' && a.status !== 'convite' && (a.tipoPreco === 'pacote' || a.tipoPreco === 'diaria'));
  const [f, setF] = useState({
    titulo: atual?.titulo ?? '', data: diaInput(atual?.inicio ?? dia), diaInteiro: !!atual?.diaInteiro,
    de: atual && !atual.diaInteiro ? horaMin(atual.inicio) : '09:00', ate: atual && !atual.diaInteiro ? horaMin(atual.fim) : '10:00',
    nota: atual?.nota ?? '', anuncioId: atual?.anuncioId ?? '',
  });
  const [erro, setErro] = useState('');
  const vira = !f.diaInteiro && f.ate < f.de;

  function salvar(e: FormEvent) {
    e.preventDefault();
    if (!f.data || (!f.diaInteiro && (!f.de || !f.ate))) return setErro('Escolha o dia e o horário.');
    if (!f.diaInteiro && f.de === f.ate) return setErro('O fim precisa ser diferente do começo.');
    const base = deInput(f.data);
    const inicio = f.diaInteiro ? base : deInput(f.data, f.de);
    // Terminou "antes" de começar: vira a noite e acaba no dia seguinte.
    const fim = f.diaInteiro ? somarDias(base, 1) : vira ? deInput(diaInput(somarDias(base, 1)), f.ate) : deInput(f.data, f.ate);
    const r = salvarCompromisso({ titulo: f.titulo, inicio, fim, diaInteiro: f.diaInteiro || undefined, nota: f.nota, anuncioId: f.anuncioId || undefined }, atual?.id);
    if (!r.ok) return setErro(r.erro);
    toast(atual ? 'Compromisso atualizado' : 'Anotado na sua agenda');
    fechar(inicio);
  }

  return (
    <form className="box stack mag-form" onSubmit={salvar}>
      <b>{atual ? 'Editar compromisso' : 'Novo compromisso'}</b>
      <label className="campo">O que é<input id="mc-titulo" maxLength={80} placeholder="Ex.: faxina da varanda" value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></label>
      <label className="campo">Dia<input id="mc-data" type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} /></label>
      <label className="check"><input id="mc-inteiro" type="checkbox" checked={f.diaInteiro} onChange={(e) => setF({ ...f, diaInteiro: e.target.checked })} /><span>Dia inteiro</span></label>
      {!f.diaInteiro && (
        <div className="grid2">
          <label className="campo">Começa<input id="mc-de" type="time" value={f.de} onChange={(e) => setF({ ...f, de: e.target.value })} /></label>
          <label className="campo">Termina<input id="mc-ate" type="time" value={f.ate} onChange={(e) => setF({ ...f, ate: e.target.value })} /></label>
        </div>
      )}
      {vira && <span className="hint">Termina no dia seguinte.</span>}
      {espacos.length > 0 && (
        <label className="campo">Fechar um espaço nesse horário?
          <select id="mc-fecha" value={f.anuncioId} onChange={(e) => setF({ ...f, anuncioId: e.target.value })}>
            <option value="">Não, é só para mim</option>
            {espacos.map((a) => <option key={a.id} value={a.id}>{a.titulo}</option>)}
          </select>
        </label>
      )}
      {f.anuncioId && <span className="hint">Ninguém consegue reservar esse espaço enquanto o compromisso durar.</span>}
      <label className="campo">Anotação (opcional)<input id="mc-nota" maxLength={160} placeholder="Ex.: levar lençóis limpos" value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} /></label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="row">
        <button className="btn sm">Salvar</button>
        <button type="button" className="btn sm ghost" onClick={() => fechar()}>Cancelar</button>
        {atual && <button type="button" className="btn sm ghost" style={{ marginLeft: 'auto', color: 'var(--bad)' }} onClick={() => { apagarCompromisso(atual.id); toast('Compromisso apagado'); fechar(); }}>Apagar</button>}
      </div>
    </form>
  );
}
