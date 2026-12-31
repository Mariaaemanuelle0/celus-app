// Chamada freela: o aviso que toca para quem está perto, a chave de "receber chamadas" e o radar de quem contrata.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UNIDADES_VAGA, nomeVaga, pagamentoVaga } from '../data/catalogo';
import type { Usuario, Vaga } from '../data/types';
import { RAIOS_KM, alcance, chamadasPara, escolhidos, etapaChamada, jornadaFreela, recebendo } from '../lib/chamada';
import { itensDaAgenda } from '../lib/compromissos';
import { distanciaKm, formatarDistancia } from '../lib/geo';
import { ler, useDB, useUsuario } from '../store/db';
import { aceitarChamada, atualizarLocalFreela, ligarFreela, dispensarChamada, iniciarChamada, pararChamada } from '../store/vagas';
import { alcanceServidor } from '../store/vagasServidor';
import { avisar, toast, useAgora, useLocalizacao } from './ui';

/** Fica no Layout: aparece por cima de qualquer tela quando uma vaga perto está chamando. */
export function ChamadaFreela() {
  const u = useUsuario();
  return u?.freela?.desde ? <Tocando u={u} /> : null;
}

function Tocando({ u }: { u: Usuario }) {
  const agora = useAgora(1000);
  const gps = useLocalizacao();
  const nav = useNavigate();
  const vagas = useDB((d) => d.vagas);
  const cands = useDB((d) => d.candidaturas);
  const guardado = u.freela?.local;
  // Quem está de plantão se move: guarda o ponto novo a cada 200 m, para a distância não ficar velha.
  useEffect(() => { if (gps && (!guardado || distanciaKm(gps, guardado) > 0.2)) atualizarLocalFreela(gps); }, [gps, guardado]);
  const aqui = gps ?? guardado;
  const fila = aqui && recebendo(u, agora) ? chamadasPara(u, aqui, vagas, cands, agora) : [];
  const atual = fila[0];
  const id = atual?.v.id;
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (id) { try { navigator.vibrate?.([300, 150, 300]); } catch { /* aparelho sem vibração */ } } }, [id]);
  if (!atual) return null;
  const { v, d } = atual;
  const db = ler();
  const choque = v.inicio && v.fim ? itensDaAgenda(u.id, db.anuncios, db.reservas, db.compromissos, db.usuarios, vagas, cands).find((i) => i.presenca && i.inicio < v.fim! && i.fim > v.inicio!) : undefined;
  return (
    <div className="chamada-fundo">
      <div className="chamada" role="alertdialog" aria-labelledby="chamada-t">
        <span className="vaga-tipo chamada-olho"><span className="aovivo" aria-hidden="true" />Chamada freela a {formatarDistancia(d)} de você</span>
        <h2 id="chamada-t">{v.titulo}</h2>
        <div className="meta">{v.contratante}{v.bairro ? `, ${v.bairro}` : ''}. {nomeVaga(v)}</div>
        <div className="chamada-paga"><b className="num">{pagamentoVaga(v)}</b><span className="hint">{UNIDADES_VAGA[v.unidade]}</span></div>
        <p style={{ margin: 0 }}><b>{v.quando}</b></p>
        <p className="hint chamada-desc">{v.descricao}</p>
        {choque && <div className="alerta warn"><b>Atenção:</b> você já tem “{choque.titulo}” nesse horário.</div>}
        <button className="btn" disabled={ocupado} onClick={async () => { setOcupado(true); const deu = await avisar(aceitarChamada(v.id, aqui!), 'É seu! Combine os detalhes na conversa'); setOcupado(false); if (deu) nav(`/vaga/${v.id}`); }}>{ocupado ? 'Confirmando…' : 'Aceitar trabalho'}</button>
        <button className="btn ghost" disabled={ocupado} onClick={() => avisar(dispensarChamada(v.id))}>Agora não</button>
        <span className="hint" style={{ textAlign: 'center' }}>{fila.length > 1 ? `Mais ${fila.length - 1} chamando perto de você.` : v.quantidade > 1 ? `${v.quantidade} vagas. Quem aceita primeiro fica com o trabalho.` : 'Quem aceita primeiro fica com o trabalho.'}</span>
      </div>
    </div>
  );
}

const horas = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h` : `${Math.max(1, Math.floor(min))} min`);

/** Chave "Receber chamadas de freela", no Painel. */
export function ReceberChamadas() {
  const u = useUsuario()!;
  useAgora(30_000);
  const gps = useLocalizacao();
  const nav = useNavigate();
  const j = jornadaFreela(u);
  const funcoes = u.freela?.funcoes ?? [];
  const alternar = async () => {
    if (!funcoes.length) return nav('/renda/chamadas');
    const r = await ligarFreela(!j.disponivel, gps);
    toast(r.ok ? (j.disponivel ? 'Você não recebe mais chamadas' : 'Pronto! Vagas perto de você vão tocar aqui') : r.erro);
  };
  return (
    <div className={`turno ${j.disponivel ? 'on' : ''}`}>
      <div className="sp" style={{ minWidth: 0 }}>
        <b>{j.disponivel ? 'Recebendo chamadas de freela' : 'Receber chamadas de freela'}</b>
        <div className="hint">{j.disponivel ? `Vagas perto de você tocam aqui por mais ${horas(j.restanteMin)}.` : j.pausaMin > 0 ? `Pausa obrigatória: volta em ${horas(j.pausaMin)}.` : 'Quando alguém perto precisar, o trabalho toca para você.'} <Link to="/renda/chamadas">{funcoes.length ? `${funcoes.length} ${funcoes.length === 1 ? 'função' : 'funções'}` : 'Escolher o que eu faço'}</Link></div>
      </div>
      <button className="chave" role="switch" aria-checked={j.disponivel} aria-label="Receber chamadas de freela" disabled={!j.disponivel && j.pausaMin > 0} onClick={alternar}><i /></button>
    </div>
  );
}

/** Página da vaga, para quem contrata: o radar da chamada, com o raio abrindo. */
export function RadarChamada({ v }: { v: Vaga }) {
  const agora = useAgora(1000);
  const usuarios = useDB((d) => d.usuarios);
  const cands = useDB((d) => d.candidaturas);
  const [erro, setErro] = useState('');
  // No servidor, só ele sabe onde cada pessoa está: aqui chega apenas o número.
  const [doServidor, setDoServidor] = useState<number | null>(null);
  const tocando = !!etapaChamada(v, agora);
  useEffect(() => {
    if (!tocando) return;
    const ver = () => alcanceServidor(v.id).then(setDoServidor).catch(() => {});
    ver();
    const id = setInterval(ver, 6000);
    return () => clearInterval(id);
  }, [tocando, v.id]);
  if (v.tipo !== 'freela' || v.status !== 'aprovado') return null;
  const e = etapaChamada(v, agora);
  const n = escolhidos(v, cands);
  const chamar = async () => { const r = await iniciarChamada(v.id); setErro(r.ok ? '' : r.erro); };
  if (n >= v.quantidade) return <div className="alerta ok" style={{ marginTop: 14 }}><b>{v.quantidade > 1 ? 'Equipe completa.' : 'Vaga preenchida.'}</b> A vaga saiu do mapa. Combine os detalhes na conversa.</div>;
  if (!e) return (
    <div className="box radar-vaga">
      <b>{v.chamada && !v.chamada.parada ? 'Ninguém aceitou desta vez' : 'Precisa de alguém rápido?'}</b>
      <p className="hint">Toca na hora para freelancers a até 1 km. Se ninguém aceitar, o raio vai aumentando até {RAIOS_KM[RAIOS_KM.length - 1]} km. A vaga continua no mapa.</p>
      {erro && <p className="erro">{erro}</p>}
      <button className="btn" onClick={chamar}>{v.chamada ? 'Chamar de novo' : 'Chamar quem está perto'}</button>
    </div>
  );
  const perto = doServidor ?? alcance(v, e.raio, usuarios, cands, agora);
  return (
    <div className="box radar-vaga" role="status">
      <svg viewBox="0 0 200 200" className="radar-svg" aria-hidden="true">
        {RAIOS_KM.map((r, i) => <circle key={r} cx="100" cy="100" r={18 + i * 19} className={i < e.i ? 'foi' : i === e.i ? 'agora' : ''} />)}
        <circle cx="100" cy="100" r={18 + e.i * 19} className="onda" />
        <circle cx="100" cy="100" r="6" className="centro" />
      </svg>
      <b>Chamando a até {e.raio} km</b>
      <span className="hint">{perto ? `Tocando para ${perto} ${perto === 1 ? 'pessoa' : 'pessoas'}.` : 'Ninguém disponível neste raio ainda.'} {e.proxima ? <>Amplia para {RAIOS_KM[e.i + 1]} km em <b className="num">{e.proxima}s</b>.</> : 'Este é o raio maior.'}</span>
      {v.quantidade > 1 && <span className="hint">{n} de {v.quantidade} vagas preenchidas.</span>}
      <button className="btn sm ghost" onClick={() => avisar(pararChamada(v.id), 'Chamada parada. A vaga segue no mapa')}>Parar chamada</button>
    </div>
  );
}
