import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Voltar, toast, useAgora } from '../components/ui';
import { AMIZADE_ESPERA_S, CONVERSA_PARADA_S, PREFS_AMIZADE_PADRAO, RAIOS_AMIZADE, SEXOS, distanciaAprox } from '../lib/regras';
import { RESPOSTAS_DEMO, proximaPessoa, simularResposta } from '../lib/amizade';
import { apagarConexao, bloquearPessoa, criarConexao, mandarMsgAmizade, podeBuscarAmizade, salvarAmizade } from '../store/acoes';
import { useDB, useUsuario } from '../store/db';
import type { Buscando, Conexao, PrefsAmizade, Sexo } from '../data/types';

const ESPERA_MS = AMIZADE_ESPERA_S * 1000;
const PARADA_MS = CONVERSA_PARADA_S * 1000;

function Rosto({ p, grande }: { p: Buscando; grande?: boolean }) {
  return <span className={`avatar ${grande ? 'grande' : 'mini'} am-rosto`}>{p.foto ? <img src={p.foto} alt="" /> : p.nome.slice(0, 1)}</span>;
}

/** Barra que esvazia até o prazo acabar. */
function Prazo({ desde, total, agora, rotulo }: { desde: number; total: number; agora: number; rotulo?: string }) {
  const resta = Math.max(0, total - (agora - desde));
  return (
    <div className="am-prazo" aria-label={`${Math.ceil(resta / 1000)} segundos`}>
      <span style={{ width: `${(resta / total) * 100}%` }} />
      <b className="num">{rotulo ? `${rotulo} ` : ''}{Math.ceil(resta / 1000)}s</b>
    </div>
  );
}

/** Responde sozinho no modo demonstração (pessoa fictícia). */
function respostaDemo(c: Conexao) {
  if (!c.outro.id.startsWith('demo-') || Math.random() < 0.35) return;
  setTimeout(() => mandarMsgAmizade(c.id, RESPOSTAS_DEMO[Math.floor(Math.random() * RESPOSTAS_DEMO.length)], c.outro.id), 4000 + Math.random() * 8000);
}

const MOTIVOS = ['Assédio ou mensagem ofensiva', 'Pediu dinheiro ou dados', 'Perfil falso', 'Parece menor de idade', 'Outro motivo'];

type Fase = { f: 'config' } | { f: 'procurando'; ate: number } | { f: 'nenhum' }
  | { f: 'sugestao'; p: Buscando; desde: number; querEm: number | null; eu: boolean }
  | { f: 'conversa'; id: string; desde: number }
  | { f: 'fim'; txt: string };

/**
 * Buscar amizade: uma pessoa por vez, só entre quem está buscando agora.
 * Nada fica salvo: sem resposta em 1 minuto a sugestão some; a conversa cai depois de 2 minutos parada e as mensagens somem.
 */
export function AmizadePage() {
  const u = useUsuario()!;
  const agora = useAgora(250);
  const conexoes = useDB((d) => d.conexoes);
  const bloqueados = useDB((d) => d.bloqueios);
  const [sexo, setSexo] = useState<Sexo | undefined>(u.sexo);
  const [prefs, setPrefs] = useState<PrefsAmizade>(u.amizade ?? PREFS_AMIZADE_PADRAO);
  const [fase, setFase] = useState<Fase>({ f: 'config' });
  const [txt, setTxt] = useState('');
  const [denunciar, setDenunciar] = useState(false);
  const vistos = useRef(new Set<string>());
  const fimMsgs = useRef<HTMLDivElement>(null);
  const bloqueio = podeBuscarAmizade();
  const conversa = fase.f === 'conversa' ? conexoes.find((c) => c.id === fase.id) : undefined;
  const ultima = conversa?.msgs.length ? conversa.msgs[conversa.msgs.length - 1].t : null;

  const procurar = () => { setDenunciar(false); setTxt(''); setFase({ f: 'procurando', ate: Date.now() + 1500 + Math.random() * 2000 }); };
  const comecar = () => {
    if (!sexo) { toast('Conte como você se identifica.'); return; }
    const r = salvarAmizade(sexo, prefs); if (!r.ok) { toast(r.erro); return; }
    vistos.current.clear(); procurar();
  };
  const darMatch = (p: Buscando) => setFase({ f: 'conversa', id: criarConexao(p), desde: Date.now() });
  /** Encerra a conversa: apaga as mensagens e espera a pessoa tocar para buscar de novo. */
  const encerrar = (motivo: string) => { if (fase.f === 'conversa') apagarConexao(fase.id); setDenunciar(false); setTxt(''); setFase({ f: 'fim', txt: motivo }); };

  // Saiu da tela no meio da conversa: ela acaba e nada fica guardado.
  const aberta = useRef<string | null>(null);
  aberta.current = fase.f === 'conversa' ? fase.id : null;
  useEffect(() => () => { if (aberta.current) apagarConexao(aberta.current); }, []);
  useEffect(() => { fimMsgs.current?.scrollIntoView({ block: 'end' }); }, [conversa?.msgs.length]);

  // Relógio da busca.
  useEffect(() => {
    if (fase.f === 'procurando' && agora >= fase.ate) {
      const p = proximaPessoa(prefs, vistos.current, new Set(bloqueados.filter((b) => b.de === u.id).map((b) => b.para)));
      if (!p) { setFase({ f: 'nenhum' }); return; }
      vistos.current.add(p.id);
      const em = simularResposta();
      setFase({ f: 'sugestao', p, desde: Date.now(), querEm: em === null ? null : Date.now() + em * 1000, eu: false });
    }
    if (fase.f === 'sugestao') {
      const outroQuer = fase.querEm !== null && agora >= fase.querEm && fase.querEm - fase.desde < ESPERA_MS;
      if (fase.eu && outroQuer) darMatch(fase.p);
      else if (agora - fase.desde >= ESPERA_MS) { toast(fase.eu ? `${fase.p.nome} não respondeu a tempo` : 'A sugestão expirou'); procurar(); }
    }
    if (fase.f === 'conversa' && conversa) {
      // Ninguém puxou papo em 1 minuto: o match some e a busca segue sozinha.
      if (ultima === null && agora - fase.desde >= ESPERA_MS) { apagarConexao(fase.id); toast('Ninguém puxou papo a tempo. Buscando outra pessoa.'); procurar(); }
      // Conversa começou e ficou 2 minutos parada: cai, e para buscar de novo a pessoa toca no botão.
      else if (ultima !== null && agora - ultima >= PARADA_MS) encerrar(`A conversa com ${conversa.outro.nome} ficou parada e acabou.`);
    }
  }, [agora]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = () => {
    if (!conversa) return;
    const r = mandarMsgAmizade(conversa.id, txt);
    if (!r.ok) { toast(r.erro); return; }
    setTxt(''); respostaDemo(conversa);
  };

  return (
    <>
      <Voltar para="/perfil" />
      <h1>Buscar amizade</h1>
      <p className="lead">Gente perto de você, buscando amizade agora. Nada fica salvo: sem resposta, a sugestão some; conversa parada por 2 minutos acaba.</p>

      {bloqueio ? <Link to="/verificar" className="alerta warn" style={{ display: 'block', textDecoration: 'none', color: 'var(--text)' }}><b>Só pessoas com identidade verificada usam a busca.</b> {bloqueio}</Link>

      : fase.f === 'config' ? (
        <div className="stack">
          {!u.sexo && <><h2 style={{ marginBottom: 0 }}>Como você se identifica?</h2><p className="hint" style={{ margin: 0 }}>Aparece só para quem filtra na busca.</p></>}
          {!u.sexo && <div className="chips">{(Object.keys(SEXOS) as Sexo[]).map((s) => <button key={s} className="chip" aria-pressed={sexo === s} onClick={() => setSexo(s)}>{SEXOS[s]}</button>)}</div>}
          <h2 style={{ marginBottom: 0 }}>Quem você quer conhecer</h2>
          <div className="seg">{([['todos', 'Todos'], ['mulheres', 'Mulheres'], ['homens', 'Homens']] as const).map(([k, t]) => <button key={k} aria-pressed={prefs.mostrar === k} onClick={() => setPrefs({ ...prefs, mostrar: k })}>{t}</button>)}</div>
          <div className="grid2">
            <label className="campo">Idade de<input id="am-min" type="number" inputMode="numeric" min={18} max={99} value={prefs.idadeMin} onChange={(e) => setPrefs({ ...prefs, idadeMin: Number(e.target.value) })} /></label>
            <label className="campo">até<input id="am-max" type="number" inputMode="numeric" min={18} max={99} value={prefs.idadeMax} onChange={(e) => setPrefs({ ...prefs, idadeMax: Number(e.target.value) })} /></label>
          </div>
          <span className="hint">Distância</span>
          <div className="chips" style={{ marginTop: -6 }}>{RAIOS_AMIZADE.map((r) => <button key={r} className="chip num" aria-pressed={prefs.raioKm === r} onClick={() => setPrefs({ ...prefs, raioKm: r })}>até {r} km</button>)}</div>
          <button className="btn" onClick={comecar}>Começar a buscar</button>
          {u.sexo && <span className="hint">Você aparece como {SEXOS[u.sexo].toLowerCase()}. Sua localização exata nunca aparece, só a distância aproximada.</span>}
        </div>

      ) : fase.f === 'procurando' ? (
        <div className="am-palco"><span className="am-radar" aria-hidden="true" /><b>Procurando quem está buscando agora...</b><span className="hint">Até {prefs.raioKm} km, {prefs.idadeMin} a {prefs.idadeMax} anos</span></div>

      ) : fase.f === 'nenhum' ? (
        <div className="am-palco"><b>Ninguém com esses filtros buscando agora.</b><span className="hint">Tente aumentar a distância ou a faixa de idade.</span>
          <div className="row" style={{ justifyContent: 'center' }}><button className="btn sm" onClick={() => { vistos.current.clear(); procurar(); }}>Buscar de novo</button><button className="btn sm ghost" onClick={() => setFase({ f: 'config' })}>Mudar filtros</button></div></div>

      ) : fase.f === 'fim' ? (
        <div className="am-palco"><b>{fase.txt}</b><span className="hint">As mensagens não ficam salvas.</span>
          <div className="row" style={{ justifyContent: 'center' }}><button className="btn" onClick={procurar}>Continuar buscando</button><button className="btn ghost" onClick={() => setFase({ f: 'config' })}>Mudar filtros</button></div></div>

      ) : fase.f === 'sugestao' ? (
        <div className="am-card box">
          <Prazo desde={fase.desde} total={ESPERA_MS} agora={agora} />
          <Rosto p={fase.p} grande />
          <h2 style={{ margin: '6px 0 0' }}>{fase.p.nome}, <span className="num">{fase.p.idade}</span></h2>
          <span className="hint">{distanciaAprox(fase.p.distanciaKm)}{fase.p.nota ? `. Nota ${String(fase.p.nota).replace('.', ',')} no Journal B` : ''}. Identidade verificada</span>
          {fase.eu ? <p className="am-espera">Você quer conhecer. Esperando {fase.p.nome}...</p> : (
            <div className="row am-botoes">
              <button className="btn ghost" onClick={procurar}>Passar</button>
              <button className="btn" onClick={() => { const outroJaQuer = fase.querEm !== null && Date.now() >= fase.querEm; if (outroJaQuer) darMatch(fase.p); else setFase({ ...fase, eu: true }); }}>Quero conhecer</button>
            </div>
          )}
          <button className="back" onClick={() => setFase({ f: 'config' })}>Parar de buscar</button>
        </div>

      ) : conversa ? (
        <div className="am-card box">
          <span className="am-match">Deu match!</span>
          {ultima === null ? <Prazo desde={fase.f === 'conversa' ? fase.desde : 0} total={ESPERA_MS} agora={agora} rotulo="Diga oi em" />
            : agora - ultima > PARADA_MS / 2 && <Prazo desde={ultima} total={PARADA_MS} agora={agora} rotulo="Conversa parada, acaba em" />}
          <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignSelf: 'stretch' }}><Rosto p={conversa.outro} /><div style={{ textAlign: 'left' }}><b>{conversa.outro.nome}, {conversa.outro.idade}</b><div className="hint">{distanciaAprox(conversa.outro.distanciaKm)}</div></div></div>
          <div className="am-msgs box" style={{ alignSelf: 'stretch' }}>
            {!conversa.msgs.length && <p className="hint" style={{ textAlign: 'center', margin: '8px 0' }}>Diga oi! Se ninguém puxar papo em 1 minuto, o match some.</p>}
            {conversa.msgs.map((m, i) => <div key={i} className={`am-msg ${m.autorId === u.id ? 'eu' : ''}`}>{m.txt}</div>)}
            <div ref={fimMsgs} />
          </div>
          <form className="row am-escrever" style={{ alignSelf: 'stretch' }} onSubmit={(e) => { e.preventDefault(); enviar(); }}>
            <input id="am-txt" className="sp" value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={`Mensagem para ${conversa.outro.nome}`} maxLength={500} autoComplete="off" />
            <button className="btn sm" disabled={!txt.trim()}>Enviar</button>
          </form>
          <p className="hint" style={{ margin: '4px 0 0', textAlign: 'left' }}>Vão se encontrar? Escolham um lugar público e movimentado. Nunca mande dinheiro nem dados pessoais. As mensagens não ficam salvas.</p>
          {!denunciar ? (
            <div className="row" style={{ alignSelf: 'stretch' }}>
              <button className="back" onClick={() => encerrar(`Você saiu da conversa com ${conversa.outro.nome}.`)}>Sair da conversa</button>
              <span className="sp" />
              <button className="back" onClick={() => { bloquearPessoa(conversa.id); encerrar(`${conversa.outro.nome} foi bloqueado e não aparece mais para você.`); }}>Bloquear</button>
              <button className="back" style={{ color: 'var(--bad)' }} onClick={() => setDenunciar(true)}>Denunciar</button>
            </div>
          ) : (
            <div className="box" style={{ padding: 14, alignSelf: 'stretch', textAlign: 'left' }}>
              <b>O que aconteceu?</b>
              <div className="stack" style={{ marginTop: 8 }}>
                {MOTIVOS.map((m) => <button key={m} className="btn sm ghost" onClick={() => { bloquearPessoa(conversa.id, m); encerrar('Denúncia enviada para a curadoria. A pessoa foi bloqueada.'); }}>{m}</button>)}
                <button className="back" onClick={() => setDenunciar(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </>
  );
}
