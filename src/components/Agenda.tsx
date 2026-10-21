import { Link } from 'react-router-dom';
import { quandoAgenda, type ItemAgenda } from '../lib/agenda';
import { formatarDistancia } from '../lib/geo';

/** Cartão de um evento ou encontro: quando, o quê e a que distância. */
export function CartaoAgenda({ i, compacto }: { i: ItemAgenda; compacto?: boolean }) {
  return (
    <Link to={i.link} className={`box ag-item ${i.tipo} ${compacto ? 'compacto' : ''}`}>
      <span className={`ag-quando ${i.agora ? 'agora' : ''}`}>{i.agora && <span className="aovivo" aria-hidden="true" />}{quandoAgenda(i)}</span>
      <b className="ag-titulo">{i.titulo}</b>
      <span className="hint">{i.sub}{i.distanciaKm != null ? `, a ${formatarDistancia(i.distanciaKm)}` : ''}</span>
    </Link>
  );
}
