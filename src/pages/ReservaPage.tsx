import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { CATEGORIAS } from '../data/catalogo';
import { ComoChegar } from '../components/Rota';
import { Estrelas, Voltar, toast, useAgora } from '../components/ui';
import { brl, dataEvento, rotuloHoras } from '../lib/format';
import { AVISO_MIN, CARENCIA_MIN, cobranca, reembolso } from '../lib/regras';
import { abrirSuporte, avaliarAnuncio, avancarChamado, avancarTeste, avisarFim, cancelar, confirmarChegada, encerrar, estender, iniciarUso, relatarPorFora } from '../store/acoes';
import { useDB } from '../store/db';

const dataHora = (t: number) => new Date(t).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const STATUS: Record<string, string> = { confirmada: 'Confirmada', em_uso: 'Em uso', concluida: 'Concluída', cancelada: 'Cancelada', solicitado: 'Chamado enviado', aceito: 'Aceito', a_caminho: 'A caminho', em_andamento: 'Em atendimento', recusado: 'Recusado' };
const PASSOS = ['solicitado', 'aceito', 'a_caminho', 'em_andamento'];

export function ReservaPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const r = useDB((d) => d.reservas.find((x) => x.id === id));
  const a = useDB((d) => d.anuncios.find((x) => x.id === r?.anuncioId));
  const [confirmarCancel, setConfirmarCancel] = useState(false);

  const demo = a?.donoId === 'celus-demo';
  // Modo demonstração: profissionais fictícios aceitam e saem a caminho sozinhos. Profissionais reais respondem pelo Rentabilizar.
  useEffect(() => {
    if (!r || r.tipo !== 'servico' || !demo) return;
    if (r.status === 'solicitado') { const t = setTimeout(() => avancarChamado(r.id, 'aceito'), 4000); return () => clearTimeout(t); }
    if (r.status === 'aceito') { const t = setTimeout(() => avancarChamado(r.id, 'a_caminho'), 4000); return () => clearTimeout(t); }
  }, [r, demo]);

  if (!r || !a) return <div className="empty">Reserva não encontrada.</div>;
  if (r.status === 'em_uso') return <Navigate to={`/uso/${r.id}`} replace />;
  if (r.status === 'concluida' && !r.avaliadaPeloUsuario) return <Avaliar reservaId={r.id} />;

  const ree = reembolso(r);
  const podeCancelar = ['confirmada', 'solicitado', 'aceito'].includes(r.status);

  return (
    <>
      <Voltar para="/perfil" />
      <div className="eyebrow">{STATUS[r.status]}</div>
      <h1>{a.titulo}</h1>
      <p className="meta">
        {r.tipo === 'hora' && `${dataHora(r.inicio)} · pacote ${rotuloHoras(r.pacote?.horas ?? 0)}${r.pessoas > 1 ? ` · ${r.pessoas} pessoas` : ''}`}
        {r.tipo === 'diaria' && `Check-in ${dataHora(r.inicio)} · ${r.noites} diária${(r.noites ?? 1) > 1 ? 's' : ''}`}
        {r.tipo === 'ingresso' && `${dataEvento(r.inicio)}, ${r.ingressos?.length ?? 0} ingresso${(r.ingressos?.length ?? 0) > 1 ? 's' : ''}`}
        {r.tipo === 'servico' && `Chamado às ${new Date(r.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
      </p>

      {r.tipo === 'servico' && PASSOS.includes(r.status) && (
        <div className="passos">
          {PASSOS.map((s, i) => (
            <div key={s} className={`passo ${PASSOS.indexOf(r.status) >= i ? 'on' : ''}`}><i />{STATUS[s]}</div>
          ))}
        </div>
      )}
      {r.status === 'recusado' && <div className="alerta warn" style={{ marginTop: 14 }}>O profissional não pode atender agora. Você não paga nada. Procure outro no mapa.</div>}

      {r.tipo === 'ingresso' && r.ingressos && r.status !== 'cancelada' && (
        <div className="stack" style={{ marginTop: 14 }}>
          {r.ingressos.map((i, k) => (
            <div key={i.codigo} className={`ingresso ${i.usadoEm ? 'usado' : ''}`}>
              <div className="sp" style={{ minWidth: 0 }}>
                <div className="hint">Ingresso {k + 1} de {r.ingressos!.length}, {i.loteNome}{i.meia ? ', meia-entrada' : ''}</div>
                <div className="code num">{i.codigo}</div>
                <div className="hint">{i.usadoEm ? `Usado às ${new Date(i.usadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : i.meia ? 'Mostre na entrada com o documento da meia.' : 'Mostre na entrada. Vale uma vez.'}</div>
              </div>
            </div>
          ))}
          <p className="hint">Cada código vale uma pessoa e uma entrada. Não poste foto dos ingressos.</p>
        </div>
      )}

      {r.tipo !== 'ingresso' && (r.status === 'confirmada' || (r.tipo === 'servico' && ['aceito', 'a_caminho'].includes(r.status))) && (
        <div className="codigo-chegada">
          <div className="eyebrow">{a.tipoAcesso === 'fechadura' && r.tipo !== 'servico' ? 'Senha da porta' : 'Seu código de chegada'}</div>
          <div className="code num">{r.codigo}</div>
          <p className="hint" style={{ margin: 0 }}>
            {r.tipo === 'servico' ? 'Quando o profissional chegar, ele pede este código para começar. Não passe o código por mensagem antes disso.'
              : a.tipoAcesso === 'fechadura' ? 'Digite na fechadura. Vale só para esta reserva e expira sozinha.'
              : r.chegadaConfirmada ? 'Código conferido. Chegada confirmada.'
              : a.tipoAcesso === 'responsavel' ? `Mostre para ${a.responsavelLocal ?? 'o responsável local'}. O tempo começa quando o código for conferido.`
              : a.tipoAcesso === 'portaria' ? 'Mostre na portaria. O tempo começa quando o código for conferido.'
              : 'Mostre para o anfitrião ao chegar. O tempo começa quando o código for conferido.'}
          </p>
          {r.codigoTravado && <div className="alerta bad" style={{ marginTop: 10 }}>A conferência travou depois de muitas tentativas erradas. A equipe Journal B foi avisada.</div>}
          {demo && !r.chegadaConfirmada && ((r.tipo === 'hora' && a.tipoAcesso !== 'fechadura') || r.tipo === 'diaria' || r.status === 'a_caminho') && (
            <button className="btn sm ghost" style={{ marginTop: 10 }} onClick={() => { const x = confirmarChegada(r.id, r.codigo, true); if (!x.ok) toast(x.erro); else if (r.tipo === 'hora') nav(`/uso/${r.id}`); }}>Simular conferência do código</button>
          )}
        </div>
      )}

      {r.tipo !== 'servico' && ['confirmada', 'em_uso'].includes(r.status) && <ComoChegar lat={a.lat} lng={a.lng} />}
            <div className="box resumo">
        <div className="sumline"><span>Valor</span><span>{brl(r.subtotal)}</span></div>
        {r.taxaUsuario > 0 && <div className="sumline"><span>Taxa de serviço</span><span>{brl(r.taxaUsuario)}</span></div>}
        {r.multa > 0 && <div className="sumline"><span>Excedente</span><span>{brl(r.multa)}</span></div>}
        <div className="sumline"><span>Total</span><span>{brl(r.total)}</span></div>
        {r.status === 'cancelada' && <div className="sumline"><span>Reembolso</span><span>{brl(r.reembolso ?? 0)}</span></div>}
      </div>

      <div className="stack" style={{ marginTop: 16 }}>
        {r.status === 'confirmada' && r.tipo === 'hora' && a.tipoAcesso === 'fechadura' && <button className="btn" onClick={() => { iniciarUso(r.id); nav(`/uso/${r.id}`); }}>Abri a porta, começar a usar</button>}
        {r.status === 'confirmada' && r.tipo === 'diaria' && <button className="btn" onClick={() => { encerrar(r.id); }}>Fazer check-out</button>}
        {r.status === 'em_andamento' && <button className="btn" onClick={() => avancarChamado(r.id, 'concluida')}>O serviço terminou</button>}
        {podeCancelar && !confirmarCancel && <button className="btn ghost" onClick={() => setConfirmarCancel(true)}>Cancelar</button>}
        {podeCancelar && confirmarCancel && (
          <div className="alerta warn">
            <b>Cancelar esta reserva?</b> {ree.regra} Você recebe {brl(ree.valor)} de volta.
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn sm" onClick={() => { const v = cancelar(r.id); toast(`Cancelada. Reembolso de ${brl(v)}.`); setConfirmarCancel(false); }}>Sim, cancelar</button>
              <button className="btn sm ghost" onClick={() => setConfirmarCancel(false)}>Manter reserva</button>
            </div>
          </div>
        )}
        <Link className="btn ghost" to={`/anuncio/${a.id}`}>Ver o anúncio</Link>
      </div>
      {!['cancelada', 'recusado', 'solicitado'].includes(r.status) && <Problema reservaId={r.id} tipo={r.tipo} />}
      {!['cancelada', 'recusado'].includes(r.status) && (
        <div className="regra-pag">
          <b>Tudo já está pago pelo app.</b> Ninguém pode cobrar você em dinheiro, maquininha ou Pix direto, nem por extras ou tempo a mais: isso também é cobrado pelo app.
          {r.pagamentoPorFora
            ? <span className="hint" style={{ display: 'block', marginTop: 6, color: 'var(--ok)' }}>Recebemos seu aviso. A equipe Journal B vai verificar.</span>
            : <button className="mden" style={{ display: 'block', marginTop: 8, fontSize: 13 }} onClick={() => { relatarPorFora(r.id); toast('Aviso enviado à equipe Journal B'); }}>Pediram pagamento por fora? Avise o Journal B</button>}
        </div>
      )}
      {(r.status === 'confirmada') && <><h2>{a.tipoPreco === 'ingresso' ? 'Regras do evento' : 'Manual de bons modos'}</h2><div className="manual">{a.manualBonsModos}</div></>}
      {r.tipo === 'servico' && demo && PASSOS.includes(r.status) && <p className="hint" style={{ marginTop: 12 }}>Modo demonstração: este profissional é fictício, então ele aceita e sai a caminho sozinho em alguns segundos.</p>}
    </>
  );
}

export function UsoPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const agora = useAgora(500);
  const r = useDB((d) => d.reservas.find((x) => x.id === id));
  const a = useDB((d) => d.anuncios.find((x) => x.id === r?.anuncioId));
  const restante = r && a && r.status === 'em_uso' ? cobranca(r, a, agora).restanteMin : null;
  useEffect(() => { if (r && restante != null && restante <= AVISO_MIN && restante > 0 && !r.avisoFimEnviado) avisarFim(r.id, Math.ceil(restante)); }, [r, restante]);
  if (!r || !a) return <div className="empty">Reserva não encontrada.</div>;
  if (r.status !== 'em_uso') return <Navigate to={`/reserva/${r.id}`} replace />;
  const c = cobranca(r, a, agora);
  const resto = c.restanteMin;
  const seg = Math.round(Math.abs(resto) * 60);
  const relogio = `${resto < 0 ? '+' : ''}${Math.floor(seg / 3600) ? Math.floor(seg / 3600) + ':' + String(Math.floor((seg % 3600) / 60)).padStart(2, '0') : Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
  const ph = (a.pacotes?.[0].preco ?? 0) / (a.pacotes?.[0].horas ?? 1) * r.pessoas;

  return (
    <>
      <div className="eyebrow">Em uso agora</div>
      <h1>{a.titulo}</h1>
      <div className={`timer ${resto < 0 ? 'over' : ''}`}>
        <div className="lbl">{resto >= 0 ? 'Tempo restante' : c.cobravel > 0 ? 'Excedente (cobrando)' : 'Tolerância'}</div>
        <div className="clock num">{relogio}</div>
        <div className="hp"><i style={{ width: `${Math.max(0, Math.min(100, (resto / c.contratadoMin) * 100))}%` }} /></div>
        <div className="hint">Contratado: {rotuloHoras(c.contratadoMin / 60)}</div>
      </div>
      {resto <= AVISO_MIN && resto > 0 && <div className="alerta warn" style={{ marginTop: 12 }}><b>Faltam {Math.ceil(resto)} minutos.</b> Quer mais tempo? Estenda com um toque.</div>}
      {resto <= 0 && c.cobravel === 0 && <div className="alerta warn" style={{ marginTop: 12 }}><b>Seu tempo acabou.</b> Você tem {Math.max(0, Math.ceil(CARENCIA_MIN - c.excedente))} min de tolerância antes da cobrança por minuto.</div>}
      {c.cobravel > 0 && <div className="alerta bad" style={{ marginTop: 12 }}><b>Cobrança por minuto ativa.</b> {c.bateuTeto ? 'Chegou ao teto de 2× o valor da hora. Não cobramos mais que isso.' : `Teto: ${brl(c.teto)}.`}</div>}
      <button className="btn" style={{ marginTop: 12 }} onClick={() => { estender(r.id); toast('Mais 1 hora adicionada'); }}>Estender +1 h por {brl(ph)}</button>
      <div className="box resumo">
        <div className="sumline"><span>Pacote e extras</span><span>{brl(c.subtotal - c.multa - r.extensoes * ph)}</span></div>
        {r.extensoes > 0 && <div className="sumline"><span>Extensões ({r.extensoes} h)</span><span>{brl(r.extensoes * ph)}</span></div>}
        <div className="sumline"><span>Excedente ({Math.round(c.cobravel)} min)</span><span>{brl(c.multa)}</span></div>
        <div className="sumline"><span>Taxa de serviço</span><span>{brl(r.taxaUsuario)}</span></div>
        <div className="sumline"><span>Total até agora</span><span>{brl(c.total)}</span></div>
      </div>
      {a.tipoAcesso === 'fechadura' && <div className="box" style={{ padding: 14, marginTop: 12 }}><div className="eyebrow">Senha da porta</div><div className="code num">{r.codigo}</div></div>}
      <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => { encerrar(r.id); nav(`/reserva/${r.id}`); }}>Encerrar e sair</button>
      <div className="demo row"><span>Teste do timer</span><span className="sp" /><button className="btn sm ghost" onClick={() => avancarTeste(r.id, 10)}>Avançar 10 min</button></div>
    </>
  );
}

function Avaliar({ reservaId }: { reservaId: string }) {
  const nav = useNavigate();
  const r = useDB((d) => d.reservas.find((x) => x.id === reservaId))!;
  const a = useDB((d) => d.anuncios.find((x) => x.id === r.anuncioId))!;
  const [q, setQ] = useState(0);
  const [cb, setCb] = useState(0);
  const [dev, setDev] = useState<boolean | undefined>(undefined);
  const servico = a.categoria === 'servicos';
  const precisaDevolveu = !a.limpezaInclusa && !servico && r.tipo !== 'servico' && r.tipo !== 'ingresso';
  return (
    <>
      <div className="alerta ok">Total final: <b>{brl(r.total)}</b>{r.multa > 0 ? ` (inclui ${brl(r.multa)} de excedente)` : ''}.</div>
      <h1 style={{ marginTop: 16 }}>Como foi?</h1>
      <p className="lead">{a.titulo} · {CATEGORIAS[a.categoria].nome}</p>
      <div className="stack">
        <div className="box axis"><b>{servico ? 'Qualidade do serviço' : 'Qualidade'}</b><p>{servico ? 'Fez bem o trabalho combinado?' : 'Estava limpo e funcionou como o anúncio dizia?'}</p><Estrelas valor={q} onChange={setQ} rotulo="Qualidade" /></div>
        <div className="box axis"><b>Custo-benefício</b><p>Valeu o que você pagou?</p><Estrelas valor={cb} onChange={setCb} rotulo="Custo-benefício" /></div>
        {precisaDevolveu && (
          <div className="box axis"><b>Você deixou como recebeu?</b><p>Este espaço não tem limpeza contratada.</p>
            <div className="seg"><button aria-pressed={dev === true} onClick={() => setDev(true)}>Sim</button><button aria-pressed={dev === false} onClick={() => setDev(false)}>Não</button></div>
          </div>
        )}
        <button className="btn" disabled={!q || !cb || (precisaDevolveu && dev === undefined)} onClick={() => { avaliarAnuncio(r.id, q, cb, dev); toast('Avaliação enviada. Você ganhou 10 bês'); nav('/perfil'); }}>Enviar avaliação</button>
        <p className="hint">Só estrelas, sem comentário. O anfitrião também avalia você.</p>
      </div>
    </>
  );
}

const MOTIVOS: Record<string, string[]> = {
  espaco: ['O local estava sujo ou diferente do anúncio', 'Não consegui entrar', 'Ninguém me recebeu', 'Cobrança errada', 'Me senti inseguro', 'Outro'],
  servico: ['O profissional não apareceu', 'O serviço ficou mal feito', 'Cobrança errada', 'Me senti inseguro', 'Outro'],
  ingresso: ['O evento foi diferente do anunciado', 'Não consegui entrar', 'Cobrança errada', 'Me senti inseguro', 'Outro'],
};

/** "Tive um problema": abre um chamado com a equipe Journal B e mostra a resposta aqui mesmo. */
function Problema({ reservaId, tipo }: { reservaId: string; tipo: string }) {
  const chamados = useDB((d) => d.suporte);
  const meu = chamados.find((s) => s.reservaId === reservaId);
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const lista = MOTIVOS[tipo === 'servico' ? 'servico' : tipo === 'ingresso' ? 'ingresso' : 'espaco'];
  if (meu) return (
    <div className={`alerta ${meu.status === 'aberto' ? 'warn' : 'ok'}`} style={{ marginTop: 16 }}>
      <b>{meu.status === 'aberto' ? 'Seu relato está com a equipe Journal B.' : 'Relato respondido.'}</b> {meu.motivo}.
      {meu.resposta && <p style={{ margin: '8px 0 0' }}>{meu.resposta}{meu.reembolso ? ` Reembolso de ${brl(meu.reembolso)}.` : ''}</p>}
    </div>
  );
  if (!aberto) return <button className="back" style={{ marginTop: 16 }} onClick={() => setAberto(true)}>Tive um problema</button>;
  return (
    <div className="box" style={{ padding: 14, marginTop: 16 }}>
      <b>O que aconteceu?</b>
      <div className="stack" style={{ gap: 6, marginTop: 10 }}>
        {lista.map((m) => <button key={m} type="button" className="chip" style={{ textAlign: 'left', whiteSpace: 'normal' }} aria-pressed={motivo === m} onClick={() => setMotivo(m)}>{m}</button>)}
      </div>
      {motivo === 'Me senti inseguro' && <div className="alerta bad" style={{ marginTop: 10 }}><b>Se estiver em perigo agora, ligue 190.</b> Depois conte para a gente aqui.</div>}
      <textarea rows={3} maxLength={500} style={{ marginTop: 10 }} placeholder="Conte em poucas palavras (opcional)" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Detalhes" />
      {erro && <p className="erro" style={{ marginTop: 8 }}>{erro}</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn sm" disabled={!motivo} onClick={() => { const r = abrirSuporte(reservaId, motivo, texto); if (r.ok) { toast('Relato enviado'); setAberto(false); } else setErro(r.erro); }}>Enviar relato</button>
        <button className="btn sm ghost" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </div>
  );
}
