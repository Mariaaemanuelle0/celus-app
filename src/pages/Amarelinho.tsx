// Amarelinho: a página de emprego fixo, aberta pelo link amarelo ao lado de "Classificados" no Feed.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartaoVaga } from '../components/Vagas';
import { Voltar, useLocalizacao } from '../components/ui';
import { REGIMES, combinaVaga } from '../data/catalogo';
import { centroPiloto, distanciaKm } from '../lib/geo';
import { useDB, useUsuario } from '../store/db';

export function Amarelinho() {
  const u = useUsuario()!;
  const onde = useLocalizacao() ?? centroPiloto();
  const vagas = useDB((d) => d.vagas);
  const [busca, setBusca] = useState('');
  const [regime, setRegime] = useState<string | null>(null);
  const abertas = useMemo(() => vagas.filter((v) => v.tipo === 'fixa' && v.status === 'aprovado'), [vagas]);
  const lista = abertas.filter((v) => (!regime || v.regime === regime) && combinaVaga(v, busca.trim()))
    .map((v) => ({ v, d: distanciaKm(onde, v) })).sort((a, b) => a.d - b.d);
  return (
    <>
      <Voltar para="/feed" />
      <div className="amarelinho-topo">
        <h1>Amarelinho</h1>
        <p>Emprego fixo perto de você.</p>
      </div>
      <input id="am-busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: atendente, estágio, cozinha" aria-label="Buscar emprego" />
      <div className="chips" role="group" aria-label="Regime" style={{ margin: '12px 0' }}>
        {Object.entries(REGIMES).map(([k, n]) => <button key={k} className="chip" aria-pressed={regime === k} onClick={() => setRegime(regime === k ? null : k)}>{n}</button>)}
      </div>
      {!u.curriculo && <p className="hint">Quem tem currículo é escolhido mais vezes. <Link to="/perfil/curriculo">Montar meu currículo</Link></p>}
      <div className="flabel" role="status">{lista.length} {lista.length === 1 ? 'vaga' : 'vagas'}, da mais perto para a mais longe</div>
      <div className="stack">{lista.map(({ v, d }) => <CartaoVaga key={v.id} v={v} d={d} />)}</div>
      {!lista.length && <div className="empty">{abertas.length ? 'Nenhuma vaga com essa busca. Tente outra palavra ou outro regime.' : 'Nenhuma vaga de emprego fixo aberta agora.'}</div>}
      <Link className="btn ghost" style={{ marginTop: 18 }} to="/renda/vaga?tipo=fixa">Publicar vaga de emprego</Link>
    </>
  );
}
