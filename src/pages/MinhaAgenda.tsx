import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast, useAgora } from '../components/ui';
import type { Anuncio, Compromisso } from '../data/types';
import { barrasDaSemana, choques, deInput, diaInput, estadoDoDia, horaMin, horarioNoDia, inicioDia, inicioMes, itensDaAgenda, itensDoDia, semanasDoMes, somarDias, somarMeses, type EstadoDia, type ItemMeuDia } from '../lib/compromissos';
import { brl, precoBase } from '../lib/format';
import { apagarCompromisso, fecharDias, salvarCompromisso } from '../store/acoes';
import { useDB, useUsuario } from '../store/db';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const LEGENDA = [['recebida', 'Reservas e serviços'], ['minha', 'Você reservou'], ['evento', 'Seu evento'], ['pessoal', 'Compromisso']] as const;
const ESTADO: Record<EstadoDia, string> = { livre: 'Livre', parcial: 'Parte ocupada', alugado: 'Alugado', fechado: 'Fechado' };
const ehEspaco = (a: Anuncio) => a.tipoPreco === 'pacote' || a.tipoPreco === 'diaria';
const diaLongo = (t: number) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const diaCurto = (t: number) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

function useItens(): ItemMeuDia[] {
  const u = useUsuario()!;
  const anuncios = useDB((d) => d.anuncios);
  const reservas = useDB((d) => d.reservas);
  const compromissos = useDB((d) => d.compromissos);
  const usuarios = useDB((d) => d.usuarios);
  const vagas = useDB((d) => d.vagas);
  const cands = useDB((d) => d.candidaturas);
  return useMemo(() => itensDaAgenda(u.id, anuncios, reservas, compromissos, usuarios, vagas, cands), [u.id, anuncios, reservas, compromissos, usuarios, vagas, cands]);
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
  const uid = useDB((d) => d.sessao);
  const anuncios = useDB((d) => d.anuncios);
  const reservas = useDB((d) => d.reservas);
  const compromissos = useDB((d) => d.compromissos);
  const todos = useItens();
  const [mes, setMes] = useState(inicioMes(hoje));
  const [dia, setDia] = useState(hoje);
  const [filtro, setFiltro] = useState('');
  const [form, setForm] = useState<Compromisso | 'novo' | null>(null);
  /** Escolha de vários dias: começo e fim (null = ainda não tocou). */
  const [varios, setVarios] = useState<{ de: number; ate: number } | 'vazio' | null>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);

  const meus = anuncios.filter((a) => a.donoId === uid && a.status !== 'recusado' && a.status !== 'convite' && a.tipoPreco !== 'valor');
  const espacos = meus.filter(ehEspaco);
  // Com um espaço só, o calendário já mostra as datas livres dele, sem precisar escolher.
  const alvo = espacos.find((a) => a.id === filtro) ?? (!filtro && espacos.length === 1 ? espacos[0] : undefined);
  const itens = filtro ? todos.filter((i) => i.anuncioId === filtro) : todos;
  const nasBarras = itens.filter((i) => i.tipo !== 'fechado' || !alvo);

  const doDia = itensDoDia(itens, dia);
  const emChoque = useMemo(() => choques(todos), [todos]);
  const temChoque = doDia.some((i) => emChoque.has(i.id));
  const fimMes = somarMeses(mes, 1);
  const doMes = itens.filter((i) => i.tipo === 'recebida' && i.valor && i.inicio >= mes && i.inicio < fimMes);
  const ganhosMes = doMes.reduce((s, i) => s + (i.valor ?? 0), 0);
  const estado = (d: number) => (alvo ? estadoDoDia(alvo, d, reservas, compromissos) : null);
  const estadoDia = estado(dia);
  const semanaFechada = !!alvo && alvo.tipoPreco === 'pacote' && !alvo.agenda.dias[new Date(dia).getDay()];

  const mudarMes = (n: number) => { const m = somarMeses(mes, n); setMes(m); setDia(m === inicioMes(hoje) ? hoje : m); setForm(null); };
  const irHoje = () => { setMes(inicioMes(hoje)); setDia(hoje); setForm(null); };
  const tocar = (d: number) => {
    if (varios) return setVarios(varios === 'vazio' || varios.de !== varios.ate ? { de: d, ate: d } : { de: Math.min(varios.de, d), ate: Math.max(varios.de, d) });
    setDia(d); setMes(inicioMes(d)); setForm(null);
  };
  const escolhidos: number[] = [];
  if (varios && varios !== 'vazio') for (let d = varios.de; d <= varios.ate; d = somarDias(d, 1)) escolhidos.push(d);
  const aplicar = (dias: number[], fechar: boolean) => {
    const r = fecharDias(alvo!.id, dias, fechar);
    if (!r.ok) return toast(r.erro);
    toast(`${dias.length === 1 ? 'Dia' : `${dias.length} dias`} ${fechar ? 'fechado' : 'aberto'}${dias.length === 1 ? '' : 's'} para reservas`);
    setVarios(null);
  };

  return (
    <>
      <h1>Minha agenda</h1>
      {meus.length > 1 && (
        <div className="mag-filtros" role="group" aria-label="Ver agenda de">
          <button className="chip" aria-pressed={!filtro} onClick={() => { setFiltro(''); setVarios(null); }}>Tudo</button>
          {meus.map((a) => <button key={a.id} className="chip" aria-pressed={filtro === a.id} onClick={() => { setFiltro(a.id); setVarios(null); }}>{a.titulo}</button>)}
        </div>
      )}
      <div className="mag-topo">
        <b className="sp mag-mes">{new Date(mes).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</b>
        {(mes !== inicioMes(hoje) || dia !== hoje) && <button className="btn sm ghost" onClick={irHoje}>Hoje</button>}
        <button className="btn sm ghost" onClick={() => mudarMes(-1)} aria-label="Mês anterior">‹</button>
        <button className="btn sm ghost" onClick={() => mudarMes(1)} aria-label="Próximo mês">›</button>
      </div>
      {doMes.length > 0 && <p className="hint" style={{ margin: '4px 0 0' }}>{doMes.length} {doMes.length === 1 ? 'reserva' : 'reservas'} no mês, você recebe <b className="num">{brl(ganhosMes)}</b>.</p>}

      <div className={`mag-cal ${varios ? 'escolhendo' : ''}`}
        onTouchStart={(e) => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => { const t = toque.current; if (!t) return; const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) mudarMes(dx < 0 ? 1 : -1); }}>
        <div className="mag-cab" aria-hidden="true">{SEMANA.map((n) => <span key={n}>{n}</span>)}</div>
        {semanasDoMes(mes).map((dias) => {
          const { barras, mais } = barrasDaSemana(nasBarras, dias);
          return (
            <div key={dias[0]} className="mag-sem">
              {dias.map((d, c) => {
                const e = estado(d);
                const passou = d < hoje;
                const n = itensDoDia(itens, d).filter((i) => i.tipo !== 'fechado').length;
                const marcado = varios ? escolhidos.includes(d) : d === dia;
                return (
                  <button key={d} data-dia={diaInput(d)} aria-pressed={marcado} onClick={() => tocar(d)}
                    className={['mag-cel', e ?? '', passou ? 'passou' : '', d === hoje ? 'hoje' : '', inicioMes(d) !== mes ? 'fora' : ''].join(' ')}
                    aria-label={`${diaLongo(d)}${e ? `, ${ESTADO[e].toLowerCase()}` : ''}${n ? `, ${n} na agenda` : ''}`}>
                    <b className="num">{new Date(d).getDate()}</b>
                    {mais[c] > 0 ? <span className="mag-pe">+{mais[c]}</span> : e === 'livre' && !passou && alvo ? <span className="mag-pe">{brl(precoBase({ ...alvo, pacotes: alvo.tipoPreco === 'diaria' ? undefined : alvo.pacotes })).replace(/\s/g, '')}</span> : null}
                  </button>
                );
              })}
              {barras.map((b) => (
                <span key={b.i.id} aria-hidden="true" className={`mag-barra mag-${b.i.tipo} ${b.comeca ? 'ini' : ''} ${b.termina ? 'fim' : ''} ${b.i.fim <= agora ? 'passou' : ''}`}
                  style={{ left: `calc(${(b.de / 7) * 100}% + 2px)`, width: `calc(${((b.ate - b.de) / 7) * 100}% - 4px)`, ['--l' as string]: b.linha }}>{rotulo(b.i, b.comeca)}</span>
              ))}
            </div>
          );
        })}
      </div>

      <div className="mag-legenda">
        {alvo && <><span><i className="q livre" />Livre</span><span><i className="q parcial" />Parte ocupada</span><span><i className="q alugado" />Alugado</span><span><i className="q fechado" />Fechado</span></>}
        {LEGENDA.filter(([t]) => itens.some((i) => i.tipo === t)).map(([t, n]) => <span key={t}><i className={`mag-${t}`} />{n}</span>)}
      </div>
      {!alvo && !filtro && espacos.length > 1 && <p className="hint" style={{ margin: '8px 0 0' }}>Escolha um espaço acima para ver as datas livres e fechar dias.</p>}

      {varios ? (
        <div className="box mag-varios" role="status">
          <b>{!escolhidos.length ? 'Toque no primeiro dia' : escolhidos.length === 1 ? 'Agora toque no último dia' : `${escolhidos.length} dias: ${diaCurto(escolhidos[0])} a ${diaCurto(escolhidos[escolhidos.length - 1])}`}</b>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn sm" disabled={!escolhidos.length} onClick={() => aplicar(escolhidos, true)}>Fechar datas</button>
            <button className="btn sm ghost" disabled={!escolhidos.length} onClick={() => aplicar(escolhidos, false)}>Abrir datas</button>
            <button className="btn sm ghost" onClick={() => setVarios(null)}>Cancelar</button>
          </div>
        </div>
      ) : (
        <>
          <h2 className="mag-dia">{dia === hoje ? 'Hoje, ' : ''}{diaLongo(dia)}</h2>
          {alvo && estadoDia && (
            <div className="row mag-acoes">
              <span className={`status mag-st ${estadoDia}`}>{ESTADO[estadoDia]}</span>
              <span className="sp" />
              {semanaFechada ? <Link className="btn sm ghost" to={`/renda/agenda/${alvo.id}`}>Mudar horários</Link>
                : alvo.agenda.bloqueios.includes(diaInput(dia)) ? <button className="btn sm ghost" onClick={() => aplicar([dia], false)}>Abrir este dia</button>
                  : dia >= hoje && estadoDia === 'livre' ? <button className="btn sm ghost" onClick={() => aplicar([dia], true)}>Fechar este dia</button> : null}
              <button className="btn sm ghost" onClick={() => { setVarios('vazio'); setForm(null); }}>Vários dias</button>
            </div>
          )}
          {temChoque && <div className="alerta warn" style={{ marginBottom: 10 }}><b>Choque de horário.</b> Você tem duas coisas marcadas ao mesmo tempo.</div>}
          {doDia.length
            ? <div className="stack mag-lista">{doDia.map((i) => <Item key={i.id} i={i} dia={dia} agora={agora} choque={emChoque.has(i.id)} editar={setForm} />)}</div>
            : !form && <div className="empty">Nada marcado neste dia.</div>}
          {form
            ? <Formulario key={form === 'novo' ? 'novo' : form.id} atual={form === 'novo' ? null : form} dia={dia} fechar={(t) => { setForm(null); if (t) { setDia(inicioDia(t)); setMes(inicioMes(t)); } }} />
            : <button className="btn" style={{ marginTop: 14 }} onClick={() => setForm('novo')}>Anotar compromisso</button>}
        </>
      )}
      <p className="hint" style={{ marginTop: 18 }}>Só você vê sua agenda. Reservas, serviços e eventos entram sozinhos.</p>
    </>
  );
}

/** Texto curto da barra: estadia mostra quem vem; o resto, a hora e o nome. */
function rotulo(i: ItemMeuDia, comeca: boolean): string {
  const nome = i.quem ?? i.titulo;
  if (i.estadia || i.diaInteiro || !comeca) return nome;
  const d = new Date(i.inicio);
  return `${d.getHours()}h${d.getMinutes() ? String(d.getMinutes()).padStart(2, '0') : ''} ${nome}`;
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
