// Convites: quem chega por um link compartilhado fica marcado como convidado de quem compartilhou.
const CHAVE_CONVITE = 'celus-convite';

/** Link com o convite de quem compartilha: quem entrar por ele e verificar a identidade rende celus para quem convidou. */
export const linkConvite = (caminho: string, uid?: string | null) => `${location.origin}${caminho}${uid ? `${caminho.includes('?') ? '&' : '?'}c=${encodeURIComponent(uid)}` : ''}`;

/** Guarda o convite de quem chegou por um link compartilhado (lido na hora do cadastro). */
export function guardarConvite() {
  try { const c = new URLSearchParams(location.search).get('c'); if (c) localStorage.setItem(CHAVE_CONVITE, c.slice(0, 64)); } catch { /* sem armazenamento */ }
}
export const conviteGuardado = (): string | null => { try { return localStorage.getItem(CHAVE_CONVITE); } catch { return null; } };
export const limparConvite = () => { try { localStorage.removeItem(CHAVE_CONVITE); } catch { /* sem armazenamento */ } };
