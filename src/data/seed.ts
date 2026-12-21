// Dados FICTÍCIOS para desenvolvimento, usados enquanto o Supabase não está configurado.
// As posições são deslocamentos em km a partir do centro da cidade piloto.
import type { Anuncio, Comunidade, Contribuicao, Encontro, Materia, PostCidade, Troca, LocalSaude, Vaga } from './types';
import { centroPiloto } from '../lib/geo';

export function agendaPadrao(tipo: Anuncio['tipoPreco']): Anuncio['agenda'] {
  const dia: [number, number] = tipo === 'pacote' ? [7 * 60, 23 * 60] : [0, 24 * 60];
  return { dias: [dia, dia, dia, dia, dia, dia, dia], bloqueios: [] };
}

type Semente = Omit<Anuncio, 'lat' | 'lng' | 'comodidades' | 'extras' | 'limpezaInclusa' | 'totalSonhos' | 'donoId' | 'status' | 'fotos' | 'agenda' | 'criadoEm'> & {
  dx: number; dy: number; comodidades?: string[]; extras?: Anuncio['extras']; limpezaInclusa?: boolean; totalSonhos?: number;
};

const S: Semente[] = [
  { id: 's1', categoria: 'banheiro', subcategoria: 'vestiario', titulo: 'Vestiário com chuveiro quente', descricao: 'Seis boxes com chuveiro quente, bancos e armários.', bairro: 'Centro', dx: 0.3, dy: 0.9, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 6 }], porPessoa: true, capacidade: 6, metragemM2: 18, comodidades: ['ventilador', 'acessivel'], extras: [{ nome: 'Toalha', preco: 3 }, { nome: 'Kit higiene', preco: 4 }], tipoAcesso: 'presencial', manualBonsModos: 'Toalha usada vai no cesto azul.', limpezaInclusa: true, notaQualidade: 4.5, notaCustoBeneficio: 4.8, totalAvaliacoes: 112 },
  { id: 's2', categoria: 'banheiro', subcategoria: 'banheiro', titulo: 'Banheiro limpo da padaria', descricao: 'Banheiro reformado nos fundos da padaria, limpo de hora em hora.', bairro: 'Centro', dx: -0.25, dy: -0.15, tipoPreco: 'pacote', pacotes: [{ horas: 0.25, preco: 2 }], porPessoa: true, capacidade: 1, metragemM2: 4, comodidades: ['acessivel'], tipoAcesso: 'presencial', manualBonsModos: 'Peça a ficha no caixa.', limpezaInclusa: true, notaQualidade: 4.6, notaCustoBeneficio: 4.9, totalAvaliacoes: 240 },
  { id: 's3', categoria: 'descanso', subcategoria: 'rede', titulo: 'Rede na varanda do Seu Tião', descricao: 'Rede de algodão na sombra, ventilador de teto e água gelada.', bairro: 'Vila', dx: -0.5, dy: 0.4, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 10 }, { horas: 3, preco: 25 }, { horas: 6, preco: 50 }], capacidade: 1, metragemM2: 12, comodidades: ['ventilador', 'wifi'], extras: [{ nome: 'Travesseiro', preco: 2 }], tipoAcesso: 'responsavel', responsavelLocal: 'Dona Lia, vizinha da casa 12', manualBonsModos: 'Ao sair, dobre a manta e feche o portão.', notaQualidade: 4.7, notaCustoBeneficio: 4.9, totalAvaliacoes: 38, totalSonhos: 12 },
  { id: 's4', categoria: 'descanso', subcategoria: 'cabine', titulo: 'Cabine de descanso com ar', descricao: 'Cabine individual com colchão, ar-condicionado e cortina blackout.', bairro: 'Centro', dx: 0.6, dy: -0.75, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 18 }, { horas: 3, preco: 45 }, { horas: 6, preco: 80 }], capacidade: 1, metragemM2: 4, comodidades: ['ar', 'tomada', 'wifi'], tipoAcesso: 'fechadura', manualBonsModos: 'Proibido comer dentro da cabine.', limpezaInclusa: true, notaQualidade: 4.8, notaCustoBeneficio: 4.3, totalAvaliacoes: 64, totalSonhos: 21 },
  { id: 's5', categoria: 'trabalho', subcategoria: 'sala', titulo: 'Sala de trabalho silenciosa', descricao: 'Quatro mesas, cadeiras boas e internet rápida.', bairro: 'Jardim', dx: 0.15, dy: -1.2, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 15 }, { horas: 3, preco: 40 }, { horas: 6, preco: 70 }], capacidade: 4, metragemM2: 20, comodidades: ['ar', 'wifi', 'tomada', 'acessivel', 'banheiro'], extras: [{ nome: 'Café à vontade', preco: 6 }], tipoAcesso: 'fechadura', manualBonsModos: 'Ligação só na varanda.', limpezaInclusa: true, notaQualidade: 4.9, notaCustoBeneficio: 4.6, totalAvaliacoes: 41, totalSonhos: 17 },
  { id: 's6', categoria: 'trabalho', subcategoria: 'wifi', titulo: 'Wi-Fi na varanda do café', descricao: 'Mesa, tomada e senha do Wi-Fi.', bairro: 'Centro', dx: -0.7, dy: -0.4, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 4 }, { horas: 3, preco: 10 }], porPessoa: true, capacidade: 10, metragemM2: 30, comodidades: ['wifi', 'tomada', 'ventilador', 'banheiro'], tipoAcesso: 'presencial', manualBonsModos: 'Fones de ouvido, por favor.', limpezaInclusa: true, notaQualidade: 4.3, notaCustoBeneficio: 4.8, totalAvaliacoes: 57 },
  { id: 's7', categoria: 'ficar', subcategoria: 'casa', titulo: 'Casa com quintal', descricao: 'Três quartos, churrasqueira e varal.', bairro: 'Canto', dx: -0.8, dy: 1.1, tipoPreco: 'diaria', preco: 320, capacidade: 6, metragemM2: 110, comodidades: ['ar', 'wifi', 'estacionamento', 'banheiro'], extras: [{ nome: 'Roupa de cama', preco: 30 }], tipoAcesso: 'fechadura', manualBonsModos: 'Check-in 14h, check-out 11h.', limpezaInclusa: true, notaQualidade: 4.9, notaCustoBeneficio: 4.5, totalAvaliacoes: 27, totalSonhos: 58 },
  { id: 's15', categoria: 'ficar', subcategoria: 'suite', titulo: 'Suíte com entrada própria', descricao: 'Suíte nos fundos com entrada independente, banho quente e cama de casal. Boa para descansar entre compromissos ou passar a noite.', bairro: 'Vila', dx: 0.95, dy: 0.2, tipoPreco: 'diaria', preco: 140, pacotes: [{ horas: 3, preco: 40 }, { horas: 6, preco: 65 }, { horas: 12, preco: 90 }], capacidade: 2, metragemM2: 22, comodidades: ['ar', 'wifi', 'tomada'], extras: [{ nome: 'Café da manhã', preco: 18 }], tipoAcesso: 'fechadura', manualBonsModos: 'Entrada pelo portão lateral. Toalhas no armário.', limpezaInclusa: true, notaQualidade: 4.7, notaCustoBeneficio: 4.8, totalAvaliacoes: 31, totalSonhos: 9 },
  { id: 's16', categoria: 'ficar', subcategoria: 'camping', titulo: 'Camping no quintal com sombra', descricao: 'Gramado amplo com mangueiras, ponto de luz para cada barraca, banheiro e chuveiro externos. A cinco minutos da praia.', bairro: 'Canto', dx: -1.15, dy: 0.65, tipoPreco: 'diaria', preco: 45, porPessoa: true, pacotes: [{ horas: 8, preco: 20 }], capacidade: 16, metragemM2: 600, comodidades: ['banheiro', 'chuveiro', 'churrasqueira', 'sombra', 'tomada', 'estacionamento', 'pet'], extras: [{ nome: 'Aluguel de barraca', preco: 30 }, { nome: 'Lenha', preco: 15 }], tipoAcesso: 'responsavel', responsavelLocal: 'Seu Ivo, caseiro', manualBonsModos: 'Silêncio depois das 22h. Lixo separado no tambor verde. Fogo só na churrasqueira.', limpezaInclusa: true, notaQualidade: 4.6, notaCustoBeneficio: 4.9, totalAvaliacoes: 18, totalSonhos: 34 },
  { id: 's8', categoria: 'eventos', subcategoria: 'festa', titulo: 'Casa de festa com piscina', descricao: 'Área gourmet, piscina aquecida e estacionamento.', bairro: 'Jardim', dx: 1.3, dy: -1.4, tipoPreco: 'pacote', pacotes: [{ horas: 6, preco: 900 }, { horas: 12, preco: 1500 }], capacidade: 40, metragemM2: 400, comodidades: ['ar', 'wifi', 'estacionamento', 'acessivel', 'banheiro'], extras: [{ nome: 'Limpeza pós-evento', preco: 200 }], tipoAcesso: 'responsavel', responsavelLocal: 'Rita, caseira', manualBonsModos: 'Música até 23h.', limpezaInclusa: true, notaQualidade: 4.8, notaCustoBeneficio: 4.2, totalAvaliacoes: 22, totalSonhos: 73 },
  { id: 's9', categoria: 'estacionamento', subcategoria: 'carro', titulo: 'Garagem coberta', descricao: 'Vaga coberta com portão automático e câmera.', bairro: 'Centro', dx: 0.35, dy: -0.45, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 8 }, { horas: 3, preco: 18 }, { horas: 12, preco: 35 }], capacidade: 1, metragemM2: 12, comodidades: ['coberta', 'monitorada', 'acessivel', 'banheiro'], tipoAcesso: 'fechadura', manualBonsModos: 'Não deixe objetos à vista.', notaQualidade: 4.8, notaCustoBeneficio: 4.6, totalAvaliacoes: 93 },
  { id: 's10', categoria: 'estacionamento', subcategoria: 'moto', titulo: 'Vagas para moto', descricao: 'Oito vagas com manobrista de dia e câmera à noite.', bairro: 'Centro', dx: 0.7, dy: 0.6, tipoPreco: 'pacote', pacotes: [{ horas: 1, preco: 4 }, { horas: 12, preco: 18 }], capacidade: 1, metragemM2: 3, comodidades: ['monitorada'], tipoAcesso: 'presencial', manualBonsModos: 'Deixe a chave só se o manobrista pedir.', notaQualidade: 4.5, notaCustoBeneficio: 4.8, totalAvaliacoes: 61 },
  { id: 's11', categoria: 'imoveis', subcategoria: 'aluguel', titulo: 'Apartamento 2 quartos', descricao: 'Segundo andar, varanda, uma vaga.', bairro: 'Jardim', dx: 0.9, dy: -1.0, tipoPreco: 'valor', preco: 2400, unidadePreco: '/mês', capacidade: 4, metragemM2: 68, comodidades: ['estacionamento'], manualBonsModos: 'Visitas com hora marcada.', notaQualidade: 4.3, notaCustoBeneficio: 4.4, totalAvaliacoes: 6 },
  { id: 's12', categoria: 'servicos', subcategoria: 'evento', profissao: 'barman', titulo: 'Lucas, barman', descricao: 'Drinks clássicos e caipirinhas.', bairro: 'Disponível agora', dx: -0.3, dy: -0.6, tipoPreco: 'servico', preco: 45, unidadePreco: '/h', capacidade: 1, manualBonsModos: 'Atende num raio de 2 km.', notaQualidade: 4.9, notaCustoBeneficio: 4.7, totalAvaliacoes: 52 },
  { id: 's13', categoria: 'servicos', subcategoria: 'reforma', profissao: 'eletricista', titulo: 'Marcos, eletricista', descricao: 'Tomada, chuveiro, disjuntor e luminária.', bairro: 'Disponível agora', palavras: ['instalação de chuveiro', 'quadro de luz', 'ventilador de teto'], dx: 0.5, dy: 0.25, tipoPreco: 'servico', preco: 80, unidadePreco: '/visita', capacidade: 1, manualBonsModos: 'Visita inclui diagnóstico.', notaQualidade: 4.8, notaCustoBeneficio: 4.5, totalAvaliacoes: 67 },
  { id: 's14', categoria: 'servicos', subcategoria: 'pet', profissao: 'passeador', titulo: 'Theo, passeador de cães', descricao: 'Passeio de 40 minutos, até 3 cães.', bairro: 'Disponível agora', dx: -0.6, dy: -0.75, tipoPreco: 'servico', preco: 25, unidadePreco: '/passeio', capacidade: 1, manualBonsModos: 'Manda foto e trajeto no fim.', notaQualidade: 4.9, notaCustoBeneficio: 4.9, totalAvaliacoes: 73 },
  { id: 's19', categoria: 'servicos', subcategoria: 'pet', profissao: 'hotelzinho', titulo: 'Hotelzinho da Dona Cida', descricao: 'Casa com quintal gramado, no máximo 4 cães por vez. Fotos e vídeos todo dia.', bairro: 'Disponível agora', dx: 0.75, dy: 0.85, tipoPreco: 'servico', preco: 70, unidadePreco: '/dia', capacidade: 4, manualBonsModos: 'Vacinas em dia e ração do próprio pet. Não aceita fêmea no cio.', notaQualidade: 5, notaCustoBeneficio: 4.8, totalAvaliacoes: 41 },
  { id: 's22', categoria: 'servicos', subcategoria: 'encomendas', profissao: 'receber', titulo: 'Dona Lurdes recebe sua encomenda', descricao: 'Fico em casa o dia todo. Recebo seu pacote e você retira quando chegar, até as 22 h.', bairro: 'Disponível agora', dx: 0.35, dy: -0.2, tipoPreco: 'servico', preco: 5, unidadePreco: '/encomenda', capacidade: 1, manualBonsModos: 'Coloque meu nome como recebedor no pedido. Na retirada, mostre o código do app. Não recebo comida, remédio controlado nem pacote acima de 20 kg.', notaQualidade: 5, notaCustoBeneficio: 5, totalAvaliacoes: 19 },
  { id: 's20', categoria: 'servicos', subcategoria: 'veiculo', profissao: 'guincho', titulo: 'Zé do Guincho', descricao: 'Guincho plataforma para carro e moto. Leva até a oficina ou para casa.', bairro: 'Disponível agora', dx: -1.2, dy: 0.15, tipoPreco: 'servico', preco: 180, unidadePreco: '/atendimento', capacidade: 1, manualBonsModos: 'Até 10 km incluídos no atendimento. Combina o valor acima disso antes de sair, sempre pelo app.', notaQualidade: 4.8, notaCustoBeneficio: 4.6, totalAvaliacoes: 88 },
  { id: 's23', categoria: 'servicos', subcategoria: 'limpeza', profissao: 'diarista', titulo: 'Rose, diarista', descricao: 'Faxina completa em casa ou apartamento. Levo meus produtos se você quiser.', bairro: 'Disponível agora', dx: -0.45, dy: 0.3, tipoPreco: 'servico', preco: 180, unidadePreco: '/dia', capacidade: 1, palavras: ['faxina', 'passar roupa', 'organizar armário', 'limpeza de geladeira'], manualBonsModos: 'Diária de 8 h. Para mais de 3 quartos, combine pelo app antes.', notaQualidade: 4.9, notaCustoBeneficio: 4.8, totalAvaliacoes: 58 },
  { id: 's24', categoria: 'servicos', subcategoria: 'aulas', profissao: 'idiomas', titulo: 'Bia, professora de inglês', descricao: 'Aulas de conversação para viagem, trabalho e entrevista. Na sua casa ou num café perto.', bairro: 'Disponível agora', dx: 0.55, dy: -0.55, tipoPreco: 'servico', preco: 70, unidadePreco: '/h', capacidade: 1, palavras: ['inglês', 'conversação', 'entrevista de emprego', 'crianças'], manualBonsModos: 'Primeira aula serve para ver seu nível.', notaQualidade: 5, notaCustoBeneficio: 4.9, totalAvaliacoes: 24 },
  { id: 's25', categoria: 'servicos', subcategoria: 'outros', profissao: 'outro', profissaoLivre: 'Costureira', titulo: 'Dona Zezé, costureira', descricao: 'Barra, ajuste, zíper e pequenos consertos. Busco e entrego no bairro.', bairro: 'Disponível agora', dx: -0.15, dy: 0.55, tipoPreco: 'servico', preco: 25, unidadePreco: '/visita', capacidade: 1, palavras: ['barra de calça', 'ajuste de roupa', 'zíper', 'conserto de roupa'], manualBonsModos: 'Peça pronta em até 2 dias.', notaQualidade: 4.9, notaCustoBeneficio: 5, totalAvaliacoes: 33 },
  { id: 's21', categoria: 'servicos', subcategoria: 'veiculo', profissao: 'mecanico', titulo: 'Rodrigo, socorro mecânico', descricao: 'Pane elétrica, bateria, correia e pequenos reparos no local. Carro e moto.', bairro: 'Disponível agora', dx: 0.2, dy: -1.35, tipoPreco: 'servico', preco: 120, unidadePreco: '/atendimento', capacidade: 1, manualBonsModos: 'Peças à parte, com orçamento no app antes de trocar.', notaQualidade: 4.7, notaCustoBeneficio: 4.8, totalAvaliacoes: 36 },
];

/** Próximo sábado às 22h (a data do evento de exemplo acompanha o calendário). */
function proximoSabado(): number {
  const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(22, 0, 0, 0); return d.getTime();
}

export function anunciosFicticios(): Anuncio[] {
  const c = centroPiloto();
  const sab = proximoSabado();
  const kmLat = 1 / 110.574;
  const kmLng = 1 / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  const evento: Semente = { id: 's17', categoria: 'eventos', subcategoria: 'ingressos', titulo: 'Calourada da Atlética', descricao: 'Festa de boas-vindas dos calouros com DJ, open de água e área externa. Proibido para menores de 18.', bairro: 'Jardim', dx: 1.1, dy: -0.35, tipoPreco: 'ingresso', capacidade: 400, manualBonsModos: 'Leve documento com foto. Meia-entrada: carteirinha estudantil válida na entrada.', notaQualidade: 4.7, notaCustoBeneficio: 4.6, totalAvaliacoes: 12, totalSonhos: 40 };
  const extras = [{ ...evento, evento: { inicio: sab, fim: sab + 6 * 3600_000, interesseBase: 214 }, lotes: [{ id: 'l1', nome: '1º lote', preco: 30, qtd: 150, vendidos: 132, meia: true }, { id: 'l2', nome: '2º lote', preco: 45, qtd: 250, vendidos: 0, meia: true }] }];
  const daqui3 = Date.now() + 3 * 86_400_000, sunset = new Date(Date.now() + 16 * 86_400_000); sunset.setHours(17, 0, 0, 0);
  extras.push({ id: 's18', categoria: 'eventos', subcategoria: 'ingressos', titulo: 'Sunset na Laje', descricao: 'Fim de tarde com DJ e vista para a cidade. Lote promocional para quem marcar interesse antes de abrir as vendas.', bairro: 'Vila', dx: -0.9, dy: -1.05, tipoPreco: 'ingresso', capacidade: 300, manualBonsModos: 'Documento com foto na entrada. Proibido para menores de 18.', notaQualidade: 5, notaCustoBeneficio: 5, totalAvaliacoes: 0, totalSonhos: 18,
    evento: { inicio: sunset.getTime(), fim: sunset.getTime() + 5 * 3600_000, vendasAbrem: daqui3, interesseBase: 96 }, lotes: [{ id: 'l1', nome: 'Lote promocional', preco: 35, qtd: 100, vendidos: 0, meia: true }, { id: 'l2', nome: '1º lote', preco: 50, qtd: 200, vendidos: 0, meia: true }] } as typeof extras[number]);
  return [...S, ...extras].map(({ dx, dy, ...a }) => ({
    comodidades: [], extras: [], limpezaInclusa: false, totalSonhos: 0,
    donoId: 'celus-demo', status: 'aprovado' as const, fotos: [], criadoEm: 0,
    agenda: agendaPadrao(a.tipoPreco),
    ...a,
    lat: c.lat - dy * kmLat,
    lng: c.lng + dx * kmLng,
  }));
}

/** Comunidades, encontros e trocas de exemplo (fictícios). */
export function sementesSaude(): LocalSaude[] {
  const c = centroPiloto();
  const kmLat = 1 / 110.574, kmLng = 1 / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  const em = (dx: number, dy: number) => ({ lat: c.lat - dy * kmLat, lng: c.lng + dx * kmLng });
  return [
    { id: 'h1', nome: 'Academia Fôlego', tipo: 'academia', bairro: 'Centro', ...em(0.3, 0.2), donoId: 'demo-folego', segredo: 'folego-demo', status: 'aprovado', criadoEm: 0 },
    { id: 'h2', nome: 'Box Maré Alta', tipo: 'box', bairro: 'Vila', ...em(-0.7, 0.5), donoId: 'demo-mare', segredo: 'mare-demo', status: 'aprovado', criadoEm: 0 },
    { id: 'h3', nome: 'Estúdio Respira Pilates', tipo: 'estudio', bairro: 'Jardim', ...em(0.8, -0.6), donoId: 'demo-respira', segredo: 'respira-demo', status: 'aprovado', criadoEm: 0 },
  ];
}

export function sementesComunidade(): { comunidades: Comunidade[]; encontros: Encontro[]; trocas: Troca[] } {
  const c = centroPiloto();
  const kmLat = 1 / 110.574, kmLng = 1 / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  const em = (dx: number, dy: number) => ({ lat: c.lat - dy * kmLat, lng: c.lng + dx * kmLng });
  const dia = (n: number, h: number, m = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d.getTime(); };
  const comunidades: Comunidade[] = [
    { id: 'c1', nome: 'Corrida no Parque', atividade: 'Corrida', descricao: 'Treinos leves e longos para todos os ritmos. Ninguém fica para trás.', regras: 'Chegue 10 minutos antes. Leve água.', ...em(-0.4, -0.9), bairro: 'Jardim', criadorId: 'demo-rafa', membros: [], membrosBase: 186, criadoEm: 0 },
    { id: 'c2', nome: 'Calistenia na Praça', atividade: 'Calistenia', descricao: 'Barras, paralelas e muito incentivo. Iniciantes são muito bem-vindos.', regras: 'Respeite a vez nas barras.', ...em(0.5, 0.3), bairro: 'Centro', criadorId: 'demo-duda', membros: [], membrosBase: 74, criadoEm: 0 },
    { id: 'c3', nome: 'Trilha de Domingo', atividade: 'Trilha', descricao: 'Trilhas de nível fácil e médio perto da cidade, com carona combinada no grupo.', regras: 'Calçado fechado e protetor solar.', ...em(1.1, -1.2), bairro: 'Canto', criadorId: 'demo-leo', membros: [], membrosBase: 121, criadoEm: 0 },
    { id: 'c4', nome: 'Futevôlei na Areia', atividade: 'Futevôlei', descricao: 'Rachões no fim da tarde. Todos os níveis.', regras: 'Bola de cada um, rede do grupo.', ...em(-1, 0.7), bairro: 'Vila', criadorId: 'demo-bia', membros: [], membrosBase: 58, criadoEm: 0 },
  ];
  const encontros: Encontro[] = [
    { id: 'e1', comunidadeId: 'c1', organizadorId: 'demo-rafa', titulo: 'Longão de 8 km', descricao: 'Ritmo confortável, volta no lago.', local: 'Portão principal do parque', inicio: dia(2, 7), fim: dia(2, 8, 30), vagas: 40, caucao: 0, prazoCancelH: 2, presencas: [] },
    { id: 'e2', comunidadeId: 'c2', organizadorId: 'demo-duda', titulo: 'Aula experimental de calistenia', descricao: 'Primeira aula com a Duda: aquecimento, base e primeira barra.', local: 'Barras da praça central', inicio: dia(1, 18), fim: dia(1, 19), vagas: 8, caucao: 50, prazoCancelH: 6, presencas: [] },
    { id: 'e3', comunidadeId: 'c3', organizadorId: 'demo-leo', titulo: 'Trilha da Pedra, nível fácil', descricao: 'Cerca de 2 h de caminhada com mirante no fim.', local: 'Estacionamento da entrada da trilha', inicio: dia(3, 7, 30), fim: dia(3, 11), vagas: 20, caucao: 30, prazoCancelH: 12, presencas: [] },
  ];
  const trocas: Troca[] = [
    { id: 't1', donoId: 'demo-marta', titulo: 'Mudas de costela-de-adão', descricao: 'Tenho três mudas enraizadas, em vasinho.', estado: 'novo', preco: 15, fotos: [], ...em(0.2, -0.3), bairro: 'Centro', criadoEm: Date.now() - 2 * 3600_000, status: 'disponivel' },
    { id: 't2', donoId: 'demo-joao', titulo: 'Geladeira antiga funcionando', descricao: 'Funciona, só faz um barulho. Quem levar retira aqui, não tenho como entregar.', estado: 'usado', preco: 30, fotos: [], ...em(-0.6, 0.4), bairro: 'Vila', criadoEm: Date.now() - 26 * 3600_000, status: 'disponivel' },
    { id: 't3', donoId: 'demo-carla', titulo: 'Cama de solteiro com estrado', descricao: 'Madeira boa, um pé com marca. Desmontada.', estado: 'usado', preco: 40, fotos: [], ...em(0.9, 0.5), bairro: 'Centro', criadoEm: Date.now() - 5 * 3600_000, status: 'disponivel' },
    { id: 't4', donoId: 'demo-paulo', titulo: 'Caixa de brinquedos de bebê', descricao: 'Chocalhos, blocos e livrinhos de pano, tudo lavado.', estado: 'usado', preco: 25, fotos: [], ...em(-0.3, -1.1), bairro: 'Jardim', criadoEm: Date.now() - 50 * 3600_000, status: 'disponivel' },
    { id: 't5', donoId: 'demo-ana', titulo: 'Bicicleta aro 26 precisando de câmara', descricao: 'Quadro ótimo, pneu traseiro furado.', estado: 'usado', preco: 120, fotos: [], ...em(1.2, -0.6), bairro: 'Jardim', criadoEm: Date.now() - 8 * 3600_000, status: 'disponivel' },
  ];
  return { comunidades, encontros, trocas };
}

/** Vagas de exemplo (fictícias): freelas e empregos fixos perto do centro piloto. */
export function sementesVagas(): Vaga[] {
  const c = centroPiloto();
  const kmLat = 1 / 110.574, kmLng = 1 / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  const em = (dx: number, dy: number) => ({ lat: c.lat - dy * kmLat, lng: c.lng + dx * kmLng });
  const base = { status: 'aprovado' as const, quantidade: 1, criadoEm: 0 };
  return [
    { ...base, id: 'v1', donoId: 'demo-sabor', tipo: 'freela', nicho: 'restaurante', profissao: 'garcom', titulo: 'Garçom para festa de 80 convidados', descricao: 'Buffet de aniversário no salão da Vila. Roupa preta, experiência com bandeja. Refeição inclusa.', contratante: 'Buffet Sabor da Vila', bairro: 'Vila', ...em(-0.5, 0.4), pagamento: 180, unidade: 'servico', quando: 'Sábado, das 18h às 23h', quantidade: 3 },
    { ...base, id: 'v2', donoId: 'demo-obra', tipo: 'freela', nicho: 'limpeza', profissao: 'posobra', titulo: 'Limpeza pós-obra de apartamento', descricao: 'Apartamento de 70 m² recém-pintado. Material por nossa conta.', contratante: 'Construtora Prumo', bairro: 'Centro', ...em(0.4, -0.3), pagamento: 250, unidade: 'servico', quando: 'Quinta ou sexta, o dia todo' },
    { ...base, id: 'v3', donoId: 'demo-varanda', tipo: 'fixa', nicho: 'restaurante', profissao: 'garcom', titulo: 'Atendente de café', descricao: 'Atendimento no balcão e nas mesas, caixa e café. Treinamos você. Vale-transporte e refeição.', contratante: 'Café da Varanda', bairro: 'Centro', ...em(0.2, 0.3), pagamento: 1900, unidade: 'mes', regime: 'clt', jornada: '6x1, das 7h às 15h20' },
    { ...base, id: 'v4', donoId: 'demo-prumo', tipo: 'fixa', nicho: 'tecnologia', profissao: 'outro', profissaoLivre: 'Auxiliar administrativo', titulo: 'Estágio em escritório', descricao: 'Planilhas, atendimento de fornecedores e organização de documentos. Para quem cursa administração ou contábeis.', contratante: 'Construtora Prumo', bairro: 'Jardim', ...em(0.9, -0.7), pagamento: 1200, unidade: 'mes', regime: 'estagio', jornada: '6 horas por dia, de segunda a sexta' },
    { ...base, id: 'v5', donoId: 'demo-sabor', tipo: 'freela', nicho: 'restaurante', profissao: 'auxcozinha', titulo: 'Ajudante de cozinha para o fim de semana', descricao: 'Pré-preparo, lavar louça e organizar a cozinha.', contratante: 'Buffet Sabor da Vila', bairro: 'Vila', ...em(-0.6, 0.5), pagamento: 22, unidade: 'hora', quando: 'Sábado e domingo, das 10h às 18h' },
  ];
}

/** Edição de exemplo (fictícia): matérias da redação, colmeia e posts da cidade. */
export function sementesEdicao(): { materias: Materia[]; contribuicoes: Contribuicao[]; postsCidade: PostCidade[] } {
  const agora = Date.now(), H = 3600_000;
  const red = { autorId: 'celus-demo', assinatura: 'Redação JOURNAL B.' };
  const materias: Materia[] = [
    { ...red, id: 'm1', editoria: 'news', bairro: 'Centro', t: agora - 5 * H, atualizadaEm: agora - 1 * H, destaqueAte: agora + 3 * 24 * H,
      titulo: 'A rua do mercado vira calçadão aos domingos',
      linhaFina: 'Teste de três meses fecha o trecho para carros das 8h às 16h. Comerciantes e moradores ainda dividem opiniões.',
      corpo: 'A partir deste domingo, o trecho da rua do mercado entre a praça e a estação fica fechado para carros das 8h às 16h. A ideia é testar por três meses um espaço para pedestres, feira e música.\n\nOs comerciantes ouvidos pela redação se dividem: os de comida esperam mais movimento, os de material de construção temem perder quem vem de carro.\n\nEsta é uma matéria viva. Se você mora ou trabalha ali, conte na colmeia o que está vendo.' },
    { ...red, id: 'm2', editoria: 'culture', bairro: 'Vila', t: agora - 26 * H, atualizadaEm: agora - 20 * H, patrocinio: 'Café da Varanda', destaqueAte: agora + 2 * 24 * H,
      titulo: 'Seis lugares para ouvir música ao vivo de graça nesta semana',
      linhaFina: 'Do samba de roda na praça ao piano no café. Uma seleção da redação, com ajuda de quem frequenta.',
      corpo: 'Separamos seis encontros abertos, sem ingresso, para quem quer música perto de casa.\n\nNa quinta, o Café da Varanda recebe piano e voz a partir das 19h. No sábado, a roda de samba volta à praça da Vila no fim da tarde.\n\nConhece outro? Mande na colmeia que a lista cresce.' },
    { ...red, id: 'm3', editoria: 'business', bairro: 'Jardim', t: agora - 50 * H, atualizadaEm: agora - 50 * H,
      titulo: 'Freela de fim de ano: onde estão as vagas na cidade',
      linhaFina: 'Buffets, lojas e eventos contratam para dezembro. O mapa do JOURNAL B. mostra as vagas perto de você.',
      corpo: 'Dezembro é o mês com mais vagas temporárias do ano. Garçons, ajudantes de cozinha, vendedores e floristas estão entre os mais procurados.\n\nNo mapa, toque em Freelancers ou Empregos para ver o que está aberto perto de você e se candidatar com o seu currículo.' },
  ];
  const c = (id: string, materiaId: string, nome: string, tipo: Contribuicao['tipo'], txt: string, h: number, apoios: number, incorporada?: boolean): Contribuicao =>
    ({ id, materiaId, userId: 'demo-' + id, nome, tipo, txt, t: agora - h * H, apoios: Array.from({ length: apoios }, (_, i) => `demo-apoio-${id}-${i}`), incorporada: incorporada ? agora - 1 * H : undefined });
  const contribuicoes: Contribuicao[] = [
    c('c1', 'm1', 'Marta S.', 'relato', 'Moro na esquina da estação. Hoje às 9h já tinha feira montada e criança de bicicleta.', 3, 14, true),
    c('c2', 'm1', 'Diego R.', 'info', 'O ônibus 214 desvia pela rua de trás enquanto o calçadão estiver fechado.', 2, 9),
    c('c3', 'm1', 'Lu P.', 'pergunta', 'E quem precisa descarregar mercadoria antes das 8h, pode?', 1, 4),
    c('c4', 'm2', 'Caio T.', 'info', 'Sexta tem choro no bar da esquina da Vila, das 20h às 23h, sem couvert.', 18, 6),
  ];
  const postsCidade: PostCidade[] = [
    { id: 'pc1', autorId: 'demo-bia', nome: 'Bia M.', txt: 'Alguém sabe se a biblioteca do Centro abre no feriado? Queria levar meus filhos.', bairro: 'Centro', t: agora - 2 * H },
    { id: 'pc2', autorId: 'demo-tiao', nome: 'Seu Tião', txt: 'Ipê da praça floriu de novo. Passa lá antes que a chuva leve tudo.', bairro: 'Vila', t: agora - 6 * H },
  ];
  return { materias, contribuicoes, postsCidade };
}
