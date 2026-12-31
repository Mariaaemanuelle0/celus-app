// Supabase de mentira para testar o app com várias pessoas, cada uma no seu navegador: Postgres em memória + o mínimo das rotas de login e dados.
// Uso: PORTA=54399 node tests/banco/servidor.mjs (contas nome@teste.app, senha teste1234). SEM_VAGAS=1 simula a migração 0004 ainda não rodada.
import http from 'node:http';
import { abrir } from './pg.mjs';
const { db, criar, como } = await abrir(!process.env.SEM_VAGAS);
const contas = {};
for (const [n, extra] of [['Dora Bar'], ['Bia Bar'], ['Caio Copo'], ['Eva Equipe', { equipe: true }]]) contas[n.split(' ')[0].toLowerCase() + '@teste.app'] = await criar(n, extra);
await db.query(`insert into curriculos (id, publico, dados) values ($1, false, '{"titulo":"Barista","resumo":"","habilidades":[],"experiencias":[],"formacao":[],"freelance":true,"vaga":true}')`, [contas['bia@teste.app']]);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const user = (id) => ({ id, aud: 'authenticated', role: 'authenticated', email: Object.keys(contas).find((k) => contas[k] === id), app_metadata: {}, user_metadata: {}, identities: [{}], created_at: new Date().toISOString() });
const sessao = (id) => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: id, user: user(id) }; };
const quem = (req) => { try { return JSON.parse(Buffer.from(req.headers.authorization.split('.')[1], 'base64url')).sub ?? null; } catch { return null; } };
http.createServer(async (req, res) => {
  const fim = (st, corpo) => { res.writeHead(st, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }); res.end(corpo === undefined ? '' : JSON.stringify(corpo)); };
  if (req.method === 'OPTIONS') return fim(200, {});
  let txt = ''; for await (const p of req) txt += p;
  const corpo = txt ? JSON.parse(txt) : {}, url = new URL(req.url, 'http://x'), uid = quem(req);
  try {
    if (url.pathname === '/auth/v1/token') { const id = corpo.refresh_token ?? (corpo.password === 'teste1234' && contas[corpo.email]); return id ? fim(200, sessao(id)) : fim(400, { code: 'invalid_credentials', message: 'Invalid login credentials' }); }
    if (url.pathname === '/auth/v1/user') return fim(200, user(uid));
    if (url.pathname === '/auth/v1/logout') return fim(204);
    if (url.pathname === '/teste/chamada') { await db.query(`update vagas set chamada_inicio = now() - make_interval(secs => $1) where chamada_inicio is not null`, [Number(url.searchParams.get('s'))]); return fim(200, {}); }
    if (url.pathname.startsWith('/rest/v1/rpc/')) {
      const f = url.pathname.slice(13), nomes = Object.keys(corpo);
      if (!/^\w+$/.test(f) || !nomes.every((n) => /^\w+$/.test(n))) return fim(400, {});
      const rows = await como(uid, `select ${f}(${nomes.map((n, i) => `${n} => $${i + 1}`).join(', ')}) r`, Object.values(corpo));
      return rows[0].r === '' || rows[0].r === null ? fim(204) : fim(200, rows[0].r);
    }
    const tab = url.pathname.slice(9);
    if (['perfis', 'perfis_privados', 'curriculos'].includes(tab) && req.method === 'GET') {
      const id = url.searchParams.get('id')?.slice(3);
      const rows = await como(uid, `select * from ${tab} ${id ? 'where id = $1' : ''}`, id ? [id] : []);
      return req.headers.accept?.includes('pgrst.object') ? (rows[0] ? fim(200, rows[0]) : fim(406, { code: 'PGRST116', message: 'nada', details: 'The result contains 0 rows' })) : fim(200, rows);
    }
    fim(404, { message: 'rota não simulada' });
  } catch (e) { e.code === '42883' ? fim(404, { code: 'PGRST202', message: e.message }) : fim(400, { code: e.code, message: e.message }); }
}).listen(Number(process.env.PORTA ?? 54399), () => console.log('pronto'));
