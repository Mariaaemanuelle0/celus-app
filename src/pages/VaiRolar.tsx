import { Voltar, useLocalizacao } from '../components/ui';
import { useAnuncios } from '../data/useAnuncios';
import { agendaProxima, grupoDia, type ItemAgenda } from '../lib/agenda';
import { CartaoAgenda } from '../components/Agenda';
import { centroPiloto } from '../lib/geo';
import { useDB } from '../store/db';

/** Tudo o que vai rolar nos próximos 14 dias, por dia, para a pessoa se programar. */
export function VaiRolarPage() {
  const { anuncios } = useAnuncios();
  const encontros = useDB((d) => d.encontros);
  const comunidades = useDB((d) => d.comunidades);
  const onde = useLocalizacao() ?? centroPiloto();
  const itens = agendaProxima(anuncios, encontros, comunidades, onde);
  const grupos: [string, ItemAgenda[]][] = [];
  for (const i of itens) { const g = grupoDia(i); const ult = grupos[grupos.length - 1]; if (ult?.[0] === g) ult[1].push(i); else grupos.push([g, [i]]); }
  return (
    <>
      <Voltar para="/" />
      <h1>Vai rolar</h1>
      <p className="lead">Eventos, festas e encontros de comunidades nos próximos 14 dias. Programe-se para ir.</p>
      {grupos.length ? grupos.map(([g, lista]) => (
        <section key={g}>
          <h2 className="ag-dia">{g}</h2>
          <div className="stack">{lista.map((i) => <CartaoAgenda key={i.id} i={i} />)}</div>
        </section>
      )) : <div className="empty">Nada marcado por perto nos próximos dias. Que tal criar um encontro na sua comunidade?</div>}
    </>
  );
}
