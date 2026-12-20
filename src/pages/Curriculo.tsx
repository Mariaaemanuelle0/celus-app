import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Curriculo, Experiencia, Formacao } from '../data/types';
import { lerPalavras } from '../data/catalogo';
import { Voltar, toast } from '../components/ui';
import { salvarCurriculo } from '../store/acoes';
import { useUsuario } from '../store/db';

const VAZIO: Omit<Curriculo, 'atualizadoEm'> = { titulo: '', resumo: '', habilidades: [], experiencias: [], formacao: [], freelance: true, vaga: false, publico: true };
const novaExp = (): Experiencia => ({ id: Math.random().toString(36).slice(2, 9), cargo: '', onde: '', inicio: '', descricao: '' });
const novaForm = (): Formacao => ({ id: Math.random().toString(36).slice(2, 9), curso: '', onde: '' });

export function EditarCurriculo() {
  const u = useUsuario()!;
  const nav = useNavigate();
  const [c, setC] = useState<Omit<Curriculo, 'atualizadoEm'>>(u.curriculo ?? VAZIO);
  const [habTxt, setHabTxt] = useState((u.curriculo?.habilidades ?? []).join(', '));
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const set = <K extends keyof typeof c>(k: K, v: (typeof c)[K]) => setC((x) => ({ ...x, [k]: v }));
  const mudaExp = (i: number, p: Partial<Experiencia>) => set('experiencias', c.experiencias.map((e, j) => (j === i ? { ...e, ...p } : e)));
  const mudaForm = (i: number, p: Partial<Formacao>) => set('formacao', c.formacao.map((f, j) => (j === i ? { ...f, ...p } : f)));
  const habilidades = lerPalavras(habTxt, 20);
  const hoje = new Date().toISOString().slice(0, 7);

  async function salvar() {
    setErro(''); setSalvando(true);
    const r = await salvarCurriculo({ ...c, habilidades });
    setSalvando(false);
    if (!r.ok) { setErro(r.erro); return; }
    toast(c.publico ? 'Currículo no ar' : 'Currículo salvo, só você vê');
    nav('/perfil');
  }

  return (
    <>
      <Voltar />
      <h1>Seu currículo</h1>
      <p className="lead">Conte o que você sabe fazer e por onde já passou. Com ele você consegue freelas e vagas pelo Journal B.</p>
      <div className="stack">
        <label className="campo">O que você faz, em uma linha<input id="cv-titulo" maxLength={60} value={c.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: Eletricista residencial e predial" /></label>
        <div>
          <div className="flabel">Estou buscando</div>
          <label className="check"><input type="checkbox" checked={c.freelance} onChange={(e) => set('freelance', e.target.checked)} /><span>Freelas (trabalhos avulsos)</span></label>
          <label className="check"><input type="checkbox" checked={c.vaga} onChange={(e) => set('vaga', e.target.checked)} /><span>Vaga de emprego</span></label>
        </div>
        <label className="campo">Sobre você<textarea id="cv-resumo" rows={4} maxLength={600} value={c.resumo} onChange={(e) => set('resumo', e.target.value)} placeholder="Ex.: Trabalho com elétrica há 8 anos. Pontual, deixo tudo limpo e explico o que fiz." /><span className="hint">{c.resumo.length}/600</span></label>
        <div>
          <label className="campo">O que você sabe fazer <span className="hint">separe por vírgula, até 20</span>
            <input id="cv-habilidades" value={habTxt} onChange={(e) => setHabTxt(e.target.value)} placeholder="Ex.: quadro de luz, instalação de chuveiro, NR-10" /></label>
          {habilidades.length > 0 && <div className="chips" style={{ marginTop: 8 }}>{habilidades.map((h) => <span key={h} className="chip">{h}</span>)}</div>}
        </div>

        <h2 style={{ marginBottom: 0 }}>Experiência</h2>
        {c.experiencias.map((e, i) => (
          <div key={e.id} className="box stack cv-item">
            <label className="campo">Função<input className="cv-cargo" maxLength={60} value={e.cargo} onChange={(ev) => mudaExp(i, { cargo: ev.target.value })} placeholder="Ex.: Garçom, eletricista, babá" /></label>
            <label className="campo">Onde <span className="hint">empresa, casa de família ou "autônomo"</span><input maxLength={60} value={e.onde} onChange={(ev) => mudaExp(i, { onde: ev.target.value })} /></label>
            <div className="grid2">
              <label className="campo">Começou<input type="month" max={hoje} value={e.inicio} onChange={(ev) => mudaExp(i, { inicio: ev.target.value })} /></label>
              {e.fim !== undefined
                ? <label className="campo">Saiu<input type="month" max={hoje} min={e.inicio || undefined} value={e.fim} onChange={(ev) => mudaExp(i, { fim: ev.target.value })} /></label>
                : <div className="campo"><span>Saiu</span><span className="hint" style={{ padding: '10px 0' }}>Trabalho lá até hoje</span></div>}
            </div>
            <label className="check"><input type="checkbox" checked={e.fim === undefined} onChange={(ev) => mudaExp(i, { fim: ev.target.checked ? undefined : '' })} /><span>Trabalho lá até hoje</span></label>
            <label className="campo">O que fazia <span className="hint">opcional</span><textarea rows={2} maxLength={400} value={e.descricao} onChange={(ev) => mudaExp(i, { descricao: ev.target.value })} /></label>
            <button type="button" className="back" onClick={() => set('experiencias', c.experiencias.filter((_, j) => j !== i))}>Tirar esta experiência</button>
          </div>
        ))}
        {c.experiencias.length < 15 && <button type="button" className="btn sm ghost" onClick={() => set('experiencias', [...c.experiencias, novaExp()])}>+ Adicionar experiência</button>}

        <h2 style={{ marginBottom: 0 }}>Formação e cursos</h2>
        {c.formacao.map((f, i) => (
          <div key={f.id} className="box stack cv-item">
            <label className="campo">Curso<input maxLength={60} value={f.curso} onChange={(ev) => mudaForm(i, { curso: ev.target.value })} placeholder="Ex.: Ensino médio, Eletricista (Senai), Inglês" /></label>
            <div className="grid2">
              <label className="campo">Onde<input maxLength={60} value={f.onde} onChange={(ev) => mudaForm(i, { onde: ev.target.value })} /></label>
              <label className="campo">Ano de conclusão<input inputMode="numeric" maxLength={4} value={f.ano ?? ''} onChange={(ev) => mudaForm(i, { ano: ev.target.value.replace(/\D/g, '') })} placeholder="2020" /></label>
            </div>
            <button type="button" className="back" onClick={() => set('formacao', c.formacao.filter((_, j) => j !== i))}>Tirar este curso</button>
          </div>
        ))}
        {c.formacao.length < 10 && <button type="button" className="btn sm ghost" onClick={() => set('formacao', [...c.formacao, novaForm()])}>+ Adicionar formação ou curso</button>}

        <div className="box" style={{ padding: 14 }}>
          <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={c.publico} onChange={(e) => set('publico', e.target.checked)} /><span><b>Mostrar meu currículo</b><span className="hint" style={{ display: 'block' }}>Aparece no seu perfil e nos seus anúncios, e a busca do mapa encontra você pelo que você sabe fazer. Desmarcado, fica só com você.</span></span></label>
        </div>
        <div className="dica"><p style={{ margin: 0 }}>Não coloque telefone, e-mail, endereço nem documentos. Quem se interessar fala com você pelo Journal B, e o pagamento também é sempre pelo app.</p></div>
        {erro && <p className="erro">{erro}</p>}
        <button className="btn" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar currículo'}</button>
      </div>
    </>
  );
}
