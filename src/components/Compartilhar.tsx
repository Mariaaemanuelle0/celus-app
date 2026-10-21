import { useState } from 'react';
import { compartilhar, type Divulgacao } from '../lib/compartilhar';
import { bonusCompartilhar } from '../store/acoes';
import { useDB } from '../store/db';
import { toast } from './ui';

const ICONE = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>;

/** Botão "Compartilhar": story para o Instagram com o link de convite de quem compartilhou, e celus por divulgar. */
export function Compartilhar({ d, redondo, rotulo = 'Compartilhar' }: { d: Divulgacao; redondo?: boolean; rotulo?: string }) {
  const uid = useDB((x) => x.sessao);
  const [gerando, setGerando] = useState(false);
  const clicar = async () => {
    setGerando(true);
    try {
      const r = await compartilhar(d, uid);
      if (r === 'cancelou') return;
      const g = bonusCompartilhar(d.titulo);
      if (r === 'baixou') toast(`Imagem baixada e link copiado.${g ? ` +${g} celus` : ''}`);
      else toast(g ? `Valeu por divulgar! +${g} celus` : 'Valeu por divulgar a Celus!');
    } catch { toast('Não deu para gerar a imagem agora.'); } finally { setGerando(false); }
  };
  return redondo
    ? <button className="coracao compartilhar" onClick={clicar} disabled={gerando} aria-label={rotulo} title={rotulo}>{ICONE}</button>
    : <button className="btn ghost compartilhar-btn" onClick={clicar} disabled={gerando}>{ICONE}{gerando ? 'Preparando...' : rotulo}</button>;
}
