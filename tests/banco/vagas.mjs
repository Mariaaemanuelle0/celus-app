// Testa supabase/migrations/0002 a 0004 num Postgres em memória (PGlite), com várias pessoas e tentativas de burlar as regras.
// Não toca no Supabase de verdade. Uso: PGLITE=caminho/do/@electric-sql/pglite/dist/index.js node tests/banco/vagas.mjs
import { abrir } from './pg.mjs';
const { dono, criar, como } = await abrir();
let falhas = 0;
const ok = (n, v, w = true) => { const c = JSON.stringify(v) === JSON.stringify(w); if (!c) falhas++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : `esperado ${JSON.stringify(w)} veio ${JSON.stringify(v)}`); };

const nega = async (n, uid, q, p, trecho) => { try { await como(uid, q, p); falhas++; console.log('FAIL', n, 'deixou passar'); } catch (e) { const c = e.message.includes(trecho); if (!c) falhas++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : e.message); } };
const sinc = async (uid) => (await como(uid, 'select vagas_sincronizar() r'))[0].r;

const [Dora, Bia, Caio, Leo, Eva] = [await criar('Dora Bar'), await criar('Bia Bar'), await criar('Caio Copo'), await criar('Leo Novo', { verificacao: 'em_analise' }), await criar('Eva Equipe', { equipe: true })];
const CASA = { lat: -23.5505, lng: -46.6333 }, km = (n) => CASA.lat + n / 111.19;
const H = 3600_000, hoje = Date.now();
const vaga = (x = {}) => ({ tipo: 'freela', nicho: 'eventos', profissao: 'barman', titulo: 'Barman para esta noite', descricao: 'Drinks clássicos para 60 pessoas, bar montado.', contratante: 'Dora Bar', bairro: 'Centro', ...CASA, pagamento: 250, unidade: 'servico', inicio: hoje + 24 * H, fim: hoje + 30 * H, quantidade: 1, chamarAoAprovar: true, ...x });
const publicar = async (x, quem = Dora) => (await como(quem, 'select vaga_publicar($1) id', [vaga(x)]))[0].id;
const haSeg = (id, s) => dono(`update vagas set chamada_inicio = now() - make_interval(secs => $2) where id = $1`, [id, s]);

// Tabelas fechadas
for (const t of ['vagas', 'candidaturas', 'vaga_mensagens', 'vaga_recusas', 'freelas', 'notificacoes']) for (const q of [Bia, null]) await nega(`${t} fechada (${q ? 'conta' : 'visitante'})`, q, `select * from ${t}`, [], 'permission denied');
await nega('função interna fechada', Bia, `select vg_avisar($1, 'oi', $1)`, [Bia], 'permission denied');
await nega('visitante não publica', null, 'select vaga_publicar($1)', [vaga()], 'permission denied');

// Publicar
await nega('telefone no texto', Dora, 'select vaga_publicar($1)', [vaga({ descricao: 'Me chama no 11 98888 7777 para combinar.' })], 'Tire telefone');
await nega('link no texto', Dora, 'select vaga_publicar($1)', [vaga({ titulo: 'Veja em bar.com hoje' })], 'Tire telefone');
await nega('horário passado', Dora, 'select vaga_publicar($1)', [vaga({ inicio: hoje - 5 * H, fim: hoje - H })], 'Confira o dia');
await nega('sem valor', Dora, 'select vaga_publicar($1)', [vaga({ pagamento: 0 })], 'quanto paga');
const v1 = await publicar();
ok('pendente não aparece para os outros', (await sinc(Bia)).vagas.length, 0);
ok('equipe vê a pendente e quem publicou', [(await sinc(Eva)).vagas.length, (await sinc(Eva)).pessoas.map((p) => p.nome)], [1, ['Dora Bar']]);
await nega('só a equipe aprova', Dora, 'select vaga_decidir($1, true)', [v1], 'Só a equipe');

// Ligar as chamadas
await nega('ligar sem função', Bia, 'select freela_ligar(true, $1, $2)', [km(3), CASA.lng], 'Escolha primeiro');
for (const p of [Bia, Caio, Leo]) await como(p, `select freela_funcoes(array['eventos/barman'])`);
await nega('sem identidade verificada', Leo, 'select freela_ligar(true, $1, $2)', [CASA.lat, CASA.lng], 'verifique sua identidade');
await nega('sem localização', Bia, 'select freela_ligar(true, null, null)', [], 'Libere a localização');
await como(Bia, 'select freela_ligar(true, $1, $2)', [km(3), CASA.lng]);
await como(Caio, 'select freela_ligar(true, $1, $2)', [km(0.8), CASA.lng]);

// Aprovar e tocar, ampliando
await como(Eva, 'select vaga_decidir($1, true)', [v1]);
await nega('visitante não lê nada', null, 'select vagas_sincronizar()', [], 'permission denied');
let s = await sinc(Leo);
ok('quem não tem relação vê a vaga e nada mais', [s.vagas.length, s.pessoas, s.candidaturas, s.notificacoes], [1, [], [], []]);
ok('ninguém vê a localização de ninguém', JSON.stringify([await sinc(Dora), await sinc(Caio), await sinc(Leo)]).includes(String(km(3)).slice(0, 9)), false);
const alcance = async (q = Dora) => (await como(q, 'select vaga_alcance($1) n', [v1]))[0].n;
ok('alcance no 1 km', await alcance(), 1);
ok('alcance só para quem publicou', await alcance(Bia), 0);
await haSeg(v1, 130); ok('alcance no raio de 4 km', await alcance(), 2);
for (const [seg, raio] of [[0, 1], [59, 1], [61, 2], [130, 4], [185, 8], [245, 15], [890, 15], [901, null]]) { await haSeg(v1, seg); ok(`raio aos ${seg}s`, (await dono('select vg_raio(v, now()) r from vagas v where id = $1', [v1])).rows[0].r, raio); }
await haSeg(v1, 10);
await nega('longe demais não aceita', Bia, 'select vaga_aceitar($1, $2, $3)', [v1, km(3), CASA.lng], 'já parou');
await nega('não verificado não aceita', Leo, 'select vaga_aceitar($1, $2, $3)', [v1, CASA.lat, CASA.lng], 'verifique');
await nega('quem publicou não aceita', Dora, 'select vaga_aceitar($1, $2, $3)', [v1, CASA.lat, CASA.lng], 'aberta');

// Eva se candidata com currículo oculto; Caio aceita a chamada
await dono(`insert into curriculos (id, publico, dados) values ($1, false, '{"titulo":"Barista"}'), ($2, false, '{"titulo":"Barman"}')`, [Eva, Caio]);
await nega('e-mail na candidatura', Eva, `select vaga_candidatar($1, 'fala comigo eva@bar.com')`, [v1], 'Tire telefone');
await como(Eva, `select vaga_candidatar($1, 'Tenho experiência')`, [v1]);
await nega('candidatura repetida', Eva, `select vaga_candidatar($1, '')`, [v1], 'já se candidatou');
await como(Caio, 'select vaga_aceitar($1, $2, $3)', [v1, km(0.8), CASA.lng]);
await nega('segundo a aceitar chega tarde', Bia, 'select vaga_aceitar($1, $2, $3)', [v1, CASA.lat, CASA.lng], 'Outra pessoa aceitou antes');
s = await sinc(Dora);
ok('quem contrata vê os dois', s.candidaturas.map((c) => c.status).sort(), ['escolhida', 'recusada']);
ok('currículo oculto: só de quem se candidatou', s.pessoas.map((p) => [p.nome, p.curriculo?.titulo ?? null]).sort(), [['Caio Copo', null], ['Eva Equipe', 'Barista']]);
ok('aviso com a distância', s.notificacoes[0].txt.includes('Caio aceitou "Barman para esta noite" e está a 800 m.'), true);
ok('vaga cheia e chamada parada', [s.vagas[0].preenchidas, s.vagas[0].chamada_parada], [1, true]);
ok('Bia não vê candidatura de ninguém', [(await sinc(Bia)).candidaturas, (await sinc(Bia)).pessoas], [[], []]);

// Conversa
const cand = s.candidaturas.find((c) => c.user_id === Caio).id;
await como(Caio, `select vaga_mensagem($1, 'Chego 18h30')`, [cand]);
await nega('estranho não entra na conversa', Bia, `select vaga_mensagem($1, 'oi')`, [cand], 'não está aberta');
await nega('pix na conversa', Dora, `select vaga_mensagem($1, 'manda sua chave pix')`, [cand], 'pagamento só pelo app');
ok('conversa chega', (await sinc(Dora)).candidaturas.find((c) => c.id === cand).conversa.map((m) => m.txt), ['Chego 18h30']);

// Desistir: volta a chamar, menos para quem saiu
await como(Caio, 'select vaga_desistir($1)', [v1]);
s = await sinc(Dora);
ok('vaga reabre chamando', [s.vagas[0].preenchidas, s.vagas[0].chamada_parada, s.notificacoes.filter((n) => n.txt.startsWith('Caio não pode mais ir')).length], [0, false, 1]);
ok('não toca de novo para quem saiu', [(await sinc(Caio)).vagas[0].recusei, (await sinc(Bia)).vagas[0].recusei], [true, false]);

// Excluir conta de quem foi escolhido, e depois de quem contratou
await haSeg(v1, 130); await como(Bia, 'select vaga_aceitar($1, $2, $3)', [v1, km(3), CASA.lng]);
await como(Bia, 'select excluir_minha_conta()');
s = await sinc(Dora);
ok('conta excluída libera a vaga e avisa', [s.vagas[0].preenchidas, s.vagas[0].chamada_parada, s.notificacoes.filter((n) => n.txt.includes('não pode mais ir')).length], [0, false, 2]);
const v2 = await publicar({ titulo: 'Barman no domingo', quantidade: 2 }); await como(Eva, 'select vaga_decidir($1, true)', [v2]);
await como(Caio, 'select vaga_aceitar($1, $2, $3)', [v2, km(0.8), CASA.lng]);
ok('duas vagas: segue chamando depois da primeira', (await sinc(Dora)).vagas.find((v) => v.id === v2).chamada_parada, false);
await como(Dora, 'select excluir_minha_conta()');
s = await sinc(Caio);
ok('quem contratou saiu: vaga some e avisa', [s.vagas.length, s.notificacoes[0].txt.includes('foi cancelada')], [0, true]);

// Localização apagada e jornada
await dono(`update freelas set desde = now() - interval '13 hours' where id = $1`, [Caio]); await sinc(Eva);
ok('passou de 12 h: localização apagada', (await dono('select lat, lng from freelas where id = $1', [Caio])).rows[0], { lat: null, lng: null });
await nega('pausa obrigatória', Caio, 'select freela_ligar(true, $1, $2)', [CASA.lat, CASA.lng], 'pausa obrigatória');
await dono(`update freelas set desde = now() - interval '19 hours' where id = $1`, [Caio]);
await como(Caio, 'select freela_ligar(true, $1, $2)', [CASA.lat, CASA.lng]); await como(Caio, 'select freela_ligar(false, null, null)');
ok('desligou: localização apagada', (await dono('select desde, lat, lng from freelas where id = $1', [Caio])).rows[0], { desde: null, lat: null, lng: null });

// Limites, emprego fixo e candidatura escolhida
await como(Caio, 'select notificacoes_lidas()'); ok('avisos lidos', (await sinc(Caio)).notificacoes.every((n) => n.lida), true);
const v3 = await publicar({ tipo: 'fixa', unidade: 'mes', titulo: 'Atendente de café', regime: 'clt', jornada: '6x1', pagamento: 0, inicio: undefined, fim: undefined }, Eva);
await como(Eva, 'select vaga_decidir($1, true)', [v3]); await como(Caio, `select vaga_candidatar($1, '')`, [v3]);
const c3 = (await sinc(Eva)).candidaturas[0].id;
await nega('só quem publicou escolhe', Caio, `select vaga_escolher($1, 'escolhida')`, [c3], 'Só quem publicou');
await como(Eva, `select vaga_escolher($1, 'escolhida')`, [c3]);
await como(Eva, 'select vaga_encerrar($1)', [v3]); ok('encerrada segue visível para quem foi escolhido', (await sinc(Caio)).vagas.map((v) => v.status), ['encerrada']);
for (let i = 0; i < 10; i++) await publicar({}, Caio);
await nega('limite de vagas em análise', Caio, 'select vaga_publicar($1)', [vaga()], '10 vagas em análise');

console.log(falhas ? `\n${falhas} falha(s).` : '\nBanco: tudo certo.');
process.exit(falhas ? 1 : 0);
