// Compartilhar no Instagram (e onde a pessoa quiser): imagem no formato de story com a marca da Celus,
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
  const cor = d.cor ?? '#4C8DFF';
  const fundo = ctx.createLinearGradient(0, 0, W, H);
  fundo.addColorStop(0, '#0E2250'); fundo.addColorStop(0.55, '#060B16'); fundo.addColorStop(1, '#03050A');
  ctx.fillStyle = fundo; ctx.fillRect(0, 0, W, H);
  const brilho = ctx.createRadialGradient(W / 2, 560, 40, W / 2, 560, 620);
  brilho.addColorStop(0, 'rgba(76,141,255,.35)'); brilho.addColorStop(1, 'rgba(76,141,255,0)');
  ctx.fillStyle = brilho; ctx.fillRect(0, 0, W, H);
  await document.fonts?.ready;
  try { const polvo = await carregar('/polvo.png'); ctx.drawImage(polvo, W / 2 - 230, 290, 460, 460); } catch { /* sem logo, segue */ }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#EEF2FA'; ctx.font = '600 64px Unbounded, "Arial Black", sans-serif';
  ctx.fillText('CELUS', W / 2, 200);
  // Rótulo em pílula
  ctx.font = '700 40px "Instrument Sans", Arial, sans-serif';
  const r = d.rotulo.toUpperCase(); const lr = ctx.measureText(r).width + 70;
  ctx.fillStyle = cor + '33'; ctx.strokeStyle = cor; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(W / 2 - lr / 2, 830, lr, 76, 38); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cor; ctx.fillText(r, W / 2, 882);
  // Título e linha de apoio
  ctx.fillStyle = '#FFFFFF'; ctx.font = '600 84px Unbounded, "Arial Black", sans-serif';
  let y = 1030;
  for (const l of quebrar(ctx, d.titulo, W - 160, 3)) { ctx.fillText(l, W / 2, y); y += 104; }
  if (d.sub) { ctx.fillStyle = '#C4CEE2'; ctx.font = '500 46px "Instrument Sans", Arial, sans-serif'; for (const l of quebrar(ctx, d.sub, W - 200, 2)) { y += 16; ctx.fillText(l, W / 2, y); y += 50; } }
  // QR com o link de convite
  const qr = await carregar(await QRCode.toDataURL(link, { margin: 1, width: 300, color: { dark: '#03050A', light: '#FFFFFF' } }));
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(W / 2 - 170, 1450, 340, 340, 28); ctx.fill();
  ctx.drawImage(qr, W / 2 - 150, 1470, 300, 300);
  ctx.fillStyle = '#9CC0FF'; ctx.font = '600 40px "Instrument Sans", Arial, sans-serif';
  ctx.fillText('Baixe a Celus e venha junto', W / 2, 1400);
  ctx.fillStyle = '#8692AD'; ctx.font = '500 32px "Instrument Sans", Arial, sans-serif';
  ctx.fillText(location.host, W / 2, 1850);
  return new Promise((ok, erro) => cv.toBlob((b) => (b ? ok(b) : erro(new Error('imagem'))), 'image/png'));
}

/**
 * Abre a tela de compartilhar do celular com a imagem do story e o link (Instagram, WhatsApp...).
 * Retorna true se a pessoa concluiu o envio; false se cancelou. Sem suporte a arquivos, compartilha só o link
 * ou, no computador, baixa a imagem e copia o link.
 */
export async function compartilhar(d: Divulgacao, uid?: string | null): Promise<'ok' | 'cancelou' | 'baixou'> {
  const link = linkConvite(d.caminho, uid);
  const texto = `${d.titulo}${d.sub ? `, ${d.sub}` : ''}. Vem pra Celus:`;
  const img = await imagemStory(d, link);
  const arquivo = new File([img], 'celus.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], title: 'Celus', text: `${texto} ${link}` }); return 'ok'; }
    if (navigator.share) { await navigator.share({ title: 'Celus', text: texto, url: link }); return 'ok'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelou'; }
  const url = URL.createObjectURL(img);
  const a = document.createElement('a'); a.href = url; a.download = 'celus-story.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  try { await navigator.clipboard.writeText(`${texto} ${link}`); } catch { /* sem área de transferência */ }
  return 'baixou';
}
