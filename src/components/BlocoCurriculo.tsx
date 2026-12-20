import type { Curriculo } from '../data/types';

/** "2019-03" vira "mar. 2019". */
const mesAno = (s: string) => { const [a, m] = s.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }); };

/** Tempo entre duas datas AAAA-MM, em anos e meses. */
function duracao(inicio: string, fim?: string) {
  const [a1, m1] = inicio.split('-').map(Number);
  const agora = new Date();
  const [a2, m2] = fim ? fim.split('-').map(Number) : [agora.getFullYear(), agora.getMonth() + 1];
  const meses = Math.max(1, (a2 - a1) * 12 + (m2 - m1) + 1);
  const anos = Math.floor(meses / 12), resto = meses % 12;
  return [anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '', resto ? `${resto} ${resto === 1 ? 'mês' : 'meses'}` : ''].filter(Boolean).join(' e ');
}

/** Currículo como os outros veem, no perfil público. Experiência atual primeiro, depois a mais recente. */
export function BlocoCurriculo({ c }: { c: Curriculo }) {
  const exps = [...c.experiencias].sort((x, y) => (y.fim ?? '9999').localeCompare(x.fim ?? '9999') || y.inicio.localeCompare(x.inicio));
  return (
    <div className="cv">
      <div className="cv-topo">
        <b className="cv-titulo">{c.titulo}</b>
        <span className="chips" style={{ marginTop: 8 }}>
          {c.freelance && <span className="chip cv-selo">Aceita freelas</span>}
          {c.vaga && <span className="chip cv-selo">Aberto a vagas</span>}
        </span>
      </div>
      {c.resumo && <p className="desc" style={{ whiteSpace: 'pre-line', margin: '10px 0 0' }}>{c.resumo}</p>}
      {c.habilidades.length > 0 && <><div className="flabel" style={{ marginTop: 16 }}>Sabe fazer</div><div className="chips">{c.habilidades.map((h) => <span key={h} className="chip">{h}</span>)}</div></>}
      {exps.length > 0 && <>
        <div className="flabel" style={{ marginTop: 16 }}>Experiência</div>
        <ol className="cv-linha">
          {exps.map((e) => (
            <li key={e.id}>
              <b>{e.cargo}</b>{e.onde && <span> · {e.onde}</span>}
              <span className="hint" style={{ display: 'block' }}>{mesAno(e.inicio)} a {e.fim ? mesAno(e.fim) : 'hoje'} · {duracao(e.inicio, e.fim)}</span>
              {e.descricao && <p style={{ margin: '4px 0 0', whiteSpace: 'pre-line' }}>{e.descricao}</p>}
            </li>
          ))}
        </ol>
      </>}
      {c.formacao.length > 0 && <>
        <div className="flabel" style={{ marginTop: 16 }}>Formação e cursos</div>
        <div className="box" style={{ padding: '4px 14px' }}>
          {c.formacao.map((f) => <div key={f.id} className="sumline"><span><b>{f.curso}</b>{f.onde && <span className="hint"> · {f.onde}</span>}</span><span className="hint">{f.ano ?? ''}</span></div>)}
        </div>
      </>}
      <p className="hint" style={{ marginTop: 12 }}>Atualizado em {new Date(c.atualizadoEm).toLocaleDateString('pt-BR')}. Contato e pagamento sempre pelo Journal B.</p>
    </div>
  );
}
