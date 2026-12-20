// Aparência do app: claro (papel do JOURNAL B., o padrão), escuro (edição noturna) ou automático (segue o celular).
// A escolha fica guardada neste aparelho.
import { useSyncExternalStore } from 'react';

export type Escolha = 'escuro' | 'claro' | 'auto';
export type Tema = 'escuro' | 'claro';
const CHAVE = 'celus-tema';
const COR_BARRA: Record<Tema, string> = { escuro: '#0B0B0B', claro: '#F4F1EA' };

const midia = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: light)') : null;
let escolha: Escolha = (() => { try { const v = localStorage.getItem(CHAVE); return v === 'claro' || v === 'escuro' || v === 'auto' ? v : 'claro'; } catch { return 'claro'; } })();
const ouvintes = new Set<() => void>();

export const temaAtual = (): Tema => (escolha === 'auto' ? (midia?.matches ? 'claro' : 'escuro') : escolha);

function aplicar() {
  const t = temaAtual();
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[t]);
  ouvintes.forEach((o) => o());
}

export function escolherTema(e: Escolha) {
  escolha = e;
  try { localStorage.setItem(CHAVE, e); } catch { /* sem armazenamento: vale só nesta visita */ }
  aplicar();
}

/** Chamado antes de desenhar o app, para não piscar a cor errada. */
export function iniciarTema() {
  aplicar();
  midia?.addEventListener('change', () => { if (escolha === 'auto') aplicar(); });
}

const assinar = (cb: () => void) => { ouvintes.add(cb); return () => ouvintes.delete(cb); };
export const useTema = () => useSyncExternalStore(assinar, temaAtual);
export const useEscolhaTema = () => useSyncExternalStore(assinar, () => escolha);
