// Buscar amizade: quem está buscando agora. No modo demonstração, pessoas fictícias entram e saem da busca.
// Com o servidor, esta lista vem da presença em tempo real (só quem está com a busca aberta naquele momento).
import type { Buscando, PrefsAmizade } from '../data/types';

const FICTICIOS: Omit<Buscando, 'distanciaKm'>[] = [
  { id: 'demo-am-1', nome: 'Júlia', idade: 24, sexo: 'mulher', nota: 4.9 }, { id: 'demo-am-2', nome: 'Pedro', idade: 29, sexo: 'homem', nota: 4.7 },
  { id: 'demo-am-3', nome: 'Nina', idade: 31, sexo: 'mulher', nota: 4.8 }, { id: 'demo-am-4', nome: 'Rafa', idade: 22, sexo: 'homem' },
  { id: 'demo-am-5', nome: 'Carol', idade: 35, sexo: 'mulher', nota: 5 }, { id: 'demo-am-6', nome: 'Léo', idade: 27, sexo: 'homem', nota: 4.6 },
  { id: 'demo-am-7', nome: 'Bia', idade: 19, sexo: 'mulher' }, { id: 'demo-am-8', nome: 'Duda', idade: 26, sexo: 'outro', nota: 4.9 },
  { id: 'demo-am-9', nome: 'Marta', idade: 44, sexo: 'mulher', nota: 4.8 }, { id: 'demo-am-10', nome: 'João', idade: 38, sexo: 'homem', nota: 4.5 },
  { id: 'demo-am-11', nome: 'Ana', idade: 21, sexo: 'mulher', nota: 4.7 }, { id: 'demo-am-12', nome: 'Paulo', idade: 52, sexo: 'homem' },
  { id: 'demo-am-13', nome: 'Lia', idade: 33, sexo: 'mulher', nota: 4.9 }, { id: 'demo-am-14', nome: 'Caio', idade: 30, sexo: 'homem', nota: 4.8 },
  { id: 'demo-am-15', nome: 'Sol', idade: 28, sexo: 'outro' }, { id: 'demo-am-16', nome: 'Teo', idade: 41, sexo: 'homem', nota: 4.6 },
];

export const combina = (p: Omit<Buscando, 'distanciaKm'>, f: PrefsAmizade) =>
  p.idade >= f.idadeMin && p.idade <= f.idadeMax && (f.mostrar === 'todos' || (f.mostrar === 'mulheres' ? p.sexo === 'mulher' : p.sexo === 'homem'));

/** Próxima pessoa buscando agora que combina com os filtros, sem repetir quem já apareceu nem quem foi bloqueado. */
export function proximaPessoa(f: PrefsAmizade, jaVistos: Set<string>, bloqueados: Set<string>): Buscando | null {
  const livres = FICTICIOS.filter((p) => combina(p, f) && !jaVistos.has(p.id) && !bloqueados.has(p.id));
  if (!livres.length) return null;
  const p = livres[Math.floor(Math.random() * livres.length)];
  return { ...p, distanciaKm: Math.max(0.2, Math.random() * f.raioKm) };
}

/** Modo demonstração: se a pessoa fictícia também quer conhecer, e em quantos segundos responde (ou null se não responde). */
export const simularResposta = (): number | null => (Math.random() < 0.55 ? 3 + Math.random() * 25 : null);
export const RESPOSTAS_DEMO = ['Oi! Tudo bem? 😊', 'Opa! Também tô por aqui, bora um café?', 'Oi! Primeira vez usando isso haha', 'E aí! Tá fazendo o que de bom?'];
