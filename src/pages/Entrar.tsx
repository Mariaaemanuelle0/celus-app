import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { destinoDepoisDeEntrar } from '../components/Layout';
import { Marca } from '../components/Layout';
import { IconeCategoria } from '../components/ui';
import { CATEGORIAS } from '../data/catalogo';
import type { Categoria } from '../data/types';
import { lerImagem } from '../components/ui';
import { cadastrar, entrar, enviarDocumento } from '../store/acoes';
import { esqueciSenha, noServidor, trocarSenha } from '../store/conta';
import { useUsuario } from '../store/db';

type Tela = 'inicio' | 'cadastro' | 'entrar' | 'menor' | 'senha' | 'confirmar' | 'enviado';

export function Entrar() {
  const [tela, setTela] = useState<Tela>('inicio');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [f, setF] = useState({ nome: '', email: '', senha: '', nascimento: '', aceite: false });
  const nav = useNavigate();

  async function onCadastro(e: FormEvent) {
    e.preventDefault(); setErro(''); setEnviando(true);
    const r = await cadastrar(f);
    setEnviando(false);
    if (r.ok) return r.confirmar ? setTela('confirmar') : nav('/verificar');
    if (r.erro === 'menor') return setTela('menor');
    setErro(r.erro);
  }
  async function onEntrar(e: FormEvent) {
    e.preventDefault(); setErro(''); setEnviando(true);
    const r = await entrar(f.email, f.senha);
    setEnviando(false);
    if (r.ok) nav(destinoDepoisDeEntrar()); else setErro(r.erro);
  }
  async function onEsqueci(e: FormEvent) {
    e.preventDefault(); setErro(''); setEnviando(true);
    const r = await esqueciSenha(f.email);
    setEnviando(false);
    if (r.ok) setTela('enviado'); else setErro(r.erro);
  }
  const campo = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="shell"><div className="app entrada">
      <div className="entrada-topo"><Marca /><span className="slogan">O mundo por outra perspectiva.</span></div>

      {tela === 'inicio' && (
        <div className="entrada-inicio">
          <Radar />
          <div className="eyebrow" style={{ color: "var(--muted)" }}>O jornal vivo da sua cidade</div>
          <h1 className="entrada-h1">O que está acontecendo perto de você, agora.</h1>
          <p className="lead">Eventos, espaços, serviços, profissionais e gente por perto, num mapa que muda a cada hora. Banho, descanso, lugar para trabalhar, estadia e quem resolve.</p>
          <div className="stack" style={{ gap: 10, marginTop: 8 }}>
            <button className="btn" onClick={() => setTela('cadastro')}>Criar conta</button>
            <button className="btn ghost" onClick={() => setTela('entrar')}>Já tenho conta</button>
          </div>
          <p className="hint" style={{ textAlign: 'center', marginTop: 4 }}>Só para maiores de 18 anos.</p>
        </div>
      )}

      {tela === 'cadastro' && (
        <form className="stack" onSubmit={onCadastro} noValidate>
          <h1>Criar conta</h1>
          <label className="campo">Nome completo<input id="c-nome" autoComplete="name" value={f.nome} onChange={campo('nome')} /></label>
          <label className="campo">E-mail<input id="c-email" type="email" autoComplete="email" value={f.email} onChange={campo('email')} /></label>
          <label className="campo">Senha<input id="c-senha" type="password" autoComplete="new-password" value={f.senha} onChange={campo('senha')} /><span className="hint">Pelo menos 8 caracteres.</span></label>
          <label className="campo">Data de nascimento<input id="c-nasc" type="date" value={f.nascimento} onChange={campo('nascimento')} max={new Date().toISOString().slice(0, 10)} /></label>
          <label className="check"><input id="c-aceite" type="checkbox" checked={f.aceite} onChange={(e) => setF({ ...f, aceite: e.target.checked })} />
            <span>Li e aceito os termos de uso e a política de privacidade, e confirmo que tenho 18 anos ou mais.</span></label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" disabled={enviando}>Continuar</button>
          <button type="button" className="back" onClick={() => { setErro(''); setTela('entrar'); }}>Já tenho conta</button>
        </form>
      )}

      {tela === 'entrar' && (
        <form className="stack" onSubmit={onEntrar} noValidate>
          <h1>Entrar</h1>
          <label className="campo">E-mail<input id="e-email" type="email" autoComplete="email" value={f.email} onChange={campo('email')} /></label>
          <label className="campo">Senha<input id="e-senha" type="password" autoComplete="current-password" value={f.senha} onChange={campo('senha')} /></label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" disabled={enviando}>Entrar</button>
          <div className="row"><button type="button" className="back sp" style={{ textAlign: 'left' }} onClick={() => { setErro(''); setTela('cadastro'); }}>Criar conta</button>
            <button type="button" className="back" onClick={() => { setErro(''); setTela('senha'); }}>Esqueci minha senha</button></div>
        </form>
      )}

      {tela === 'confirmar' && (
        <div className="stack">
          <h1>Confira seu e-mail</h1>
          <p className="lead">Mandamos um link para <b>{f.email}</b>. Toque nele para ativar sua conta e depois entre com sua senha.</p>
          <p className="hint">Não chegou? Veja a caixa de spam ou lixo eletrônico.</p>
          <button className="btn ghost" onClick={() => setTela('entrar')}>Já confirmei, quero entrar</button>
        </div>
      )}

      {tela === 'senha' && noServidor && (
        <form className="stack" onSubmit={onEsqueci} noValidate>
          <h1>Esqueci minha senha</h1>
          <p className="lead">Digite seu e-mail. Mandamos um link para você criar uma senha nova.</p>
          <label className="campo">E-mail<input id="s-email" type="email" autoComplete="email" value={f.email} onChange={campo('email')} /></label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" disabled={enviando || !f.email}>Enviar link</button>
          <button type="button" className="back" onClick={() => { setErro(''); setTela('entrar'); }}>Voltar para entrar</button>
        </form>
      )}

      {tela === 'enviado' && (
        <div className="stack">
          <h1>Link enviado</h1>
          <p className="lead">Se existir uma conta com <b>{f.email}</b>, o link para criar uma senha nova chega em alguns minutos.</p>
          <button className="btn ghost" onClick={() => setTela('entrar')}>Voltar para entrar</button>
        </div>
      )}

      {tela === 'senha' && !noServidor && (
        <div className="stack">
          <h1>Esqueci minha senha</h1>
          <p className="lead">Quando o servidor do Journal B estiver ligado, você digita seu e-mail aqui e recebe um link para criar uma senha nova.</p>
          <div className="alerta warn">No modo demonstração ainda não enviamos e-mail. Para testar de novo, crie uma conta com outro e-mail ou apague os dados de teste no Perfil.</div>
          <button className="btn ghost" onClick={() => setTela('entrar')}>Voltar para entrar</button>
        </div>
      )}

      {tela === 'menor' && (
        <div className="stack">
          <h1>O Journal B é só para maiores de 18 anos</h1>
          <p className="lead">Pela data de nascimento informada, não é possível criar uma conta agora. Nenhum dado seu foi guardado.</p>
          <button className="btn ghost" onClick={() => { setF({ nome: '', email: '', senha: '', nascimento: '', aceite: false }); setTela('inicio'); }}>Voltar ao início</button>
        </div>
      )}
      {!noServidor && <p className="demo-aviso">Modo demonstração: sua conta fica salva só neste aparelho até o banco de dados ser ligado.</p>}
    </div></div>
  );
}

export function Verificar() {
  const u = useUsuario();
  const nav = useNavigate();
  const [doc, setDoc] = useState<string | null>(null);
  const [selfie, setSelfie] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  if (!u) return null;
  const enviar = async () => {
    setErro(''); setEnviando(true);
    const r = await enviarDocumento(doc!, selfie!);
    setEnviando(false);
    if (r.ok) nav(destinoDepoisDeEntrar()); else setErro(r.erro);
  };
  if (u.verificacao === 'em_analise') return (
    <div className="shell"><div className="app entrada">
      <div className="entrada-topo"><Marca /></div>
      <div className="stack">
        <h1>Identidade em análise</h1>
        <p className="lead">Recebemos seu documento e sua selfie. A equipe Journal B confere e você recebe a liberação aqui no app. Enquanto isso, já dá para explorar o mapa.</p>
        <button className="btn" onClick={() => nav(destinoDepoisDeEntrar())}>Abrir o mapa</button>
      </div>
    </div></div>
  );
  const ler = (set: (s: string) => void) => async (e: { target: HTMLInputElement }) => { const file = e.target.files?.[0]; if (file) set(await lerImagem(file)); };
  return (
    <div className="shell"><div className="app entrada">
      <div className="entrada-topo"><Marca /></div>
      <div className="stack">
                <h1>Confirme sua identidade</h1>
        <p className="lead">É o que garante que todo mundo no Journal B é real e maior de idade. A selfie vira sua foto de perfil: quem recebe você confere que é você. Libera reservas, chat, stories e o Ficar.</p>
        <label className="upload">{doc ? <img src={doc} alt="Documento enviado" /> : <span>Foto do documento (RG ou CNH)</span>}<input id="v-doc" type="file" accept="image/*" capture="environment" onChange={ler(setDoc)} /></label>
        <label className="upload">{selfie ? <img src={selfie} alt="Selfie enviada" /> : <span>Selfie do seu rosto<br /><small className="hint">Vira sua foto de perfil. Sem óculos escuros, boné ou filtro.</small></span>}<input id="v-selfie" type="file" accept="image/*" capture="user" onChange={ler(setSelfie)} /></label>
        {u.verificacao === 'recusado' && <div className="alerta warn">Não conseguimos confirmar sua identidade. Envie fotos novas, com boa luz e o documento inteiro aparecendo.</div>}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="btn" disabled={!doc || !selfie || enviando} onClick={enviar}>{enviando ? 'Enviando...' : 'Enviar para verificação'}</button>
        <button className="btn ghost" onClick={() => nav(destinoDepoisDeEntrar())}>Fazer depois</button>
        <p className="hint">{noServidor ? 'O documento fica guardado com acesso restrito à equipe Journal B, só para conferir que é você.' : 'No modo demonstração a verificação é aprovada na hora e as fotos não saem do aparelho. No app real, um serviço especializado confere documento e rosto.'}</p>
      </div>
    </div></div>
  );
}

/** Aberta pelo link do e-mail de "Esqueci minha senha". */
export function NovaSenha() {
  const nav = useNavigate();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState(false);
  return (
    <div className="shell"><div className="app entrada">
      <div className="entrada-topo"><Marca /></div>
      {ok ? (
        <div className="stack"><h1>Senha nova salva</h1><button className="btn" onClick={() => nav('/')}>Abrir o app</button></div>
      ) : (
        <form className="stack" noValidate onSubmit={async (e) => { e.preventDefault(); const r = await trocarSenha(senha); if (r.ok) setOk(true); else setErro(r.erro); }}>
          <h1>Crie uma senha nova</h1>
          <label className="campo">Senha nova<input id="n-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} /><span className="hint">Pelo menos 8 caracteres.</span></label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button className="btn" disabled={senha.length < 8}>Salvar senha</button>
        </form>
      )}
    </div></div>
  );
}

/**
 * Ilustração de abertura: o polvo abrindo o JOURNAL B. no centro e as oito categorias saindo dele,
 * como as editorias de um jornal vivo (oito jeitos de resolver o dia).
 */
function Radar() {
  const C = { x: 170, y: 150 }, R = 118, P = 150; // centro, raio das categorias, tamanho do polvo
  const ordem: Categoria[] = ['banheiro', 'trabalho', 'descanso', 'ficar', 'servicos', 'eventos', 'estacionamento', 'imoveis'];
  const pontos = ordem.map((c, i) => {
    const ang = (-90 + i * 45) * (Math.PI / 180);
    return { c, x: C.x + R * Math.cos(ang), y: C.y + R * Math.sin(ang), i };
  });
  return (
    <div className="radar" aria-hidden="true">
      <svg viewBox="0 0 340 300" width="100%" style={{ color: "var(--text)" }}>
        <defs>
          <radialGradient id="rg" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="currentColor" stopOpacity=".10" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={C.x} cy={C.y} r={R + 12} fill="url(#rg)" />
        {[50, R].map((r) => <circle key={r} cx={C.x} cy={C.y} r={r} fill="none" stroke="currentColor" strokeOpacity={r === R ? 0.4 : 0.16} strokeDasharray={r === R ? '2 6' : undefined} />)}
        {pontos.map((p) => (
          <line key={p.c} className="braco" x1={C.x} y1={C.y} x2={p.x} y2={p.y} style={{ animationDelay: `${0.5 + p.i * 0.12}s`, color: CATEGORIAS[p.c].cor }} />
        ))}
        <g className="polvo-flutua">
          <image href="/polvo.png" x={C.x - P / 2} y={C.y - P / 2 - 14} width={P} height={P} />
          {/* o jornal que o polvo abre: duas páginas que se desdobram a partir da dobra */}
          <g transform={`translate(${C.x} ${C.y + 30}) rotate(-4)`}>
            {[-1, 1].map((lado) => (
              <g key={lado} className="jornal-pagina" style={{ animationDelay: lado < 0 ? '.35s' : '.5s', transformOrigin: lado < 0 ? 'right center' : 'left center' }}>
                <path d={lado < 0 ? 'M0 -24 L-50 -27 L-50 25 L0 22 Z' : 'M0 -24 L50 -27 L50 25 L0 22 Z'} style={{ fill: '#F4F1EA' }} stroke="#0B0B0B" strokeWidth="1.4" strokeLinejoin="round" />
                {lado < 0
                  ? <text x={-44} y={-11} style={{ fill: '#0B0B0B', fontFamily: 'var(--display)', fontWeight: 900, fontSize: 9, letterSpacing: '-.03em' }}>JOURNAL</text>
                  : <><text x={3} y={-11} style={{ fill: '#0B0B0B', fontFamily: 'var(--display)', fontWeight: 900, fontSize: 9 }}>B</text><circle cx={11} cy={-12.3} r={1.9} style={{ fill: '#E63B2E' }} /></>}
                {[0, 1, 2, 3, 4].map((k) => (
                  <line key={k} x1={lado * 6} x2={lado * (k === 0 ? 30 : 44)} y1={-2 + k * 5.5} y2={-2 + k * 5.5} stroke="#0B0B0B" strokeOpacity={k === 0 ? 0.8 : 0.35} strokeWidth={k === 0 ? 2.4 : 1.4} strokeLinecap="round" />
                ))}
              </g>
            ))}
            <line x1="0" y1="-24" x2="0" y2="22" stroke="#0B0B0B" strokeOpacity=".5" />
          </g>
        </g>
        {pontos.map((p) => (
          <g key={p.c} transform={`translate(${p.x - 17} ${p.y - 17})`}>
            <g className="sai" style={{ ['--dx' as string]: `${C.x - p.x}px`, ['--dy' as string]: `${C.y - p.y}px`, animationDelay: `${0.5 + p.i * 0.12}s` }}>
              <g className="boia" style={{ animationDelay: `${p.i * -0.7}s`, color: CATEGORIAS[p.c].cor }}>
                <rect width="34" height="34" rx="4" style={{ fill: 'var(--surface)' }} stroke="currentColor" strokeOpacity=".6" />
                <g transform="translate(8 8)"><IconeCategoria c={p.c} tamanho={18} /></g>
              </g>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
