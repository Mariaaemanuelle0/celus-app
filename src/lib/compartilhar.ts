// Compartilhar no Instagram (e onde a pessoa quiser): imagem no formato de story com a marca do Journal B,
// o que está sendo divulgado e um QR com o link de convite de quem compartilhou.
import QRCode from 'qrcode';
import { linkConvite } from './convite';

export type Divulgacao = { rotulo: string; titulo: string; sub?: string; caminho: string; cor?: string };

const carregar = (src: string) => new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });

function quebrar(ctx: CanvasRenderingContext2D, txt: string, larg: number, max: number): string[] {
  const linhas: string[] = []; let atual = '';
  for (const p of txt.split(/\s+/)) {
    const teste = atual ? `${atual} ${p}` : p;
    if (ctx.measureText(teste).width > larg && atual) { linhas.push(atual); atual = p; } else atual = teste;
  }
  if (atual) linhas.push(atual);
  if (linhas.length > max) { linhas.length = max; linhas[max - 1] = linhas[max - 1].replace(/\s*\S*$/, '') + '…'; }
  return linhas;
}

/** Desenha o story 1080 x 1920. */
export async function imagemStory(d: Divulgacao, link: string): Promise<Blob> {
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  // Capa de jornal: papel, tinta, fio duplo, a cor da editoria e o ponto vermelho do B.
  const PAPEL = '#F4F1EA', TINTA = '#0B0B0B', PONTO = '#E63B2E', CINZA = '#6B675F';
  const cor = d.cor ?? PONTO;
  const SERIF = 'Fraunces, Georgia, serif', SANS = '"Inter Tight", Arial, sans-serif', MONO = '"IBM Plex Mono", monospace';
  ctx.fillStyle = PAPEL; ctx.fillRect(0, 0, W, H);
  await document.fonts?.ready;
  // Faixa superior com a data
  ctx.fillStyle = TINTA; ctx.fillRect(0, 0, W, 70);
  ctx.fillStyle = PAPEL; ctx.font = `500 26px ${MONO}`; ctx.textAlign = 'left';
  ctx.fillText(new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(), 60, 45);
  ctx.textAlign = 'right'; ctx.fillText('JORNAL VIVO', W - 60, 45);
  // Logo
  ctx.textAlign = 'center'; ctx.fillStyle = TINTA; ctx.font = `900 150px ${SERIF}`;
  const logo = 'JOURNAL B'; const lw = ctx.measureText(logo + '.').width;
  ctx.textAlign = 'left'; ctx.fillText(logo, W / 2 - lw / 2, 260);
  ctx.fillStyle = PONTO; ctx.fillText('.', W / 2 - lw / 2 + ctx.measureText(logo).width, 260);
  ctx.textAlign = 'center'; ctx.fillStyle = CINZA; ctx.font = `italic 400 40px ${SERIF}`;
  ctx.fillText('O mundo por outra perspectiva.', W / 2, 330);
  // Fio duplo
  ctx.fillStyle = TINTA; ctx.fillRect(60, 380, W - 120, 3); ctx.fillRect(60, 390, W - 120, 3);
  // Arte da editoria
  ctx.fillStyle = TINTA; ctx.fillRect(60, 440, W - 120, 440);
  ctx.save(); ctx.beginPath(); ctx.rect(60, 440, W - 120, 440); ctx.clip();
  ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(W - 200, 470, 300, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // a logo: o b em favos de colmeia, nas cores do Brasil
  try { const b = await carregar('/logo-b.png'); ctx.drawImage(b, 130, 470, 222, 380); }
  catch { ctx.fillStyle = PAPEL; ctx.font = `900 520px ${SERIF}`; ctx.textAlign = 'left'; ctx.fillText('b', 90, 860); }
  // Rótulo da editoria
  ctx.textAlign = 'left'; ctx.font = `500 34px ${MONO}`;
  ctx.fillStyle = cor; ctx.fillRect(60, 942, 24, 24);
  ctx.fillStyle = TINTA; ctx.fillText(d.rotulo.toUpperCase(), 104, 966);
  // Manchete e linha fina
  ctx.fillStyle = TINTA; ctx.font = `900 92px ${SERIF}`;
  let y = 1080;
  for (const l of quebrar(ctx, d.titulo, W - 120, 3)) { ctx.fillText(l, 60, y); y += 98; }
  if (d.sub) { ctx.fillStyle = '#2B2925'; ctx.font = `400 42px ${SANS}`; for (const l of quebrar(ctx, d.sub, W - 120, 2)) { y += 10; ctx.fillText(l, 60, y); y += 50; } }
  // QR com o link de convite
  ctx.fillStyle = TINTA; ctx.fillRect(60, 1500, W - 120, 2);
  const qr = await carregar(await QRCode.toDataURL(link, { margin: 1, width: 280, color: { dark: TINTA, light: PAPEL } }));
  ctx.drawImage(qr, W - 60 - 280, 1550, 280, 280);
  ctx.fillStyle = TINTA; ctx.font = `900 54px ${SERIF}`;
  ctx.fillText('Leia, use e', 60, 1620); ctx.fillText('venha junto.', 60, 1685);
  ctx.fillStyle = CINZA; ctx.font = `500 28px ${MONO}`;
  ctx.fillText(location.host.toUpperCase(), 60, 1800);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error('imagem'))), 'image/png'));
}

/**
 * Abre a tela de compartilhar do celular com a imagem do story e o link (Instagram, WhatsApp...).
 * Retorna true se a pessoa concluiu o envio; false se cancelou. Sem suporte a arquivos, compartilha só o link
 * ou, no computador, baixa a imagem e copia o link.
 */
export async function compartilhar(d: Divulgacao, uid?: string | null): Promise<'ok' | 'cancelou' | 'baixou'> {
  const link = linkConvite(d.caminho, uid);
  const texto = `${d.titulo}${d.sub ? `, ${d.sub}` : ''}. Vem pro Journal B:`;
  const img = await imagemStory(d, link);
  const arquivo = new File([img], 'journal-b.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], title: 'JOURNAL B.', text: `${texto} ${link}` }); return 'ok'; }
    if (navigator.share) { await navigator.share({ title: 'JOURNAL B.', text: texto, url: link }); return 'ok'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelou'; }
  const url = URL.createObjectURL(img);
  const a = document.createElement('a'); a.href = url; a.download = 'journal-b-story.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  try { await navigator.clipboard.writeText(`${texto} ${link}`); } catch { /* sem área de transferência */ }
  return 'baixou';
}
